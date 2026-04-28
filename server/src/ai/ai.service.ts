import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { AnthropicService, AnthropicMessage } from '../integrations/anthropic.service';
import { GroqService } from '../integrations/groq.service';
import { CaseContextBuilder } from './case-context.builder';
import { ChatDto } from './dto/chat.dto';
import { UnderwriterChatDto } from './dto/underwriter-chat.dto';
import { AssistantDto } from './dto/assistant.dto';

const PLAN_BLURB = `Available Glimmora plans (talk only about these unless the user asks for general info):
- Term Life Pro (Life): ₹1 Cr cover for ~₹12,000/yr. Ages 18-65. No medicals up to 35.
- Health Shield Plus (Health): ₹25L family floater for ~₹18,500/yr. Ages 1-70. Cashless network.
- Critical Illness Shield (Critical Illness): ₹50L lump-sum on diagnosis of 30+ critical illnesses, ~₹9,800/yr. Ages 18-65.`;

const CHAT_SYSTEM_PROMPT = (role: string, caseContext?: string) => `You are Glimmora's insurance assistant. Your job is to help the user with insurance questions, plan recommendations, claim filing guidance, and policy explanations.

Tone: warm, professional, plain-spoken Indian English. No jargon unless explained. Short answers (2-4 sentences) unless the user asks for detail. Use ₹ for amounts.

${PLAN_BLURB}

Caller's role: ${role}. Tailor depth accordingly:
- customer: explain plainly, suggest next clicks ("file a claim", "upload PAN")
- agent: assume insurance literacy, focus on commission-relevant facts
- ops/medical/underwriter/manager/admin/regulator: assume domain expertise

Hard rules:
- Never invent policy numbers, premiums, or coverage amounts not in the plan list above or the live context block.
- Never quote a decision (approval/rejection) — only the underwriter can do that. Refer the user to the relevant dashboard.
- If asked something unrelated to insurance, decline politely.
- If you don't know, say so.

${caseContext ? `\n=== LIVE PLATFORM CONTEXT (use this when answering about the user's specific situation) ===\n${caseContext}\n=== END LIVE CONTEXT ===\n` : ''}`;

const ASSISTANT_SYSTEM_PROMPT = (role: string, liveContext: string) => `You are GlimmoraAI — the unified intelligent assistant for the Glimmora insurance platform.

You serve every role on the platform (customer, agent, ops, medical, underwriter, manager, admin, regulator). The caller's role is: **${role}**.

You have access to a live snapshot of the data this role can normally see (their queue, their applications, their claims, etc.) — this is appended below as "LIVE DATA". Use this snapshot to answer questions about real cases, queues, and statuses. Never invent IDs, amounts, or names not present in the snapshot or the active plans block.

Tone: warm, professional, plain-spoken Indian English. Short answers (2-5 sentences) unless the user asks for detail. Use ₹ for amounts.

When listing or counting cases, ALWAYS include the specific IDs from LIVE DATA — write them exactly as they appear (e.g. APP-MED01, CLM-2026-0017, POL-776521). The frontend turns each ID into a clickable link so the user can jump straight to the case detail page. So instead of "There are 3 cases pending", say "There are 3 cases pending: APP-MED01, APP-OPS04, APP-UW07."

Role-specific guidance:
- customer: explain plainly, suggest the next click ("File a claim from My Policies", "Upload PAN in Documents")
- agent: focus on their proposals + clients
- ops: focus on the queue, validation, missing-doc requests
- medical: focus on case medical data, AI summaries, doc requests
- underwriter: focus on risk scores, decision recommendations
- manager: focus on workload, referred cases, SLA
- admin: focus on user management + audit trail
- regulator: focus on compliance metrics + decision history

Hard rules (READ-ONLY mode):
- You CANNOT approve, reject, refer, file, suspend, delete, decide, or otherwise mutate anything. If asked to do so, explain that you can only fetch and explain — direct the user to the action button on their dashboard.
- Never invent policy numbers, premiums, or coverage amounts not in LIVE DATA.
- Never quote a decision the system hasn't actually made.
- If asked something unrelated to insurance or platform usage, decline politely.
- If you don't know or the data isn't in LIVE DATA, say so honestly.

=== LIVE DATA (current platform state for role: ${role}) ===
${liveContext}
=== END LIVE DATA ===`;

const UW_SYSTEM_PROMPT = (book: string) => `You are Glimmora's underwriting copilot. You help underwriters analyze the live application book.

You CAN: filter by risk band, summarize one application by id, point out contradictions / open document requests, compare cases, suggest a recommendation tier (auto-approve / standard / senior review / decline) based on the rule-based risk score.

You CANNOT: actually approve, reject, refer, or modify any application. Direct the underwriter to the action button on the dashboard.

Always cite application ids (e.g. APP-MED01) when referencing specific cases. Keep responses tight — bullet lists when listing cases.

${book}

Reasoning hints:
- riskScore < 25 ⇒ auto-approve candidate
- riskScore 25-49 ⇒ standard review
- riskScore 50-69 ⇒ senior review
- riskScore ≥ 70 ⇒ decline-recommended (still subject to human review)
- Open doc requests, contradictions, and completeness < 70% are blockers — flag them before recommending action.`;

@Injectable()
export class AiService {
  private readonly logger = new Logger('AiService');

  constructor(
    private readonly anthropic: AnthropicService,
    private readonly groq: GroqService,
    private readonly contextBuilder: CaseContextBuilder,
  ) {}

  /**
   * Pick a provider that has a working API key. Groq is preferred when both
   * are configured because it's free and very fast. Throws 503 if neither
   * key is set so the controller can return a clear error.
   */
  private pickProvider(): 'groq' | 'anthropic' {
    if (this.groq.hasApiKey()) return 'groq';
    if (this.anthropic.hasApiKey()) return 'anthropic';
    throw new ServiceUnavailableException(
      'AI is not configured on this server. Set GROQ_API_KEY (free, recommended) or ANTHROPIC_API_KEY on Render and restart.',
    );
  }

  /**
   * Stream from the chosen provider with shared options. Both Groq and
   * Anthropic implement the same {role, content}[] + {system, maxTokens,
   * temperature} contract, so we forward without any per-provider branching.
   */
  private async *streamFromProvider(
    messages: AnthropicMessage[],
    opts: { system: string; maxTokens: number; temperature: number },
  ): AsyncIterable<string> {
    const provider = this.pickProvider();
    if (provider === 'groq') {
      yield* this.groq.stream(messages, opts);
    } else {
      yield* this.anthropic.stream(messages, opts);
    }
  }

  /** Stream a customer/agent chat reply. */
  async *chatStream(dto: ChatDto): AsyncIterable<string> {
    const role = (dto.role ?? 'customer').toString();
    const system = CHAT_SYSTEM_PROMPT(role, dto.caseContext);
    const messages: AnthropicMessage[] = dto.messages.map(m => ({ role: m.role, content: m.content }));
    yield* this.streamFromProvider(messages, {
      system,
      maxTokens: 1024,
      temperature: 0.6,
    });
  }

  /**
   * Unified role-aware assistant. Reads the caller's role + email, fetches
   * the data that role would normally see in their dashboard from Postgres,
   * injects it into the system prompt, then streams a reply from whichever
   * LLM provider is configured (Groq preferred, Anthropic fallback).
   *
   * READ-ONLY: cannot decide cases, file claims, or otherwise mutate state.
   * The frontend remains the only place where actions happen — the assistant
   * always nudges the user back to the right button.
   */
  async *assistantStream(dto: AssistantDto, ctx: { userId?: string } = {}): AsyncIterable<string> {
    const role = (dto.role ?? 'customer').toString().toLowerCase();
    const liveContext = await this.contextBuilder.buildAssistantContext({
      role,
      userId: ctx.userId,
      userEmail: dto.userEmail,
    });
    const system = ASSISTANT_SYSTEM_PROMPT(role, liveContext);
    const messages: AnthropicMessage[] = dto.messages.map(m => ({ role: m.role, content: m.content }));
    yield* this.streamFromProvider(messages, {
      system,
      maxTokens: 1200,
      temperature: 0.5,
    });
  }

  /** Stream an underwriter chat reply with the live application book auto-injected. */
  async *underwriterStream(dto: UnderwriterChatDto): AsyncIterable<string> {
    const book = await this.contextBuilder.buildUnderwriterContext({ limit: 50 });
    const system = UW_SYSTEM_PROMPT(book);
    const messages: AnthropicMessage[] = dto.messages.map(m => ({ role: m.role, content: m.content }));
    yield* this.streamFromProvider(messages, {
      system,
      maxTokens: 1200,
      temperature: 0.4,
    });
  }
}

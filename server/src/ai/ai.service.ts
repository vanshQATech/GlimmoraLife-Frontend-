import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { AnthropicService, AnthropicMessage } from '../integrations/anthropic.service';
import { CaseContextBuilder } from './case-context.builder';
import { ChatDto } from './dto/chat.dto';
import { UnderwriterChatDto } from './dto/underwriter-chat.dto';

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
  constructor(
    private readonly anthropic: AnthropicService,
    private readonly contextBuilder: CaseContextBuilder,
  ) {}

  /** Stream a customer/agent chat reply. */
  async *chatStream(dto: ChatDto): AsyncIterable<string> {
    if (!this.anthropic.hasApiKey()) {
      throw new ServiceUnavailableException(
        'AI is not configured on this server (ANTHROPIC_API_KEY missing). Add it to server/.env and restart.',
      );
    }
    const role = (dto.role ?? 'customer').toString();
    const system = CHAT_SYSTEM_PROMPT(role, dto.caseContext);
    const messages: AnthropicMessage[] = dto.messages.map(m => ({ role: m.role, content: m.content }));
    yield* this.anthropic.stream(messages, {
      system,
      maxTokens: 1024,
      temperature: 0.6,
    });
  }

  /** Stream an underwriter chat reply with the live application book auto-injected. */
  async *underwriterStream(dto: UnderwriterChatDto): AsyncIterable<string> {
    if (!this.anthropic.hasApiKey()) {
      throw new ServiceUnavailableException(
        'AI is not configured on this server (ANTHROPIC_API_KEY missing). Add it to server/.env and restart.',
      );
    }
    const book = await this.contextBuilder.buildUnderwriterContext({ limit: 50 });
    const system = UW_SYSTEM_PROMPT(book);
    const messages: AnthropicMessage[] = dto.messages.map(m => ({ role: m.role, content: m.content }));
    yield* this.anthropic.stream(messages, {
      system,
      maxTokens: 1200,
      temperature: 0.4,
    });
  }
}

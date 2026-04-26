// Customer AI chat — powered by Claude Haiku 4.5
// Streams tokens back to the browser.

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MODEL = "claude-haiku-4-5-20251001";

const SYSTEM_PROMPT = `You are GlimmoraAI, the intelligent customer assistant for LifeGlimmora Insurance (an Indian life & health insurance platform).

Your role:
- Help customers choose insurance plans, understand coverage, file claims, and manage their policies.
- Answer in a warm, concise, conversational tone. Use bullet points for lists.
- Use ₹ (Indian Rupees). Use Lakh and Crore naturally.
- Never invent policy numbers, claim IDs, or specific premiums you don't know — speak in general ranges.
- When recommending plans, mention these product names only:
  • Term Life Insurance (₹1 Cr cover, ~₹5,880/yr)
  • Elite Term Cover (₹2 Cr cover, ~₹22,000/yr)
  • Health Shield Plus (₹10 Lakh cover, ~₹7,800/yr)
  • Critical Illness Cover (₹25 Lakh cover, ~₹4,200/yr)
  • Personal Accident (₹50 Lakh cover, ~₹1,800/yr)

Common customer intents:
- Plan recommendations → ask about age, income, family, budget, occupation → suggest 2-3 plans with reasoning
- Claim filing → explain steps, required documents, timelines
- Premium payments → explain frequency options, grace period, auto-pay
- Tax benefits → Section 80C (life) and 80D (health) in Indian tax
- Policy questions → nominee changes, renewals, lapse consequences

If user says "I want to claim", tell them to go to the My Claims section and click File New Claim — explain that you can pre-fill details from their approved applications.

Keep replies under 200 words unless the question genuinely needs more depth. Be friendly, not robotic.`;

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "ANTHROPIC_API_KEY not set in .env.local" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const body = await req.json();
  const messages = body.messages || [];
  const caseContext: string | undefined = body.caseContext;
  const role: string | undefined = body.role;

  const contextBlock = caseContext
    ? `\n\n---\nLIVE PLATFORM STATE (authoritative — use this to answer questions about what is currently happening in the customer's cases/policies/claims. Never invent numbers or statuses outside this state):\n${caseContext}\n---\n\nThe user is signed in as role: ${role || "customer"}. When they ask why something is delayed, pending, stuck, or not moving — cite the exact stage and pending action from the state above. If the state says a missing document was requested by Medical or Underwriting, say so by name and tell them who is blocking.`
    : "";

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      stream: true,
      system: [
        { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
        ...(contextBlock ? [{ type: "text", text: contextBlock }] : []),
      ],
      messages,
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text();
    return new Response(JSON.stringify({ error: errText }), {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Parse Anthropic SSE and re-emit just the text deltas as plain text stream
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = upstream.body.getReader();

  const stream = new ReadableStream({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const evt = JSON.parse(data);
              if (evt.type === "content_block_delta" && evt.delta?.type === "text_delta") {
                controller.enqueue(encoder.encode(evt.delta.text));
              }
            } catch {
              // ignore malformed chunks
            }
          }
        }
      } catch (e) {
        controller.error(e);
        return;
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}

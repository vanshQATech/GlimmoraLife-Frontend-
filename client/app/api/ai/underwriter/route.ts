// Underwriter AI — powered by Claude Haiku 4.5
// Has access to the live applications list as tool context.

import { db } from "@/app/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MODEL = "claude-haiku-4-5-20251001";

const SYSTEM_PROMPT = `You are the Underwriter AI assistant for LifeGlimmora Insurance — helping senior underwriters triage, review, and decide on insurance applications.

Your role:
- Help the underwriter analyze applications, identify high-risk cases, and prioritize their work.
- Explain risk factors clearly: age, smoker status, BMI, pre-existing conditions, occupation hazards.
- Recommend decisions (Approve / Reject / Request More Info) with reasoning, but always remind that the final call is the underwriter's.
- Be concise and direct — underwriters are busy.

Context: You will receive a JSON snapshot of the current live applications at the start of each conversation. Use it to answer questions about specific cases, counts, trends, and risk distribution.

Common underwriter queries:
- "Show today's applications" / "Who bought today"
- "Show high risk cases" (risk score >= 60)
- "Show pending > 2 days"
- "Summarize APP-XXXXX" — give full detail with recommendation
- "What should I approve first"
- "Compare two applications"

When discussing a specific application, mention:
- Customer name, age, plan, cover
- Risk score + bucket (Low < 30, Medium 30-59, High >= 60)
- Key risk factors
- AI recommendation (Safe to Approve / Review Carefully / Consider Rejection)

Keep replies under 250 words. Use bullet points and monospace IDs like APP-AX12K for clarity.`;

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "ANTHROPIC_API_KEY not set in .env.local" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const body = await req.json();
  const userMessages = body.messages || [];

  // Inject live application snapshot
  const apps = await db.list();
  const snapshot = apps.map((a) => ({
    id: a.id,
    name: a.customer.name,
    age: a.customer.age,
    plan: a.plan.name,
    cover: a.plan.cover,
    premium: a.plan.premium,
    smoker: a.medical.smoker,
    preExisting: a.medical.preExisting,
    height: a.medical.height,
    weight: a.medical.weight,
    occupation: a.customer.occupation,
    riskScore: a.riskScore,
    status: a.status,
    submittedAt: new Date(a.createdAt).toISOString(),
  }));

  const contextMessage = {
    role: "user",
    content: `[SYSTEM CONTEXT — Live applications snapshot, ${snapshot.length} cases total]\n${JSON.stringify(snapshot, null, 2)}\n\n[END CONTEXT]\n\nI will now ask questions about these cases.`,
  };
  const contextReply = {
    role: "assistant",
    content: `Got it. I have the live snapshot of ${snapshot.length} application(s). Ready to help you triage and decide.`,
  };

  const messages = [contextMessage, contextReply, ...userMessages];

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
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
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
              // ignore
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

"""AI service — port of server/src/ai/ai.service.ts.

Picks Groq (preferred — free) or Anthropic and streams text deltas. Only the
unified role-aware `/api/ai/assistant` endpoint is supported; the older
`/api/ai/chat` and `/api/ai/underwriter` paths have been retired in favour of
this one entry point (see handover doc §15).
"""
from __future__ import annotations

import logging
from typing import AsyncIterator, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.ai.case_context import build_assistant_context
from app.ai.schemas import AssistantIn
from app.integrations import anthropic, groq

logger = logging.getLogger("ai")


def _assistant_system_prompt(role: str, live_context: str) -> str:
    return f"""You are GlimmoraAI — the unified intelligent assistant for the Glimmora insurance platform.

You serve every role on the platform (customer, agent, ops, medical, underwriter, manager, admin, regulator). The caller's role is: **{role}**.

You have access to a live snapshot of the data this role can normally see (their queue, their applications, their claims, etc.) — this is appended below as "LIVE DATA". Use this snapshot to answer questions about real cases, queues, and statuses. Never invent IDs, amounts, or names not present in the snapshot or the active plans block.

Tone: warm, professional, plain-spoken Indian English. Short answers (2-5 sentences) unless the user asks for detail. Use ₹ for amounts.

When listing or counting cases, ALWAYS include the specific IDs from LIVE DATA — write them exactly as they appear (e.g. APP-MED01, CLM-2026-0017, POL-776521). The frontend turns each ID into a clickable link so the user can jump straight to the case detail page. So instead of "There are 3 cases pending", say "There are 3 cases pending: APP-MED01, APP-OPS04, APP-UW07."

Role-specific guidance:
- customer: explain plainly, suggest the next click ("File a claim from My Policies", "Upload PAN in Documents")
- agent: focus on their proposals + clients
- ops: focus on the queue, validation, missing-doc requests
- medical: focus on case medical data, AI summaries, doc requests
- underwriter: focus on risk scores, decision recommendations, contradictions, open doc requests, completeness < 70% as blockers. Reasoning hints: riskScore < 25 ⇒ auto-approve candidate; 25-49 ⇒ standard review; 50-69 ⇒ senior review; ≥ 70 ⇒ decline-recommended.
- manager: focus on workload, referred cases, SLA
- admin: focus on user management + audit trail
- regulator: focus on compliance metrics + decision history

Hard rules (READ-ONLY mode):
- You CANNOT approve, reject, refer, file, suspend, delete, decide, or otherwise mutate anything. If asked to do so, explain that you can only fetch and explain — direct the user to the action button on their dashboard.
- Never invent policy numbers, premiums, or coverage amounts not in LIVE DATA.
- Never quote a decision the system hasn't actually made.
- If asked something unrelated to insurance or platform usage, decline politely.
- If you don't know or the data isn't in LIVE DATA, say so honestly.

=== LIVE DATA (current platform state for role: {role}) ===
{live_context}
=== END LIVE DATA ==="""


def _pick_provider() -> str:
    if groq.has_api_key():
        return "groq"
    if anthropic.has_api_key():
        return "anthropic"
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="AI is not configured on this server. Set GROQ_API_KEY (free, recommended) or ANTHROPIC_API_KEY and restart.",
    )


async def _stream_from_provider(
    messages: List[Dict[str, str]], *, system: str, max_tokens: int, temperature: float
) -> AsyncIterator[str]:
    provider = _pick_provider()
    if provider == "groq":
        async for chunk in groq.stream(messages, system=system, max_tokens=max_tokens, temperature=temperature):
            yield chunk
    else:
        async for chunk in anthropic.stream(messages, system=system, max_tokens=max_tokens, temperature=temperature):
            yield chunk


# ─── public entry point ──────────────────────────────────────────────────────


async def assistant_stream(
    db: Session,
    dto: AssistantIn,
    *,
    user_id: Optional[str],
    role_override: Optional[str] = None,
) -> AsyncIterator[str]:
    """Stream a role-aware reply.

    `role_override` (read from the verified JWT in the router) takes precedence
    over `dto.role` so a customer can never spoof an admin context by passing
    `{"role": "admin"}` in the body.
    """
    role = (role_override or dto.role or "customer").lower()
    live_context = build_assistant_context(db, role=role, user_id=user_id, user_email=dto.userEmail)
    system = _assistant_system_prompt(role, live_context)
    messages = [{"role": m.role, "content": m.content} for m in dto.messages]
    async for chunk in _stream_from_provider(messages, system=system, max_tokens=1200, temperature=0.5):
        yield chunk

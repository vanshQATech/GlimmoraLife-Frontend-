"""AI controller — port of server/src/ai/ai.controller.ts.

Single unified endpoint: POST /api/ai/assistant. The legacy /api/ai/chat and
/api/ai/underwriter routes have been retired (see handover doc §15) — both
use-cases are now served by /assistant, with role dispatch handled internally
by CaseContextBuilder based on the caller's JWT role.

Streams plain text/plain — clients read with `response.body.getReader()`.
"""

# from __future__ import annotations

import logging
from typing import AsyncIterator, Callable

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from sqlalchemy.orm import Session

from app.ai import service
from app.ai.schemas import AssistantIn
from app.common.auth import AuthUser, require_jwt
from app.db import get_db
from fastapi import Request
from app.common.rate_limit import limiter

logger = logging.getLogger("ai-router")

router = APIRouter(prefix="/ai", tags=["ai"])


async def _stream_response(source: Callable[[], AsyncIterator[str]]):
    """Pull the first chunk before flushing headers so failures map to proper HTTP statuses."""
    iterator = source()
    try:
        first = await iterator.__anext__()
    except StopAsyncIteration:
        first = ""
    except HTTPException as exc:
        return JSONResponse(status_code=exc.status_code, content={"error": exc.detail})
    except Exception as exc:  # pylint: disable=broad-except
        logger.exception("AI stream failed before first byte: %s", exc)
        return JSONResponse(status_code=500, content={"error": str(exc)})

    async def passthrough() -> AsyncIterator[bytes]:
        if first:
            yield first.encode("utf-8")
        try:
            async for chunk in iterator:
                if chunk:
                    yield chunk.encode("utf-8")
        except Exception as exc:  # pylint: disable=broad-except
            logger.exception("AI stream failed mid-stream: %s", exc)
            yield f"\n\n[error: {exc}]".encode("utf-8")

    return StreamingResponse(
        passthrough(),
        media_type="text/plain; charset=utf-8",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )


@router.post("/assistant", summary="Unified role-aware assistant (text/plain stream).")
@limiter.limit("30/min")
async def assistant(
    request: Request,
    payload: AssistantIn,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_jwt),
):
    role_from_jwt = user.role
    return await _stream_response(
        lambda: service.assistant_stream(db, payload, user_id=user.id, role_override=role_from_jwt)
    )

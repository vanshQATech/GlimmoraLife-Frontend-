"""Anthropic Messages API client — port of integrations/anthropic.service.ts."""
from __future__ import annotations

import json
import logging
from typing import AsyncIterator, Iterable, List, Optional, TypedDict

import httpx

from app.config import settings

logger = logging.getLogger("anthropic")

DEFAULT_MODEL = "claude-haiku-4-5-20251001"
ENDPOINT = "https://api.anthropic.com/v1/messages"


class AnthropicMessage(TypedDict):
    role: str  # "user" | "assistant"
    content: str


def has_api_key() -> bool:
    return bool(settings.ANTHROPIC_API_KEY)


def _headers() -> dict:
    return {
        "content-type": "application/json",
        "x-api-key": settings.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
    }


async def complete(
    messages: Iterable[AnthropicMessage],
    *,
    model: str = DEFAULT_MODEL,
    max_tokens: int = 1024,
    temperature: float = 0.2,
    system: Optional[str] = None,
) -> str:
    if not has_api_key():
        raise RuntimeError("ANTHROPIC_API_KEY is not set")

    body = {
        "model": model,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "messages": list(messages),
    }
    if system:
        body["system"] = system

    async with httpx.AsyncClient(timeout=60.0) as client:
        res = await client.post(ENDPOINT, headers=_headers(), json=body)
        if res.status_code >= 400:
            logger.error("Anthropic %s: %s", res.status_code, res.text)
            raise RuntimeError(f"Anthropic error {res.status_code}")
        data = res.json()

    blocks = data.get("content", [])
    for block in blocks:
        if block.get("type") == "text":
            return block.get("text", "")
    raise RuntimeError("Anthropic returned no text content")


async def ask(user_prompt: str, **opts) -> str:
    return await complete([{"role": "user", "content": user_prompt}], **opts)


async def stream(
    messages: List[AnthropicMessage],
    *,
    model: str = DEFAULT_MODEL,
    max_tokens: int = 1024,
    temperature: float = 0.7,
    system: Optional[str] = None,
) -> AsyncIterator[str]:
    """Yield plain text deltas from Anthropic SSE."""
    if not has_api_key():
        raise RuntimeError("ANTHROPIC_API_KEY is not set")

    body = {
        "model": model,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "messages": messages,
        "stream": True,
    }
    if system:
        body["system"] = system

    async with httpx.AsyncClient(timeout=None) as client:
        async with client.stream("POST", ENDPOINT, headers=_headers(), json=body) as res:
            if res.status_code >= 400:
                error_text = (await res.aread()).decode("utf-8", errors="ignore")
                logger.error("Anthropic stream %s: %s", res.status_code, error_text)
                raise RuntimeError(f"Anthropic stream error {res.status_code}")

            async for line in res.aiter_lines():
                if not line or not line.startswith("data:"):
                    continue
                payload = line[5:].strip()
                if not payload or payload == "[DONE]":
                    continue
                try:
                    evt = json.loads(payload)
                except json.JSONDecodeError:
                    continue
                if evt.get("type") == "content_block_delta":
                    delta = evt.get("delta") or {}
                    if delta.get("type") == "text_delta":
                        text = delta.get("text")
                        if isinstance(text, str) and text:
                            yield text
                elif evt.get("type") == "message_stop":
                    return

"""Groq client (OpenAI-compatible) — port of integrations/groq.service.ts."""
from __future__ import annotations

import json
import logging
from typing import AsyncIterator, List, Optional, TypedDict

import httpx

from app.config import settings

logger = logging.getLogger("groq")

DEFAULT_MODEL = "llama-3.3-70b-versatile"
ENDPOINT = "https://api.groq.com/openai/v1/chat/completions"


class GroqMessage(TypedDict):
    role: str  # "user" | "assistant" | "system"
    content: str


def has_api_key() -> bool:
    return bool(settings.GROQ_API_KEY)


def _headers() -> dict:
    return {
        "content-type": "application/json",
        "authorization": f"Bearer {settings.GROQ_API_KEY}",
    }


def _with_system(messages: List[GroqMessage], system: Optional[str]) -> List[GroqMessage]:
    if not system:
        return list(messages)
    return [{"role": "system", "content": system}, *messages]


async def complete(
    messages: List[GroqMessage],
    *,
    model: str = DEFAULT_MODEL,
    max_tokens: int = 1024,
    temperature: float = 0.5,
    system: Optional[str] = None,
) -> str:
    if not has_api_key():
        raise RuntimeError("GROQ_API_KEY is not set")
    body = {
        "model": model,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "messages": _with_system(messages, system),
    }
    async with httpx.AsyncClient(timeout=60.0) as client:
        res = await client.post(ENDPOINT, headers=_headers(), json=body)
        if res.status_code >= 400:
            logger.error("Groq %s: %s", res.status_code, res.text)
            raise RuntimeError(f"Groq error {res.status_code}")
        data = res.json()
    choices = data.get("choices") or []
    if choices:
        msg = choices[0].get("message") or {}
        content = msg.get("content")
        if content:
            return content
    raise RuntimeError("Groq returned no content")


async def stream(
    messages: List[GroqMessage],
    *,
    model: str = DEFAULT_MODEL,
    max_tokens: int = 1024,
    temperature: float = 0.5,
    system: Optional[str] = None,
) -> AsyncIterator[str]:
    if not has_api_key():
        raise RuntimeError("GROQ_API_KEY is not set")
    body = {
        "model": model,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "messages": _with_system(messages, system),
        "stream": True,
    }
    async with httpx.AsyncClient(timeout=None) as client:
        async with client.stream("POST", ENDPOINT, headers=_headers(), json=body) as res:
            if res.status_code >= 400:
                error_text = (await res.aread()).decode("utf-8", errors="ignore")
                logger.error("Groq stream %s: %s", res.status_code, error_text)
                raise RuntimeError(f"Groq stream error {res.status_code}")

            async for line in res.aiter_lines():
                if not line or not line.startswith("data:"):
                    continue
                payload = line[5:].strip()
                if not payload:
                    continue
                if payload == "[DONE]":
                    return
                try:
                    evt = json.loads(payload)
                except json.JSONDecodeError:
                    continue
                choices = evt.get("choices") or []
                if not choices:
                    continue
                delta = (choices[0].get("delta") or {}).get("content")
                if isinstance(delta, str) and delta:
                    yield delta

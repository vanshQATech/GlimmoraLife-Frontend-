# from __future__ import annotations

import os
import re
from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


def _parse_ttl_ms(s: str) -> int:
    """Parse strings like '15m', '7d', '30s', '24h' into milliseconds."""
    m = re.match(r"^(\d+)([smhd])$", s.strip())
    if not m:
        return 7 * 24 * 60 * 60 * 1000
    n = int(m.group(1))
    unit_ms = {"s": 1000, "m": 60_000, "h": 3_600_000, "d": 86_400_000}[m.group(2)]
    return n * unit_ms


class Settings(BaseSettings):
    NODE_ENV: str = "development"
    PORT: int = 3001

    DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/glimmora"

    JWT_ACCESS_SECRET: str = "change-me-access"
    JWT_ACCESS_EXPIRES_IN: str = "15m"
    JWT_REFRESH_SECRET: str = "change-me-refresh"
    JWT_REFRESH_EXPIRES_IN: str = "7d"

    FRONTEND_ORIGIN: str = "http://localhost:3000"

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASS: str = ""
    SMTP_FROM: str = "Glimmora <no-reply@glimmora.ai>"

    ANTHROPIC_API_KEY: str = ""
    GROQ_API_KEY: str = ""

    GOOGLE_CLIENT_ID: str ="857307498595-jg34580md4f44ht3uhr3lftsjthsc54v.apps.googleusercontent.com"

    AUTH_DEMO_MODE: bool = True

    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=True)

    @property
    def cors_origins(self) -> List[str]:
        return [s.strip() for s in self.FRONTEND_ORIGIN.split(",") if s.strip()]

    @property
    def access_ttl_ms(self) -> int:
        return _parse_ttl_ms(self.JWT_ACCESS_EXPIRES_IN)

    @property
    def refresh_ttl_ms(self) -> int:
        return _parse_ttl_ms(self.JWT_REFRESH_EXPIRES_IN)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()


def is_demo_mode() -> bool:
    """Re-read each call so tests can monkey-patch the env var."""
    val = os.environ.get("AUTH_DEMO_MODE")
    if val is None:
        return settings.AUTH_DEMO_MODE
    return val.lower() == "true"

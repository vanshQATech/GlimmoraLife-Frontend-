"""Short identifiers — port of server/src/common/utils/id.ts."""
from __future__ import annotations

import secrets

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # skip ambiguous chars


def short_id(length: int = 5) -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(length))


def application_id() -> str:
    return f"APP-{short_id(5)}"


def proposal_id() -> str:
    return f"PROP-{short_id(5)}"


def claim_id() -> str:
    return f"CLM-{short_id(5)}"

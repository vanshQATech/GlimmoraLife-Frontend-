"""Email delivery — port of server/src/auth/mailer.service.ts.

Production: sends via configured SMTP.
Dev (no SMTP_HOST): logs the OTP to stdout so you can copy/paste it. The Node
version used Ethereal for previewing dev emails — that requires an HTTP-driven
dev account that adds significant complexity in Python, so the FastAPI port
prints to the log and returns a `provider='log'` marker the frontend can
display alongside a banner.
"""
from __future__ import annotations

import logging
import smtplib
from dataclasses import dataclass
from email.message import EmailMessage
from typing import Optional

from app.config import settings

logger = logging.getLogger("mailer")


@dataclass
class OtpEmailResult:
    provider: str  # "smtp" | "log"
    previewUrl: Optional[str] = None


def _build_message(to: str, code: str) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = settings.SMTP_FROM
    msg["To"] = to
    msg["Subject"] = "Your Glimmora verification code"
    msg.set_content(f"Your Glimmora verification code is {code}. It expires in 10 minutes.")
    msg.add_alternative(
        f"""
        <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#0f172a;color:#fff;border-radius:12px">
          <h2 style="color:#C4956A;margin:0 0 16px">Glimmora verification code</h2>
          <p>Use the code below to verify your email. It expires in 10 minutes.</p>
          <div style="font-size:36px;letter-spacing:8px;font-weight:700;text-align:center;padding:24px;background:#1e293b;border-radius:8px;margin:24px 0">{code}</div>
          <p style="color:#94a3b8;font-size:12px">If you didn't request this, you can ignore this email.</p>
        </div>
        """,
        subtype="html",
    )
    return msg


def send_otp(email: str, code: str) -> OtpEmailResult:
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        logger.warning("SMTP not configured — printing OTP for %s: %s", email, code)
        return OtpEmailResult(provider="log")

    message = _build_message(email, code)
    use_ssl = settings.SMTP_PORT == 465
    try:
        if use_ssl:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as smtp:
                smtp.login(settings.SMTP_USER, settings.SMTP_PASS)
                smtp.send_message(message)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as smtp:
                smtp.starttls()
                smtp.login(settings.SMTP_USER, settings.SMTP_PASS)
                smtp.send_message(message)
        return OtpEmailResult(provider="smtp")
    except Exception as exc:
        logger.error("SMTP send failed for %s: %s — falling back to log", email, exc)
        logger.warning("OTP for %s: %s", email, code)
        return OtpEmailResult(provider="log")

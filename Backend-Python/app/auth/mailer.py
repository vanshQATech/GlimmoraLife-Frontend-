"""Email delivery via Brevo SMTP relay.

Production: opens an SMTP connection to BREVO_SMTP_HOST, STARTTLS, logs in
with BREVO_SMTP_LOGIN / BREVO_SMTP_PASSWORD, sends the message.

Dev (no BREVO_SMTP_PASSWORD): logs the OTP to stdout so the value can be
copied during local testing. Returns a `provider='log'` marker so the
frontend can display a banner.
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
    provider: str  # "brevo" | "log"
    previewUrl: Optional[str] = None


def _build_message(to: str, code: str) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = to
    msg["Subject"] = "Your Glimmora verification code"
    msg.set_content(
        f"Your Glimmora verification code is {code}. It expires in 10 minutes."
    )
    msg.add_alternative(
        '<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;'
        'padding:32px;background:#0f172a;color:#fff;border-radius:12px">'
        '<h2 style="color:#C4956A;margin:0 0 16px">Glimmora verification code</h2>'
        '<p>Use the code below to verify your email. It expires in 10 minutes.</p>'
        '<div style="font-size:36px;letter-spacing:8px;font-weight:700;text-align:center;'
        f'padding:24px;background:#1e293b;border-radius:8px;margin:24px 0">{code}</div>'
        '<p style="color:#94a3b8;font-size:12px">If you didn\'t request this, you can ignore this email.</p>'
        '</div>',
        subtype="html",
    )
    return msg


def send_otp(email: str, code: str) -> OtpEmailResult:
    if not settings.BREVO_SMTP_PASSWORD or not settings.BREVO_SMTP_LOGIN:
        logger.warning(
            "Brevo SMTP not configured — printing OTP for %s: %s", email, code
        )
        return OtpEmailResult(provider="log")

    message = _build_message(email, code)
    use_ssl = settings.BREVO_SMTP_PORT == 465
    try:
        if use_ssl:
            with smtplib.SMTP_SSL(
                settings.BREVO_SMTP_HOST, settings.BREVO_SMTP_PORT, timeout=20
            ) as smtp:
                smtp.login(settings.BREVO_SMTP_LOGIN, settings.BREVO_SMTP_PASSWORD)
                smtp.send_message(message)
        else:
            with smtplib.SMTP(
                settings.BREVO_SMTP_HOST, settings.BREVO_SMTP_PORT, timeout=20
            ) as smtp:
                smtp.starttls()
                smtp.login(settings.BREVO_SMTP_LOGIN, settings.BREVO_SMTP_PASSWORD)
                smtp.send_message(message)
        return OtpEmailResult(provider="brevo")
    except smtplib.SMTPResponseException as exc:
        logger.error(
            "Brevo SMTP rejected send for %s — code=%s message=%s",
            email,
            exc.smtp_code,
            exc.smtp_error,
        )
        logger.warning("OTP for %s: %s", email, code)
        return OtpEmailResult(provider="log")
    except Exception as exc:
        logger.error("Brevo SMTP transport error for %s: %s", email, exc)
        logger.warning("OTP for %s: %s", email, code)
        return OtpEmailResult(provider="log")

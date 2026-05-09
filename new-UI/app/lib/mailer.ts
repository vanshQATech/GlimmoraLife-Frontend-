import nodemailer, { type Transporter } from "nodemailer";

type Cached = { transporter: Transporter; provider: "smtp" | "ethereal" };

const g = globalThis as unknown as { __mailerCache?: Cached };

async function build(): Promise<Cached> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    return { transporter, provider: "smtp" };
  }

  const test = await nodemailer.createTestAccount();
  const transporter = nodemailer.createTransport({
    host: test.smtp.host,
    port: test.smtp.port,
    secure: test.smtp.secure,
    auth: { user: test.user, pass: test.pass },
  });
  console.log(
    "\n[mailer] SMTP_* not set — using Ethereal test account.\n" +
      `[mailer] Ethereal inbox user: ${test.user}\n` +
      "[mailer] Every sent email will print a preview URL below — open it in the browser to see the message.\n"
  );
  return { transporter, provider: "ethereal" };
}

async function get(): Promise<Cached> {
  if (g.__mailerCache) return g.__mailerCache;
  g.__mailerCache = await build();
  return g.__mailerCache;
}

function htmlTemplate(code: string) {
  return `
    <div style="font-family:Inter,system-ui,Arial,sans-serif;background:#030712;padding:32px;color:#e2e8f0">
      <div style="max-width:480px;margin:0 auto;background:linear-gradient(180deg,#0b1220,#0f172a);border:1px solid rgba(196,149,106,0.25);border-radius:16px;padding:32px">
        <div style="font-size:12px;letter-spacing:2px;color:#6366F1;font-weight:600">GLIMMORA &middot; LIFE</div>
        <h1 style="margin:12px 0 8px;font-size:22px;color:#fff">Your verification code</h1>
        <p style="margin:0 0 20px;color:#94a3b8;font-size:14px">Enter this 6-digit code on the verification screen to continue.</p>
        <div style="font-size:32px;font-weight:800;letter-spacing:10px;color:#818CF8;background:rgba(196,149,106,0.08);border:1px solid rgba(196,149,106,0.25);padding:16px 20px;border-radius:12px;text-align:center">${code}</div>
        <p style="margin:20px 0 0;color:#64748b;font-size:12px">This code expires in 10 minutes. If you didn't request it, ignore this email.</p>
      </div>
      <p style="max-width:480px;margin:16px auto 0;color:#475569;font-size:11px;text-align:center">&copy; 2026 Glimmora International. All rights reserved.</p>
    </div>
  `;
}

export async function sendOtpEmail(to: string, code: string): Promise<{ provider: string; previewUrl?: string }> {
  const { transporter, provider } = await get();
  const from = process.env.SMTP_FROM ?? `Glimmora <no-reply@glimmora.ai>`;
  const info = await transporter.sendMail({
    from,
    to,
    subject: "Your Glimmora verification code",
    text: `Your Glimmora verification code is ${code}. It expires in 10 minutes.`,
    html: htmlTemplate(code),
  });
  const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
  console.log(`[mailer] sent OTP to ${to} via ${provider}. code=${code}${previewUrl ? ` preview=${previewUrl}` : ""}`);
  return { provider, previewUrl: previewUrl || undefined };
}

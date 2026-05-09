import { NextResponse } from "next/server";
import { issueOtp } from "@/app/lib/otpStore";
import { sendOtpEmail } from "@/app/lib/mailer";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { email } = (await req.json()) as { email?: string };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
    }
    const code = issueOtp(email);
    const { provider, previewUrl } = await sendOtpEmail(email, code);
    return NextResponse.json({
      ok: true,
      provider,
      previewUrl,
      message:
        provider === "ethereal"
          ? `Test email sent — open the preview URL to read it`
          : `Verification code sent to ${email}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send verification code";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

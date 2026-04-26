import { NextResponse } from "next/server";
import { consumeVerification, isVerified } from "@/app/lib/otpStore";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { email, password } = (await req.json()) as { email?: string; password?: string };
  if (!email || !password) {
    return NextResponse.json({ error: "Email and new password are required" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }
  if (!isVerified(email)) {
    return NextResponse.json({ error: "Please verify your email with the OTP first" }, { status: 400 });
  }
  consumeVerification(email);
  return NextResponse.json({ ok: true, message: "Password has been reset" });
}

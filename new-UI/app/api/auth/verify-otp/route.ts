import { NextResponse } from "next/server";
import { verifyOtp } from "@/app/lib/otpStore";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { email, code } = (await req.json()) as { email?: string; code?: string };
  if (!email || !code) {
    return NextResponse.json({ error: "Email and code are required" }, { status: 400 });
  }
  const result = verifyOtp(email, code);
  if (!result.ok) {
    return NextResponse.json({ error: result.reason ?? "Invalid code" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

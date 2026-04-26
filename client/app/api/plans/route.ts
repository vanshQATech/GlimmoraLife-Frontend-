import { NextResponse } from "next/server";
import { plansDb } from "@/app/lib/plansDb";

export const dynamic = "force-dynamic";

export async function GET() {
  const list = await plansDb.list();
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const body = await req.json();
  const plan = await plansDb.create(body);
  return NextResponse.json(plan, { status: 201 });
}

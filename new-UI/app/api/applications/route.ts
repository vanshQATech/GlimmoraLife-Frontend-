import { NextResponse } from "next/server";
import { db } from "@/app/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const list = await db.list();
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const body = await req.json();
  const app = await db.create(body);
  return NextResponse.json(app, { status: 201 });
}

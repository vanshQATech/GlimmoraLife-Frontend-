import { NextResponse } from "next/server";
import { db } from "@/app/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const app = await db.get(id);
  if (!app) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(app);
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json();

  switch (body.action) {
    case "decide": {
      const updated = await db.decide(id, body.status, body.comment || "", body.decidedBy);
      if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });
      return NextResponse.json(updated);
    }
    case "addDocuments": {
      const updated = await db.addDocuments(id, body.documents || []);
      if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });
      return NextResponse.json(updated);
    }
    case "advanceStage": {
      const updated = await db.advanceStage(id, body.stage, body.by, body.note);
      if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });
      return NextResponse.json(updated);
    }
    case "requestDocument": {
      const updated = await db.requestDocument(id, body.label, body.requestedBy, body.requestedByName, body.reason);
      if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });
      return NextResponse.json(updated);
    }
    case "resolveDocument": {
      const updated = await db.resolveDocument(id, body.reqId);
      if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });
      return NextResponse.json(updated);
    }
    case "addNote": {
      const updated = await db.addNote(id, body.role, body.by, body.text);
      if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });
      return NextResponse.json(updated);
    }
    default:
      return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }
}

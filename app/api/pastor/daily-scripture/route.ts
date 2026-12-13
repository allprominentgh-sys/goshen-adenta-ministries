import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

async function access(req: NextRequest, write = false) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session) return null;
  if (write ? session.role !== "pastor" : !["pastor", "super_admin"].includes(session.role)) return null;
  return session;
}

async function database() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS pastor_daily_scriptures (
    id BIGSERIAL PRIMARY KEY,
    scripture_date DATE NOT NULL DEFAULT CURRENT_DATE,
    title VARCHAR(180) NOT NULL,
    reference VARCHAR(180) NOT NULL,
    translation VARCHAR(80) NOT NULL DEFAULT 'KJV',
    scripture_text TEXT NOT NULL,
    key_notes TEXT,
    inspiration TEXT,
    reflection TEXT,
    daily_application TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ready_for_media')),
    created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  return sql;
}

export async function GET(req: NextRequest) {
  if (!await access(req)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  try {
    const sql = await database();
    const entries = await sql`SELECT id,scripture_date,title,reference,translation,scripture_text,key_notes,inspiration,reflection,daily_application,status,created_at,updated_at FROM pastor_daily_scriptures ORDER BY scripture_date DESC,created_at DESC LIMIT 100`;
    return NextResponse.json({ entries }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Pastor daily scripture GET:", error);
    return NextResponse.json({ error: "Unable to load daily scripture entries." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await access(req, true);
  if (!session) return NextResponse.json({ error: "Only the Head Pastor can create daily scripture entries." }, { status: 403 });
  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const reference = String(body.reference || "").trim();
    const translation = String(body.translation || "KJV").trim();
    const scriptureText = String(body.scripture_text || "").trim();
    const status = body.status === "ready_for_media" ? "ready_for_media" : "draft";
    if (!title || title.length > 180 || !reference || reference.length > 180 || !scriptureText) return NextResponse.json({ error: "Title, Bible reference and scripture text are required." }, { status: 400 });
    if (translation.length > 80 || scriptureText.length > 20000 || String(body.key_notes || "").length > 12000 || String(body.inspiration || "").length > 12000 || String(body.reflection || "").length > 12000 || String(body.daily_application || "").length > 12000) return NextResponse.json({ error: "One or more fields exceed the permitted length." }, { status: 400 });
    const sql = await database();
    const rows = await sql`INSERT INTO pastor_daily_scriptures (scripture_date,title,reference,translation,scripture_text,key_notes,inspiration,reflection,daily_application,status,created_by) VALUES (${body.scripture_date || null},${title},${reference},${translation},${scriptureText},${String(body.key_notes || "").trim() || null},${String(body.inspiration || "").trim() || null},${String(body.reflection || "").trim() || null},${String(body.daily_application || "").trim() || null},${status},${session.sub}) RETURNING id`;
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("Pastor daily scripture POST:", error);
    return NextResponse.json({ error: "Unable to save daily scripture entry." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await access(req, true);
  if (!session) return NextResponse.json({ error: "Only the Head Pastor can edit daily scripture entries." }, { status: 403 });
  try {
    const body = await req.json();
    const id = Number(body.id);
    const title = String(body.title || "").trim();
    const reference = String(body.reference || "").trim();
    const translation = String(body.translation || "KJV").trim();
    const scriptureText = String(body.scripture_text || "").trim();
    const status = body.status === "ready_for_media" ? "ready_for_media" : "draft";
    if (!Number.isSafeInteger(id) || id < 1 || !title || title.length > 180 || !reference || reference.length > 180 || !scriptureText) return NextResponse.json({ error: "Check the title, Bible reference and scripture text." }, { status: 400 });
    if (translation.length > 80 || scriptureText.length > 20000 || String(body.key_notes || "").length > 12000 || String(body.inspiration || "").length > 12000 || String(body.reflection || "").length > 12000 || String(body.daily_application || "").length > 12000) return NextResponse.json({ error: "One or more fields exceed the permitted length." }, { status: 400 });
    const sql = await database();
    await sql`UPDATE pastor_daily_scriptures SET scripture_date=${body.scripture_date || null},title=${title},reference=${reference},translation=${translation},scripture_text=${scriptureText},key_notes=${String(body.key_notes || "").trim() || null},inspiration=${String(body.inspiration || "").trim() || null},reflection=${String(body.reflection || "").trim() || null},daily_application=${String(body.daily_application || "").trim() || null},status=${status},updated_at=NOW() WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Pastor daily scripture PATCH:", error);
    return NextResponse.json({ error: "Unable to update daily scripture entry." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!await access(req, true)) return NextResponse.json({ error: "Only the Head Pastor can delete daily scripture entries." }, { status: 403 });
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "A valid entry ID is required." }, { status: 400 });
    const sql = await database();
    await sql`DELETE FROM pastor_daily_scriptures WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Pastor daily scripture DELETE:", error);
    return NextResponse.json({ error: "Unable to delete daily scripture entry." }, { status: 500 });
  }
}

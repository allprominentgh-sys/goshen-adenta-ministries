import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";

export const runtime = "nodejs";

async function ensureScriptureTable() {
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

export async function GET(request: NextRequest) {
  const member = await readMemberSession(request.cookies.get("goshen_member_session")?.value);
  if (!member) return NextResponse.json({ error: "Member sign-in required." }, { status: 401 });
  try {
    const sql = await ensureScriptureTable();
    const entries = await sql`SELECT id, scripture_date, title, reference, translation, scripture_text, key_notes, inspiration, reflection, daily_application FROM pastor_daily_scriptures WHERE status = 'ready_for_media' AND scripture_date <= CURRENT_DATE ORDER BY scripture_date DESC, created_at DESC LIMIT 30`;
    return NextResponse.json({ entries }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Member daily scripture GET:", error);
    return NextResponse.json({ error: "Daily scripture is not available right now." }, { status: 500 });
  }
}

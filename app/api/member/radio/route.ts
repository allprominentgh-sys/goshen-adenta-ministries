import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";

export const runtime = "nodejs";

async function ensureRadioSettings() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS media_radio_settings (
    id INTEGER PRIMARY KEY,
    station_name TEXT NOT NULL DEFAULT 'Goshen Online Radio',
    stream_url TEXT,
    tagline TEXT,
    is_on_air BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  return sql;
}

export async function GET(req: NextRequest) {
  const session = await readMemberSession(req.cookies.get("goshen_member_session")?.value);
  if (!session) return NextResponse.json({ error: "Member authentication required." }, { status: 401 });
  try {
    const sql = await ensureRadioSettings();
    const rows = await sql`SELECT station_name,stream_url,tagline,is_on_air,updated_at FROM media_radio_settings WHERE id=1 LIMIT 1`;
    return NextResponse.json({ radio: rows[0] || null }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Member radio:", error);
    return NextResponse.json({ error: "Unable to load the radio station." }, { status: 500 });
  }
}

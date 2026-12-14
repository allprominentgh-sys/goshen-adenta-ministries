import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const member = await readMemberSession(request.cookies.get("goshen_member_session")?.value);
  if (!member) return NextResponse.json({ error: "Member sign-in required." }, { status: 401 });
  try {
    const sql = getDb();
    const entries = await sql`SELECT id, scripture_date, title, reference, translation, scripture_text, key_notes, inspiration, reflection, daily_application FROM pastor_daily_scriptures WHERE status = 'ready_for_media' AND scripture_date <= CURRENT_DATE ORDER BY scripture_date DESC, created_at DESC LIMIT 30`;
    return NextResponse.json({ entries }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Member daily scripture GET:", error);
    return NextResponse.json({ error: "Daily scripture is not available right now." }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await readMemberSession(req.cookies.get("goshen_member_session")?.value);
  if (!session) return NextResponse.json({ error: "Member authentication required." }, { status: 401 });
  try {
    const sql = getDb();
    const workers = await sql`
      SELECT id, full_name, department, position_title, worker_type
      FROM church_worker_records
      WHERE status = 'active' AND show_in_member_directory = TRUE
      ORDER BY
        CASE
          WHEN LOWER(position_title) LIKE '%pastor%' OR LOWER(position_title) LIKE '%minister%' THEN 0
          WHEN LOWER(department) LIKE '%usher%' THEN 2
          WHEN LOWER(department) LIKE '%worship%' OR LOWER(department) LIKE '%choir%' THEN 3
          WHEN LOWER(department) LIKE '%media%' THEN 4
          ELSE 1
        END,
        full_name ASC
      LIMIT 500
    `;
    return NextResponse.json({ personnel: workers }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    console.error("Member personnel directory:", error);
    return NextResponse.json({ error: "Unable to load the church personnel directory." }, { status: 500 });
  }
}

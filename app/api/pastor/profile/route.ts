import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  if (!session || session.role !== "pastor") {
    return NextResponse.json({ error: "Pastor access required." }, { status: 403 });
  }

  try {
    const db = getDb();
    const rows = await db`SELECT id, full_name, email, role, is_active, created_at, last_login_at FROM admin_users WHERE id = ${session.sub} AND role = 'pastor' LIMIT 1`;
    if (!rows.length) return NextResponse.json({ error: "Pastor profile not found." }, { status: 404 });
    return NextResponse.json({ profile: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Pastor profile fetch failed:", error);
    return NextResponse.json({ error: "Unable to load the pastor profile." }, { status: 500 });
  }
}

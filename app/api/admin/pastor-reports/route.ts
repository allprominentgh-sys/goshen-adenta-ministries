import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
async function authorised(request: NextRequest) {
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  return session && ["super_admin", "administrator"].includes(session.role) ? session : null;
}
export async function GET(request: NextRequest) {
  const session = await authorised(request);
  if (!session) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  try {
    const sql = getDb();
    const rows = await sql`SELECT r.id, r.title, r.report_type, r.period_start, r.period_end, r.findings, r.recommendations, r.status, r.created_at, r.reviewed_at, u.full_name AS submitted_by_name, u.email AS submitted_by_email FROM pastor_audit_submissions r JOIN admin_users u ON u.id = r.submitted_by ORDER BY r.created_at DESC LIMIT 100`;
    return NextResponse.json({ reports: rows });
  } catch (error) {
    console.error("Pastor reports inbox failed", error);
    return NextResponse.json({ error: "Unable to load audit reports." }, { status: 500 });
  }
}
export async function PATCH(request: NextRequest) {
  const session = await authorised(request);
  if (!session) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.status || "");
    if (!/^[0-9a-f-]{36}$/i.test(id) || !["reviewed", "actioned"].includes(status)) return NextResponse.json({ error: "Invalid report update." }, { status: 400 });
    const sql = getDb();
    const result = await sql`UPDATE pastor_audit_submissions SET status = ${status}, reviewed_by = ${session.sub}, reviewed_at = now() WHERE id = ${id} RETURNING id`;
    if (!result.length) return NextResponse.json({ error: "Report not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Pastor report update failed", error);
    return NextResponse.json({ error: "Unable to update report." }, { status: 500 });
  }
}

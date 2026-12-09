import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
const allowedRoles = ["super_admin", "administrator"];

async function authorised(request: NextRequest) {
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  return session && allowedRoles.includes(session.role) ? session : null;
}

export async function GET(request: NextRequest) {
  const session = await authorised(request);
  if (!session) return NextResponse.json({ error: "Administrative access is required." }, { status: 403 });
  try {
    const sql = getDb();
    const rows = await sql`SELECT id, member_number, first_name, last_name, email, phone, membership_status, joined_at, account_enabled, created_at FROM members ORDER BY created_at DESC LIMIT 1000`;
    return NextResponse.json({ members: rows });
  } catch (error) {
    console.error("Admin member directory failed", error);
    return NextResponse.json({ error: "Unable to load the member directory." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await authorised(request);
  if (!session) return NextResponse.json({ error: "Administrative access is required." }, { status: 403 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.membership_status || "");
    if (!/^[0-9a-f-]{36}$/i.test(id) || !["visitor", "new_member", "member", "inactive"].includes(status) || typeof body.account_enabled !== "boolean") {
      return NextResponse.json({ error: "Invalid member update." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`UPDATE members SET membership_status = ${status}, account_enabled = ${body.account_enabled}, updated_at = NOW() WHERE id = ${id} RETURNING id, membership_status, account_enabled`;
    if (!rows.length) return NextResponse.json({ error: "Member not found." }, { status: 404 });
    return NextResponse.json({ ok: true, member: rows[0] });
  } catch (error) {
    console.error("Admin member update failed", error);
    return NextResponse.json({ error: "Unable to update this member." }, { status: 500 });
  }
}

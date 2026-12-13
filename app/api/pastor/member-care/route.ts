import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
async function authorised(request: NextRequest) {
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  return session && ["pastor", "super_admin"].includes(session.role) ? session : null;
}
export async function GET(request: NextRequest) {
  if (!await authorised(request)) return NextResponse.json({ error: "Pastoral access required." }, { status: 403 });
  try {
    const sql = getDb();
    const [prayers, testimonies, notifications] = await Promise.all([
      sql`SELECT p.id, p.request, p.status, p.created_at, m.first_name, m.last_name, m.email, m.phone FROM member_prayer_requests p JOIN members m ON m.id = p.member_id ORDER BY p.created_at DESC LIMIT 200`,
      sql`SELECT t.id, t.title, t.body, t.is_public, t.review_status, t.created_at, m.first_name, m.last_name, m.email FROM member_testimonies t JOIN members m ON m.id = t.member_id ORDER BY t.created_at DESC LIMIT 200`,
      sql`SELECT id, notification_type, submission_id, message, created_at FROM pastoral_notifications WHERE read_at IS NULL ORDER BY created_at DESC LIMIT 30`
    ]);
    return NextResponse.json({ prayers, testimonies, notifications }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Pastoral member care fetch failed", error);
    return NextResponse.json({ error: "Unable to load member care submissions." }, { status: 500 });
  }
}
export async function PATCH(request: NextRequest) {
  if (!await authorised(request)) return NextResponse.json({ error: "Pastoral access required." }, { status: 403 });
  try {
    const body = await request.json();
    const sql = getDb();
    if (body.kind === "notification" && typeof body.id === "string") {\n      await sql`UPDATE pastoral_notifications SET read_at = NOW() WHERE id = ${body.id}`;\n      return NextResponse.json({ message: "Notification marked as read." });\n    }\n    if (body.kind === "prayer" && typeof body.id === "string" && ["received", "praying", "closed"].includes(body.status)) {
      await sql`UPDATE member_prayer_requests SET status = ${body.status} WHERE id = ${body.id}`;
      return NextResponse.json({ message: "Prayer request status updated." });
    }
    if (body.kind === "testimony" && typeof body.id === "string" && ["approved", "rejected"].includes(body.status)) {
      await sql`UPDATE member_testimonies SET review_status = ${body.status}, is_public = false WHERE id = ${body.id}`;
      return NextResponse.json({ message: "Testimony review updated. It remains private." });
    }
    return NextResponse.json({ error: "Invalid review update." }, { status: 400 });
  } catch (error) {
    console.error("Pastoral member care update failed", error);
    return NextResponse.json({ error: "Unable to update this submission." }, { status: 500 });
  }
}

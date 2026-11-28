import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!["pastor", "super_admin"].includes(session.role)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT
        (SELECT COUNT(*)::int FROM members) AS members_total,
        (SELECT COUNT(*)::int FROM members WHERE membership_status = 'member') AS active_members,
        (SELECT COUNT(*)::int FROM members WHERE membership_status IN ('visitor','new_member')) AS visitors,
        (SELECT COUNT(*)::int FROM ministries WHERE is_active = true) AS active_ministries,
        (SELECT COUNT(*)::int FROM ministry_members) AS ministry_assignments,
        (SELECT COUNT(*)::int FROM church_events) AS events_total,
        (SELECT COUNT(*)::int FROM church_events WHERE is_published = true) AS published_events,
        (SELECT COUNT(*)::int FROM announcements) AS announcements_total,
        (SELECT COUNT(*)::int FROM announcements WHERE is_published = true) AS published_announcements,
        (SELECT COUNT(*)::int FROM sermons) AS sermons_total,
        (SELECT COUNT(*)::int FROM sermons WHERE is_published = true) AS published_sermons,
        (SELECT COUNT(*)::int FROM service_schedules WHERE is_active = true) AS active_services,
        (SELECT COUNT(*)::int FROM giving_records) AS giving_entries,
        (SELECT COALESCE(SUM(amount),0)::numeric(14,2) FROM giving_records WHERE received_at >= date_trunc('month', now())) AS giving_this_month,
        (SELECT COALESCE(SUM(amount),0)::numeric(14,2) FROM giving_records WHERE received_at >= date_trunc('year', now())) AS giving_this_year,
        (SELECT COUNT(*)::int FROM church_gallery_photos) AS gallery_photos,
        (SELECT COUNT(*)::int FROM program_banners) AS programme_banners
    `;
    const submissions = await sql`SELECT id, title, report_type, status, created_at FROM pastor_audit_submissions WHERE submitted_by = ${session.sub} ORDER BY created_at DESC LIMIT 8`;
    return NextResponse.json({ metrics: rows[0], submissions });
  } catch (error) {
    console.error("Pastor overview failed", error);
    return NextResponse.json({ error: "Unable to load church performance records." }, { status: 500 });
  }
}

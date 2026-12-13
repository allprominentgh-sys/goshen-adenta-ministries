import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

async function database() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS administrator_reports (
    id BIGSERIAL PRIMARY KEY,
    submitted_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    title VARCHAR(180) NOT NULL,
    report_type VARCHAR(40) NOT NULL DEFAULT 'general',
    period_start DATE,
    period_end DATE,
    summary TEXT NOT NULL,
    findings TEXT,
    recommendations TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','reviewed','actioned')),
    received_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    received_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`ALTER TABLE administrator_reports ADD COLUMN IF NOT EXISTS pastor_response TEXT`;
  await sql`ALTER TABLE administrator_reports ADD COLUMN IF NOT EXISTS responded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL`;
  await sql`ALTER TABLE administrator_reports ADD COLUMN IF NOT EXISTS responded_at TIMESTAMPTZ`;
  return sql;
}

export async function POST(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session || session.role !== "administrator") return NextResponse.json({ error: "Only Church Administrators can submit operational reports." }, { status: 403 });
  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const reportType = String(body.report_type || "general").trim();
    const summary = String(body.summary || "").trim();
    const findings = String(body.findings || "").trim();
    const recommendations = String(body.recommendations || "").trim();
    const periodStart = body.period_start ? String(body.period_start) : "";
    const periodEnd = body.period_end ? String(body.period_end) : "";
    const validDate = (value: string) => /^\\d{4}-\\d{2}-\\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
    const allowed = ["general","finance","membership","ministries","events","operations","governance","communications"];
    if (!title || title.length > 180 || !summary || summary.length > 12000 || findings.length > 12000 || recommendations.length > 12000 || !allowed.includes(reportType) || (periodStart && !validDate(periodStart)) || (periodEnd && !validDate(periodEnd)) || (periodStart && periodEnd && periodStart > periodEnd)) return NextResponse.json({ error: "Enter a title and summary, and check the report category and field lengths." }, { status: 400 });
    const sql = await database();
    const rows = await sql`INSERT INTO administrator_reports (submitted_by,title,report_type,period_start,period_end,summary,findings,recommendations) VALUES (${session.sub},${title},${reportType},${periodStart || null},${periodEnd || null},${summary},${findings || null},${recommendations || null}) RETURNING id`;
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("Administrator report submission failed:", error);
    return NextResponse.json({ error: "Unable to submit administrator report." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session || !["pastor","super_admin","administrator"].includes(session.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
  try {
    const sql = await database();
    const reports = session.role === "administrator"
      ? await sql`SELECT r.id,r.title,r.report_type,r.period_start,r.period_end,r.summary,r.findings,r.recommendations,r.status,r.created_at,r.pastor_response,r.responded_at FROM administrator_reports r WHERE r.submitted_by=${session.sub} ORDER BY r.created_at DESC LIMIT 100`
      : await sql`SELECT r.id,r.title,r.report_type,r.period_start,r.period_end,r.summary,r.findings,r.recommendations,r.status,r.created_at,r.pastor_response,r.responded_at,u.full_name AS submitted_by_name,u.email AS submitted_by_email FROM administrator_reports r LEFT JOIN admin_users u ON u.id=r.submitted_by ORDER BY r.created_at DESC LIMIT 100`;
    return NextResponse.json({ reports }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Administrator reports inbox failed:", error);
    return NextResponse.json({ error: "Unable to load administrator reports." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session || !["pastor","super_admin"].includes(session.role)) return NextResponse.json({ error: "Pastor or Super Admin access required." }, { status: 403 });
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "Invalid report." }, { status: 400 });
    const sql = await database();
    if (Object.prototype.hasOwnProperty.call(body, "pastor_response")) {
      if (session.role !== "pastor") return NextResponse.json({ error: "Only the Head Pastor can respond to administrator reports." }, { status: 403 });
      const response = String(body.pastor_response || "").trim();
      if (!response || response.length > 12000) return NextResponse.json({ error: "Enter a response of up to 12,000 characters." }, { status: 400 });
      const rows = await sql`UPDATE administrator_reports SET pastor_response=${response},responded_by=${session.sub},responded_at=NOW() WHERE id=${id} RETURNING id`;
      if (!rows.length) return NextResponse.json({ error: "Report not found." }, { status: 404 });
      return NextResponse.json({ ok: true });
    }
    const status = String(body.status || "");
    if (!["reviewed","actioned"].includes(status)) return NextResponse.json({ error: "Invalid report update." }, { status: 400 });
    const rows = await sql`UPDATE administrator_reports SET status=${status},received_by=${session.sub},received_at=NOW() WHERE id=${id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Report not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Administrator report review failed:", error);
    return NextResponse.json({ error: "Unable to update report status." }, { status: 500 });
  }
}

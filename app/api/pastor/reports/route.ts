import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  if (!session) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (session.role !== "pastor") return NextResponse.json({ error: "Only the Head Pastor can submit audit reports." }, { status: 403 });
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const reportType = String(body.report_type || "general").trim();
    const findings = String(body.findings || "").trim();
    const recommendations = String(body.recommendations || "").trim();
    if (!title || title.length > 180 || !findings || findings.length > 12000 || recommendations.length > 12000) {
      return NextResponse.json({ error: "Enter a title and findings. Each text field must be within 12,000 characters." }, { status: 400 });
    }
    const allowed = ["general", "finance", "membership", "ministries", "events", "media", "operations"];
    if (!allowed.includes(reportType)) return NextResponse.json({ error: "Invalid report type." }, { status: 400 });
    const sql = getDb();
    const result = await sql`INSERT INTO pastor_audit_submissions (submitted_by, title, report_type, period_start, period_end, findings, recommendations) VALUES (${session.sub}, ${title}, ${reportType}, ${body.period_start || null}, ${body.period_end || null}, ${findings}, ${recommendations || null}) RETURNING id`;
    return NextResponse.json({ ok: true, id: result[0].id });
  } catch (error) {
    console.error("Pastor report submission failed", error);
    return NextResponse.json({ error: "Unable to submit this report." }, { status: 500 });
  }
}

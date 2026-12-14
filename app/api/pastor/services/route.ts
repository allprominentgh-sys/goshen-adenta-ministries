import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
async function authorised(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  return !!session && ["pastor","super_admin"].includes(session.role);
}
function validTime(value: unknown) { return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }
export async function GET(req: NextRequest) {
  if (!await authorised(req)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  try {
    const sql = getDb();
    const services = await sql`SELECT id,title,day_of_week,start_time::text,end_time::text,venue,description,is_active FROM service_schedules ORDER BY day_of_week,start_time,title`;
    return NextResponse.json({ services }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Pastor service schedule GET:", error);
    return NextResponse.json({ error: "Unable to load church service schedules." }, { status: 500 });
  }
}
export async function POST(req: NextRequest) {
  if (!await authorised(req)) return NextResponse.json({ error: "Only the Pastor or Super Admin can manage service schedules." }, { status: 403 });
  try {
    const b = await req.json();
    const title = String(b.title || "").trim();
    const day = Number(b.day_of_week);
    const start = String(b.start_time || "");
    const end = b.end_time ? String(b.end_time) : null;
    if (title.length < 3 || title.length > 180 || !Number.isInteger(day) || day < 0 || day > 6 || !validTime(start) || (end && !validTime(end))) {
      return NextResponse.json({ error: "Enter a service name, valid day and valid start/end times." }, { status: 400 });
    }
    if (end && end <= start) return NextResponse.json({ error: "The end time must be later than the start time." }, { status: 400 });
    const sql = getDb();
    const rows = await sql`INSERT INTO service_schedules(title,day_of_week,start_time,end_time,venue,description,is_active) VALUES(${title},${day},${start},${end},${String(b.venue || "").trim() || null},${String(b.description || "").trim() || null},${b.is_active !== false}) RETURNING id`;
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("Pastor service schedule POST:", error);
    return NextResponse.json({ error: "Unable to save this service." }, { status: 500 });
  }
}
export async function PATCH(req: NextRequest) {
  if (!await authorised(req)) return NextResponse.json({ error: "Only the Pastor or Super Admin can manage service schedules." }, { status: 403 });
  try {
    const b = await req.json();
    const id = String(b.id || "");
    if (!id) return NextResponse.json({ error: "A valid service ID is required." }, { status: 400 });
    const sql = getDb();
    if (typeof b.is_active === "boolean" && !b.title) {
      await sql`UPDATE service_schedules SET is_active=${b.is_active} WHERE id=${id}`;
      return NextResponse.json({ ok: true });
    }
    const title = String(b.title || "").trim();
    const day = Number(b.day_of_week);
    const start = String(b.start_time || "");
    const end = b.end_time ? String(b.end_time) : null;
    if (title.length < 3 || title.length > 180 || !Number.isInteger(day) || day < 0 || day > 6 || !validTime(start) || (end && !validTime(end))) {
      return NextResponse.json({ error: "Enter a service name, valid day and valid start/end times." }, { status: 400 });
    }
    if (end && end <= start) return NextResponse.json({ error: "The end time must be later than the start time." }, { status: 400 });
    await sql`UPDATE service_schedules SET title=${title},day_of_week=${day},start_time=${start},end_time=${end},venue=${String(b.venue || "").trim() || null},description=${String(b.description || "").trim() || null},is_active=${b.is_active !== false} WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Pastor service schedule PATCH:", error);
    return NextResponse.json({ error: "Unable to update this service." }, { status: 500 });
  }
}
export async function DELETE(req: NextRequest) {
  if (!await authorised(req)) return NextResponse.json({ error: "Only the Pastor or Super Admin can manage service schedules." }, { status: 403 });
  try {
    const b = await req.json();
    const id = String(b.id || "");
    if (!id) return NextResponse.json({ error: "A valid service ID is required." }, { status: 400 });
    const sql = getDb();
    await sql`DELETE FROM service_schedules WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Pastor service schedule DELETE:", error);
    return NextResponse.json({ error: "Unable to remove this service." }, { status: 500 });
  }
}

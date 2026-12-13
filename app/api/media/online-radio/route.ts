import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

async function sessionFor(req: NextRequest, write = false) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session) return null;
  if (write ? session.role !== "media" : !["media", "super_admin"].includes(session.role)) return null;
  return session;
}

async function ensureTables() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS media_radio_settings (
    id INTEGER PRIMARY KEY,
    station_name TEXT NOT NULL DEFAULT 'Goshen Online Radio',
    stream_url TEXT,
    tagline TEXT,
    is_on_air BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS media_radio_programmes (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    host TEXT,
    day_of_week TEXT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  return sql;
}

function httpsUrl(value: unknown) {
  const text = String(value || "").trim();
  if (!text) return null;
  try { const url = new URL(text); return url.protocol === "https:" ? url.toString() : null; }
  catch { return null; }
}

const validDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const validTime = (value: unknown) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export async function GET(req: NextRequest) {
  if (!await sessionFor(req)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  try {
    const sql = await ensureTables();
    const [settingsRows, programmes] = await Promise.all([
      sql`SELECT station_name,stream_url,tagline,is_on_air,updated_at FROM media_radio_settings WHERE id=1`,
      sql`SELECT id,title,host,day_of_week,to_char(start_time,'HH24:MI') AS start_time,to_char(end_time,'HH24:MI') AS end_time,description,is_active FROM media_radio_programmes ORDER BY CASE day_of_week WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3 WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 WHEN 'Sunday' THEN 7 END,start_time`
    ]);
    return NextResponse.json({ settings: settingsRows[0] || null, programmes });
  } catch (error) {
    console.error("Online radio GET:", error);
    return NextResponse.json({ error: "Unable to load online radio." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!await sessionFor(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage online radio." }, { status: 403 });
  try {
    const body = await req.json();
    const sql = await ensureTables();
    if (body.type === "settings") {
      const station = String(body.station_name || "").trim();
      const stream = httpsUrl(body.stream_url);
      if (!station || station.length > 140 || (body.stream_url && !stream)) return NextResponse.json({ error: "Enter a station name and a valid HTTPS stream URL." }, { status: 400 });
      const rows = await sql`INSERT INTO media_radio_settings (id,station_name,stream_url,tagline,is_on_air,updated_at) VALUES (1,${station},${stream},${String(body.tagline || "").trim() || null},${Boolean(body.is_on_air)},NOW()) ON CONFLICT (id) DO UPDATE SET station_name=EXCLUDED.station_name,stream_url=EXCLUDED.stream_url,tagline=EXCLUDED.tagline,is_on_air=EXCLUDED.is_on_air,updated_at=CASE WHEN media_radio_settings.is_on_air IS DISTINCT FROM EXCLUDED.is_on_air THEN NOW() ELSE media_radio_settings.updated_at END RETURNING station_name,stream_url,tagline,is_on_air`;
      return NextResponse.json({ ok: true, settings: rows[0] });
    }
    if (body.type === "programme") {
      const title = String(body.title || "").trim();
      if (!title || title.length > 160 || !validDays.includes(body.day_of_week) || !validTime(body.start_time) || !validTime(body.end_time) || body.end_time <= body.start_time) return NextResponse.json({ error: "Enter a title, valid day and valid start/end times. End time must be later than start time." }, { status: 400 });
      const rows = await sql`INSERT INTO media_radio_programmes (title,host,day_of_week,start_time,end_time,description,is_active) VALUES (${title},${String(body.host || "").trim() || null},${body.day_of_week},${body.start_time},${body.end_time},${String(body.description || "").trim() || null},${Boolean(body.is_active)}) RETURNING id`;
      return NextResponse.json({ ok: true, id: rows[0]?.id });
    }
    return NextResponse.json({ error: "Unknown radio operation." }, { status: 400 });
  } catch (error) {
    console.error("Online radio POST:", error);
    return NextResponse.json({ error: "Unable to save online radio details." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!await sessionFor(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage online radio." }, { status: 403 });
  try {
    const body = await req.json();
    const id = Number(body.id);
    const title = String(body.title || "").trim();
    if (!Number.isSafeInteger(id) || id < 1 || !title || title.length > 160 || !validDays.includes(body.day_of_week) || !validTime(body.start_time) || !validTime(body.end_time) || body.end_time <= body.start_time) return NextResponse.json({ error: "Check the programme details and times." }, { status: 400 });
    const sql = await ensureTables();
    await sql`UPDATE media_radio_programmes SET title=${title},host=${String(body.host || "").trim() || null},day_of_week=${body.day_of_week},start_time=${body.start_time},end_time=${body.end_time},description=${String(body.description || "").trim() || null},is_active=${Boolean(body.is_active)},updated_at=NOW() WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Online radio PATCH:", error);
    return NextResponse.json({ error: "Unable to update programme." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!await sessionFor(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage online radio." }, { status: 403 });
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "A valid programme ID is required." }, { status: 400 });
    const sql = await ensureTables();
    await sql`DELETE FROM media_radio_programmes WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Online radio DELETE:", error);
    return NextResponse.json({ error: "Unable to delete programme." }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

async function authorised(req: NextRequest, write = false) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session) return false;
  return write ? session.role === "media" : ["media", "super_admin"].includes(session.role);
}

async function database() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS media_video_projects (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Other',
    description TEXT,
    production_date DATE,
    status TEXT NOT NULL DEFAULT 'Planning',
    video_url TEXT,
    thumbnail_url TEXT,
    publish_url TEXT,
    created_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  return sql;
}

function safeUrl(value: unknown) {
  const text = String(value || "").trim();
  if (!text) return null;
  try { const url = new URL(text); return url.protocol === "https:" ? url.toString() : null; }
  catch { return null; }
}
const allowedStatuses = ["Planning", "Recording", "Editing", "Review", "Completed", "Published"];
const allowedCategories = ["Church Service", "Sermon", "Testimony", "Event", "Documentary", "Music Video", "Announcement", "Other"];

export async function GET(req: NextRequest) {
  if (!await authorised(req)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  try {
    const sql = await database();
    const projects = await sql`SELECT id,title,category,description,production_date,status,video_url,thumbnail_url,publish_url,created_at,updated_at FROM media_video_projects ORDER BY production_date DESC NULLS LAST,created_at DESC`;
    return NextResponse.json({ projects }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Video production GET:", error);
    return NextResponse.json({ error: "Unable to load video projects." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!await authorised(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage video projects." }, { status: 403 });
  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const category = String(body.category || "Other");
    const status = String(body.status || "Planning");
    const video = safeUrl(body.video_url), thumbnail = safeUrl(body.thumbnail_url), publish = safeUrl(body.publish_url);
    if (!title || title.length > 180 || !allowedCategories.includes(category) || !allowedStatuses.includes(status)) return NextResponse.json({ error: "Check the project title, category and status." }, { status: 400 });
    if ((body.video_url && !video) || (body.thumbnail_url && !thumbnail) || (body.publish_url && !publish)) return NextResponse.json({ error: "All supplied file and publishing links must use HTTPS." }, { status: 400 });
    const sql = await database();
    const rows = await sql`INSERT INTO media_video_projects (title,category,description,production_date,status,video_url,thumbnail_url,publish_url,created_by) VALUES (${title},${category},${String(body.description || "").trim() || null},${body.production_date || null},${status},${video},${thumbnail},${publish},${(await readAdminSession(req.cookies.get("goshen_admin_session")?.value))?.sub || null}) RETURNING id`;
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("Video production POST:", error);
    return NextResponse.json({ error: "Unable to save video project." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!await authorised(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage video projects." }, { status: 403 });
  try {
    const body = await req.json();
    const id = Number(body.id), title = String(body.title || "").trim();
    const category = String(body.category || "Other"), status = String(body.status || "Planning");
    const video = safeUrl(body.video_url), thumbnail = safeUrl(body.thumbnail_url), publish = safeUrl(body.publish_url);
    if (!Number.isSafeInteger(id) || id < 1 || !title || title.length > 180 || !allowedCategories.includes(category) || !allowedStatuses.includes(status)) return NextResponse.json({ error: "Check the project details." }, { status: 400 });
    if ((body.video_url && !video) || (body.thumbnail_url && !thumbnail) || (body.publish_url && !publish)) return NextResponse.json({ error: "All supplied file and publishing links must use HTTPS." }, { status: 400 });
    const sql = await database();
    await sql`UPDATE media_video_projects SET title=${title},category=${category},description=${String(body.description || "").trim() || null},production_date=${body.production_date || null},status=${status},video_url=${video},thumbnail_url=${thumbnail},publish_url=${publish},updated_at=NOW() WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Video production PATCH:", error);
    return NextResponse.json({ error: "Unable to update video project." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!await authorised(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage video projects." }, { status: 403 });
  try {
    const body = await req.json(), id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "A valid project ID is required." }, { status: 400 });
    const sql = await database();
    await sql`DELETE FROM media_video_projects WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Video production DELETE:", error);
    return NextResponse.json({ error: "Unable to delete video project." }, { status: 500 });
  }
}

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
  await sql`CREATE TABLE IF NOT EXISTS media_audio_projects (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Other',
    artist TEXT,
    description TEXT,
    recorded_at DATE,
    status TEXT NOT NULL DEFAULT 'Planning',
    audio_url TEXT,
    cover_url TEXT,
    published_url TEXT,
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
const categories = ["Worship","Sermon","Choir","Live Recording","Podcast Intro","Radio Jingle","Testimony","Announcement","Other"];
const statuses = ["Planning","Recording","Editing","Mixing","Mastering","Review","Completed","Published"];

export async function GET(req: NextRequest) {
  if (!await authorised(req)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  try {
    const sql = await database();
    const tracks = await sql`SELECT id,title,category,artist,description,recorded_at,status,audio_url,cover_url,published_url,created_at,updated_at FROM media_audio_projects ORDER BY recorded_at DESC NULLS LAST,created_at DESC`;
    return NextResponse.json({ tracks }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Audio production GET:", error);
    return NextResponse.json({ error: "Unable to load audio projects." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!await authorised(req,true)) return NextResponse.json({ error: "Only Media Department staff can manage audio projects." }, { status: 403 });
  try {
    const body = await req.json();
    const title = String(body.title || "").trim(), category = String(body.category || "Other"), status = String(body.status || "Planning");
    const audio = safeUrl(body.audio_url), cover = safeUrl(body.cover_url), published = safeUrl(body.published_url);
    if (!title || title.length > 180 || !categories.includes(category) || !statuses.includes(status)) return NextResponse.json({ error: "Check the project title, category and status." }, { status: 400 });
    if ((body.audio_url && !audio) || (body.cover_url && !cover) || (body.published_url && !published)) return NextResponse.json({ error: "All supplied audio and image links must use HTTPS." }, { status: 400 });
    const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
    const sql = await database();
    const rows = await sql`INSERT INTO media_audio_projects (title,category,artist,description,recorded_at,status,audio_url,cover_url,published_url,created_by) VALUES (${title},${category},${String(body.artist||"").trim()||null},${String(body.description||"").trim()||null},${body.recorded_at||null},${status},${audio},${cover},${published},${session?.sub||null}) RETURNING id`;
    return NextResponse.json({ ok:true,id:rows[0]?.id });
  } catch (error) {
    console.error("Audio production POST:", error);
    return NextResponse.json({ error: "Unable to save audio project." }, { status:500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!await authorised(req,true)) return NextResponse.json({ error: "Only Media Department staff can manage audio projects." }, { status:403 });
  try {
    const body = await req.json(), id = Number(body.id);
    const title = String(body.title||"").trim(), category = String(body.category||"Other"), status = String(body.status||"Planning");
    const audio = safeUrl(body.audio_url), cover = safeUrl(body.cover_url), published = safeUrl(body.published_url);
    if (!Number.isSafeInteger(id)||id<1||!title||title.length>180||!categories.includes(category)||!statuses.includes(status)) return NextResponse.json({error:"Check the project details."},{status:400});
    if ((body.audio_url&&!audio)||(body.cover_url&&!cover)||(body.published_url&&!published)) return NextResponse.json({error:"All supplied audio and image links must use HTTPS."},{status:400});
    const sql = await database();
    await sql`UPDATE media_audio_projects SET title=${title},category=${category},artist=${String(body.artist||"").trim()||null},description=${String(body.description||"").trim()||null},recorded_at=${body.recorded_at||null},status=${status},audio_url=${audio},cover_url=${cover},published_url=${published},updated_at=NOW() WHERE id=${id}`;
    return NextResponse.json({ok:true});
  } catch(error) {
    console.error("Audio production PATCH:",error);
    return NextResponse.json({error:"Unable to update audio project."},{status:500});
  }
}

export async function DELETE(req: NextRequest) {
  if (!await authorised(req,true)) return NextResponse.json({error:"Only Media Department staff can manage audio projects."},{status:403});
  try {
    const body=await req.json(),id=Number(body.id);
    if(!Number.isSafeInteger(id)||id<1) return NextResponse.json({error:"A valid project ID is required."},{status:400});
    const sql=await database();
    await sql`DELETE FROM media_audio_projects WHERE id=${id}`;
    return NextResponse.json({ok:true});
  } catch(error) {
    console.error("Audio production DELETE:",error);
    return NextResponse.json({error:"Unable to delete audio project."},{status:500});
  }
}

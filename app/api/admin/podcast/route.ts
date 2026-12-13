import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * Legacy podcast endpoint retained for older integrations.
 * Podcast publishing and editing belong to the Media Department.
 * Super Admin may read records for oversight, but cannot change them.
 */
async function sessionFor(req: NextRequest, write = false) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session) return null;
  if (write ? session.role !== "media" : !["media", "super_admin"].includes(session.role)) return null;
  return session;
}

function cleanUrl(value: unknown) {
  const text = String(value || "").trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  if (!await sessionFor(req)) {
    return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  }
  try {
    const sql = getDb();
    const episodes = await sql`SELECT id,title,speaker,description,audio_url,external_url,cover_image_url,episode_date,is_published,created_at FROM podcast_episodes ORDER BY episode_date DESC NULLS LAST,created_at DESC`;
    return NextResponse.json({ episodes }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Legacy podcast GET:", error);
    return NextResponse.json({ error: "Could not load podcast episodes." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await sessionFor(req, true);
  if (!session) return NextResponse.json({ error: "Only Media Department staff can publish podcast episodes." }, { status: 403 });
  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const audio = cleanUrl(body.audio_url);
    const external = cleanUrl(body.external_url);
    const cover = cleanUrl(body.cover_image_url);
    if (!title || title.length > 180) return NextResponse.json({ error: "Episode title is required (maximum 180 characters)." }, { status: 400 });
    if (!audio && !external) return NextResponse.json({ error: "Add an HTTPS audio URL or external Spotify/YouTube episode link." }, { status: 400 });
    if ((body.audio_url && !audio) || (body.external_url && !external) || (body.cover_image_url && !cover)) return NextResponse.json({ error: "All links must be valid HTTPS URLs." }, { status: 400 });
    const sql = getDb();
    const rows = await sql`INSERT INTO podcast_episodes(title,speaker,description,audio_url,external_url,cover_image_url,episode_date,is_published,created_by) VALUES(${title},${String(body.speaker || "").trim() || null},${String(body.description || "").trim() || null},${audio},${external},${cover},${body.episode_date || null},${Boolean(body.is_published)},${session.sub}) RETURNING id`;
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("Legacy podcast POST:", error);
    return NextResponse.json({ error: "Could not save podcast episode." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!await sessionFor(req, true)) return NextResponse.json({ error: "Only Media Department staff can edit podcast episodes." }, { status: 403 });
  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    const title = String(body.title || "").trim();
    const audio = cleanUrl(body.audio_url);
    const external = cleanUrl(body.external_url);
    const cover = cleanUrl(body.cover_image_url);
    if (!id || !title || title.length > 180 || (!audio && !external) || (body.audio_url && !audio) || (body.external_url && !external) || (body.cover_image_url && !cover)) {
      return NextResponse.json({ error: "Check the title and HTTPS audio/episode links." }, { status: 400 });
    }
    const sql = getDb();
    await sql`UPDATE podcast_episodes SET title=${title},speaker=${String(body.speaker || "").trim() || null},description=${String(body.description || "").trim() || null},audio_url=${audio},external_url=${external},cover_image_url=${cover},episode_date=${body.episode_date || null},is_published=${Boolean(body.is_published)},updated_at=NOW() WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Legacy podcast PATCH:", error);
    return NextResponse.json({ error: "Could not update episode." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!await sessionFor(req, true)) return NextResponse.json({ error: "Only Media Department staff can delete podcast episodes." }, { status: 403 });
  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) return NextResponse.json({ error: "Episode ID is required." }, { status: 400 });
    const sql = getDb();
    await sql`DELETE FROM podcast_episodes WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Legacy podcast DELETE:", error);
    return NextResponse.json({ error: "Could not delete episode." }, { status: 500 });
  }
}

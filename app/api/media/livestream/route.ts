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

export async function GET(req: NextRequest) {
  if (!await sessionFor(req)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  try {
    const sql = getDb();
    const rows = await sql`SELECT youtube_channel_url,youtube_channel_id,live_video_id,is_live,updated_at FROM livestream_settings WHERE id=1`;
    return NextResponse.json({ settings: rows[0] || { youtube_channel_url: "", youtube_channel_id: "", live_video_id: "", is_live: false } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Media livestream GET:", error);
    return NextResponse.json({ error: "Could not load livestream settings." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!await sessionFor(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage livestream settings." }, { status: 403 });
  try {
    const body = await req.json();
    const channelUrl = String(body.youtube_channel_url || "").trim();
    const channelId = String(body.youtube_channel_id || "").trim();
    const videoId = String(body.live_video_id || "").trim();
    if (channelUrl && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(channelUrl)) {
      return NextResponse.json({ error: "Enter a valid YouTube HTTPS channel URL." }, { status: 400 });
    }
    if (channelUrl.length > 500 || channelId.length > 120 || videoId.length > 500) {
      return NextResponse.json({ error: "Livestream details are too long." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`INSERT INTO livestream_settings (id,youtube_channel_url,youtube_channel_id,live_video_id,is_live,updated_at) VALUES (1,${channelUrl || null},${channelId || null},${videoId || null},${Boolean(body.is_live)},NOW()) ON CONFLICT (id) DO UPDATE SET youtube_channel_url=EXCLUDED.youtube_channel_url,youtube_channel_id=EXCLUDED.youtube_channel_id,live_video_id=EXCLUDED.live_video_id,is_live=EXCLUDED.is_live,updated_at=NOW() RETURNING youtube_channel_url,youtube_channel_id,live_video_id,is_live,updated_at`;
    return NextResponse.json({ ok: true, settings: rows[0] });
  } catch (error) {
    console.error("Media livestream POST:", error);
    return NextResponse.json({ error: "Could not update livestream settings." }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";

export const runtime = "nodejs";

async function memberFor(req: NextRequest) {
  return readMemberSession(req.cookies.get("goshen_member_session")?.value);
}

async function ensureTable() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS member_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    source_key TEXT NOT NULL,
    notification_type VARCHAR(30) NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link TEXT NOT NULL DEFAULT '/member',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at TIMESTAMPTZ,
    UNIQUE(member_id, source_key)
  )`;
  await sql`CREATE INDEX IF NOT EXISTS member_notifications_member_idx ON member_notifications(member_id, created_at DESC)`;
  await sql`CREATE TABLE IF NOT EXISTS media_radio_settings (id INTEGER PRIMARY KEY, station_name TEXT NOT NULL DEFAULT 'Goshen Online Radio', stream_url TEXT, tagline TEXT, is_on_air BOOLEAN NOT NULL DEFAULT FALSE, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
  return sql;
}

export async function GET(req: NextRequest) {
  const member = await memberFor(req);
  if (!member) return NextResponse.json({ error: "Member sign-in required." }, { status: 401 });
  try {
    const sql = await ensureTable();
    // Create one in-app alert per member and newly published programme/event.
    await sql`INSERT INTO member_notifications (member_id,source_key,notification_type,title,message,link)
      SELECT ${member.sub}, 'event:' || e.id::text, 'programme', 'New church programme',
        'A new programme has been posted: ' || e.title, '/member'
      FROM church_events e
      WHERE e.is_published=TRUE AND e.starts_at>=NOW()
        AND e.created_at >= COALESCE((SELECT created_at FROM members WHERE id=${member.sub}), NOW())
      ON CONFLICT (member_id,source_key) DO NOTHING`;
    // Notify about published podcast episodes added since this member joined.
    await sql`INSERT INTO member_notifications (member_id,source_key,notification_type,title,message,link)
      SELECT ${member.sub}, 'podcast:' || p.id::text, 'podcast', 'New podcast episode',
        'A new episode is available: ' || p.title, '/member'
      FROM podcast_episodes p
      WHERE p.is_published=TRUE
        AND p.created_at >= COALESCE((SELECT created_at FROM members WHERE id=${member.sub}), NOW())
      ON CONFLICT (member_id,source_key) DO NOTHING`;
    // The radio settings timestamp changes when Media switches the station on air.
    await sql`INSERT INTO member_notifications (member_id,source_key,notification_type,title,message,link)
      SELECT ${member.sub}, 'radio-on-air:' || r.updated_at::text, 'radio', 'Goshen Online Radio is live',
        COALESCE(r.station_name,'Goshen Online Radio') || ' is now on air. Join the live session.', '/radio'
      FROM media_radio_settings r
      WHERE r.id=1 AND r.is_on_air=TRUE
        AND r.updated_at >= COALESCE((SELECT created_at FROM members WHERE id=${member.sub}), NOW())
      ON CONFLICT (member_id,source_key) DO NOTHING`;
    const [notifications, counts] = await Promise.all([
      sql`SELECT id,notification_type,title,message,link,created_at,read_at FROM member_notifications WHERE member_id=${member.sub} ORDER BY created_at DESC LIMIT 40`,
      sql`SELECT COUNT(*)::int AS unread FROM member_notifications WHERE member_id=${member.sub} AND read_at IS NULL`
    ]);
    return NextResponse.json({ notifications, unread: counts[0]?.unread || 0 }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Member notifications:", error);
    return NextResponse.json({ error: "Unable to load notifications." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const member = await memberFor(req);
  if (!member) return NextResponse.json({ error: "Member sign-in required." }, { status: 401 });
  try {
    const body = await req.json();
    const sql = await ensureTable();
    if (body.all === true) {
      await sql`UPDATE member_notifications SET read_at=NOW() WHERE member_id=${member.sub} AND read_at IS NULL`;
    } else {
      const id = String(body.id || "").trim();
      if (!id) return NextResponse.json({ error: "Notification ID is required." }, { status: 400 });
      await sql`UPDATE member_notifications SET read_at=NOW() WHERE id=${id} AND member_id=${member.sub} AND read_at IS NULL`;
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Mark member notification read:", error);
    return NextResponse.json({ error: "Unable to update notification." }, { status: 500 });
  }
}

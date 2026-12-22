import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const session = await readMemberSession(req.cookies.get("goshen_member_session")?.value);
  if (!session) return NextResponse.json({ error: "Member authentication required." }, { status: 401 });
  try {
    const sql = getDb();
    const [announcements, events, episodes] = await Promise.all([
      sql`SELECT id,title,body,publish_at FROM announcements WHERE is_published=TRUE AND (publish_at IS NULL OR publish_at<=NOW()) AND (expires_at IS NULL OR expires_at>NOW()) ORDER BY publish_at DESC NULLS LAST,created_at DESC LIMIT 6`,
      sql`SELECT id,title,description,starts_at,ends_at,venue,image_url FROM church_events WHERE is_published=TRUE AND starts_at>=NOW() ORDER BY starts_at ASC LIMIT 5`,
      sql`SELECT id,title,speaker,description,audio_url,external_url,cover_image_url,episode_date FROM podcast_episodes WHERE is_published=TRUE ORDER BY episode_date DESC NULLS LAST,created_at DESC LIMIT 5`
    ]);
    return NextResponse.json({ member: { name: session.name }, announcements, events, episodes }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Member portal overview:", error);
    return NextResponse.json({ error: "Unable to load member portal." }, { status: 500 });
  }
}

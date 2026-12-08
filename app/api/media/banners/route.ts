import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
const allowed = ["super_admin", "administrator", "media"];

async function authorised(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  return session && allowed.includes(session.role) ? session : null;
}
const validDate = (value: string) => !Number.isNaN(Date.parse(value));

export async function GET(req: NextRequest) {
  const session = await authorised(req);
  if (!session) return NextResponse.json({ error: "Media access required." }, { status: 403 });
  try {
    const db = getDb();
    const rows = await db`SELECT id,title,description,starts_at,ends_at,venue,image_url,is_published,created_at FROM church_events WHERE image_url IS NOT NULL ORDER BY starts_at DESC LIMIT 50`;
    return NextResponse.json({ banners: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Could not load event banners." }, { status: 500 }); }
}

export async function POST(req: NextRequest) {
  const session = await authorised(req);
  if (!session) return NextResponse.json({ error: "Media access required." }, { status: 403 });
  try {
    const b = await req.json();
    const title = String(b.title || "").trim();
    const image = String(b.image_url || "").trim();
    const description = String(b.description || "").trim();
    const venue = String(b.venue || "").trim();
    const startsAt = String(b.starts_at || "");
    const endsAt = String(b.ends_at || "");
    if (title.length < 3 || title.length > 200) return NextResponse.json({ error: "Enter an event title (3–200 characters)." }, { status: 400 });
    try { const u = new URL(image); if (u.protocol !== "https:") throw new Error(); } catch { return NextResponse.json({ error: "Use a valid HTTPS banner image URL." }, { status: 400 }); }
    if (!validDate(startsAt) || (endsAt && (!validDate(endsAt) || Date.parse(endsAt) <= Date.parse(startsAt)))) return NextResponse.json({ error: "Check the event start and end dates." }, { status: 400 });
    if (description.length > 3000 || venue.length > 200) return NextResponse.json({ error: "Event details are too long." }, { status: 400 });
    const db = getDb();
    const rows = await db`INSERT INTO church_events(title,description,event_type,starts_at,ends_at,venue,image_url,is_published,created_by) VALUES(${title},${description || null},'media_banner',${startsAt}::timestamptz,${endsAt || null}::timestamptz,${venue || null},${image},${Boolean(b.is_published)},${session.sub}) RETURNING id,title,starts_at,image_url,is_published`;
    return NextResponse.json({ ok: true, banner: rows[0] }, { status: 201 });
  } catch { return NextResponse.json({ error: "Could not publish event banner." }, { status: 500 }); }
}

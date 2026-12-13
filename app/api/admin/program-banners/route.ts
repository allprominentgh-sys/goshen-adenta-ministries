import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

async function authorised(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  return !!session && ["media", "super_admin"].includes(session.role);
}

export async function POST(req: NextRequest) {
  if (!await authorised(req)) {
    return NextResponse.json({ error: "Media Department or Super Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const image = String(body.image_url || "").trim();
    const subtitle = String(body.subtitle || "").trim();
    const buttonLabel = String(body.button_label || "").trim();
    const buttonUrl = String(body.button_url || "").trim();

    let imageUrl: URL;
    try { imageUrl = new URL(image); } catch {
      return NextResponse.json({ error: "Enter a valid HTTPS banner image URL." }, { status: 400 });
    }
    if (title.length < 3 || title.length > 180 || imageUrl.protocol !== "https:") {
      return NextResponse.json({ error: "Enter a title and a valid HTTPS banner image URL." }, { status: 400 });
    }

    let targetUrl: URL | null = null;
    if (buttonUrl) {
      try { targetUrl = new URL(buttonUrl); } catch {
        return NextResponse.json({ error: "Button link must use HTTPS." }, { status: 400 });
      }
      if (targetUrl.protocol !== "https:") {
        return NextResponse.json({ error: "Button link must use HTTPS." }, { status: 400 });
      }
    }

    const starts = body.starts_at ? new Date(body.starts_at) : null;
    const ends = body.ends_at ? new Date(body.ends_at) : null;
    if ((starts && Number.isNaN(starts.getTime())) || (ends && Number.isNaN(ends.getTime())) || (starts && ends && ends <= starts)) {
      return NextResponse.json({ error: "Check the banner start and end dates." }, { status: 400 });
    }

    const sql = getDb();
    const rows = await sql`INSERT INTO program_banners(title,subtitle,image_url,button_label,button_url,starts_at,ends_at,is_published)
      VALUES(${title},${subtitle || null},${imageUrl.toString()},${buttonLabel || null},${targetUrl?.toString() || null},${starts?.toISOString() || null},${ends?.toISOString() || null},${Boolean(body.is_published)}) RETURNING id`;
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("Legacy Media programme banner POST:", error);
    return NextResponse.json({ error: "Could not save programme banner." }, { status: 500 });
  }
}

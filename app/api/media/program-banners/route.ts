import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

async function authorised(req: NextRequest, write = false) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session) return false;
  return write ? session.role === "media" : ["media", "super_admin"].includes(session.role);
}

function httpsUrl(value: unknown) {
  const text = String(value || "").trim();
  if (!text) return null;
  try { const url = new URL(text); return url.protocol === "https:" ? url.toString() : null; }
  catch { return null; }
}

export async function GET(req: NextRequest) {
  if (!await authorised(req)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  try {
    const sql = getDb();
    const banners = await sql`SELECT id,title,subtitle,image_url,button_label,button_url,starts_at,ends_at,is_published FROM program_banners ORDER BY starts_at DESC NULLS LAST,id DESC`;
    return NextResponse.json({ banners }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Media programme banners GET:", error);
    return NextResponse.json({ error: "Unable to load programme banners." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!await authorised(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage programme banners." }, { status: 403 });
  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const image = httpsUrl(body.image_url);
    const buttonUrl = httpsUrl(body.button_url);
    if (title.length < 3 || title.length > 180 || !image || (body.button_url && !buttonUrl)) {
      return NextResponse.json({ error: "Enter a title and valid HTTPS banner image URL. Button links must also use HTTPS." }, { status: 400 });
    }
    const starts = body.starts_at ? new Date(body.starts_at) : null;
    const ends = body.ends_at ? new Date(body.ends_at) : null;
    if ((starts && Number.isNaN(starts.getTime())) || (ends && Number.isNaN(ends.getTime())) || (starts && ends && ends <= starts)) {
      return NextResponse.json({ error: "Check the banner start and end dates." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`INSERT INTO program_banners (title,subtitle,image_url,button_label,button_url,starts_at,ends_at,is_published) VALUES (${title},${String(body.subtitle || "").trim() || null},${image},${String(body.button_label || "").trim() || null},${buttonUrl},${starts?.toISOString() || null},${ends?.toISOString() || null},${Boolean(body.is_published)}) RETURNING id`;
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("Media programme banners POST:", error);
    return NextResponse.json({ error: "Unable to save programme banner." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!await authorised(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage programme banners." }, { status: 403 });
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "A valid banner ID is required." }, { status: 400 });
    const sql = getDb();
    if (typeof body.is_published === "boolean" && !body.title) {
      await sql`UPDATE program_banners SET is_published=${body.is_published} WHERE id=${id}`;
      return NextResponse.json({ ok: true });
    }
    const title = String(body.title || "").trim();
    const image = httpsUrl(body.image_url);
    const buttonUrl = httpsUrl(body.button_url);
    if (title.length < 3 || title.length > 180 || !image || (body.button_url && !buttonUrl)) return NextResponse.json({ error: "Check the title and HTTPS image/button links." }, { status: 400 });
    const starts = body.starts_at ? new Date(body.starts_at) : null;
    const ends = body.ends_at ? new Date(body.ends_at) : null;
    if ((starts && Number.isNaN(starts.getTime())) || (ends && Number.isNaN(ends.getTime())) || (starts && ends && ends <= starts)) return NextResponse.json({ error: "Check the banner start and end dates." }, { status: 400 });
    await sql`UPDATE program_banners SET title=${title},subtitle=${String(body.subtitle || "").trim() || null},image_url=${image},button_label=${String(body.button_label || "").trim() || null},button_url=${buttonUrl},starts_at=${starts?.toISOString() || null},ends_at=${ends?.toISOString() || null},is_published=${Boolean(body.is_published)} WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Media programme banners PATCH:", error);
    return NextResponse.json({ error: "Unable to update programme banner." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!await authorised(req, true)) return NextResponse.json({ error: "Only Media Department staff can manage programme banners." }, { status: 403 });
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "A valid banner ID is required." }, { status: 400 });
    const sql = getDb();
    await sql`DELETE FROM program_banners WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Media programme banners DELETE:", error);
    return NextResponse.json({ error: "Unable to delete programme banner." }, { status: 500 });
  }
}

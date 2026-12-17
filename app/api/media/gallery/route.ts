import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { readAdminSession, adminCookieName } from "@/lib/auth";
import { isNeonGalleryKey, presignGalleryObject } from "@/lib/neon-gallery-storage";

export const runtime = "nodejs";

async function getSession() {
  const cookieStore = await cookies();
  return readAdminSession(cookieStore.get(adminCookieName)?.value);
}

function canManage(role?: string) {
  return role === "media" || role === "super_admin";
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session || !["media", "super_admin"].includes(session.role)) {
      return NextResponse.json({ error: "Not authorised." }, { status: 403 });
    }
    const sql = getDb();
    const rows = await sql`SELECT * FROM church_gallery_photos`;
    const photos = await Promise.all(rows.map(async (photo) => {
      if (!isNeonGalleryKey(photo.image_url)) return photo;
      const key = photo.image_url.slice(5);
      const signed = presignGalleryObject("GET", key);
      return { ...photo, image_url: signed.url };
    }));
    return NextResponse.json({ photos });
  } catch (error) {
    console.error("Media gallery GET:", error);
    return NextResponse.json({ error: "Unable to load gallery." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !canManage(session.role)) {
      return NextResponse.json({ error: "Media Department or Super Admin access is required to publish gallery photographs." }, { status: 403 });
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const image = String(body.image_url || "").trim();
    const caption = String(body.caption || "").trim();
    const alt = String(body.alt_text || title).trim();

    if (!title) return NextResponse.json({ error: "Album or service title is required." }, { status: 400 });
    if (!image.startsWith("neon:") || image.length <= 5) return NextResponse.json({ error: "A valid Neon Gallery object key is required." }, { status: 400 });

    const sql = getDb();
    await sql`INSERT INTO church_gallery_photos (title, image_url, alt_text, caption, is_published) VALUES (${title}, ${image}, ${alt || null}, ${caption || null}, ${Boolean(body.is_published)})`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Media gallery POST:", error);
    return NextResponse.json({ error: "Unable to save gallery photograph." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !canManage(session.role)) {
      return NextResponse.json({ error: "Media Department or Super Admin access is required to change gallery publishing status." }, { status: 403 });
    }

    const body = await req.json();
    const id = body.id;
    if ((typeof id !== "string" && typeof id !== "number") || !String(id).trim()) {
      return NextResponse.json({ error: "A valid photograph ID is required." }, { status: 400 });
    }

    const sql = getDb();
    await sql`UPDATE church_gallery_photos SET is_published = ${Boolean(body.is_published)} WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Media gallery PATCH:", error);
    return NextResponse.json({ error: "Unable to update gallery photograph." }, { status: 500 });
  }
}

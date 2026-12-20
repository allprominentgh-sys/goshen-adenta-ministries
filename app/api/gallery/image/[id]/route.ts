import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { readAdminSession, adminCookieName } from "@/lib/auth";
import { isNeonGalleryKey, presignGalleryObject } from "@/lib/neon-gallery-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sql = getDb();
    const rows = await sql`SELECT image_url, is_published FROM church_gallery_photos WHERE id = ${id} LIMIT 1`;
    const photo = rows[0];

    if (!photo) {
      return NextResponse.json({ error: "Gallery image not found." }, { status: 404 });
    }

    if (!photo.is_published) {
      const cookieStore = await cookies();
      const session = await readAdminSession(cookieStore.get(adminCookieName)?.value);
      if (!session || !["media", "super_admin"].includes(session.role)) {
        return NextResponse.json({ error: "Not authorised." }, { status: 404 });
      }
    }

    const image = String(photo.image_url || "");
    let destination: string;

    if (isNeonGalleryKey(image)) {
      destination = presignGalleryObject("GET", image.slice(5)).url;
    } else {
      const external = new URL(image);
      if (external.protocol !== "https:") {
        return NextResponse.json({ error: "Invalid gallery image URL." }, { status: 400 });
      }
      destination = external.toString();
    }

    return NextResponse.redirect(destination, {
      status: 302,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Gallery image delivery:", error);
    return NextResponse.json({ error: "Unable to load gallery image." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { readAdminSession, adminCookieName } from "@/lib/auth";
import { createGalleryObjectKey, presignGalleryObject } from "@/lib/neon-gallery-storage";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const session = await readAdminSession(cookieStore.get(adminCookieName)?.value);
    if (!session || session.role !== "media") {
      return NextResponse.json({ error: "Not authorised." }, { status: 403 });
    }
    const body = await req.json();
    const filename = String(body.filename || "");
    const contentType = String(body.contentType || "");
    if (!/\.(jpe?g|png|webp)$/i.test(filename) || !["image/jpeg","image/png","image/webp"].includes(contentType)) {
      return NextResponse.json({ error: "Only JPG, PNG and WebP images are accepted." }, { status: 400 });
    }
    const key = createGalleryObjectKey(filename);
    const signed = presignGalleryObject("PUT", key, contentType);
    return NextResponse.json({ uploadUrl: signed.url, key, contentType });
  } catch (error) {
    console.error("Neon gallery upload signing:", error);
    return NextResponse.json({ error: "Unable to prepare secure Neon upload." }, { status: 500 });
  }
}

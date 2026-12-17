import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { readAdminSession, adminCookieName } from "@/lib/auth";
import { createGalleryObjectKey, presignGalleryObject } from "@/lib/neon-gallery-storage";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const session = await readAdminSession(cookieStore.get(adminCookieName)?.value);
    if (!session || !["media", "super_admin"].includes(session.role)) {
      return NextResponse.json({ error: "Not authorised." }, { status: 403 });
    }

    if (!req.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      return NextResponse.json({ error: "Send upload details as JSON. The image file is uploaded separately." }, { status: 415 });
    }
    let body: { filename?: unknown; contentType?: unknown; size?: unknown };
    try { body = await req.json(); } catch {
      return NextResponse.json({ error: "Upload details are invalid. Please select the photograph again." }, { status: 400 });
    }
    const filename = typeof body.filename === "string" ? body.filename : "photograph.jpg";
    const contentType = typeof body.contentType === "string" ? body.contentType : "";
    const size = Number(body.size);
    const extension = filename.toLowerCase().split(".").pop() || "";
    const mimeByExtension: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
    if (!mimeByExtension[extension] || mimeByExtension[extension] !== contentType) {
      return NextResponse.json({ error: "Only JPG, JPEG, PNG and WebP images are accepted." }, { status: 400 });
    }
    if (!Number.isFinite(size) || size <= 0 || size > 100 * 1024 * 1024) {
      return NextResponse.json({ error: "The photograph must be between 1 byte and 100 MB." }, { status: 400 });
    }

    const key = createGalleryObjectKey(filename);
    const signed = presignGalleryObject("PUT", key, contentType);
    return NextResponse.json({ key, uploadUrl: signed.url, method: "PUT" });
  } catch (error) {
    console.error("Neon gallery upload:", error);
    return NextResponse.json({ error: "Unable to upload photograph to Neon Storage." }, { status: 500 });
  }
}

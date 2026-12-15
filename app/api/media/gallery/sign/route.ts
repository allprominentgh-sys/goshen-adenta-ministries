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

    const suppliedType = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const filenameHeader = req.headers.get("x-gallery-filename") || "photograph.jpg";
    let filename = "photograph.jpg";
    try { filename = decodeURIComponent(filenameHeader); } catch { filename = "photograph.jpg"; }
    const extension = filename.toLowerCase().split(".").pop() || "";
    const mimeByExtension: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
    const contentType = mimeByExtension[extension];
    if (!contentType || (suppliedType && suppliedType !== contentType && suppliedType !== "application/octet-stream" && suppliedType !== "image/pjpeg")) {
      return NextResponse.json({ error: "Only JPG, JPEG, PNG and WebP images are accepted." }, { status: 400 });
    }
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "The photograph must be between 1 byte and 10 MB." }, { status: 400 });
    }

    const key = createGalleryObjectKey(filename);
    const signed = presignGalleryObject("PUT", key, contentType);
    const upload = await fetch(signed.url, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: bytes,
      cache: "no-store",
    });
    if (!upload.ok) {
      const detail = await upload.text().catch(() => "");
      console.error("Neon object upload rejected:", upload.status, detail.slice(0, 500));
      return NextResponse.json({ error: "Neon Storage rejected the photograph upload." }, { status: 502 });
    }
    return NextResponse.json({ key });
  } catch (error) {
    console.error("Neon gallery upload:", error);
    return NextResponse.json({ error: "Unable to upload photograph to Neon Storage." }, { status: 500 });
  }
}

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

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a photograph to upload." }, { status: 400 });
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return NextResponse.json({ error: "Only JPG, PNG and WebP images are accepted." }, { status: 400 });
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "The photograph must be between 1 byte and 10 MB." }, { status: 400 });
    }

    const key = createGalleryObjectKey(file.name);
    const signed = presignGalleryObject("PUT", key, file.type);
    const upload = await fetch(signed.url, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: await file.arrayBuffer(),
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

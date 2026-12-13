import { NextRequest, NextResponse } from "next/server";
import { readAdminSession, adminCookieName } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

/**
 * Legacy gallery endpoint retained for older Media UI integrations.
 * Gallery publishing is a Media Department responsibility; Super Admin
 * retains oversight access. Church Administrators are not permitted.
 */
export async function POST(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get(adminCookieName)?.value);
  if (!session || !["media", "super_admin"].includes(session.role)) {
    return NextResponse.json(
      { error: "Media Department or Super Admin access required to publish gallery photographs." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const image = String(body.image_url || "").trim();
    const caption = String(body.caption || "").trim();
    const alt = String(body.alt_text || title).trim();

    if (!title) {
      return NextResponse.json({ error: "Album or service title is required." }, { status: 400 });
    }

    let imageUrl: URL;
    try {
      imageUrl = new URL(image);
    } catch {
      return NextResponse.json({ error: "Enter a valid HTTPS photo URL." }, { status: 400 });
    }

    if (imageUrl.protocol !== "https:") {
      return NextResponse.json({ error: "Enter a valid HTTPS photo URL." }, { status: 400 });
    }

    const sql = getDb();
    await sql`INSERT INTO church_gallery_photos (title, image_url, alt_text, caption, is_published)
      VALUES (${title}, ${imageUrl.toString()}, ${alt || null}, ${caption || null}, ${Boolean(body.is_published)})`;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Legacy Media gallery POST:", error);
    return NextResponse.json({ error: "Could not save gallery photo." }, { status: 500 });
  }
}

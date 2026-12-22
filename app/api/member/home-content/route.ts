import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await readMemberSession(req.cookies.get("goshen_member_session")?.value);
  if (!session) return NextResponse.json({ error: "Member authentication required." }, { status: 401 });
  try {
    const sql = getDb();
    const [banners, photos] = await Promise.all([
      sql`SELECT id,title,subtitle,image_url,button_label,button_url,starts_at,ends_at
          FROM program_banners
          WHERE is_published=TRUE
            AND (starts_at IS NULL OR starts_at<=NOW())
            AND (ends_at IS NULL OR ends_at>NOW())
          ORDER BY starts_at DESC NULLS LAST,id DESC LIMIT 10`,
      sql`SELECT id,title,alt_text,caption,created_at
          FROM church_gallery_photos
          WHERE is_published=TRUE
          ORDER BY id DESC LIMIT 18`
    ]);
    return NextResponse.json({
      banners,
      photos: photos.map((photo) => ({ ...photo, image_url: `/api/gallery/image/${photo.id}` }))
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    console.error("Member home content:", error);
    return NextResponse.json({ error: "Unable to load home banners and church gallery." }, { status: 500 });
  }
}

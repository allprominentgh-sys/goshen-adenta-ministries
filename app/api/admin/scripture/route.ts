import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

// Public read access is retained for the live projection display.
// Only authenticated Media staff may change the projected scripture.
export async function GET() {
  try {
    const sql = getDb();
    const rows = await sql`SELECT reference,translation,scripture_text,is_visible,updated_at FROM scripture_projection WHERE id=1`;
    return NextResponse.json({ projection: rows[0] || null }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Legacy scripture GET:", error);
    return NextResponse.json({ error: "Could not load scripture projection." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session || session.role !== "media") {
    return NextResponse.json({ error: "Only Media Department staff can control scripture projection." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const reference = String(body.reference || "").trim();
    const translation = String(body.translation || "KJV").trim();
    const scriptureText = String(body.scripture_text || "").trim();
    const isVisible = Boolean(body.is_visible);

    if (isVisible && (!reference || !scriptureText)) {
      return NextResponse.json({ error: "Enter a Bible reference and scripture text before sending." }, { status: 400 });
    }
    if (reference.length > 180 || translation.length > 80 || scriptureText.length > 12000) {
      return NextResponse.json({ error: "The scripture details are too long." }, { status: 400 });
    }

    const sql = getDb();
    const rows = await sql`INSERT INTO scripture_projection (id,reference,translation,scripture_text,is_visible,updated_at) VALUES (1,${reference},${translation},${scriptureText},${isVisible},NOW()) ON CONFLICT (id) DO UPDATE SET reference=EXCLUDED.reference,translation=EXCLUDED.translation,scripture_text=EXCLUDED.scripture_text,is_visible=EXCLUDED.is_visible,updated_at=NOW() RETURNING reference,translation,scripture_text,is_visible,updated_at`;
    return NextResponse.json({ ok: true, projection: rows[0] });
  } catch (error) {
    console.error("Legacy scripture POST:", error);
    return NextResponse.json({ error: "Could not update the projection screen." }, { status: 500 });
  }
}

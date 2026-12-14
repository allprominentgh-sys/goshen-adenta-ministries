import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

async function getPastor(request: NextRequest) {
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  if (!session || session.role !== "pastor") return null;
  return session;
}

async function profileTable() {
  const db = getDb();
  await db`CREATE TABLE IF NOT EXISTS pastor_public_profiles (
    pastor_id UUID PRIMARY KEY REFERENCES admin_users(id) ON DELETE CASCADE,
    designation VARCHAR(160),
    biography TEXT,
    ministry_background TEXT,
    years_of_service INTEGER CHECK (years_of_service IS NULL OR years_of_service BETWEEN 0 AND 80),
    contact_phone VARCHAR(40),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  return db;
}

export async function GET(request: NextRequest) {
  const session = await getPastor(request);
  if (!session) return NextResponse.json({ error: "Pastor access required." }, { status: 403 });
  try {
    const db = await profileTable();
    const rows = await db`
      SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.created_at, u.last_login_at,
        p.designation, p.biography, p.ministry_background, p.years_of_service,
        p.contact_phone, p.updated_at
      FROM admin_users u
      LEFT JOIN pastor_public_profiles p ON p.pastor_id = u.id
      WHERE u.id = ${session.sub} AND u.role = 'pastor'
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "Pastor profile not found." }, { status: 404 });
    return NextResponse.json({ profile: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Pastor profile fetch failed:", error);
    return NextResponse.json({ error: "Unable to load the pastor profile." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await getPastor(request);
  if (!session) return NextResponse.json({ error: "Pastor access required." }, { status: 403 });
  try {
    const body = await request.json();
    const designation = String(body.designation ?? "").trim();
    const biography = String(body.biography ?? "").trim();
    const ministryBackground = String(body.ministry_background ?? "").trim();
    const phone = String(body.contact_phone ?? "").trim();
    const years = body.years_of_service === "" || body.years_of_service == null
      ? null : Number(body.years_of_service);

    if (designation.length > 160 || biography.length > 5000 || ministryBackground.length > 5000 ||
      phone.length > 40 || (years !== null && (!Number.isInteger(years) || years < 0 || years > 80))) {
      return NextResponse.json({ error: "Please check the field lengths and years of service (0–80)." }, { status: 400 });
    }

    const db = await profileTable();
    const account = await db`SELECT id FROM admin_users WHERE id = ${session.sub} AND role = 'pastor' LIMIT 1`;
    if (!account.length) return NextResponse.json({ error: "Pastor profile not found." }, { status: 404 });

    await db`
      INSERT INTO pastor_public_profiles
        (pastor_id, designation, biography, ministry_background, years_of_service, contact_phone, updated_at)
      VALUES
        (${session.sub}, ${designation || null}, ${biography || null}, ${ministryBackground || null}, ${years}, ${phone || null}, NOW())
      ON CONFLICT (pastor_id) DO UPDATE SET
        designation = EXCLUDED.designation,
        biography = EXCLUDED.biography,
        ministry_background = EXCLUDED.ministry_background,
        years_of_service = EXCLUDED.years_of_service,
        contact_phone = EXCLUDED.contact_phone,
        updated_at = NOW()
    `;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Pastor profile update failed:", error);
    return NextResponse.json({ error: "Unable to save profile changes." }, { status: 500 });
  }
}

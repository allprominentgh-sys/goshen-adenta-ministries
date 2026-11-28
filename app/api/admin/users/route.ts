import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
    if (!session || session.role !== "super_admin") {
      return NextResponse.json({ error: "Only the Super Admin can create staff accounts." }, { status: 403 });
    }
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2 || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid name and email address." }, { status: 400 });
    }
    if (password.length < 12 || password.length > 128) {
      return NextResponse.json({ error: "Use a password between 12 and 128 characters." }, { status: 400 });
    }
    const db = getDb();
    const existing = await db`SELECT id FROM admin_users WHERE lower(email) = ${email} LIMIT 1`;
    if (existing.length) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    const hash = await bcrypt.hash(password, 12);
    const rows = await db`INSERT INTO admin_users (full_name,email,password_hash,role,is_active) VALUES (${name},${email},${hash},'media',true) RETURNING id,full_name,email,role,is_active,created_at`;
    return NextResponse.json({ ok: true, user: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create the account." }, { status: 500 });
  }
}

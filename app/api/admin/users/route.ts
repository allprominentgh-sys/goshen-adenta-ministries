import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "crypto";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
const STAFF_ROLES = ["administrator", "media", "pastor"] as const;

async function requireSuperAdmin(request: NextRequest) {
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  return session?.role === "super_admin";
}

export async function GET(request: NextRequest) {
  try {
    if (!(await requireSuperAdmin(request))) return NextResponse.json({ error: "Only the Super Admin can view staff accounts." }, { status: 403 });
    const db = getDb();
    const rows = await db`SELECT id, full_name, email, role, is_active, must_set_password, last_login_at, created_at FROM admin_users WHERE role IN ('super_admin','administrator','media','pastor') ORDER BY CASE role WHEN 'super_admin' THEN 0 WHEN 'administrator' THEN 1 WHEN 'media' THEN 2 ELSE 3 END, full_name ASC`;
    return NextResponse.json({ ok: true, users: rows });
  } catch {
    return NextResponse.json({ error: "Could not load staff accounts." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await requireSuperAdmin(request))) return NextResponse.json({ error: "Only the Super Admin can create staff accounts." }, { status: 403 });
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const role = String(body.role || "");
    if (name.length < 2 || name.length > 160 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || !STAFF_ROLES.includes(role as typeof STAFF_ROLES[number])) {
      return NextResponse.json({ error: "Enter a valid name, email and staff role." }, { status: 400 });
    }
    const db = getDb();
    const exists = await db`SELECT id FROM admin_users WHERE lower(email) = ${email} LIMIT 1`;
    if (exists.length) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    const setupCode = randomBytes(24).toString("base64url");
    const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 12);
    const tokenHash = createHash("sha256").update(setupCode).digest("hex");
    const rows = await db`INSERT INTO admin_users(full_name,email,password_hash,role,is_active,must_set_password,setup_token_hash,setup_token_expires_at) VALUES(${name},${email},${passwordHash},${role},true,true,${tokenHash},NOW()+INTERVAL '24 hours') RETURNING id,full_name,email,role,is_active,created_at`;
    return NextResponse.json({ ok: true, user: rows[0], setupCode, expiresInHours: 24, setupPath: "/staff/first-login" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create account. Confirm the staff-account database migration is applied." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await requireSuperAdmin(request))) return NextResponse.json({ error: "Only the Super Admin can change account status." }, { status: 403 });
    const body = await request.json();
    const id = String(body.id || "");
    const isActive = body.isActive;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || typeof isActive !== "boolean") {
      return NextResponse.json({ error: "A valid account and status are required." }, { status: 400 });
    }
    const db = getDb();
    const target = await db`SELECT id, role FROM admin_users WHERE id = ${id} LIMIT 1`;
    if (!target.length) return NextResponse.json({ error: "Staff account not found." }, { status: 404 });
    if (target[0].role === "super_admin") return NextResponse.json({ error: "Super Admin accounts cannot be deactivated from Staff Accounts. This protects central system access." }, { status: 403 });
    const rows = await db`UPDATE admin_users SET is_active = ${isActive}, updated_at = NOW() WHERE id = ${id} AND role IN ('administrator','media','pastor') RETURNING id,full_name,email,role,is_active`;
    return NextResponse.json({ ok: true, user: rows[0] });
  } catch {
    return NextResponse.json({ error: "Could not update account status." }, { status: 500 });
  }
}

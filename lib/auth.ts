import { SignJWT, jwtVerify } from "jose";

const COOKIE_NAME = "goshen_admin_session";
function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not configured");
  return new TextEncoder().encode(value);
}

export type AdminSession = { sub: string; email: string; name: string; role: string };

export async function createAdminSession(admin: AdminSession) {
  return new SignJWT({ email: admin.email, name: admin.name, role: admin.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.sub)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret());
}

export async function readAdminSession(token?: string): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.name !== "string" || typeof payload.role !== "string") return null;
    return { sub: payload.sub, email: payload.email, name: payload.name, role: payload.role };
  } catch {
    return null;
  }
}

export const adminCookieName = COOKIE_NAME;

import { SignJWT, jwtVerify } from "jose";
const COOKIE = "goshen_member_session";
function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not configured");
  return new TextEncoder().encode(value);
}
export type MemberSession = { sub: string; name: string; email: string | null; phone: string | null };
export async function createMemberSession(member: MemberSession) {
  return new SignJWT({ name: member.name, email: member.email, phone: member.phone, kind: "member" })
    .setProtectedHeader({ alg: "HS256" }).setSubject(member.sub).setIssuedAt().setExpirationTime("8h").sign(secret());
}
export async function readMemberSession(token?: string): Promise<MemberSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub || payload.kind !== "member" || typeof payload.name !== "string") return null;
    return { sub: payload.sub, name: payload.name, email: typeof payload.email === "string" ? payload.email : null, phone: typeof payload.phone === "string" ? payload.phone : null };
  } catch { return null; }
}
export const memberCookieName = COOKIE;

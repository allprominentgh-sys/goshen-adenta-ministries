import { SignJWT, jwtVerify } from "jose";

export const adminActivityCookieName = "goshen_admin_activity";
export const memberActivityCookieName = "goshen_member_activity";
export const ADMIN_IDLE_TIMEOUT_SECONDS = 15 * 60;
export const MEMBER_IDLE_TIMEOUT_SECONDS = 30 * 60;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not configured");
  return new TextEncoder().encode(value);
}

export async function createActivityToken(kind: "admin" | "member", timeoutSeconds: number) {
  return new SignJWT({ kind, purpose: "idle-session" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${timeoutSeconds}s`)
    .sign(secret());
}

export async function isActivityTokenValid(token: string | undefined, kind: "admin" | "member") {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.kind === kind && payload.purpose === "idle-session";
  } catch {
    return false;
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";
export const runtime = "nodejs";

async function auth(req: NextRequest) {
  return readMemberSession(req.cookies.get("goshen_member_session")?.value);
}
async function table() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS member_push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS member_push_subscriptions_member_idx ON member_push_subscriptions(member_id)`;
  return sql;
}
export async function GET() {
  return NextResponse.json({ publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null });
}
export async function POST(req: NextRequest) {
  const member = await auth(req);
  if (!member) return NextResponse.json({ error: "Member sign-in required." }, { status: 401 });
  try {
    const body = await req.json();
    const sub = body.subscription;
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return NextResponse.json({ error: "Invalid browser subscription." }, { status: 400 });
    const sql = await table();
    await sql`INSERT INTO member_push_subscriptions(member_id,endpoint,p256dh,auth)
      VALUES(${member.sub},${sub.endpoint},${sub.keys.p256dh},${sub.keys.auth})
      ON CONFLICT(endpoint) DO UPDATE SET member_id=EXCLUDED.member_id,p256dh=EXCLUDED.p256dh,auth=EXCLUDED.auth,updated_at=NOW()`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Save push subscription:", error);
    return NextResponse.json({ error: "Unable to enable browser notifications." }, { status: 500 });
  }
}
export async function DELETE(req: NextRequest) {
  const member = await auth(req);
  if (!member) return NextResponse.json({ error: "Member sign-in required." }, { status: 401 });
  try {
    const body = await req.json().catch(() => ({}));
    const sql = await table();
    if (body.endpoint) await sql`DELETE FROM member_push_subscriptions WHERE member_id=${member.sub} AND endpoint=${String(body.endpoint)}`;
    else await sql`DELETE FROM member_push_subscriptions WHERE member_id=${member.sub}`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to disable browser notifications." }, { status: 500 });
  }
}

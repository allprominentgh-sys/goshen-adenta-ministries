import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export async function GET() {
  try {
    const sql = getDb();
    const rows = await sql`SELECT NOW() AS database_time`;
    return NextResponse.json({ ok: true, database: "connected", time: rows[0]?.database_time });
  } catch {
    return NextResponse.json({ ok: false, database: "unavailable" }, { status: 503 });
  }
}

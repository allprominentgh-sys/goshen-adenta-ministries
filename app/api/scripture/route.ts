import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
export const runtime="nodejs";
export async function GET(){try{const sql=getDb();const rows=await sql`SELECT reference,translation,scripture_text,is_visible,updated_at FROM scripture_projection WHERE id=1`;return NextResponse.json({projection:rows[0]||null},{headers:{"Cache-Control":"no-store, max-age=0"}});}catch{return NextResponse.json({projection:null,error:"Projection is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});}}

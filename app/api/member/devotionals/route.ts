import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";
export const runtime = "nodejs";
export async function GET(req:NextRequest){
 const member=await readMemberSession(req.cookies.get("goshen_member_session")?.value);
 if(!member)return NextResponse.json({error:"Member sign-in required."},{status:401});
 try{const sql=getDb();const entries=await sql`SELECT id,devotional_date,title,scripture_reference,scripture_text,reflection,prayer FROM pastor_devotionals WHERE status='published' AND devotional_date<=CURRENT_DATE ORDER BY devotional_date DESC,created_at DESC LIMIT 30`;return NextResponse.json({entries},{headers:{"Cache-Control":"no-store"}});}
 catch(e){console.error("Member devotionals GET",e);return NextResponse.json({error:"Devotionals are not available right now."},{status:500});}
}

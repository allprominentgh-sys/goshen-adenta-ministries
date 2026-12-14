import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";
export const runtime = "nodejs";
async function authorised(req: NextRequest, write=false) {
 const s=await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
 if(!s) return null;
 if(write ? s.role!=="pastor" : !["pastor","super_admin"].includes(s.role)) return null;
 return s;
}
async function db(){
 const sql=getDb();
 await sql`CREATE TABLE IF NOT EXISTS pastor_devotionals (
 id BIGSERIAL PRIMARY KEY, devotional_date DATE NOT NULL DEFAULT CURRENT_DATE,
 title VARCHAR(180) NOT NULL, scripture_reference VARCHAR(180) NOT NULL,
 scripture_text TEXT NOT NULL, reflection TEXT, prayer TEXT, status VARCHAR(30) NOT NULL DEFAULT 'draft'
 CHECK(status IN ('draft','published')), created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
 return sql;
}
export async function GET(req:NextRequest){
 if(!await authorised(req)) return NextResponse.json({error:"Pastoral access required."},{status:403});
 try{const sql=await db();const entries=await sql`SELECT * FROM pastor_devotionals ORDER BY devotional_date DESC,created_at DESC LIMIT 100`;return NextResponse.json({entries},{headers:{"Cache-Control":"no-store"}});}
 catch(e){console.error("Pastor devotionals GET",e);return NextResponse.json({error:"Unable to load devotionals."},{status:500});}
}
export async function POST(req:NextRequest){
 const s=await authorised(req,true);if(!s)return NextResponse.json({error:"Only the Head Pastor can publish devotionals."},{status:403});
 try{const b=await req.json();const title=String(b.title||"").trim(),ref=String(b.scripture_reference||"").trim(),text=String(b.scripture_text||"").trim(),reflection=String(b.reflection||"").trim(),prayer=String(b.prayer||"").trim(),status=b.status==="published"?"published":"draft";
 if(!title||title.length>180||!ref||ref.length>180||!text||text.length>20000||reflection.length>12000||prayer.length>5000)return NextResponse.json({error:"Complete the title, Bible reference and passage. Check field lengths."},{status:400});
 const sql=await db();const rows=await sql`INSERT INTO pastor_devotionals(devotional_date,title,scripture_reference,scripture_text,reflection,prayer,status,created_by) VALUES(${b.devotional_date||null},${title},${ref},${text},${reflection||null},${prayer||null},${status},${s.sub}) RETURNING id`;return NextResponse.json({ok:true,id:rows[0].id});
 }catch(e){console.error("Pastor devotionals POST",e);return NextResponse.json({error:"Unable to save devotional."},{status:500});}
}
export async function PATCH(req:NextRequest){
 const s=await authorised(req,true);if(!s)return NextResponse.json({error:"Only the Head Pastor can edit devotionals."},{status:403});
 try{const b=await req.json(),id=Number(b.id),title=String(b.title||"").trim(),ref=String(b.scripture_reference||"").trim(),text=String(b.scripture_text||"").trim(),reflection=String(b.reflection||"").trim(),prayer=String(b.prayer||"").trim(),status=b.status==="published"?"published":"draft";
 if(!Number.isSafeInteger(id)||id<1||!title||title.length>180||!ref||ref.length>180||!text||text.length>20000||reflection.length>12000||prayer.length>5000)return NextResponse.json({error:"Check the devotional details."},{status:400});
 const sql=await db();await sql`UPDATE pastor_devotionals SET devotional_date=${b.devotional_date||null},title=${title},scripture_reference=${ref},scripture_text=${text},reflection=${reflection||null},prayer=${prayer||null},status=${status},updated_at=NOW() WHERE id=${id}`;return NextResponse.json({ok:true});
 }catch(e){console.error("Pastor devotionals PATCH",e);return NextResponse.json({error:"Unable to update devotional."},{status:500});}
}

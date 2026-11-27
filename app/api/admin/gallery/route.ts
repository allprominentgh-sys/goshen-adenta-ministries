import { NextRequest,NextResponse } from "next/server";
import { getDb } from "@/lib/db";
export const runtime="nodejs";
export async function POST(req:NextRequest){try{const b=await req.json();const title=String(b.title||"").trim();const image=String(b.image_url||"").trim();const caption=String(b.caption||"").trim();const alt=String(b.alt_text||title).trim();if(!/^https:\/\//i.test(image))return NextResponse.json({error:"Enter a valid HTTPS photo URL."},{status:400});const sql=getDb();await sql`INSERT INTO church_gallery_photos(title,image_url,alt_text,caption,is_published) VALUES(${title||null},${image},${alt||null},${caption||null},${Boolean(b.is_published)})`;return NextResponse.json({ok:true});}catch{return NextResponse.json({error:"Could not save gallery photo."},{status:500});}}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";
export const runtime = "nodejs";
async function authorised(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  return session && ["super_admin", "administrator"].includes(session.role) ? session : null;
}
function cleanDate(value: unknown) { const d = new Date(String(value || "")); return Number.isNaN(d.getTime()) ? null : d; }
function cleanUrl(value: unknown) { const v=String(value||"").trim(); if(!v) return null; try { const u=new URL(v); return u.protocol==="https:"?u.toString():null; } catch { return null; } }
function validate(b: any) {
  const title=String(b.title||"").trim(), starts=cleanDate(b.starts_at), ends=b.ends_at?cleanDate(b.ends_at):null;
  const image=cleanUrl(b.image_url);
  if(!title||title.length>200||!starts||(b.ends_at&&!ends)||(ends&&ends<=starts)||String(b.event_type||"church_event").length>60||String(b.venue||"").length>200||(b.image_url&&!image)) return {error:"Check the title, dates, venue and HTTPS image URL."};
  return {title,description:String(b.description||"").trim()||null,event_type:String(b.event_type||"church_event").trim()||"church_event",starts,ends,venue:String(b.venue||"").trim()||null,image,is_published:Boolean(b.is_published)};
}
export async function GET(req:NextRequest) {
  if(!await authorised(req)) return NextResponse.json({error:"Administrative access is required."},{status:403});
  try { const sql=getDb(); const events=await sql`SELECT id,title,description,event_type,starts_at,ends_at,venue,image_url,is_published,created_at,updated_at FROM church_events ORDER BY starts_at DESC LIMIT 500`; return NextResponse.json({events}); }
  catch(error) { console.error("Events load failed",error); return NextResponse.json({error:"Unable to load church events."},{status:500}); }
}
export async function POST(req:NextRequest) {
  const s=await authorised(req); if(!s) return NextResponse.json({error:"Administrative access is required."},{status:403});
  try { const b=await req.json(), v=validate(b); if(v.error) return NextResponse.json({error:v.error},{status:400}); const sql=getDb(); const rows=await sql`INSERT INTO church_events(title,description,event_type,starts_at,ends_at,venue,image_url,is_published,created_by) VALUES(${v.title},${v.description},${v.event_type},${v.starts},${v.ends},${v.venue},${v.image},${v.is_published},${s.sub}) RETURNING id`; return NextResponse.json({ok:true,id:rows[0].id}); }
  catch(error) { console.error("Event create failed",error); return NextResponse.json({error:"Unable to save this event."},{status:500}); }
}
export async function PATCH(req:NextRequest) {
  if(!await authorised(req)) return NextResponse.json({error:"Administrative access is required."},{status:403});
  try { const b=await req.json(), id=String(b.id||""), v=validate(b); if(!/^[0-9a-f-]{36}$/i.test(id)||v.error) return NextResponse.json({error:v.error||"Invalid event ID."},{status:400}); const sql=getDb(); const rows=await sql`UPDATE church_events SET title=${v.title},description=${v.description},event_type=${v.event_type},starts_at=${v.starts},ends_at=${v.ends},venue=${v.venue},image_url=${v.image},is_published=${v.is_published},updated_at=NOW() WHERE id=${id} RETURNING id`; if(!rows.length)return NextResponse.json({error:"Event not found."},{status:404}); return NextResponse.json({ok:true}); }
  catch(error) { console.error("Event update failed",error); return NextResponse.json({error:"Unable to update this event."},{status:500}); }
}

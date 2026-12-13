import { NextRequest,NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";
export const runtime="nodejs";
async function authorised(req:NextRequest){const s=await readAdminSession(req.cookies.get("goshen_admin_session")?.value);return s&&["administrator","super_admin"].includes(s.role)?s:null;}
export async function GET(req:NextRequest){
 const session=await authorised(req);if(!session)return NextResponse.json({error:"Church Administrator access required."},{status:403});
 try{
  const params=req.nextUrl.searchParams;
  const requestedStatus=params.get("status")||"all";
  const status=["all","pending","approved","rejected"].includes(requestedStatus)?requestedStatus:"all";
  const search=(params.get("q")||"").trim().slice(0,120);
  const sql=getDb();
  const registrations=await sql`SELECT id,first_name,last_name,email,phone,created_at,approval_status,membership_status FROM members WHERE (${status}='all' OR approval_status=${status}) AND (${search}='' OR first_name ILIKE ${"%"+search+"%"} OR last_name ILIKE ${"%"+search+"%"} OR COALESCE(email,'') ILIKE ${"%"+search+"%"} OR COALESCE(phone,'') ILIKE ${"%"+search+"%"}) ORDER BY created_at DESC LIMIT 500`;
  const counts=await sql`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE approval_status='pending')::int AS pending,COUNT(*) FILTER(WHERE approval_status='approved')::int AS approved,COUNT(*) FILTER(WHERE approval_status='rejected')::int AS rejected FROM members`;
  return NextResponse.json({registrations,counts:counts[0]||{total:0,pending:0,approved:0,rejected:0}},{headers:{"Cache-Control":"no-store"}});
 }catch(e){console.error("Member register:",e);return NextResponse.json({error:"Unable to load the membership register."},{status:500});}
}
export async function PATCH(req:NextRequest){
 const session=await authorised(req);if(!session)return NextResponse.json({error:"Church Administrator access required."},{status:403});
 try{const body=await req.json();const id=String(body.id||"");const status=String(body.status||"");if(!/^[0-9a-f-]{36}$/i.test(id)||!["approved","rejected"].includes(status))return NextResponse.json({error:"Choose a valid registration and decision."},{status:400});
 const sql=getDb();const rows=await sql`UPDATE members SET approval_status=${status},membership_status=CASE WHEN ${status}='approved' THEN 'member' ELSE membership_status END,updated_at=NOW() WHERE id=${id} AND approval_status='pending' RETURNING id`;
 if(!rows.length)return NextResponse.json({error:"Pending registration not found. Refresh the list."},{status:404});return NextResponse.json({ok:true});
 }catch(e){console.error("Member registration decision:",e);return NextResponse.json({error:"Unable to update registration."},{status:500});}
}

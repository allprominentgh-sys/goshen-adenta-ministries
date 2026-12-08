import {NextRequest,NextResponse} from "next/server";
import {getDb} from "@/lib/db";
import {memberCookieName,readMemberSession} from "@/lib/member-auth";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 const session=await readMemberSession(req.cookies.get(memberCookieName)?.value);
 if(!session)return NextResponse.json({error:"Sign in required."},{status:401});
 try{const b=await req.json(),type=String(b.type||""),message=String(b.message||"").trim(),isPrivate=b.is_private!==false;
  if(!["prayer_request","testimony"].includes(type)||message.length<5||message.length>5000)return NextResponse.json({error:"Choose prayer request or testimony and enter a message between 5 and 5,000 characters."},{status:400});
  const sql=getDb();await sql`INSERT INTO member_submissions(member_id,submission_type,message,is_private) VALUES(${session.sub},${type},${message},${isPrivate})`;
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Your submission could not be saved. Please try again."},{status:503});}
}

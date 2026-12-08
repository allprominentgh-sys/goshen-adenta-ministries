import {NextRequest,NextResponse} from "next/server";
import bcrypt from "bcryptjs";
import {getDb} from "@/lib/db";
import {createMemberSession,memberCookieName} from "@/lib/member-auth";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
  const b=await req.json();
  const first=String(b.first_name||"").trim(), last=String(b.last_name||"").trim();
  const email=String(b.email||"").trim().toLowerCase(), phone=String(b.phone||"").trim();
  const password=String(b.password||"");
  if(!first||!last||!phone||!email||password.length<10||password.length>200)return NextResponse.json({error:"Enter your name, email, phone number and a password of at least 10 characters."},{status:400});
  if(first.length>100||last.length>100||email.length>255||phone.length>40||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:"Please check your details and try again."},{status:400});
  const sql=getDb();
  const existing=await sql`SELECT id FROM members WHERE LOWER(email)=${email} OR phone=${phone} LIMIT 1`;
  if(existing.length)return NextResponse.json({error:"An account with that email or phone number already exists. Please sign in or contact the church office."},{status:409});
  const hash=await bcrypt.hash(password,12);
  const rows=await sql`INSERT INTO members(first_name,last_name,email,phone,membership_status,password_hash,account_enabled,joined_at) VALUES(${first},${last},${email},${phone},'new_member',${hash},TRUE,CURRENT_DATE) RETURNING id,first_name,last_name,email`;
  const m=rows[0] as {id:string;first_name:string;last_name:string;email:string};
  const token=await createMemberSession({sub:m.id,email:m.email,name:m.first_name+" "+m.last_name});
  const res=NextResponse.json({ok:true,name:m.first_name+" "+m.last_name});
  res.cookies.set(memberCookieName,token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*24*14});
  return res;
 }catch{return NextResponse.json({error:"Registration is temporarily unavailable. Please try again."},{status:503});}
}

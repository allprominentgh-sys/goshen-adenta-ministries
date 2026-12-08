import {NextRequest,NextResponse} from "next/server";
import bcrypt from "bcryptjs";
import {getDb} from "@/lib/db";
import {createMemberSession,memberCookieName} from "@/lib/member-auth";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
  const b=await req.json(), identifier=String(b.identifier||"").trim().toLowerCase(), password=String(b.password||"");
  if(!identifier||!password||password.length>200)return NextResponse.json({error:"Enter your email or phone number and password."},{status:400});
  const sql=getDb();
  const rows=await sql`SELECT id,first_name,last_name,email,password_hash,account_enabled FROM members WHERE (LOWER(email)=${identifier} OR phone=${identifier}) LIMIT 1`;
  const m=rows[0] as {id:string;first_name:string;last_name:string;email:string|null;password_hash:string|null;account_enabled:boolean}|undefined;
  if(!m||!m.account_enabled||!m.password_hash||!(await bcrypt.compare(password,m.password_hash)))return NextResponse.json({error:"Email/phone or password is incorrect."},{status:401});
  const name=m.first_name+" "+m.last_name, token=await createMemberSession({sub:m.id,email:m.email,name});
  const res=NextResponse.json({ok:true,name});
  res.cookies.set(memberCookieName,token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*24*14});
  return res;
 }catch{return NextResponse.json({error:"Sign-in is temporarily unavailable."},{status:503});}
}

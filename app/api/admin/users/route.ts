import { NextRequest,NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import {randomBytes,createHash} from "crypto";
import {getDb} from "@/lib/db";
import {readAdminSession} from "@/lib/auth";
export const runtime="nodejs";
const ACCOUNT_SETUP_ROLES=["super_admin"];
export async function POST(request:NextRequest){
 try{
  const session=await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  if(!session||!ACCOUNT_SETUP_ROLES.includes(session.role))return NextResponse.json({error:"Only Super Admin can assist with first-time account creation."},{status:403});
  const body=await request.json();const name=String(body.name||"").trim();const email=String(body.email||"").trim().toLowerCase();
  if(name.length<2||name.length>120||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:"Enter a valid name and email."},{status:400});
  const db=getDb();const exists=await db`SELECT id FROM admin_users WHERE lower(email)=${email} LIMIT 1`;
  if(exists.length)return NextResponse.json({error:"An account with this email already exists."},{status:409});
  const setupCode=randomBytes(24).toString("base64url");const hash=await bcrypt.hash(randomBytes(32).toString("hex"),12);
  const tokenHash=createHash("sha256").update(setupCode).digest("hex");
  const rows=await db`INSERT INTO admin_users(full_name,email,password_hash,role,is_active,must_set_password,setup_token_hash,setup_token_expires_at) VALUES(${name},${email},${hash},'media',true,true,${tokenHash},NOW()+INTERVAL '24 hours') RETURNING id,full_name,email,role`;
  return NextResponse.json({ok:true,user:rows[0],setupCode,expiresInHours:24},{status:201});
 }catch{return NextResponse.json({error:"Could not create account."},{status:500});}
}
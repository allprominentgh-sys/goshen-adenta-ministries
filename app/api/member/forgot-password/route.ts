import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
export const runtime = "nodejs";

async function ensureTable() {
 const sql=getDb();
 await sql`CREATE TABLE IF NOT EXISTS member_password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 )`;
 await sql`CREATE INDEX IF NOT EXISTS member_password_resets_member_idx ON member_password_resets(member_id,created_at DESC)`;
 return sql;
}
export async function POST(req:NextRequest){
 try{
  const body=await req.json();
  const email=String(body.email||"").trim().toLowerCase();
  if(!email||email.length>255||!/^\S+@\S+\.\S+$/.test(email))
   return NextResponse.json({error:"Enter a valid email address."},{status:400});
  const sql=await ensureTable();
  const members=await sql`SELECT id,email,first_name FROM members WHERE lower(email)=${email} AND is_active=TRUE LIMIT 1`;
  // Always return the same response so callers cannot discover registered email addresses.
  if(members.length){
   const member=members[0];
   const recent=await sql`SELECT id FROM member_password_resets WHERE member_id=${member.id} AND created_at>NOW()-INTERVAL '60 seconds' LIMIT 1`;
   if(!recent.length){
    const token=randomBytes(32).toString("base64url");
    const tokenHash=createHash("sha256").update(token).digest("hex");
    await sql`UPDATE member_password_resets SET used_at=NOW() WHERE member_id=${member.id} AND used_at IS NULL`;
    await sql`INSERT INTO member_password_resets(member_id,token_hash,expires_at) VALUES(${member.id},${tokenHash},NOW()+INTERVAL '30 minutes')`;
    const key=process.env.BREVO_API_KEY;
    const sender=process.env.BREVO_SENDER_EMAIL;
    if(key&&sender){
     const link="https://goshenmin-adenta.com/member/reset-password?token="+encodeURIComponent(token);
     const response=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"accept":"application/json","api-key":key,"content-type":"application/json"},body:JSON.stringify({sender:{name:process.env.BREVO_SENDER_NAME||"Goshen Ministries, Adenta",email:sender},to:[{email}],subject:"Reset your Goshen member password",htmlContent:`<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2d1740"><h2 style="color:#641095">Goshen Ministries, Adenta</h2><p>Hello ${String(member.first_name||"there").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]||c))},</p><p>We received a request to reset your member portal password.</p><p><a href="${link}" style="display:inline-block;background:#641095;color:white;padding:13px 20px;border-radius:6px;text-decoration:none">Reset my password</a></p><p>This link expires in 30 minutes and can only be used once. If you did not request this, you can ignore this email.</p></div>`})});
     if(!response.ok) console.error("Brevo password reset email failed:",response.status,await response.text());
    }else{
     console.error("Password reset email is not configured: set BREVO_API_KEY and BREVO_SENDER_EMAIL in Vercel.");
    }
   }
  }
  return NextResponse.json({ok:true,message:"If an active member account uses that email, a password reset link will be sent shortly. Please also check your spam folder."});
 }catch(error){
  console.error("Member forgot password:",error);
  return NextResponse.json({error:"Password reset is temporarily unavailable. Please try again."},{status:503});
 }
}

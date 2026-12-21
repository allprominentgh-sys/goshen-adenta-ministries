import { NextRequest,NextResponse } from "next/server";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
  const body=await req.json();
  const token=String(body.token||"");
  const password=String(body.password||"");
  const repeat=String(body.repeat_password||"");
  if(token.length<30||token.length>200)return NextResponse.json({error:"This reset link is invalid or has expired. Request a new one."},{status:400});
  if(password.length<8||password.length>200)return NextResponse.json({error:"Your new password must be at least 8 characters."},{status:400});
  if(password!==repeat)return NextResponse.json({error:"The passwords do not match."},{status:400});
  const hash=createHash("sha256").update(token).digest("hex");
  const passwordHash=await bcrypt.hash(password,12);
  const sql=getDb();
  const updated=await sql`
   WITH valid_reset AS (
    UPDATE member_password_resets SET used_at=NOW()
    WHERE token_hash=${hash} AND used_at IS NULL AND expires_at>NOW()
    RETURNING member_id
   )
   UPDATE members SET password_hash=${passwordHash},updated_at=NOW()
   FROM valid_reset WHERE members.id=valid_reset.member_id
   RETURNING members.id
  `;
  if(!updated.length)return NextResponse.json({error:"This reset link is invalid, expired or has already been used. Request a new one."},{status:400});
  return NextResponse.json({ok:true,message:"Your password has been reset. You can now sign in with your new password."});
 }catch(error){
  console.error("Member reset password:",error);
  return NextResponse.json({error:"Unable to reset your password. Please try again."},{status:503});
 }
}

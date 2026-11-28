import { NextRequest,NextResponse } from "next/server";
export const runtime="nodejs";
export async function GET(req:NextRequest){
 const reference=(req.nextUrl.searchParams.get("reference")||"").trim();
 if(!reference||reference.length>100)return NextResponse.json({error:"Enter a valid Bible reference, for example John 3:16."},{status:400});
 if(/[<>\u0000-\u001f]/.test(reference))return NextResponse.json({error:"That Bible reference is not valid."},{status:400});
 try{
  const url="https://bible-api.com/"+encodeURIComponent(reference)+"?translation=kjv";
  const response=await fetch(url,{headers:{"Accept":"application/json"},cache:"no-store",signal:AbortSignal.timeout(10000)});
  const result=await response.json();
  if(!response.ok||!Array.isArray(result.verses)||!result.verses.length)return NextResponse.json({error:result.error||"Passage not found. Check the book, chapter and verse."},{status:404});
  const text=result.verses.map((v:{verse:number;text:string})=>v.text.trim()).join("\n");
  return NextResponse.json({reference:result.reference||reference,translation:"KJV",text},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Bible lookup is temporarily unavailable. You can still paste the scripture text manually."},{status:502});}
}

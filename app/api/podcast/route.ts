import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
export const runtime="nodejs";
export async function GET(){try{const sql=getDb();const episodes=await sql`SELECT id,title,speaker,description,audio_url,external_url,cover_image_url,episode_date FROM podcast_episodes WHERE is_published=true ORDER BY episode_date DESC NULLS LAST,created_at DESC`;return NextResponse.json({episodes},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=300"}});}catch{return NextResponse.json({episodes:[]},{status:200});}}

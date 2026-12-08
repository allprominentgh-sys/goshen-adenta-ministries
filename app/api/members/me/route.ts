import {NextRequest,NextResponse} from "next/server";
import {getDb} from "@/lib/db";
import {memberCookieName,readMemberSession} from "@/lib/member-auth";
export const runtime="nodejs";
export async function GET(req:NextRequest){
 const session=await readMemberSession(req.cookies.get(memberCookieName)?.value);
 if(!session)return NextResponse.json({error:"Sign in required."},{status:401});
 try{
  const sql=getDb();
  const [members,scriptures,podcasts,live,events,announcements,notifications,submissions]=await Promise.all([
   sql`SELECT id,first_name,last_name,email,phone,membership_status,member_number FROM members WHERE id=${session.sub} AND account_enabled=TRUE LIMIT 1`,
   sql`SELECT reference,translation,scripture_text,updated_at FROM scripture_projection WHERE id=1 AND is_visible=TRUE`,
   sql`SELECT id,title,speaker,description,audio_url,external_url,cover_image_url,episode_date FROM podcast_episodes WHERE is_published=TRUE ORDER BY episode_date DESC NULLS LAST,created_at DESC LIMIT 4`,
   sql`SELECT youtube_channel_url,youtube_channel_id,live_video_id,is_live,facebook_live_url,tiktok_live_url,twitch_channel_url,other_platform_links FROM livestream_settings WHERE id=1`,
   sql`SELECT id,title,description,starts_at,ends_at,venue FROM church_events WHERE is_published=TRUE AND starts_at>=NOW()-INTERVAL '1 day' ORDER BY starts_at ASC LIMIT 8`,
   sql`SELECT id,title,body,publish_at FROM announcements WHERE is_published=TRUE AND (publish_at IS NULL OR publish_at<=NOW()) AND (expires_at IS NULL OR expires_at>NOW()) ORDER BY publish_at DESC NULLS LAST,created_at DESC LIMIT 8`,
   sql`SELECT id,title,body,notification_type,published_at FROM member_notifications WHERE (member_id=${session.sub} OR member_id IS NULL) AND (expires_at IS NULL OR expires_at>NOW()) AND published_at<=NOW() ORDER BY published_at DESC LIMIT 12`,
   sql`SELECT id,submission_type,message,status,created_at FROM member_submissions WHERE member_id=${session.sub} ORDER BY created_at DESC LIMIT 5`
  ]);
  if(!members.length)return NextResponse.json({error:"Member account not found."},{status:404});
  return NextResponse.json({member:members[0],scripture:scriptures[0]||null,podcasts,livestream:live[0]||null,events,announcements,notifications,submissions});
 }catch{return NextResponse.json({error:"Could not load your member dashboard."},{status:503});}
}

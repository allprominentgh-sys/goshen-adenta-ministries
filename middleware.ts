import { NextRequest, NextResponse } from "next/server";
import { readAdminSession } from "@/lib/auth";
import { memberCookieName, readMemberSession } from "@/lib/member-auth";
const PUBLIC_PATHS = ["/admin/login", "/admin/setup", "/pastor/login", "/media/login", "/api/admin/first-login", "/members/login", "/members/register", "/api/members/login", "/api/members/register", "/api/members/logout"];
const MEDIA_API_PATHS = ["/api/admin/podcast", "/api/admin/gallery", "/api/admin/scripture", "/api/media/livestream"];
const privileged = ["super_admin", "administrator"];
export async function middleware(request: NextRequest) {
 const path=request.nextUrl.pathname, method=request.method;
 if(PUBLIC_PATHS.includes(path)||path.startsWith("/api/admin/login")||path.startsWith("/api/admin/bootstrap"))return NextResponse.next();
 if(path==="/members"||path.startsWith("/members/")||path.startsWith("/api/members/")){
  const member=await readMemberSession(request.cookies.get(memberCookieName)?.value);
  if(!member){if(path.startsWith("/api/"))return NextResponse.json({error:"Sign in required."},{status:401});return NextResponse.redirect(new URL("/members/login",request.url));}
  return NextResponse.next();
 }
 const session=await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
 if(!session){
  if(path.startsWith("/api/"))return NextResponse.json({error:"Authentication required"},{status:401});
  const loginPath=path.startsWith("/pastor")?"/pastor/login":path.startsWith("/media")?"/media/login":"/admin/login";
  const url=new URL(loginPath,request.url);url.searchParams.set("next",path);return NextResponse.redirect(url);
 }
 const isSuper=session.role==="super_admin";
 const pastorArea=path==="/pastor"||path.startsWith("/pastor/")||path.startsWith("/api/pastor/");
 if(pastorArea&&session.role!=="pastor"){if(path.startsWith("/api/"))return NextResponse.json({error:"The Pastor Portal is reserved for the Head Pastor."},{status:403});return NextResponse.redirect(new URL(session.role==="media"?"/media":"/admin",request.url));}
 const mediaPage=path==="/media"||path.startsWith("/media/"),adminPage=path==="/admin"||path.startsWith("/admin/"),adminApi=path.startsWith("/api/admin/");
 if(mediaPage&&session.role!=="media"&&!privileged.includes(session.role)&&session.role!=="pastor")return NextResponse.redirect(new URL("/admin",request.url));
 if(adminPage&&!privileged.includes(session.role)){if(session.role==="media")return NextResponse.redirect(new URL("/media",request.url));if(session.role==="pastor")return NextResponse.redirect(new URL("/pastor",request.url));return NextResponse.json({error:"Administrative access is required."},{status:403});}
 // Super Admin is a read-only website overseer. The only authenticated write
 // permitted is creation of a first-time account through the account setup flow.
 if(isSuper&&path.startsWith("/api/")&&!["GET","HEAD","OPTIONS"].includes(method)&&path!=="/api/admin/users"){
  return NextResponse.json({error:"Super Admin has read-only website oversight permissions. Operational changes belong to the relevant administrator or department."},{status:403});
 }
 if(adminApi&&session.role==="media"&&!MEDIA_API_PATHS.includes(path))return NextResponse.json({error:"This action is not available to the Media Department."},{status:403});
 if(adminApi&&!privileged.includes(session.role)&&!(session.role==="media"&&MEDIA_API_PATHS.includes(path)))return NextResponse.json({error:"Administrative access is required."},{status:403});
 if(path.startsWith("/api/media/")&&session.role!=="media"&&!privileged.includes(session.role))return NextResponse.json({error:"Not authorised."},{status:403});
 return NextResponse.next();
}
export const config={matcher:["/admin/:path*","/api/admin/:path*","/media/:path*","/api/media/:path*","/pastor/:path*","/api/pastor/:path*","/members/:path*","/api/members/:path*"]};

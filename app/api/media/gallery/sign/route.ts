import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { readAdminSession, adminCookieName } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const session = readAdminSession(cookieStore.get(adminCookieName)?.value);
    if (!session || !["media", "super_admin"].includes(session.role)) {
      return NextResponse.json({ error: "Not authorised." }, { status: 403 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json({ error: "Cloudinary is not configured. Add the three Cloudinary environment variables in Vercel." }, { status: 503 });
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const folder = "goshen-adenta/gallery";
    const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash("sha1").update(toSign).digest("hex");
    return NextResponse.json({ cloudName, apiKey, timestamp, folder, signature });
  } catch (error) {
    console.error("Gallery upload signature:", error);
    return NextResponse.json({ error: "Unable to prepare secure image upload." }, { status: 500 });
  }
}

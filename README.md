# Goshen Adenta Ministries

Next.js church website and administration portal.

## Live
- Website: https://goshen-adenta-ministries.vercel.app
- Admin: https://goshen-adenta-ministries.vercel.app/admin
- First administrator setup: https://goshen-adenta-ministries.vercel.app/admin/setup
- Login: https://goshen-adenta-ministries.vercel.app/admin/login

## Security
Admin sessions are signed with the encrypted Vercel environment variable AUTH_SECRET and stored in an HTTP-only, secure, same-site cookie. Passwords are hashed with bcrypt. The first Super Admin is created once through the setup route using ADMIN_BOOTSTRAP_TOKEN. Never share the bootstrap token publicly. Remove ADMIN_BOOTSTRAP_TOKEN from Vercel after the first administrator is created.

## Database
Neon PostgreSQL schema is in database/schema.sql. Tables include administrator accounts, members, ministries, events, services, sermons, announcements, giving records, and livestream settings.

## Environment
DATABASE_URL, AUTH_SECRET, ADMIN_BOOTSTRAP_TOKEN. The latter should be removed after initial setup. Set NEXT_PUBLIC_YOUTUBE_CHANNEL_ID and NEXT_PUBLIC_YOUTUBE_LIVE_VIDEO_ID when the official channel details are confirmed.

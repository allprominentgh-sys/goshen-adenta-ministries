# Goshen Adenta Ministries

Next.js church website and administration portal.

## Live preview
- Website: https://goshen-adenta-ministries.vercel.app
- Admin preview: https://goshen-adenta-ministries.vercel.app/admin
- Database health: https://goshen-adenta-ministries.vercel.app/api/health

## Stack
- Next.js 15 / React 19
- Neon PostgreSQL (dedicated church database)
- Vercel deployment from GitHub main branch

## Database
The initial church schema is in `database/schema.sql`. Tables cover administrator accounts, members, ministries, ministry membership, events, service schedules, sermons, announcements, giving records, and livestream settings.

## Environment
Copy `.env.example` to `.env.local` and configure `DATABASE_URL`. Set `NEXT_PUBLIC_YOUTUBE_CHANNEL_ID` and `NEXT_PUBLIC_YOUTUBE_LIVE_VIDEO_ID` after the church channel and live stream are confirmed.

## Development
Run `npm install`, then `npm run dev`.

**Security note:** the admin page is currently a dashboard scaffold, not a production-secured admin system. Before recording real member or financial information, implement authentication, authorization, audit logging, input validation, and protected server-side CRUD routes. Do not store plaintext passwords.

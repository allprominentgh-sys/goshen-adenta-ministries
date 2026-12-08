-- Add social livestream destinations without changing existing YouTube settings or church records.
ALTER TABLE livestream_settings ADD COLUMN IF NOT EXISTS facebook_live_url TEXT;
ALTER TABLE livestream_settings ADD COLUMN IF NOT EXISTS tiktok_live_url TEXT;
ALTER TABLE livestream_settings ADD COLUMN IF NOT EXISTS twitch_channel_url TEXT;
ALTER TABLE livestream_settings ADD COLUMN IF NOT EXISTS other_platform_links JSONB NOT NULL DEFAULT '[]'::jsonb;

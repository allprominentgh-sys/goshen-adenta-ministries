-- Goshen member portal additions. Safe additive migration; existing admin and member records are preserved.
ALTER TABLE members ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS account_enabled BOOLEAN NOT NULL DEFAULT TRUE;
CREATE UNIQUE INDEX IF NOT EXISTS members_email_unique_ci ON members (LOWER(email)) WHERE email IS NOT NULL AND email <> '';
CREATE UNIQUE INDEX IF NOT EXISTS members_phone_unique ON members (phone) WHERE phone IS NOT NULL AND phone <> '';
CREATE TABLE IF NOT EXISTS member_submissions (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 submission_type VARCHAR(24) NOT NULL CHECK (submission_type IN ('prayer_request','testimony')),
 message TEXT NOT NULL,
 is_private BOOLEAN NOT NULL DEFAULT TRUE,
 status VARCHAR(24) NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewed','responded')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS member_submissions_member_idx ON member_submissions(member_id, created_at DESC);
CREATE TABLE IF NOT EXISTS member_notifications (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 member_id UUID REFERENCES members(id) ON DELETE CASCADE,
 title VARCHAR(200) NOT NULL,
 body TEXT NOT NULL,
 notification_type VARCHAR(40) NOT NULL DEFAULT 'announcement',
 event_id UUID REFERENCES church_events(id) ON DELETE CASCADE,
 published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 expires_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS member_notifications_feed_idx ON member_notifications(member_id, published_at DESC);

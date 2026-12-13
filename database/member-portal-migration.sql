-- Run once against the existing Goshen PostgreSQL database before enabling Member Portal.
ALTER TABLE members ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) NOT NULL DEFAULT 'approved';
ALTER TABLE members ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
DO $
BEGIN
 IF NOT EXISTS (
  SELECT 1 FROM pg_constraint
  WHERE conname = 'members_approval_status_check'
    AND conrelid = 'members'::regclass
 ) THEN
  ALTER TABLE members ADD CONSTRAINT members_approval_status_check
   CHECK (approval_status IN ('pending','approved','rejected'));
 END IF;
END $;
CREATE UNIQUE INDEX IF NOT EXISTS members_email_unique_lower_idx ON members (lower(email)) WHERE email IS NOT NULL AND email <> '';
CREATE UNIQUE INDEX IF NOT EXISTS members_phone_unique_idx ON members (phone) WHERE phone IS NOT NULL AND phone <> '';
CREATE TABLE IF NOT EXISTS member_testimonies (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 title VARCHAR(180) NOT NULL,
 body TEXT NOT NULL,
 is_public BOOLEAN NOT NULL DEFAULT FALSE,
 review_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','rejected')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS member_prayer_requests (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 request TEXT NOT NULL,
 is_confidential BOOLEAN NOT NULL DEFAULT TRUE,
 status VARCHAR(20) NOT NULL DEFAULT 'received' CHECK (status IN ('received','praying','closed')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS member_testimonies_member_idx ON member_testimonies(member_id,created_at DESC);
CREATE INDEX IF NOT EXISTS member_prayer_member_idx ON member_prayer_requests(member_id,created_at DESC);

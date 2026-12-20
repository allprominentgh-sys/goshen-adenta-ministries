-- Member self-service profile fields. Safe to run more than once.
ALTER TABLE members ADD COLUMN IF NOT EXISTS hobbies TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS hometown VARCHAR(160);

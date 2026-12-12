-- Additive migration: Pastor Portal scripture posts and department messages.
CREATE TABLE IF NOT EXISTS pastor_scripture_posts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 reference VARCHAR(180) NOT NULL,
 translation VARCHAR(80) NOT NULL DEFAULT 'KJV',
 scripture_text TEXT NOT NULL,
 reflection TEXT,
 is_public BOOLEAN NOT NULL DEFAULT FALSE,
 created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS pastor_scripture_posts_created_idx ON pastor_scripture_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS pastor_scripture_posts_public_idx ON pastor_scripture_posts(is_public,created_at DESC);
CREATE TABLE IF NOT EXISTS pastoral_department_messages (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 subject VARCHAR(180) NOT NULL,
 body TEXT NOT NULL,
 ministry_id UUID NOT NULL REFERENCES ministries(id) ON DELETE CASCADE,
 sent_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS pastoral_department_messages_ministry_idx ON pastoral_department_messages(ministry_id,created_at DESC);

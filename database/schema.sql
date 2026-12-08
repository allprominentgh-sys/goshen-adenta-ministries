CREATE TABLE admin_users (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), full_name VARCHAR(160) NOT NULL, email VARCHAR(255) NOT NULL UNIQUE, password_hash TEXT NOT NULL, role VARCHAR(40) NOT NULL DEFAULT 'staff' CHECK (role IN ('super_admin','pastor','administrator','finance','media','staff')), is_active BOOLEAN NOT NULL DEFAULT TRUE, last_login_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE TABLE members (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), member_number VARCHAR(40) UNIQUE, first_name VARCHAR(100) NOT NULL, last_name VARCHAR(100) NOT NULL, email VARCHAR(255), phone VARCHAR(40), date_of_birth DATE, gender VARCHAR(30), address TEXT, occupation VARCHAR(120), marital_status VARCHAR(40), membership_status VARCHAR(30) NOT NULL DEFAULT 'visitor' CHECK (membership_status IN ('visitor','new_member','member','inactive')), joined_at DATE, notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE TABLE ministries (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(160) NOT NULL UNIQUE, description TEXT, leader_member_id UUID REFERENCES members(id) ON DELETE SET NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE TABLE ministry_members (ministry_id UUID NOT NULL REFERENCES ministries(id) ON DELETE CASCADE, member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE, joined_at DATE NOT NULL DEFAULT CURRENT_DATE, role VARCHAR(80) NOT NULL DEFAULT 'member', PRIMARY KEY (ministry_id, member_id));

CREATE TABLE church_events (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), title VARCHAR(200) NOT NULL, description TEXT, event_type VARCHAR(60) NOT NULL DEFAULT 'church_event', starts_at TIMESTAMPTZ NOT NULL, ends_at TIMESTAMPTZ, venue VARCHAR(200), image_url TEXT, is_published BOOLEAN NOT NULL DEFAULT FALSE, created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE TABLE service_schedules (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), title VARCHAR(180) NOT NULL, day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), start_time TIME NOT NULL, end_time TIME, venue VARCHAR(200), description TEXT, is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE TABLE sermons (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), title VARCHAR(220) NOT NULL, speaker VARCHAR(160), summary TEXT, youtube_video_id VARCHAR(80), sermon_date DATE, thumbnail_url TEXT, is_published BOOLEAN NOT NULL DEFAULT FALSE, created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE TABLE announcements (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), title VARCHAR(220) NOT NULL, body TEXT NOT NULL, publish_at TIMESTAMPTZ, expires_at TIMESTAMPTZ, is_published BOOLEAN NOT NULL DEFAULT FALSE, created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE TABLE giving_records (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), member_id UUID REFERENCES members(id) ON DELETE SET NULL, giving_type VARCHAR(40) NOT NULL CHECK (giving_type IN ('tithe','offering','donation','pledge','other')), amount NUMERIC(12,2) NOT NULL CHECK (amount > 0), currency CHAR(3) NOT NULL DEFAULT 'GHS', payment_method VARCHAR(40), reference_code VARCHAR(120), received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), notes TEXT, recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE TABLE livestream_settings (id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1), youtube_channel_url TEXT, youtube_channel_id VARCHAR(120), live_video_id VARCHAR(120), is_live BOOLEAN NOT NULL DEFAULT FALSE, facebook_live_url TEXT, tiktok_live_url TEXT, twitch_channel_url TEXT, other_platform_links JSONB NOT NULL DEFAULT '[]'::jsonb, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

INSERT INTO livestream_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE INDEX members_name_idx ON members(last_name, first_name);

CREATE INDEX members_phone_idx ON members(phone);

CREATE INDEX church_events_starts_at_idx ON church_events(starts_at);

CREATE INDEX sermons_date_idx ON sermons(sermon_date DESC);

CREATE INDEX giving_received_at_idx ON giving_records(received_at DESC);

CREATE INDEX announcements_publish_idx ON announcements(is_published, publish_at);

CREATE TABLE IF NOT EXISTS scripture_projection (id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1), reference VARCHAR(180) NOT NULL DEFAULT '', translation VARCHAR(80) NOT NULL DEFAULT 'KJV', scripture_text TEXT NOT NULL DEFAULT '', is_visible BOOLEAN NOT NULL DEFAULT FALSE, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
INSERT INTO scripture_projection (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

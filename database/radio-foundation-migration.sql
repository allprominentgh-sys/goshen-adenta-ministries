-- Goshen Adenta Ministries: Church Radio foundation
-- Additive migration; does not alter existing podcast or livestream records.

CREATE TABLE IF NOT EXISTS radio_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  station_name VARCHAR(160) NOT NULL DEFAULT 'Goshen Church Radio',
  stream_url TEXT,
  fallback_stream_url TEXT,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  is_live BOOLEAN NOT NULL DEFAULT FALSE,
  now_playing VARCHAR(220),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO radio_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS radio_programmes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(180) NOT NULL,
  presenter VARCHAR(160),
  description TEXT,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_live_show BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS radio_programmes_schedule_idx
  ON radio_programmes (is_published, day_of_week, start_time);

-- Run once after the Member Portal migration.
CREATE TABLE IF NOT EXISTS pastoral_notifications (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 notification_type VARCHAR(20) NOT NULL CHECK (notification_type IN ('prayer','testimony')),
 submission_id UUID NOT NULL,
 message TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 read_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS pastoral_notifications_unread_idx ON pastoral_notifications(read_at, created_at DESC);

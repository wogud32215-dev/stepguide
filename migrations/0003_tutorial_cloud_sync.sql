-- Phase 3-A: 로그인 사용자용 클라우드 동기화 메타 (Auth.js users.id 와 연동)
-- 이미지 바이너리는 R2 (wrangler binding MEDIA, bucket stepguide-media)
-- Hotspot/Blur 는 image 기준 0–100% JSON (RectPercent); px 컬럼 없음

CREATE TABLE IF NOT EXISTS tutorials (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS tutorials_user_updated
  ON tutorials (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS tutorial_steps (
  id TEXT NOT NULL PRIMARY KEY,
  tutorial_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  instruction TEXT NOT NULL DEFAULT '',
  -- JSON: { x,y,width,height } 각 0–100 또는 NULL
  hotspot_json TEXT,
  -- JSON array: [{ id, x, y, width, height }, ...]
  blurs_json TEXT NOT NULL DEFAULT '[]',
  image_r2_key TEXT NOT NULL,
  image_width INTEGER NOT NULL,
  image_height INTEGER NOT NULL,
  FOREIGN KEY (tutorial_id) REFERENCES tutorials (id) ON DELETE CASCADE,
  UNIQUE (tutorial_id, sort_order)
);

CREATE INDEX IF NOT EXISTS tutorial_steps_tutorial_order
  ON tutorial_steps (tutorial_id, sort_order);
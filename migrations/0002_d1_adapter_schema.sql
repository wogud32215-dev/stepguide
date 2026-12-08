-- @auth/d1-adapter 현재 스키마 (0001은 구형 Auth 테이블 — adapter INSERT 실패 원인)
DROP TABLE IF EXISTS accounts;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS verification_tokens;
DROP TABLE IF EXISTS users;

CREATE TABLE accounts (
  id TEXT NOT NULL,
  userId TEXT NOT NULL,
  type TEXT NOT NULL,
  provider TEXT NOT NULL,
  providerAccountId TEXT NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at INTEGER,
  token_type TEXT,
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  oauth_token_secret TEXT,
  oauth_token TEXT,
  PRIMARY KEY (id)
);

CREATE TABLE sessions (
  id TEXT NOT NULL,
  sessionToken TEXT NOT NULL,
  userId TEXT NOT NULL,
  expires INTEGER NOT NULL,
  PRIMARY KEY (sessionToken)
);

CREATE TABLE users (
  id TEXT NOT NULL,
  name TEXT,
  email TEXT,
  emailVerified INTEGER,
  image TEXT,
  PRIMARY KEY (id)
);

CREATE TABLE verification_tokens (
  identifier TEXT NOT NULL,
  token TEXT NOT NULL,
  expires INTEGER NOT NULL,
  PRIMARY KEY (token)
);

CREATE INDEX IF NOT EXISTS accounts_userId ON accounts (userId);
CREATE INDEX IF NOT EXISTS accounts_provider ON accounts (provider, providerAccountId);
CREATE INDEX IF NOT EXISTS sessions_userId ON sessions (userId);
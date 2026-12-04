-- Accounts. A single account is expected, but nothing prevents more.
-- The OIDC columns stay empty until the account is linked to an identity provider.
CREATE TABLE users (
	id            INTEGER PRIMARY KEY,
	username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
	password_hash TEXT NOT NULL,
	oidc_issuer   TEXT,
	oidc_subject  TEXT,
	created_at    TEXT NOT NULL DEFAULT (datetime('now')),

	CHECK ((oidc_issuer IS NULL) = (oidc_subject IS NULL))
);

-- One identity provider account can only be linked to one user
CREATE UNIQUE INDEX idx_users_oidc ON users (oidc_issuer, oidc_subject) WHERE oidc_subject IS NOT NULL;

-- Only a hash of the session token is stored: a leaked database does not leak live sessions
CREATE TABLE sessions (
	token_hash TEXT PRIMARY KEY,
	user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	expires_at INTEGER NOT NULL,
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_sessions_user ON sessions (user_id);
CREATE INDEX idx_sessions_expiry ON sessions (expires_at);
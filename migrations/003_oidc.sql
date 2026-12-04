-- Single sign-on provider, configured from the settings page. At most one row.
CREATE TABLE oidc_config (
	id            INTEGER PRIMARY KEY CHECK (id = 1),
	enabled       INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
	issuer        TEXT NOT NULL,
	client_id     TEXT NOT NULL,
	client_secret TEXT NOT NULL
);

-- Login attempts in progress: what is needed to finish the flow when the browser comes back
CREATE TABLE oidc_flows (
	state         TEXT PRIMARY KEY,
	nonce         TEXT NOT NULL,
	code_verifier TEXT NOT NULL,
	redirect_to   TEXT NOT NULL,
	expires_at    INTEGER NOT NULL
);
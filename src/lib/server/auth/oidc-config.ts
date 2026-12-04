import { db } from '../db/index.ts';

export interface OidcConfig {
	enabled: boolean;
	issuer: string;
	clientId: string;
	clientSecret: string;
}

interface OidcRow {
	enabled: number;
	issuer: string;
	client_id: string;
	client_secret: string;
}

export function getOidcConfig(): OidcConfig | null {
	const row = db.query<OidcRow, []>('SELECT * FROM oidc_config WHERE id = 1').get();
	if (!row) return null;

	return {
		enabled: row.enabled === 1,
		issuer: row.issuer,
		clientId: row.client_id,
		clientSecret: row.client_secret
	};
}

// Only the configured and enabled provider can be used to log in
export function getActiveOidcConfig(): OidcConfig | null {
	const config = getOidcConfig();
	return config?.enabled ? config : null;
}

export function saveOidcConfig(config: OidcConfig): void {
	db.query(
		`INSERT INTO oidc_config (id, enabled, issuer, client_id, client_secret)
		VALUES (1, $enabled, $issuer, $clientId, $clientSecret)
		ON CONFLICT (id) DO UPDATE SET
			enabled = excluded.enabled, issuer = excluded.issuer,
			client_id = excluded.client_id, client_secret = excluded.client_secret`
	).run({
		enabled: config.enabled ? 1 : 0,
		issuer: config.issuer,
		clientId: config.clientId,
		clientSecret: config.clientSecret
	});
}

export function deleteOidcConfig(): void {
	db.run('DELETE FROM oidc_config');
}

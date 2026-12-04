import { db } from '../db/index.ts';

export interface User {
	id: number;
	username: string;
	oidcIssuer: string | null;
	oidcSubject: string | null;
}

interface UserRow {
	id: number;
	username: string;
	password_hash: string;
	oidc_issuer: string | null;
	oidc_subject: string | null;
}

function toUser(row: UserRow): User {
	return {
		id: row.id,
		username: row.username,
		oidcIssuer: row.oidc_issuer,
		oidcSubject: row.oidc_subject
	};
}

function isUniqueError(error: unknown): boolean {
	return error instanceof Error && error.message.includes('UNIQUE');
}

export function countUsers(): number {
	return db.query<{ count: number }, []>('SELECT COUNT(*) AS count FROM users').get()!.count;
}

export function getUser(id: number): User | null {
	const row = db.query<UserRow, { id: number }>('SELECT * FROM users WHERE id = $id').get({ id });
	return row ? toUser(row) : null;
}

// The username column is case-insensitive, so "Alexian" and "alexian" are the same account
export function findByUsername(username: string): (User & { passwordHash: string }) | null {
	const row = db
		.query<UserRow, { username: string }>('SELECT * FROM users WHERE username = $username')
		.get({ username });
	return row ? { ...toUser(row), passwordHash: row.password_hash } : null;
}

export function findByOidc(issuer: string, subject: string): User | null {
	const row = db
		.query<UserRow, { issuer: string; subject: string }>(
			'SELECT * FROM users WHERE oidc_issuer = $issuer AND oidc_subject = $subject'
		)
		.get({ issuer, subject });
	return row ? toUser(row) : null;
}

export function createUser(username: string, passwordHash: string): User {
	const result = db
		.query('INSERT INTO users (username, password_hash) VALUES ($username, $passwordHash)')
		.run({ username, passwordHash });
	return getUser(Number(result.lastInsertRowid))!;
}

// Returns false when another account already uses this name
export function setUsername(id: number, username: string): boolean {
	try {
		db.query('UPDATE users SET username = $username WHERE id = $id').run({ id, username });
		return true;
	} catch (error) {
		if (isUniqueError(error)) return false;
		throw error;
	}
}

export function getPasswordHash(id: number): string | null {
	return (
		db
			.query<{ password_hash: string }, { id: number }>(
				'SELECT password_hash FROM users WHERE id = $id'
			)
			.get({ id })?.password_hash ?? null
	);
}

export function setPasswordHash(id: number, passwordHash: string): void {
	db.query('UPDATE users SET password_hash = $passwordHash WHERE id = $id').run({
		id,
		passwordHash
	});
}

export function linkOidc(id: number, issuer: string, subject: string): void {
	db.query('UPDATE users SET oidc_issuer = $issuer, oidc_subject = $subject WHERE id = $id').run({
		id,
		issuer,
		subject
	});
}

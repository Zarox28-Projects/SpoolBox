export function hashPassword(password: string): Promise<string> {
	return Bun.password.hash(password, { algorithm: 'argon2id' });
}

// Used when the username does not exist, so an unknown user costs as much time as a wrong password
let dummyHash: Promise<string> | undefined;

export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
	if (hash === null) {
		dummyHash ??= hashPassword('spoolbox-dummy-password');
		await Bun.password.verify(password, await dummyHash);
		return false;
	}

	try {
		return await Bun.password.verify(password, hash);
	} catch {
		return false;
	}
}

// No look-alike characters (0/O, 1/l/I), so the password printed in the console is easy to copy
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export function generatePassword(length = 20): string {
	const limit = 256 - (256 % ALPHABET.length);
	let result = '';

	while (result.length < length) {
		for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
			if (byte < limit && result.length < length) result += ALPHABET[byte % ALPHABET.length];
		}
	}

	return result;
}

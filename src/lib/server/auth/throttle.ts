const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 5 * 60 * 1000;

interface Entry {
	failures: number;
	firstAt: number;
	lockedUntil: number;
}

// In memory on purpose: a restart clears it, which is fine for a self-hosted single instance
const entries = new Map<string, Entry>();

// Seconds to wait before the next attempt, 0 when the key may try
export function retryAfter(key: string, now = Date.now()): number {
	const entry = entries.get(key);
	if (!entry || entry.lockedUntil <= now) return 0;
	return Math.ceil((entry.lockedUntil - now) / 1000);
}

export function recordFailure(key: string, now = Date.now()): void {
	let entry = entries.get(key);

	if (!entry || now - entry.firstAt > WINDOW_MS) {
		entry = { failures: 0, firstAt: now, lockedUntil: 0 };
		entries.set(key, entry);
	}

	entry.failures += 1;
	if (entry.failures >= MAX_FAILURES) {
		entry.lockedUntil = now + LOCK_MS;
		entry.failures = 0;
		entry.firstAt = now;
	}
}

export function recordSuccess(key: string): void {
	entries.delete(key);
}

export function resetThrottle(): void {
	entries.clear();
}

// Pages and endpoints that stay reachable without a session. Everything else needs one.
const PUBLIC_PREFIXES = ['/auth/oidc/', '/_app/'];
const PUBLIC_EXACT = ['/login', '/health', '/favicon.ico', '/robots.txt'];

export function isPublicPath(pathname: string): boolean {
	return PUBLIC_EXACT.includes(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

export function isApiPath(pathname: string): boolean {
	return pathname === '/api' || pathname.startsWith('/api/');
}

// Only local paths are accepted, so the login page cannot be used to bounce to another site
export function safeRedirectTarget(value: string | null | undefined): string {
	if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\'))
		return '/';
	return value;
}

import { error } from '@sveltejs/kit';
import { sequence, type Handle } from '@sveltejs/kit/hooks';
import type { BrowserTheme } from '#lib/types.js';

// CSP is owned by kit.csp (nonces/hashes). Do not set Content-Security-Policy here —
// a manual header would overwrite Kit's nonce-based policy.
const SECURITY_HEADERS: Record<string, string> = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
	'Cross-Origin-Opener-Policy': 'same-origin',
	// Vercel terminates TLS; HSTS still useful for browser pin on the apex domain
	'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload'
};

export const addHeaders: Handle = async ({ event, resolve }) => {
	const { url, cookies } = event;

	// '/.well-known/appspecific/com.chrome.devtools.json'
	if (url.pathname.includes('chrome.devtools.json')) {
		return error(404, { message: 'Not found' });
	}

	const browserTheme = cookies.get('browserTheme') as BrowserTheme | undefined;
	const resolveOptions: {
		transformPageChunk?: (input: { html: string }) => string;
	} = {};
	if (browserTheme && ['dark', 'light', 'system'].includes(browserTheme)) {
		resolveOptions.transformPageChunk = ({ html }) => {
			return html.replace('data-theme=""', `data-theme="${browserTheme}"`);
		};
	}

	const response = await resolve(event, resolveOptions);
	for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
		response.headers.set(key, value);
	}
	return response;
};

export const handle: Handle = sequence(addHeaders);

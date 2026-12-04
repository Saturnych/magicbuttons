import type { Handle } from '@sveltejs/kit';
import { error } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { DEV } from 'esm-env';
import type { BrowserTheme } from '$lib/types';

const SECURITY_HEADERS: Record<string, string> = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
	'Cross-Origin-Opener-Policy': 'same-origin',
	// Scripts only from this origin (bundled FingerprintJS). Iconify + Supabase for data.
	'Content-Security-Policy': [
		"default-src 'self'",
		"script-src 'self'",
		"style-src 'self' 'unsafe-inline'",
		"img-src 'self' data:",
		"font-src 'self' data:",
		`connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.iconify.design${
			DEV ? ' ws: wss: http://localhost:* https://localhost:*' : ''
		}`,
		"frame-ancestors 'none'",
		"base-uri 'self'",
		"form-action 'self'"
	].join('; ')
};

export const addHeaders: Handle = async ({ event, resolve }) => {
	const { url, cookies } = event;

	// '/.well-known/appspecific/com.chrome.devtools.json'
	if (url.pathname.includes('.well-known')) {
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

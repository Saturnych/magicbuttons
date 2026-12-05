import { browser } from '$app/env';
import { parseJson } from '#lib/utils/index.js';
import { persistedStore, writableStore } from '#lib/utils/store.js';
import { COOKIE_TTL_MINUTES, deleteCookie, getCookie, setCookie } from '#lib/utils/cookie.js';
import type { BrowserTheme, VisitorInfo } from '#lib/types.js';

const lsGet = (key: string): string =>
	browser && typeof localStorage !== 'undefined' ? localStorage.getItem(key) || '' : '';

const lsSet = (key: string, value: string): void => {
	if (browser && typeof localStorage !== 'undefined') localStorage.setItem(key, value);
};

const readTheme = (): BrowserTheme => {
	const raw = lsGet('browserTheme');
	return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : null;
};

export const alertId = persistedStore(
	() => lsGet('alertId'),
	(value) => lsSet('alertId', value || '')
);

export const browserTheme = persistedStore<BrowserTheme>(
	() => readTheme(),
	(value) => {
		if (!browser) return;
		lsSet('browserTheme', value || '');
		if (value) setCookie('browserTheme', value, COOKIE_TTL_MINUTES);
		else deleteCookie('browserTheme');
	}
);

export const uid = persistedStore(
	() => {
		if (!browser) return '';
		return lsGet('uid') || getCookie('uid') || '';
	},
	(value) => {
		if (!browser) return;
		lsSet('uid', value || '');
		// Do not deleteCookie on empty — subscribe fires '' before fingerprint is ready
		if (value) setCookie('uid', value, COOKIE_TTL_MINUTES);
	}
);

export const fp2 = persistedStore(
	() => lsGet('fp2'),
	(value) => lsSet('fp2', value || '')
);

export const logs = persistedStore<string[]>(
	() => parseJson<string[]>(lsGet('logs') || '[]', []) ?? [],
	(value) => lsSet('logs', JSON.stringify(Array.isArray(value) && value.length > 0 ? value : []))
);

/** Server-assigned visitor row (id / show-button flag), filled after /api/fingerprint. */
export const visitor = writableStore<VisitorInfo>({
	id: '',
	fingerprint: '',
	name: ''
});

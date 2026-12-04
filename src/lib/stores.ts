import { browser } from '$app/env';
import { parseJson } from '#lib/utils/index.js';
import { useSharedStore, writableStore } from '#lib/utils/store.js';
import { COOKIE_TTL_MINUTES, deleteCookie, getCookie, setCookie } from '#lib/utils/cookie.js';
import type { BrowserTheme, VisitorInfo } from '#lib/types.js';

const useAlertId = () =>
	useSharedStore<object, string>('alertId', writableStore<string>, () =>
		browser && localStorage ? localStorage.getItem('alertId') || '' : ''
	);

export const alertId = useAlertId();
alertId.subscribe((value) => {
	if (browser && localStorage) localStorage.setItem('alertId', !!value ? value : '');
	return value;
});

const useBrowserTheme = () =>
	useSharedStore<object, BrowserTheme>('browserTheme', writableStore<BrowserTheme>, () =>
		browser && localStorage ? localStorage.getItem('browserTheme') || '' : ''
	);

export const browserTheme = useBrowserTheme();
browserTheme.subscribe((value) => {
	if (browser) {
		if (localStorage) localStorage.setItem('browserTheme', !!value ? value : '');
		if (!!value) {
			setCookie('browserTheme', value, COOKIE_TTL_MINUTES);
		} else {
			deleteCookie('browserTheme');
		}
	}
	return value;
});

const useUid = () =>
	useSharedStore<object, string>('uid', writableStore<string>, () => {
		if (!browser) return '';
		const fromLs = localStorage?.getItem('uid') || '';
		if (fromLs) return fromLs;
		return getCookie('uid') || '';
	});

export const uid = useUid();
uid.subscribe((value) => {
	if (!browser) return value;
	if (localStorage) localStorage.setItem('uid', value || '');
	if (value) {
		setCookie('uid', value, COOKIE_TTL_MINUTES);
	}
	// Do not deleteCookie on empty — subscribe fires '' before fingerprint is ready
	return value;
});

const useFp2 = () =>
	useSharedStore<object, string>('fp2', writableStore<string>, () =>
		browser && localStorage ? localStorage.getItem('fp2') || '' : ''
	);

export const fp2 = useFp2();
fp2.subscribe((value) => {
	if (browser && localStorage) localStorage.setItem('fp2', !!value ? value : '');
	return value;
});

const useLogs = () =>
	useSharedStore<object, string[]>('logs', writableStore<string[]>, () =>
		browser && localStorage ? parseJson(localStorage.getItem('logs') || '[]') : []
	);

export const logs = useLogs();
logs.subscribe((value) => {
	if (browser && localStorage)
		localStorage.setItem(
			'logs',
			JSON.stringify(Array.isArray(value) && value?.length > 0 ? value : [])
		);
	return value;
});

/** Server-assigned visitor row (id / show-button flag), filled after /api/fingerprint. */
export const visitor = writableStore<VisitorInfo>({
	id: '',
	fingerprint: '',
	name: ''
});

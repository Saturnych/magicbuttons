import { browser } from '$app/environment';

/** Shared cookie lifetime: 10_000 minutes ≈ 6.9 days (not hours). */
export const COOKIE_TTL_MINUTES = 10_000;
export const COOKIE_MAX_AGE_SEC = COOKIE_TTL_MINUTES * 60;

// GET COOKIE
export const getCookie = (name: string): string => {
	if (browser) {
		let cookieName: string = name + '=';
		let decodedCookie = decodeURIComponent(document.cookie);
		let ca: string[] = decodedCookie.split(';');
		for (let i = 0; i < ca.length; i++) {
			let c: string = ca[i];
			while (c.charAt(0) == ' ') {
				c = c.substring(1);
			}
			if (c.indexOf(cookieName) == 0) {
				try {
					return decodeURIComponent(c.substring(cookieName.length, c.length));
				} catch {
					return c.substring(cookieName.length, c.length);
				}
			}
		}
	}
	return '';
};

// SET COOKIE (client-side; not HttpOnly — keep values non-sensitive)
export const setCookie = (
	name: string,
	value: string,
	expMinutes: number = COOKIE_TTL_MINUTES,
	secure: boolean = true,
	path: string = '/',
	sameSite: 'Strict' | 'Lax' | 'None' = 'Lax'
): void => {
	if (browser) {
		const d: Date = new Date();
		d.setTime(d.getTime() + expMinutes * 60 * 1000);
		const parts = [
			`${name}=${encodeURIComponent(value)}`,
			`expires=${d.toUTCString()}`,
			`path=${path}`,
			`SameSite=${sameSite}`,
			`Max-Age=${Math.floor(expMinutes * 60)}`
		];
		if (secure || sameSite === 'None') parts.push('Secure');
		document.cookie = parts.join(';');
	}
};

// DELETE COOKIE
export const deleteCookie = (name: string, path: string = '/'): void => {
	if (browser) {
		document.cookie = `${name}=;path=${path}; Max-Age=-99999999;`;
	}
};

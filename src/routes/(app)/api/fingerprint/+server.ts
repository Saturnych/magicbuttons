import type { RequestHandler } from '@sveltejs/kit';
import { getOrCreateFingerprint, isValidFingerprint } from '#lib/utils/fingerprints.js';
import { isDivisible, returnJson } from '#lib/utils/index.js';
import { COOKIE_MAX_AGE_SEC } from '#lib/utils/cookie.js';
import { enforceRateLimit, FINGERPRINT_RATE } from '#lib/utils/rate-limit.js';
import { EVENT_NAME } from '#lib/vars/public.js';
import ENV from '#lib/vars/private.js';

const { DEVISION_NUM = 10 } = ENV;

export const POST: RequestHandler = async (event) => {
	const limited = enforceRateLimit(event, 'fingerprint', FINGERPRINT_RATE);
	if (limited) return limited;

	const { request, cookies } = event;
	try {
		const body = await request.json().catch(() => ({}));
		const fingerprint =
			(typeof body?.fingerprint === 'string' && body.fingerprint) ||
			cookies.get('uid') ||
			'';

		if (!isValidFingerprint(fingerprint)) {
			return returnJson({ error: true }, 400, 'Invalid fingerprint', false);
		}

		const row = await getOrCreateFingerprint(fingerprint);
		if (!row) {
			return returnJson({ error: true }, 500, 'Failed to persist fingerprint', false);
		}

		cookies.set('uid', fingerprint, {
			path: '/',
			httpOnly: false,
			secure: true,
			sameSite: 'lax',
			maxAge: COOKIE_MAX_AGE_SEC
		});

		const devisionNum = Number(DEVISION_NUM);
		// `id` in the payload is the visitor ordinal (n), not BIGSERIAL pk
		return returnJson({
			id: row.n,
			fingerprint: row.fingerprint,
			name: isDivisible(row.n, devisionNum) ? EVENT_NAME : ''
		});
	} catch (err) {
		console.error('POST /api/fingerprint:', err);
		return returnJson({ error: true }, 500, 'Server Error', false);
	}
};

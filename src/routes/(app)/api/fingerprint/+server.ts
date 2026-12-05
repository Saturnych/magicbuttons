import type { RequestHandler } from '@sveltejs/kit';
import { isValidFingerprint, shouldShowButton } from '#lib/utils/fingerprints.js';
import { returnJson } from '#lib/utils/index.js';
import { COOKIE_MAX_AGE_SEC } from '#lib/utils/cookie.js';
import { enforceRateLimit, FINGERPRINT_RATE } from '#lib/utils/rate-limit.js';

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

		const decision = await shouldShowButton(fingerprint);
		if (!decision) {
			return returnJson({ error: true }, 500, 'Failed to persist fingerprint', false);
		}

		cookies.set('uid', fingerprint, {
			path: '/',
			// httpOnly: JS must not read this cookie; client keeps a copy in localStorage for UX/SSE Bearer fallback
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			maxAge: COOKIE_MAX_AGE_SEC
		});

		const { row, name } = decision;
		// `id` in the payload is the visitor ordinal (n), not BIGSERIAL pk
		return returnJson({
			id: row.n,
			fingerprint: row.fingerprint,
			name
		});
	} catch (err) {
		console.error('POST /api/fingerprint:', err);
		return returnJson({ error: true }, 500, 'Server Error', false);
	}
};

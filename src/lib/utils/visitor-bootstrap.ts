import Fingerprint2 from 'fingerprintjs2';
import { fp2, uid, visitor } from '#lib/stores.js';
import { delay, hashWithTextEncoder, parseFingerprint2, parseJson } from '#lib/utils/index.js';
import { isValidFingerprint } from '#lib/utils/fingerprint-id.js';
import { DEBUG } from '#lib/vars/public.js';
import type { VisitorInfo } from '#lib/types.js';

type FingerprintPayload = {
	data?: VisitorInfo & { id?: number | string };
	id?: number | string;
	fingerprint?: string;
	name?: string;
};

const applyVisitorResponse = (res: Response, payload: FingerprintPayload | undefined, fallbackId: string) => {
	const data =
		payload?.data ??
		(payload?.id != null
			? {
					id: payload.id,
					fingerprint: payload.fingerprint,
					name: payload.name
				}
			: undefined);

	if (res.ok && data?.id != null) {
		const fingerprint = data.fingerprint || fallbackId;
		if (isValidFingerprint(fingerprint)) {
			fp2.set(fingerprint);
			if (uid.get() !== fingerprint) uid.update(fingerprint);
		}
		visitor.set({
			id: String(data.id),
			fingerprint: fingerprint || fallbackId,
			name: data.name || ''
		});
		if (DEBUG) console.log('persist fingerprint:', res.status, data.id);
		return true;
	}
	if (DEBUG) console.log('persist fingerprint failed:', res.status, payload);
	return false;
};

/** POST fingerprint (or empty body to resolve via httpOnly cookie). */
export const persistVisitorId = async (visitorId: string = ''): Promise<boolean> => {
	const bodyFingerprint = isValidFingerprint(visitorId) ? visitorId : '';
	if (bodyFingerprint) {
		fp2.set(bodyFingerprint);
		if (uid.get() !== bodyFingerprint) uid.update(bodyFingerprint);
	}

	try {
		const res = await fetch('/api/fingerprint', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: 'same-origin',
			body: JSON.stringify(bodyFingerprint ? { fingerprint: bodyFingerprint } : {})
		});
		const payload = parseJson<FingerprintPayload>(await res.text());
		return applyVisitorResponse(res, payload, bodyFingerprint);
	} catch (err) {
		console.error('persist fingerprint failed:', err);
		return false;
	}
};

const computeFingerprint2 = (): Promise<string> =>
	new Promise((resolve, reject) => {
		try {
			Fingerprint2.get((comps) => {
				const { hash } = parseFingerprint2(comps);
				resolve(hashWithTextEncoder(hash).padStart(16, '0'));
			});
		} catch (err) {
			reject(err);
		}
	});

/**
 * Re-sync client uid after localStorage wipe (other tab / clear()).
 * Prefers httpOnly cookie via API; otherwise recomputes FingerprintJS2.
 */
export const restoreVisitorAfterStorageClear = async (): Promise<void> => {
	uid.update('');
	fp2.set('');
	visitor.set({ id: '', fingerprint: '', name: '' });

	// Cookie may still identify the visitor
	if (await persistVisitorId('')) return;

	try {
		const hash = await computeFingerprint2();
		if (DEBUG) console.log('fp2Hash (restore):', hash);
		await persistVisitorId(hash);
	} catch (err) {
		console.error('Fingerprint2 restore failed:', err);
		const fallback = `fp${crypto.randomUUID().replace(/-/g, '')}`.slice(0, 32);
		await persistVisitorId(fallback);
	}
};

/** Initial page bootstrap: existing LS id, or compute fingerprint after idle. */
export const bootstrapVisitor = (onDone: () => void): (() => void) => {
	let cancelled = false;

	const finish = () => {
		if (!cancelled) onDone();
	};

	const run = async () => {
		const existing = uid.get();
		if (isValidFingerprint(existing)) {
			await persistVisitorId(existing);
			finish();
			return;
		}

		// LS empty (e.g. cleared) but httpOnly cookie may still identify the visitor
		if (await persistVisitorId('')) {
			finish();
			return;
		}

		const startFp = () => {
			if (cancelled) return;
			void (async () => {
				try {
					const hash = await computeFingerprint2();
					if (cancelled) return;
					if (DEBUG) console.log('fp2Hash:', hash);
					await persistVisitorId(hash);
				} catch (err) {
					console.error('Fingerprint2 failed:', err);
					if (cancelled) return;
					const current = uid.get();
					if (isValidFingerprint(current)) await persistVisitorId(current);
					else {
						const fallback = `fp${crypto.randomUUID().replace(/-/g, '')}`.slice(0, 32);
						await persistVisitorId(fallback);
					}
				} finally {
					finish();
				}
			})();
		};

		if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
			window.requestIdleCallback(() => delay(startFp, 300));
		} else {
			delay(startFp, 300);
		}
	};

	void run();

	const timeout = delay(finish, 8000);
	return () => {
		cancelled = true;
		clearTimeout(timeout);
	};
};

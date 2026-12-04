import { supabaseAdminClient } from '$lib/utils/supabase';
import { isValidFingerprint } from '$lib/utils/fingerprint-id';
import ENV from '$lib/vars/private';

export { isValidFingerprint } from '$lib/utils/fingerprint-id';

const { DEBUG } = ENV;

export type FingerprintRow = {
	id: number;
	uid: string;
	fingerprint: string;
};

const fingerprintSelect = 'id, uid, fingerprint';

const redact = (fingerprint: string): string =>
	fingerprint.length <= 8 ? '********' : `${fingerprint.slice(0, 4)}…${fingerprint.slice(-4)}`;

const toRow = (data: { id: number | string; uid: string; fingerprint: string }): FingerprintRow => ({
	...data,
	id: Number(data.id)
});

/**
 * Look up an active fingerprint row. Returns null if missing or invalid.
 */
export const findFingerprint = async (
	fingerprint: string
): Promise<FingerprintRow | null> => {
	if (!isValidFingerprint(fingerprint)) return null;

	const { data, error } = await supabaseAdminClient
		.from('mb_fingerprints')
		.select(fingerprintSelect)
		.eq('fingerprint', fingerprint)
		.is('deleted_at', null)
		.maybeSingle();

	if (DEBUG) console.log('findFingerprint:', { fingerprint: redact(fingerprint), data, error });
	if (error) {
		console.error('findFingerprint error:', error);
		return null;
	}
	return data ? toRow(data) : null;
};

/**
 * Get existing fingerprint or insert one.
 * Insert + unique-violation retry (more reliable than upsert+ignoreDuplicates).
 */
export const getOrCreateFingerprint = async (
	fingerprint: string
): Promise<FingerprintRow | null> => {
	if (!isValidFingerprint(fingerprint)) return null;

	const existing = await findFingerprint(fingerprint);
	if (existing) return existing;

	const { data, error } = await supabaseAdminClient
		.from('mb_fingerprints')
		.insert({ fingerprint })
		.select(fingerprintSelect)
		.maybeSingle();

	if (DEBUG)
		console.log('getOrCreateFingerprint insert:', {
			fingerprint: redact(fingerprint),
			data,
			error
		});

	if (data) return toRow(data);

	// Unique race: another request inserted the same fingerprint
	if (error?.code === '23505') {
		return findFingerprint(fingerprint);
	}

	if (error) {
		console.error('getOrCreateFingerprint insert error:', error);
		// Last chance re-read (e.g. replica lag / partial success)
		return findFingerprint(fingerprint);
	}

	return null;
};

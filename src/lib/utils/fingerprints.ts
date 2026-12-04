import { supabaseAdminClient } from '#lib/utils/supabase.js';
import { isValidFingerprint } from '#lib/utils/fingerprint-id.js';
import ENV from '#lib/vars/private.js';

export { isValidFingerprint } from '#lib/utils/fingerprint-id.js';

const { DEBUG } = ENV;

export type FingerprintRow = {
	/** DB primary key (BIGSERIAL — may have gaps). */
	id: number;
	/** 1-based ordinal among active (non-deleted) rows by id order. */
	n: number;
	uid: string;
	fingerprint: string;
};

const fingerprintSelect = 'id, uid, fingerprint';

const redact = (fingerprint: string): string =>
	fingerprint.length <= 8 ? '********' : `${fingerprint.slice(0, 4)}…${fingerprint.slice(-4)}`;

/**
 * Visitor number = count of active fingerprints with id <= this row.
 * Stable vs BIGSERIAL gaps from failed inserts / hard deletes.
 */
export const countVisitorOrdinal = async (dbId: number): Promise<number> => {
	const { count, error } = await supabaseAdminClient
		.from('mb_fingerprints')
		.select('*', { count: 'exact', head: true })
		.lte('id', dbId)
		.is('deleted_at', null);

	if (error) {
		console.error('countVisitorOrdinal error:', error);
		return 0;
	}
	return count ?? 0;
};

const toRow = async (data: {
	id: number | string;
	uid: string;
	fingerprint: string;
}): Promise<FingerprintRow> => {
	const id = Number(data.id);
	const n = await countVisitorOrdinal(id);
	return { id, n, uid: data.uid, fingerprint: data.fingerprint };
};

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
	return data ? await toRow(data) : null;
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

	if (data) return await toRow(data);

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

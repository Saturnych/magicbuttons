import { supabaseAdminClient } from '$lib/utils/supabase';
import ENV from '$lib/vars/private';

const { DEBUG } = ENV;

export type FingerprintRow = {
	id: number;
	uid: string;
	fingerprint: string;
};

const fingerprintSelect = 'id, uid, fingerprint';

/** Matches DB CHECK + blocks empty / oversized / injection-prone tokens. */
const FINGERPRINT_RE = /^[A-Za-z0-9_-]{8,256}$/;

export const isValidFingerprint = (fingerprint: unknown): fingerprint is string =>
	typeof fingerprint === 'string' && FINGERPRINT_RE.test(fingerprint);

const redact = (fingerprint: string): string =>
	fingerprint.length <= 8 ? '********' : `${fingerprint.slice(0, 4)}…${fingerprint.slice(-4)}`;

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
	return data ? { ...data, id: Number(data.id) } : null;
};

/**
 * Get existing fingerprint or insert one.
 * Relies on UNIQUE(fingerprint); concurrent inserts resolve via re-select.
 */
export const getOrCreateFingerprint = async (
	fingerprint: string
): Promise<FingerprintRow | null> => {
	if (!isValidFingerprint(fingerprint)) return null;

	const existing = await findFingerprint(fingerprint);
	if (existing) return existing;

	const { data, error } = await supabaseAdminClient
		.from('mb_fingerprints')
		.upsert(
			{ fingerprint },
			{
				onConflict: 'fingerprint',
				ignoreDuplicates: true
			}
		)
		.select(fingerprintSelect)
		.maybeSingle();

	if (DEBUG)
		console.log('getOrCreateFingerprint upsert:', {
			fingerprint: redact(fingerprint),
			data,
			error
		});

	if (error) {
		// Unique race or other insert conflict — fall through to re-select
		console.error('getOrCreateFingerprint upsert error:', error);
	}

	if (data) return { ...data, id: Number(data.id) };

	// ignoreDuplicates: conflict returns no row; re-read the winner
	return findFingerprint(fingerprint);
};

/** Matches DB CHECK + blocks empty / oversized / injection-prone tokens. */
export const FINGERPRINT_RE = /^[A-Za-z0-9_-]{8,256}$/;

export const isValidFingerprint = (fingerprint: unknown): fingerprint is string =>
	typeof fingerprint === 'string' && FINGERPRINT_RE.test(fingerprint);

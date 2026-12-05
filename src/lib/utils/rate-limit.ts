import { json } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';

type Bucket = { count: number; resetAt: number };

/** Fixed-window counters. Per-instance only — fine for demo; not shared across Vercel isolates. */
const buckets = new Map<string, Bucket>();

const PRUNE_EVERY = 200;
let hitsSincePrune = 0;

const pruneExpired = (now: number): void => {
	for (const [key, bucket] of buckets) {
		if (bucket.resetAt <= now) buckets.delete(key);
	}
};

export type RateLimitOptions = {
	/** Max requests per window */
	limit: number;
	/** Window length in ms */
	windowMs: number;
};

export type RateLimitResult = {
	allowed: boolean;
	limit: number;
	remaining: number;
	retryAfterSec: number;
};

/**
 * Consume one slot in a fixed window keyed by `key`.
 * Returns whether the request is allowed and Retry-After when blocked.
 */
export const consumeRateLimit = (
	key: string,
	{ limit, windowMs }: RateLimitOptions,
	now: number = Date.now()
): RateLimitResult => {
	hitsSincePrune += 1;
	if (hitsSincePrune >= PRUNE_EVERY) {
		hitsSincePrune = 0;
		pruneExpired(now);
	}

	let bucket = buckets.get(key);
	if (!bucket || bucket.resetAt <= now) {
		bucket = { count: 0, resetAt: now + windowMs };
		buckets.set(key, bucket);
	}

	bucket.count += 1;
	const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
	const allowed = bucket.count <= limit;

	return {
		allowed,
		limit,
		remaining: Math.max(0, limit - bucket.count),
		retryAfterSec
	};
};

/** Test / admin helper — clears all windows. */
export const resetRateLimitStore = (): void => {
	buckets.clear();
	hitsSincePrune = 0;
};

/** Best-effort client IP (Vercel / proxy headers, then Kit). */
export const clientIp = (event: Pick<RequestEvent, 'getClientAddress' | 'request'>): string => {
	try {
		const addr = event.getClientAddress();
		if (addr) return addr;
	} catch {
		/* adapter may not expose address in some runtimes */
	}

	const fwd = event.request.headers.get('x-forwarded-for');
	if (fwd) {
		const first = fwd.split(',')[0]?.trim();
		if (first) return first;
	}

	return event.request.headers.get('x-real-ip')?.trim() || 'unknown';
};

const rateLimitHeaders = (result: RateLimitResult): Record<string, string> => {
	const headers: Record<string, string> = {
		'X-RateLimit-Limit': String(result.limit),
		'X-RateLimit-Remaining': String(result.remaining)
	};
	if (!result.allowed) {
		headers['Retry-After'] = String(result.retryAfterSec);
	}
	return headers;
};

/** Returns a 429 Response when the limit is exceeded, otherwise null. */
export const enforceRateLimit = (
	event: Pick<RequestEvent, 'getClientAddress' | 'request'>,
	scope: string,
	options: RateLimitOptions
): Response | null => {
	const result = consumeRateLimit(`${scope}:${clientIp(event)}`, options);
	if (result.allowed) return null;

	return json(
		{
			data: { error: true },
			message: 'Too Many Requests',
			status: 429,
			success: false
		},
		{ status: 429, headers: rateLimitHeaders(result) }
	);
};

/** Sensible defaults for this app’s public endpoints. */
export const FINGERPRINT_RATE = { limit: 30, windowMs: 60_000 } as const;
export const SSE_RATE = { limit: 15, windowMs: 60_000 } as const;

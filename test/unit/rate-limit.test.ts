import { afterEach, describe, expect, it } from 'vitest';
import {
	clientIp,
	consumeRateLimit,
	enforceRateLimit,
	resetRateLimitStore
} from '#lib/utils/rate-limit.js';

afterEach(() => {
	resetRateLimitStore();
});

describe('consumeRateLimit', () => {
	it('allows up to limit then blocks until window resets', () => {
		const opts = { limit: 3, windowMs: 60_000 };
		const t0 = 1_000_000;

		expect(consumeRateLimit('k', opts, t0).allowed).toBe(true);
		expect(consumeRateLimit('k', opts, t0 + 1).allowed).toBe(true);
		expect(consumeRateLimit('k', opts, t0 + 2).allowed).toBe(true);

		const blocked = consumeRateLimit('k', opts, t0 + 3);
		expect(blocked.allowed).toBe(false);
		expect(blocked.remaining).toBe(0);
		expect(blocked.retryAfterSec).toBeGreaterThan(0);

		const afterReset = consumeRateLimit('k', opts, t0 + 60_000);
		expect(afterReset.allowed).toBe(true);
		expect(afterReset.remaining).toBe(2);
	});

	it('isolates keys', () => {
		const opts = { limit: 1, windowMs: 60_000 };
		expect(consumeRateLimit('a', opts, 0).allowed).toBe(true);
		expect(consumeRateLimit('a', opts, 1).allowed).toBe(false);
		expect(consumeRateLimit('b', opts, 1).allowed).toBe(true);
	});
});

describe('clientIp', () => {
	it('prefers getClientAddress', () => {
		expect(
			clientIp({
				getClientAddress: () => '1.2.3.4',
				request: new Request('https://example.com')
			})
		).toBe('1.2.3.4');
	});

	it('falls back to x-forwarded-for', () => {
		expect(
			clientIp({
				getClientAddress: () => {
					throw new Error('unavailable');
				},
				request: new Request('https://example.com', {
					headers: { 'x-forwarded-for': '9.9.9.9, 8.8.8.8' }
				})
			})
		).toBe('9.9.9.9');
	});
});

describe('enforceRateLimit', () => {
	it('returns 429 with Retry-After when exceeded', async () => {
		const event = {
			getClientAddress: () => '10.0.0.1',
			request: new Request('https://example.com')
		};
		const opts = { limit: 1, windowMs: 30_000 };

		expect(enforceRateLimit(event, 'test', opts)).toBeNull();

		const res = enforceRateLimit(event, 'test', opts);
		expect(res).not.toBeNull();
		expect(res!.status).toBe(429);
		expect(res!.headers.get('Retry-After')).toBeTruthy();

		const body = await res!.json();
		expect(body.success).toBe(false);
		expect(body.message).toBe('Too Many Requests');
	});
});

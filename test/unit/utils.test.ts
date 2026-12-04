import { describe, expect, it } from 'vitest';
import {
	hashCode,
	hashWithTextEncoder,
	isDivisible,
	isNumeric,
	isValidUrl,
	parseFingerprint2,
	parseJson,
	toFiniteNumber
} from '#lib/utils/index.js';
import { isValidFingerprint } from '#lib/utils/fingerprint-id.js';

describe('isNumeric', () => {
	it('accepts finite numbers and numeric strings', () => {
		expect(isNumeric(42)).toBe(true);
		expect(isNumeric(0)).toBe(true);
		expect(isNumeric('10')).toBe(true);
		expect(isNumeric(' 3.14 ')).toBe(true);
	});

	it('rejects non-numeric values', () => {
		expect(isNumeric(NaN)).toBe(false);
		expect(isNumeric(Infinity)).toBe(false);
		expect(isNumeric('')).toBe(false);
		expect(isNumeric('  ')).toBe(false);
		expect(isNumeric('abc')).toBe(false);
		expect(isNumeric(true)).toBe(false);
		expect(isNumeric(null)).toBe(false);
		expect(isNumeric(undefined)).toBe(false);
	});
});

describe('toFiniteNumber', () => {
	it('coerces valid values', () => {
		expect(toFiniteNumber(10)).toBe(10);
		expect(toFiniteNumber('10')).toBe(10);
		expect(toFiniteNumber('-3')).toBe(-3);
	});

	it('returns null for invalid values', () => {
		expect(toFiniteNumber('x')).toBeNull();
		expect(toFiniteNumber('')).toBeNull();
		expect(toFiniteNumber(NaN)).toBeNull();
		expect(toFiniteNumber({})).toBeNull();
	});
});

describe('isDivisible', () => {
	it('returns true for integer multiples', () => {
		expect(isDivisible(10, 10)).toBe(true);
		expect(isDivisible(20, 10)).toBe(true);
		expect(isDivisible('30', '10')).toBe(true);
		expect(isDivisible(0, 10)).toBe(true);
	});

	it('returns false for non-multiples and bad input', () => {
		expect(isDivisible(11, 10)).toBe(false);
		expect(isDivisible(10.5, 10)).toBe(false);
		expect(isDivisible(10, 0)).toBe(false);
		expect(isDivisible('x', 10)).toBe(false);
		expect(isDivisible(10, 2.5)).toBe(false);
	});

	it('defaults divisor to 10', () => {
		expect(isDivisible(10)).toBe(true);
		expect(isDivisible(7)).toBe(false);
	});
});

describe('isValidUrl', () => {
	it('validates absolute URLs', () => {
		expect(isValidUrl('https://example.com')).toBe(true);
		expect(isValidUrl('ftp://example.com')).toBe(true);
		expect(isValidUrl('not a url')).toBe(false);
	});

	it('optionally requires http(s)', () => {
		expect(isValidUrl('https://example.com', true)).toBe(true);
		expect(isValidUrl('ftp://example.com', true)).toBe(false);
	});
});

describe('parseJson', () => {
	it('parses valid JSON', () => {
		expect(parseJson('{"a":1}')).toEqual({ a: 1 });
		expect(parseJson('[1,2]')).toEqual([1, 2]);
	});

	it('returns fallback on invalid JSON', () => {
		expect(parseJson('nope')).toBeUndefined();
		expect(parseJson('nope', [])).toEqual([]);
	});
});

describe('hash helpers', () => {
	it('hashCode is stable for the same input', () => {
		expect(hashCode('abc')).toBe(hashCode('abc'));
		expect(hashCode('abc')).not.toBe(hashCode('abd'));
		expect(hashCode('')).toBe(0);
	});

	it('hashWithTextEncoder returns hex bytes', () => {
		expect(hashWithTextEncoder('A')).toBe('41');
		expect(hashWithTextEncoder('A', ':')).toBe('41');
		expect(hashWithTextEncoder('AB', '-')).toBe('41-42');
	});
});

describe('parseFingerprint2', () => {
	it('aggregates components into a hash string', () => {
		const result = parseFingerprint2([
			{ key: 'userAgent', value: 'test' },
			{ key: 'language', value: 'en' }
		]);
		expect(result.components).toEqual({ userAgent: 'test', language: 'en' });
		expect(result.hash).toMatch(/^-?\d+$/);
	});

	it('handles empty input', () => {
		expect(parseFingerprint2()).toEqual({ components: {}, hash: '0' });
		expect(parseFingerprint2([])).toEqual({ components: {}, hash: '0' });
	});
});

describe('isValidFingerprint', () => {
	it('accepts safe tokens', () => {
		expect(isValidFingerprint('abcd1234')).toBe(true);
		expect(isValidFingerprint('A-B_c9'.padEnd(8, 'x'))).toBe(true);
		expect(isValidFingerprint('a'.repeat(256))).toBe(true);
	});

	it('rejects invalid tokens', () => {
		expect(isValidFingerprint('short')).toBe(false);
		expect(isValidFingerprint('a'.repeat(257))).toBe(false);
		expect(isValidFingerprint('bad token!')).toBe(false);
		expect(isValidFingerprint('')).toBe(false);
		expect(isValidFingerprint(null)).toBe(false);
		expect(isValidFingerprint(12345678)).toBe(false);
	});
});

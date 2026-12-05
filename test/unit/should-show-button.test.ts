import { describe, expect, it } from 'vitest';
import { buttonEventName, shouldShowButtonForOrdinal } from '#lib/utils/show-button.js';

describe('shouldShowButtonForOrdinal', () => {
	it('shows every N-th visitor', () => {
		expect(shouldShowButtonForOrdinal(10, 10)).toBe(true);
		expect(shouldShowButtonForOrdinal(20, 10)).toBe(true);
		expect(shouldShowButtonForOrdinal(7, 10)).toBe(false);
		expect(shouldShowButtonForOrdinal(0, 10)).toBe(true);
	});
});

describe('buttonEventName', () => {
	it('returns event name only when ordinal qualifies', () => {
		expect(buttonEventName(10, 10, 'Magic')).toBe('Magic');
		expect(buttonEventName(7, 10, 'Magic')).toBe('');
	});
});

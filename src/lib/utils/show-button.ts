import { isDivisible } from '#lib/utils/index.js';

/** Pure rule: every `divisor`-th visitor ordinal sees the magic button. */
export const shouldShowButtonForOrdinal = (
	n: number,
	divisor: number = 10
): boolean => isDivisible(n, divisor);

/** Event name when the ordinal qualifies, else ''. */
export const buttonEventName = (
	n: number,
	divisor: number,
	eventName: string
): string => (shouldShowButtonForOrdinal(n, divisor) ? eventName : '');

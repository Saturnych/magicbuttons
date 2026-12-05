import { json } from '@sveltejs/kit';

export const returnJson = (
	data: Record<string, any> = {},
	status: number = 200,
	message: string = 'OK',
	success: boolean = true
): Response => json({ data, message, status, success }, { status });

export const delay = (cb: () => void, ms: number = 0): ReturnType<typeof setTimeout> =>
	setTimeout(() => cb(), ms);

export const sleep = async (ms: number = 0) => new Promise((resolve) => setTimeout(resolve, ms));

/** True for finite numbers or non-empty numeric strings (e.g. "42", 42). */
export const isNumeric = (n: unknown): boolean => {
	if (typeof n === 'number') return Number.isFinite(n);
	if (typeof n === 'string' && n.trim() !== '') return Number.isFinite(Number(n));
	return false;
};

/** Coerce unknown to a finite number, or null if not numeric. */
export const toFiniteNumber = (n: unknown): number | null => {
	if (typeof n === 'number') return Number.isFinite(n) ? n : null;
	if (typeof n === 'string' && n.trim() !== '') {
		const value = Number(n);
		return Number.isFinite(value) ? value : null;
	}
	return null;
};

/**
 * True when both values are integers and dividend % divisor === 0.
 * Rejects non-integers, NaN/Infinity, and divisor === 0.
 */
export const isDivisible = (dividend: unknown, divisor: unknown = 10): boolean => {
	const a = toFiniteNumber(dividend);
	const b = toFiniteNumber(divisor);
	if (a === null || b === null || b === 0) return false;
	if (!Number.isInteger(a) || !Number.isInteger(b)) return false;
	return a % b === 0;
};

export const isValidUrl = (str: string, checkHttp: boolean = false): boolean => {
	try {
		const url = new URL(str);
		return checkHttp ? url.protocol.startsWith('http') : true;
	} catch {
		return false;
	}
};

export const hashCode = (text: string): number => {
	let hash = 0,
		chr;
	if (text?.length > 0) {
		for (let i = 0; i < text.length; i++) {
			chr = text.charCodeAt(i);
			hash = (hash << 5) - hash + chr;
			hash |= 0; // Convert to 32bit integer
		}
	}
	return hash;
};

export const hashWithTextEncoder = (text: string, sep: string = ''): string => {
	return [...new TextEncoder().encode(text)].map((b) => b.toString(16).padStart(2, '0')).join(sep);
};

export const parseFingerprint2 = (
	comps: { key: string; value: unknown }[] = []
): { components: Record<string, unknown>; hash: string } => {
	const components: Record<string, unknown> = {};
	let sum = 0;
	if (Array.isArray(comps) && comps.length > 0) {
		comps.forEach((comp) => {
			components[comp.key] = comp.value;
			sum += Number(hashCode(JSON.stringify(comp.value)));
		});
	}
	return { components, hash: String(sum) };
};

export const parseJson = <T = unknown>(data: string, fallback?: T): T | undefined => {
	try {
		return JSON.parse(data) as T;
	} catch {
		return fallback;
	}
};

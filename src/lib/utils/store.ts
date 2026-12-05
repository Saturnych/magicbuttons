import { get, writable, type Subscriber, type Unsubscriber } from 'svelte/store';

export type WritableStoreApi<V> = {
	set: (value: V) => void;
	subscribe: (run: Subscriber<V>, invalidate?: () => void) => Unsubscriber;
	/** Set the next value directly (not Svelte's updater callback). */
	update: (value: V) => void;
	/** Append unique item when V is an array; no-op otherwise. */
	push: (value: V extends (infer E)[] ? E : never) => void;
	/** Reset to the store's default value. */
	clear: () => void;
	get: () => V;
	getDefault: () => V;
	setDefault: () => void;
	notEmpty: () => boolean;
};

export const writableStore = <V>(defaultValue: V): WritableStoreApi<V> => {
	const store = writable<V>(defaultValue);

	return {
		set: (value) => store.set(value),
		subscribe: (run, invalidate) => store.subscribe(run, invalidate),
		update: (value) => store.set(value),
		push: (value) => {
			const current = get(store);
			if (Array.isArray(current)) {
				store.set([...new Set([...current, value])] as V);
			}
		},
		/** Reset; uses `null` (legacy) so theme "system" can clear preference. */
		clear: () => store.set(null as V),
		get: () => get(store),
		getDefault: () => defaultValue,
		setDefault: () => store.set(defaultValue),
		notEmpty: () => {
			const value = get(store);
			if (Array.isArray(value)) return value.length > 0;
			return value !== null && value !== undefined && value !== '';
		}
	};
};

/**
 * Writable store that persists on every change (browser only).
 * `initial` runs once at creation; `persist` writes to localStorage/cookies.
 */
export const persistedStore = <V>(
	initial: () => V,
	persist: (value: V) => void
): WritableStoreApi<V> => {
	const store = writableStore(initial());
	store.subscribe((value) => {
		persist(value);
	});
	return store;
};

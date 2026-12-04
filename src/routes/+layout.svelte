<script lang="ts">
	import { fade } from 'svelte/transition';
	import Fingerprint2 from 'fingerprintjs2';
	import { fp2, uid, visitor } from '#lib/stores.js';
	import { delay, hashWithTextEncoder, parseFingerprint2, parseJson } from '#lib/utils/index.js';
	import { isValidFingerprint } from '#lib/utils/fingerprint-id.js';
	import { DEBUG } from '#lib/vars/public.js';
	import type { VisitorInfo } from '#lib/types.js';
	import Head from '#lib/components/Head.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import '../app.css';

	let { children } = $props();

	let showLoader: boolean = $state(true);

	$effect(() => {
		let cancelled = false;

		const persistVisitorId = async (visitorId: string) => {
			if (cancelled || !isValidFingerprint(visitorId)) return;
			fp2.set(visitorId);
			if (uid.get() !== visitorId) uid.update(visitorId);
			try {
				const res = await fetch('/api/fingerprint', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ fingerprint: visitorId })
				});
				const payload = parseJson<{
					data?: VisitorInfo & { id?: number | string };
					id?: number | string;
					fingerprint?: string;
					name?: string;
				}>(await res.text());
				// Prefer wrapped { data }, tolerate flat shape if ever returned
				const data =
					payload?.data ??
					(payload?.id != null
						? {
								id: payload.id,
								fingerprint: payload.fingerprint,
								name: payload.name
							}
						: undefined);
				if (res.ok && data?.id != null) {
					visitor.set({
						id: String(data.id),
						fingerprint: data.fingerprint || visitorId,
						name: data.name || ''
					});
					if (DEBUG) console.log('persist fingerprint:', res.status, data.id);
				} else if (DEBUG) {
					console.log('persist fingerprint failed:', res.status, payload);
				}
			} catch (err) {
				console.error('persist fingerprint failed:', err);
			} finally {
				if (!cancelled) showLoader = false;
			}
		};

		const getFingerprint2 = () => {
			if (cancelled) return;
			try {
				Fingerprint2.get((comps) => {
					if (cancelled) return;
					const { hash } = parseFingerprint2(comps);
					const fp2Hash = hashWithTextEncoder(hash).padStart(16, '0');
					if (DEBUG) console.log('fp2Hash:', fp2Hash);
					void persistVisitorId(fp2Hash);
				});
			} catch (err) {
				console.error('Fingerprint2 failed:', err);
				if (!isValidFingerprint(uid.get())) {
					const fallback = `fp${crypto.randomUUID().replace(/-/g, '')}`.slice(0, 32);
					void persistVisitorId(fallback);
				} else {
					void persistVisitorId(uid.get());
				}
			}
		};

		// Already have a visitor id — still ensure DB row, then show UI
		const existing = uid.get();
		if (isValidFingerprint(existing)) {
			void persistVisitorId(existing);
		} else if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
			window.requestIdleCallback(() => delay(getFingerprint2, 300));
		} else {
			delay(getFingerprint2, 300);
		}

		// Safety: never leave loader forever
		const timeout = delay(() => {
			if (!cancelled) showLoader = false;
		}, 8000);

		return () => {
			cancelled = true;
			clearTimeout(timeout);
		};
	});
</script>

<Head />

{#if showLoader}
	<div
		id="loader"
		in:fade={{ duration: 300 }}
		out:fade={{ duration: 300 }}
		class="fixed top-0 right-0 z-1000 flex min-h-screen w-screen items-center justify-center bg-gray-500/80"
	>
		<svg
			class="animate-spin"
			xmlns="http://www.w3.org/2000/svg"
			width="62"
			height="62"
			viewBox="0 0 62 62"
			fill="none"
		>
			<circle
				cx="31.0018"
				cy="30.9993"
				r="26.5091"
				stroke="#D1D5DB"
				stroke-width="8"
				stroke-dasharray="5 5"
			/>
			<path
				d="M38.7435 56.3529C45.0336 54.4317 50.3849 50.2409 53.7578 44.5947C57.1307 38.9484 58.2842 32.25 56.9942 25.8008C55.7043 19.3516 52.063 13.6122 46.7779 9.69765C41.4928 5.78314 34.9412 3.97307 28.396 4.61912"
				stroke="grey"
				stroke-width="8"
			/>
		</svg>
	</div>
{/if}

<div
	class="flex min-h-screen flex-col bg-gray-100 text-gray-900 dark:bg-gray-900 dark:text-gray-100"
>
	<main class="container mx-auto flex flex-grow items-center justify-center p-4">
		<div>
			{@render children?.()}
			<Footer />
		</div>
	</main>
</div>

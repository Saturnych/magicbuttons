<script lang="ts">
	import { fade } from 'svelte/transition';
	import { bootstrapVisitor, restoreVisitorAfterStorageClear } from '#lib/utils/visitor-bootstrap.js';
	import { DEBUG } from '#lib/vars/public.js';
	import Head from '#lib/components/Head.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import '../app.css';

	let { children } = $props();

	let showLoader: boolean = $state(true);

	$effect(() => {
		const cancelBootstrap = bootstrapVisitor(() => {
			showLoader = false;
		});

		const onStorage = (evt: StorageEvent) => {
			if (DEBUG && evt.key !== 'logs') {
				console.log(`storage event key: '${evt.key}'`, 'values:', evt.oldValue, '=>', evt.newValue);
			}

			// localStorage.clear() → key null; or uid removed in another tab
			const uidCleared =
				evt.key === null || (evt.key === 'uid' && (evt.newValue === null || evt.newValue === ''));

			if (uidCleared) {
				void restoreVisitorAfterStorageClear();
			}
		};

		window.addEventListener('storage', onStorage);
		return () => {
			cancelBootstrap();
			window.removeEventListener('storage', onStorage);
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

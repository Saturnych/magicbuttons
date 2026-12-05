<script lang="ts">
	import Icon from '@iconify/svelte';
	import { browser } from '$app/env';
	import { browserTheme, uid } from '#lib/stores.js';
	import type { BrowserTheme } from '#lib/types.js';
	import { DEBUG } from '#lib/vars/public.js';

	const title = __TITLE__;
	const repository = __REPO__;

	let darkMode: boolean = $derived(browserTheme.get() === 'dark');

	const isDarkTheme = (): boolean => {
		const theme: BrowserTheme = browserTheme.get();
		return (
			theme === 'dark' ||
			(!theme && browser && window.matchMedia('(prefers-color-scheme: dark)').matches)
		);
	};

	const setTheme = (theme?: BrowserTheme): void => {
		if (!theme || theme === 'system') {
			browserTheme.clear();
		} else {
			browserTheme.update(theme);
		}
		document.documentElement.setAttribute('data-theme', isDarkTheme() ? 'dark' : 'light');
		document.documentElement.classList.toggle('dark', isDarkTheme());
		darkMode = document.documentElement.classList.contains('dark');
	};

	browserTheme.subscribe((value) => {
		if (value) setTheme(value);
	});

	$effect(() => {
		const theme: BrowserTheme = browserTheme.get();
		setTheme(theme ? theme : 'system');

		const onStorage = (evt: StorageEvent) => {
			if (DEBUG && evt.key !== 'logs' && evt.key !== 'uid') {
				console.log(
					`storage event key: '${evt.key}'`,
					'values:',
					evt.oldValue,
					'=>',
					evt.newValue
				);
			}

			if (evt.key === 'browserTheme') {
				setTheme((evt.newValue as BrowserTheme) || 'system');
				return;
			}

			// Cross-tab uid writes (clears / clear() handled in +layout)
			if (evt.key === 'uid' && evt.newValue) {
				uid.update(evt.newValue);
			}
		};

		window.addEventListener('storage', onStorage);
		return () => window.removeEventListener('storage', onStorage);
	});
</script>

<div class="mt-auto">
	<div class="flex items-center justify-center gap-8 py-4">
		<a href={repository} {title} target="_blank">
			<Icon icon="mdi:github" class="text-3xl text-neutral-500 hover:text-neutral-400" />
		</a>
		<button
			type="button"
			onclick={() => browserTheme.update(darkMode ? 'light' : 'dark')}
			title="Change Theme"
			class="cursor-pointer border-0 bg-transparent p-0"
		>
			<Icon
				icon={darkMode ? 'mdi:white-balance-sunny' : 'mdi:moon-and-stars'}
				class="text-3xl text-neutral-500 hover:text-neutral-400"
			/>
		</button>
	</div>
</div>

{#if darkMode}
	<style>
		html {
			color-scheme: dark;
		}
	</style>
{:else}
	<style>
		html {
			color-scheme: light;
		}
	</style>
{/if}

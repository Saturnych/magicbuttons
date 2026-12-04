<script lang="ts">
	import Icon from '@iconify/svelte';
	import { source } from 'sveltekit-sse';
	import { page } from '$app/state';
	import { alertId, logs, uid } from '$lib/stores';
	import { isValidUrl, parseJson } from '$lib/utils';
	import { isValidFingerprint } from '$lib/utils/fingerprint-id';
	import { DEBUG, EVENTS_URI, EVENT_NAME } from '$lib/vars/public';

	import Header from '$lib/components/Header.svelte';
	import Alert from '$lib/components/Alert.svelte';

	const repository = __REPO__;
	const eventText = EVENT_NAME;

	let { devisionNum, popEvent } = $derived(page.data);

	let alertMessage = $state('');
	let buttonLink = $state('');
	let fpId = $state(popEvent?.id || '');
	let sseToken = $state('');
	let sseMessage = $state('');
	let authToken = $state(uid.get() || '');

	type SseEvent = { id?: string | number; authToken?: string; name?: string };
	let sseEvent = $state<SseEvent>(popEvent ?? { id: '?', authToken: '', name: '' });

	if (sseEvent?.name === eventText) {
		buttonLink = repository;
		alertId.update('success');
	}

	const applyEvent = (value: string) => {
		const parsed = parseJson<SseEvent>(value);
		if (!parsed || typeof parsed !== 'object') return;
		sseEvent = parsed;
		fpId = parsed.id != null ? String(parsed.id) : fpId;
		if (parsed.name === eventText) {
			buttonLink = repository;
			alertId.update('success');
		}
		if (DEBUG) console.log('event.subscribe:', sseEvent);
	};

	$effect(() => {
		const unsubscribe = uid.subscribe((value) => {
			authToken = value || '';
		});
		return unsubscribe;
	});

	$effect(() => {
		if (!EVENTS_URI || !isValidFingerprint(authToken)) {
			if (DEBUG) console.log('SSE wait: authToken not ready', { authToken });
			return;
		}

		if (DEBUG) console.log('SSE connect:', authToken.slice(0, 4) + '…');

		const connection = source(EVENTS_URI, {
			options: {
				headers: {
					Authorization: `Bearer ${authToken}`
				}
			},
			close({ connect }) {
				if (DEBUG) console.log('SSE reconnecting...');
				connect();
			}
		});

		const unsubs = [
			connection.select('log').subscribe((value) => {
				if (value) logs.push(value);
			}),
			connection.select('message').subscribe((value) => {
				sseMessage = value;
			}),
			connection.select('token').subscribe((value) => {
				sseToken = value;
			}),
			connection.select('event').subscribe((value) => {
				if (value) applyEvent(value);
			})
		];

		return () => {
			unsubs.forEach((u) => u?.());
			connection.close();
		};
	});
</script>

<Header />

<Alert bind:alertMessage />

<div id="messages">
	{sseMessage}<br />token okay: {sseToken === authToken}
</div>

<div class="mt-auto">
	<div class="justify-left flex flex-wrap items-center gap-4 py-4">
		<h2 class="text-3xl">{fpId || '?'}</h2>
		&nbsp;/&nbsp;
		<h3 class="text-xl">{devisionNum}</h3>
	</div>
</div>

<div id="buttons">
	{#if isValidUrl(buttonLink)}
		<button
			title="PUSH ME!"
			class="justify-center text-xl text-neutral-600 hover:text-neutral-500 focus:outline-none"
			onclick={() => window.open(buttonLink, '_blank')}
		>
			<Icon icon="mdi:arrow-right" style="font-size: 90px;" />
		</button>
	{/if}
</div>

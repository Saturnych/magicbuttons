<script lang="ts">
	import Icon from '@iconify/svelte';
	import { page } from '$app/state';
	import { alertId, logs, uid, visitor } from '#lib/stores.js';
	import { source } from '#lib/sse/index.js';
	import { isValidUrl, parseJson } from '#lib/utils/index.js';
	import { isValidFingerprint } from '#lib/utils/fingerprint-id.js';
	import { DEBUG, EVENTS_URI, EVENT_NAME } from '#lib/vars/public.js';

	import Header from '#lib/components/Header.svelte';
	import Alert from '#lib/components/Alert.svelte';

	const repository = __REPO__;
	const eventText = EVENT_NAME;

	let { devisionNum, popEvent } = $derived(page.data);

	let alertMessage = $state('');
	let buttonLink = $state('');
	/** Filled from popEvent / visitor / SSE — do not seed from popEvent here (stale $state). */
	let fpId = $state('');
	let sseToken = $state('');
	let sseMessage = $state('');
	let authToken = $state(uid.get() || '');

	type SseEvent = { id?: string | number; authToken?: string; name?: string };

	const applyShowButton = (name?: string) => {
		// Require non-empty EVENT_NAME — avoids '' === '' when env is unset
		if (name && eventText && name === eventText) {
			buttonLink = repository;
			alertId.update('success');
		}
	};

	const applyEvent = (value: string) => {
		const parsed = parseJson<SseEvent>(value);
		if (!parsed || typeof parsed !== 'object') return;
		if (parsed.id != null) fpId = String(parsed.id);
		applyShowButton(parsed.name);
		if (DEBUG) console.log('event.subscribe:', parsed);
	};

	// SSR / load data — keep in sync when popEvent arrives
	$effect(() => {
		if (popEvent?.id) fpId = String(popEvent.id);
		if (popEvent?.authToken && isValidFingerprint(popEvent.authToken)) {
			authToken = popEvent.authToken;
		}
		if (popEvent?.name === eventText) applyShowButton(popEvent.name);
	});

	$effect(() => {
		const unsubUid = uid.subscribe((value) => {
			if (value) authToken = value;
		});
		const unsubVisitor = visitor.subscribe((value) => {
			if (value?.id) fpId = value.id;
			if (value?.fingerprint && isValidFingerprint(value.fingerprint)) {
				authToken = value.fingerprint;
			}
			if (value?.name) applyShowButton(value.name);
		});
		return () => {
			unsubUid();
			unsubVisitor();
		};
	});

	$effect(() => {
		if (!EVENTS_URI || !isValidFingerprint(authToken)) {
			if (DEBUG) console.log('SSE wait:', { EVENTS_URI, authToken: authToken ? 'set' : '' });
			return;
		}

		if (DEBUG) console.log('SSE connect:', authToken.slice(0, 4) + '…');

		const connection = source(EVENTS_URI, {
			cache: false,
			headers: {
				Authorization: `Bearer ${authToken}`
			},
			onclose({ connect }) {
				if (DEBUG) console.log('SSE reconnecting...');
				connect();
			},
			onerror({ error }) {
				if (DEBUG) console.log('SSE error:', error);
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
				if (value) sseToken = value;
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
	{sseMessage}<br />token okay: {sseToken === authToken && !!authToken}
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

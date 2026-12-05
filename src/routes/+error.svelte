<script lang="ts">
	import { page } from '$app/state';

	const title = __TITLE__;
	const errorMessage = $derived(page.error?.message ?? 'Unknown error');
</script>

<svelte:head>
	<title>{title} | Error {page.status}: {errorMessage}</title>
</svelte:head>

<h1 class="text-3xl">Error {page.status}: {errorMessage}</h1>

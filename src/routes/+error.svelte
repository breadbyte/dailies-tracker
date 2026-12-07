<!-- src/routes/+error.svelte -->
<script>
	import { page } from '$app/state';
	import { onMount } from 'svelte';

	onMount(() => {
		console.warn('Rendered error boundary:', {
			status: page.status,
			message: page.error?.message,
			url: page.url.pathname
		});
	});
</script>

<h1>{page.status}</h1>
<p>{page.error?.message ?? 'Something went wrong.'}</p>
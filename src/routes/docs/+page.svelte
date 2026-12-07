<script lang="ts">
	import { onMount } from 'svelte';

	type SwaggerUIOptions = {
		url: string;
		dom_id: string;
		deepLinking: boolean;
	};
	type SwaggerUIBundle = (options: SwaggerUIOptions) => unknown;

	onMount(() => {
		const script = document.createElement('script');
		script.src = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js';
		script.onload = () => {
			const swaggerUIBundle = (window as Window & { SwaggerUIBundle?: SwaggerUIBundle })
				.SwaggerUIBundle;
			if (!swaggerUIBundle) {
				console.error('Swagger UI failed to load.');
				return;
			}

			swaggerUIBundle({
				url: '/openapi.json',
				dom_id: '#swagger-ui',
				deepLinking: true
			});
		};
		script.onerror = () => console.error('Unable to load Swagger UI from the CDN.');
		document.head.appendChild(script);

		return () => script.remove();
	});
</script>

<svelte:head>
	<title>Dailies Tracker API</title>
	<meta name="description" content="Interactive API documentation for Dailies Tracker." />
	<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
</svelte:head>

<div id="swagger-ui"></div>

import { withClerkHandler } from 'svelte-clerk/server';

export const handle = withClerkHandler();
// src/hooks.server.js
export function handleError({ error, event, kind }) {
	const status = kind === 'app' || kind === 'framework' ? error.status : 500;
	const message =
		kind === 'app' || kind === 'framework' ? error.message : 'Internal Error';

	console.error('SvelteKit error:', {
		kind,
		status,
		message,
		url: event.url.pathname,
		error
	});

	if (import.meta.env.DEV && error instanceof Error) {
		return {
			message: error.message
		};
	}

	return {
		message
	};
}
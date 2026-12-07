// src/hooks.client.js
export function handleError({ error, event, kind }) {
	const status = kind === 'app' || kind === 'framework' ? error.status : 500;
	const message =
		kind === 'app' || kind === 'framework' ? error.message : 'Internal Error';

	console.error('[Client Page Error]', {
		kind,
		status,
		message,
		path: event.url.pathname,
		error
	});

	return { message };
}
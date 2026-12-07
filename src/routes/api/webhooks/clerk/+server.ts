import { error } from '@sveltejs/kit';
import { verifyWebhook } from 'svelte-clerk/webhooks';
import type { WebhookEvent } from 'svelte-clerk/webhooks';
import type { RequestHandler } from './$types';
import { getDbForRequest } from '#lib/server/db/index.ts';
import { deleteUser, ensureUser } from '#lib/server/db/users.ts';

export const POST: RequestHandler = async ({ request, platform }) => {
	const signingSecret = platform?.env?.CLERK_WEBHOOK_SIGNING_SECRET;
	if (!signingSecret) throw error(500, 'Clerk webhook signing secret is not configured');

	let event: WebhookEvent;
	try {
		event = await verifyWebhook(request, { signingSecret });
	} catch {
		throw error(400, 'Invalid Clerk webhook signature');
	}

	if (event.type !== 'user.created' && event.type !== 'user.deleted') {
		return new Response(null, { status: 204 });
	}

	const userid = event.data.id;
	if (!userid) throw error(400, 'Clerk webhook is missing user ID');

	const db = getDbForRequest(platform);
	const task = event.type === 'user.created' ? ensureUser(db, userid) : deleteUser(db, userid);
	const backgroundTask = task.catch((cause: unknown) => {
		console.error('Failed to sync Clerk user config.', cause);
	});

	if (platform?.ctx) {
		platform.ctx.waitUntil(backgroundTask);
	} else {
		await backgroundTask;
	}

	return new Response(null, { status: 202 });
};

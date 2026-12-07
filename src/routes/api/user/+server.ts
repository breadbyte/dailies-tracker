import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserId } from '#lib/server/auth.ts';
import { getDbForRequest } from '../../../lib/server/db/index';
import { createUser, deleteUser, getUser } from '../../../lib/server/db/users';

export const GET: RequestHandler = async ({ locals, url, platform }) => {
	const requestedUserId = url.searchParams.get('userid');
	if (!requestedUserId) throw error(400, 'Missing userid parameter');
	const userid = requireUserId(locals, requestedUserId);

	const user = await getUser(getDbForRequest(platform), userid);
	if (!user) throw error(404, 'User not found');
	return Response.json(user);
};

export const POST: RequestHandler = async ({ locals, request, platform }) => {
	let body: { userid?: string };
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}

	const userid = requireUserId(locals, body.userid?.trim() || undefined);
	const db = getDbForRequest(platform);
	if (await getUser(db, userid)) {
		throw error(409, 'User already exists');
	}

	const user = await createUser(db, userid);
	return Response.json(user, { status: 201 });
};

export const PUT: RequestHandler = async ({ locals, request, platform }) => {
	let body: { userid?: string };
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}

	const userid = body.userid?.trim();
	if (!userid) throw error(400, 'Missing userid');
	requireUserId(locals, userid);

	const db = getDbForRequest(platform);
	const user = await getUser(db, userid);
	if (!user) throw error(404, 'User not found');
	return Response.json(user);
};

export const DELETE: RequestHandler = async ({ locals, request, url, platform }) => {
	let userid = url.searchParams.get('userid');
	if (!userid) {
		const body = (await request.json().catch(() => null)) as { userid?: string } | null;
		userid = body?.userid?.trim() || null;
	}
	if (!userid) throw error(400, 'Missing userid');
	requireUserId(locals, userid);

	const deleted = await deleteUser(getDbForRequest(platform), userid);
	if (!deleted) throw error(404, 'User not found');
	return Response.json(deleted);
};

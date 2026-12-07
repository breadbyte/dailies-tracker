import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserId } from '#lib/server/auth.ts';
import { getDbForRequest } from '../../../../lib/server/db/index';
import { createUser, getUser } from '../../../../lib/server/db/users';

export const POST: RequestHandler = async ({ locals, request, platform }) => {
	let body: { userid?: string };
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}

	const db = getDbForRequest(platform);
	const userid = requireUserId(locals, body.userid?.trim() || undefined);
	if (await getUser(db, userid)) throw error(409, 'User already exists');

	const user = await createUser(db, userid);
	return Response.json(user, { status: 201 });
};

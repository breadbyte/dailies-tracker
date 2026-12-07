import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserId } from '#lib/server/auth.ts';
import { getDbForRequest } from '../../../../../lib/server/db/index';
import { getOrCreateSidecar, getSidecars, getUser } from '../../../../../lib/server/db/users';

export const GET: RequestHandler = async ({ locals, params, url, platform }) => {
	requireUserId(locals, params.userid);
	const db = getDbForRequest(platform);
	if (!(await getUser(db, params.userid))) throw error(404, 'User not found');

	const gameSlug = url.searchParams.get('gameSlug');
	const serverSlug = url.searchParams.get('serverSlug');
	if (gameSlug || serverSlug) {
		if (!gameSlug || !serverSlug) throw error(400, 'Both gameSlug and serverSlug are required');
		return Response.json(await getOrCreateSidecar(db, params.userid, gameSlug, serverSlug));
	}
	return Response.json(await getSidecars(db, params.userid));
};

export const POST: RequestHandler = async ({ locals, params, request, platform }) => {
	requireUserId(locals, params.userid);
	let body: { gameSlug?: string; serverSlug?: string };
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}
	const gameSlug = body.gameSlug?.trim();
	const serverSlug = body.serverSlug?.trim();
	if (!gameSlug || !serverSlug) throw error(400, 'Both gameSlug and serverSlug are required');

	const db = getDbForRequest(platform);
	if (!(await getUser(db, params.userid))) throw error(404, 'User not found');
	const sidecar = await getOrCreateSidecar(db, params.userid, gameSlug, serverSlug);
	return Response.json(sidecar, { status: 201 });
};

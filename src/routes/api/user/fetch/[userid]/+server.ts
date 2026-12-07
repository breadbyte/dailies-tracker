import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserId } from '#lib/server/auth.ts';
import { getDbForRequest } from '../../../../../lib/server/db/index';
import { getOrCreateSidecar, getSidecars, getUser } from '../../../../../lib/server/db/users';

export const GET: RequestHandler = async ({ locals, params, url, platform }) => {
	requireUserId(locals, params.userid);
	const db = getDbForRequest(platform);
	const user = await getUser(db, params.userid);
	if (!user) throw error(404, 'User not found');

	const gameSlug = url.searchParams.get('gameSlug');
	const serverSlug = url.searchParams.get('serverSlug');
	if (gameSlug || serverSlug) {
		if (!gameSlug || !serverSlug) throw error(400, 'Both gameSlug and serverSlug are required');
		const sidecar = await getOrCreateSidecar(db, params.userid, gameSlug, serverSlug);
		return Response.json({ ...user, sidecars: [sidecar] });
	}
	return Response.json({ ...user, sidecars: await getSidecars(db, params.userid) });
};

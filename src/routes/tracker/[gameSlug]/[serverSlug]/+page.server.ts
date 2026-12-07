import { error } from '@sveltejs/kit';
import { browseGameServers } from '#lib/game-data/index.ts';
import { requireUserId } from '#lib/server/auth.ts';
import { getDbForRequest } from '#lib/server/db/index.ts';
import { getLoginTrackers, getUserGameSidecar } from '#lib/server/db/logintracker.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, platform }) => {
	const userId = requireUserId(locals);
	const gameServer = browseGameServers().find(
		({ gameSlug, serverSlug }) => gameSlug === params.gameSlug && serverSlug === params.serverSlug
	);
	if (!gameServer) throw error(404, 'Game server not found');

	const db = getDbForRequest(platform);
	const sidecar = await getUserGameSidecar(db, userId, gameServer.gameSlug, gameServer.serverSlug);
	const entries = sidecar ? await getLoginTrackers(db, sidecar.sidecarid) : [];

	return {
		userId,
		game: gameServer.game,
		server: gameServer.server,
		sidecarid: sidecar?.sidecarid ?? null,
		today: new Date().toISOString().slice(0, 10),
		entries: entries.map(({ id, date, time }) => ({ id, date, time }))
	};
};

import { browseGameServers } from '#lib/game-data/index.ts';
import { getDbForRequest } from '#lib/server/db/index.ts';
import { getLoginTrackers } from '#lib/server/db/logintracker.ts';
import { createUser, getSidecars, getUser, getUserCollection } from '#lib/server/db/users.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, platform }) => {
	const gameServers = browseGameServers().map(
		({
			game,
			server,
			reset,
			resetAt,
			serverTimezone,
			menuName,
			regions,
			gameSlug,
			serverSlug,
			ref
		}) => ({
			game,
			server,
			reset,
			resetAt,
			serverTimezone,
			menuName,
			regions,
			gameSlug,
			serverSlug,
			ref
		})
	);
	const userId = locals.auth().userId;
	const today = new Date().toISOString().slice(0, 10);
	const loginEntries: Record<
		string,
		{ sidecarid: string; entries: { id: string; date: string; time: string }[] }
	> = {};
	if (!userId) return { gameServers, userId: null, today, serverCollection: null, loginEntries };

	const db = getDbForRequest(platform);
	if (!(await getUser(db, userId))) await createUser(db, userId);
	const sidecars = await getSidecars(db, userId);
	const sidecarEntries = await Promise.all(
		sidecars.map(
			async (sidecar) =>
				[
					`${sidecar.gameSlug}|${sidecar.serverSlug}`,
					{
						sidecarid: sidecar.sidecarid,
						entries: (await getLoginTrackers(db, sidecar.sidecarid)).map(({ id, date, time }) => ({
							id,
							date,
							time
						}))
					}
				] as const
		)
	);
	for (const [key, tracker] of sidecarEntries) loginEntries[key] = tracker;

	return {
		gameServers,
		userId,
		today,
		serverCollection: await getUserCollection(db, userId),
		loginEntries
	};
};

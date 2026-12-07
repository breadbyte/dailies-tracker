import type { RequestHandler } from './$types';
import { gameServers } from '#lib/game-data/index.ts';

export const GET: RequestHandler = async ({ url }) => {
	const search = url.searchParams.get('search')?.trim().toLowerCase();
	const slugs = [...new Set(gameServers.map(({ icon }) => icon))].filter(
		(slug) => !search || slug.toLowerCase().includes(search)
	);

	return Response.json({ slugs }, { status: 200 });
};

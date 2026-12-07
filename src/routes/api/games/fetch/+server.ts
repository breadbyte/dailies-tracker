import type { RequestHandler } from './$types';
import { filterGameServersBySlug } from '#lib/game-data/index.ts';
import { regionMatches, regionSchema } from '#lib/game-data/regions/regions.ts';
import { error } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ url }) => {
	const slug = url.searchParams.get('slug')?.trim();
	if (!slug) {
		throw error(400, 'Missing slug query parameter');
	}

	let servers = filterGameServersBySlug(slug);
	if (servers.length === 0) {
		throw error(404, `Item "${slug}" not found`);
	}

	const region = url.searchParams.get('region');
	if (region !== null) {
		const parsedRegion = regionSchema.safeParse(region.toLowerCase());
		if (!parsedRegion.success) {
			throw error(400, `Invalid region "${region}"`);
		}

		servers = servers.filter((server) => regionMatches(server.regions, parsedRegion.data));
	}

	return Response.json({ servers }, { status: 200 });
};
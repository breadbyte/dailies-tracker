import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { filterGameServersBySlug } from '#lib/game-data/index.ts';
import { regionMatches, regionSchema } from '#lib/game-data/regions/regions.ts';

export const GET: RequestHandler = async ({ params }) => {
	if (!params?.slug) {
		throw error(400, 'Missing slug parameter');
	}

	const region = regionSchema.safeParse(params.region.toLowerCase());
	if (!region.success) {
		throw error(400, `Invalid region "${params.region}"`);
	}

	const servers = filterGameServersBySlug(params.slug);
	if (servers.length === 0) {
		throw error(404, `Item "${params.slug}" not found`);
	}

	const data = servers.filter((server) => regionMatches(server.regions, region.data));
	return Response.json({ data }, { status: 200 });
};
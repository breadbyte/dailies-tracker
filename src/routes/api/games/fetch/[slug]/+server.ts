import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { filterGameServersBySlug } from '#lib/game-data/index.ts';

export const GET: RequestHandler = async ({ params }) => {
	if (!params?.slug) {
		throw error(400, 'Missing slug parameter');
	}

	const item = await filterGameServersBySlug(params.slug);

	if (item.length === 0) {
		throw error(404, `Item "${params.slug}" not found`);
	}

	return Response.json({data: item}, { status: 200 });
};
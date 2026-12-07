import { describe, it, expect } from 'vitest';
import { GET } from '../../../../routes/api/games/fetch/[slug]/+server.ts';
import { GET as getRootFetch } from '../../../../routes/api/games/fetch/+server.ts';
import { GET as getRegionFetch } from '../../../../routes/api/games/fetch/[slug]/[region]/+server.ts';
import { GameServerSchema } from '#lib/server/games/schema.ts';
import { filterGameServersBySlug, type GameServer, gameServers } from '#lib/game-data/index.ts';
import { queryGames } from '#lib/server/games/query.ts';


describe('GET /api/games/fetch/[slug]', () => {
	it('returns a list of games for a given slug', async () => {
		const url = new URL('http://localhost/api/games/fetch/');
		const response = await GET({ url, params: { slug: 'wuthering-waves' } } as Parameters<typeof GET>[0]);

		expect(response.status).toBe(200);

		const data: GameServer[] = filterGameServersBySlug("wuthering-waves");
		await expect(response.json()).resolves.toEqual({
			data
		});
	});

	it('returns 404 for a slug without a match', async () => {
		const url = new URL('http://localhost/api/games/fetch/');

		await expect(
			GET({ url, params: { slug: 'test' } } as Parameters<typeof GET>[0])
		).rejects.toMatchObject({
			status: 404,
			body: { message: 'Item "test" not found' }
		});
	});
});

describe('GET /api/games/fetch', () => {
	it('matches the asia region to its included regions', async () => {
		const asiaRegions = new Set(['sea', 'apac', 'jp', 'kr', 'tw']);
		const expectedServers = gameServers.filter((server) =>
			server.regions?.some((region) => asiaRegions.has(region))
		);
		expect(expectedServers.length).toBeGreaterThan(0);
		const slug = expectedServers[0]!.icon;
		const expectedForSlug = expectedServers.filter((server) => server.icon === slug);
		const url = new URL('http://localhost/api/games/fetch');
		url.searchParams.set('slug', slug);
		url.searchParams.set('region', 'asia');

		const response = await getRootFetch({ url } as Parameters<typeof getRootFetch>[0]);
		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual({
			servers: expectedForSlug
		});
		const regionResponse = await getRegionFetch({
			params: { slug, region: 'asia' }
		} as Parameters<typeof getRegionFetch>[0]);
		expect(regionResponse.status).toBe(200);
		await expect(regionResponse.json()).resolves.toEqual({ data: expectedForSlug });
		expect(queryGames({ region: 'asia' })).toEqual(
			expectedServers
		);
	});

	it('fetches a slug and optional region from query parameters', async () => {
		const serverWithRegion = gameServers.find((server) => server.regions?.length);
		expect(serverWithRegion).toBeDefined();
		if (!serverWithRegion?.regions?.[0]) {
			throw new Error('Expected a game server with region metadata');
		}
		const region = serverWithRegion.regions[0];

		const url = new URL('http://localhost/api/games/fetch');
		url.searchParams.set('slug', serverWithRegion.icon);
		url.searchParams.set('region', region);

		const response = await getRootFetch({ url } as Parameters<typeof getRootFetch>[0]);
		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual({
			servers: filterGameServersBySlug(serverWithRegion.icon).filter((server) =>
				server.regions?.includes(region)
			)
		});
	});

	it('returns 400 when the slug query parameter is missing', async () => {
		const url = new URL('http://localhost/api/games/fetch');
		await expect(getRootFetch({ url } as Parameters<typeof getRootFetch>[0])).rejects.toMatchObject({
			status: 400
		});
	});
});

describe('GET /api/games/fetch/[slug]/[region]', () => {
	it('filters a slug by region', async () => {
		const serverWithRegion = gameServers.find((server) => server.regions?.length);
		expect(serverWithRegion).toBeDefined();
		if (!serverWithRegion?.regions?.[0]) {
			throw new Error('Expected a game server with region metadata');
		}
		const region = serverWithRegion.regions[0];

		const response = await getRegionFetch({
			params: { slug: serverWithRegion.icon, region }
		} as Parameters<typeof getRegionFetch>[0]);
		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual({
			data: filterGameServersBySlug(serverWithRegion.icon).filter((server) =>
				server.regions?.includes(region)
			)
		});
	});
});

import { describe, it, expect } from 'vitest';
import { GET } from '#routes/api/games/slug/+server.ts';
import { gameServers } from '#lib/game-data/index.ts';

describe('GET /api/games/slug', () => {
	it('returns the slugs for all games', async () => {
		const url = new URL('http://localhost/api/games/slug');
		const response = await GET({ url } as Parameters<typeof GET>[0]);

		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual({
			slugs: [...new Set(gameServers.map(({ icon }) => icon))]
		});
	});

	it('filters slugs by a case-insensitive partial search', async () => {
		const url = new URL('http://localhost/api/games/slug?search=THERING-WA');
		const response = await GET({ url } as Parameters<typeof GET>[0]);

		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual({ slugs: ['wuthering-waves'] });
	});
});

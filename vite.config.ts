import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from '@sveltejs/kit/vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { sveltekitOpenApi } from '@sveltekit-openapi/core/vite';

// Adapt the upstream JavaScript file to a typed virtual module for app data access.
function gameTimeMasterData(): Plugin {
	const file = resolve('vendor/game-time-master/game-data.js');
	const virtualId = 'virtual:game-data';
	const resolvedId = '\0' + virtualId;

	return {
		name: 'game-time-master-data',
		resolveId(id: string) {
			return id === virtualId ? resolvedId : null;
		},
		load(id: string) {
			if (id !== resolvedId) return null;
			this.addWatchFile(file); // rebuild/HMR when the submodule bumps
			return `${readFileSync(file, 'utf8')}\nexport default gameData;`; // use the real variable name
		}
	};
}

export default defineConfig({
	plugins: [
		gameTimeMasterData(),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
			// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: adapter()
		}),
		sveltekitOpenApi({
			output: 'static/openapi.json',
			info: {
				title: 'Dailies Tracker API',
				version: '1.0.0',
				description: 'API for browsing supported games and managing user dailies trackers.'
			},
			tags: {
				segmentIndex: 1
			},
			viewer: 'swagger'
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	},
	resolve: {
		alias: {
			'@components': resolve('./src/lib/components'),
			'@utils': resolve('./src/lib/utils'),
			'@services': resolve('./src/lib/services'),
			'@gtm': resolve('vendor/game-time-master'),
			'@vendor': resolve('vendor'),
			'@server': resolve('src/lib/server'),
			'@db': resolve('src/lib/server/db'),
			'@lib': resolve('src/lib'),
			'@types': resolve('src/lib/types)')
		}
	}
});

import { gameServerKey, type GameServer } from '../server/games/schema';
import { vendorGameServers } from './vendor';

// Public dataset is the sole normalized view of vendor data.
export const gameServers: readonly GameServer[] = vendorGameServers;
export const gameServersByKey: ReadonlyMap<string, GameServer> = new Map(
	gameServers.map((s) => [gameServerKey(s), s])
);

function normalizeSlug(slug: string): string {
	return slug.trim().toLowerCase();
}

export function filterGameServersBySlug(
	slugOrSlugs: string | readonly string[],
	servers: readonly GameServer[] = gameServers
): GameServer[] {
	const slugs = Array.isArray(slugOrSlugs) ? slugOrSlugs : [slugOrSlugs];
	const normalizedSlugs = new Set(slugs.map(normalizeSlug).filter(Boolean));
	if (normalizedSlugs.size === 0) return [...servers];

	return servers.filter((s) => normalizedSlugs.has(s.icon.toLowerCase()));
}

export function filterGameServersByServer(
	serverName: string,
	servers: readonly GameServer[] = gameServers
): GameServer[] {
	const normalized = serverName.trim().toLowerCase();
	if (!normalized) return [...servers];

	return servers.filter((s) => s.server.trim().toLowerCase() === normalized);
}

export type GameServerSortBy = 'game' | 'server' | 'menuName';
export type SortDirection = 'asc' | 'desc';

export interface BrowseGameServersOptions {
	/** Matches against `server.icon` (treated as a slug). */
	iconSlug?: string | readonly string[];
	/** Filters by `server.server` (case-insensitive exact match). */
	server?: string;
	/** Alphabetical sort field. Defaults to `'game'`. */
	sortBy?: GameServerSortBy;
	/** Sort direction. Defaults to `'asc'`. */
	sortDirection?: SortDirection;
	/** Locale used for `localeCompare`. Defaults to `'en'`. */
	locale?: string;
}

export function sortGameServersAlphabetically(
	servers: readonly GameServer[] = gameServers,
	sortBy: GameServerSortBy = 'game',
	direction: SortDirection = 'asc',
	locale = 'en'
): GameServer[] {
	const factor = direction === 'desc' ? -1 : 1;

	return [...servers].sort((a, b) => {
		const left = (sortBy === 'menuName' ? (a.menuName ?? a.game) : a[sortBy]).trim();
		const right = (sortBy === 'menuName' ? (b.menuName ?? b.game) : b[sortBy]).trim();

		const primary = left.localeCompare(right, locale, { sensitivity: 'base' });
		if (primary !== 0) return primary * factor;

		// Deterministic tie-breaker when primary labels match
		return (
			gameServerKey(a).localeCompare(gameServerKey(b), locale, {
				sensitivity: 'base'
			}) * factor
		);
	});
}

export function browseGameServers(
	options: BrowseGameServersOptions = {},
	servers: readonly GameServer[] = gameServers
): GameServer[] {
	let result = [...servers];

	if (options.iconSlug !== undefined) {
		result = filterGameServersBySlug(options.iconSlug, result);
	}

	if (options.server !== undefined) {
		result = filterGameServersByServer(options.server, result);
	}

	return sortGameServersAlphabetically(
		result,
		options.sortBy ?? 'game',
		options.sortDirection ?? 'asc',
		options.locale ?? 'en'
	);
}

export * from '../server/games/schema';
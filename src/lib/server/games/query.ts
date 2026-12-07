// src/lib/server/games/query.ts
import { gameServers } from '../../game-data';
import { regionMatches, regionSchema, type Region } from '../../game-data/regions/regions';

export function queryGames(opts: { game?: string; server?: string; region?: Region }) {
  const game = opts.game?.toLowerCase();
  return gameServers.filter((r) =>
    (!game || r.game.toLowerCase() === game) &&
    (!opts.server || r.server === opts.server) &&
    (!opts.region || regionMatches(r.regions, opts.region))
  );
}

export { regionSchema };
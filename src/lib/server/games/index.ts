import { gameServers, type GameServer } from '../../game-data';

// Server consumers use the same normalized dataset as the rest of the app.
export const games: readonly GameServer[] = gameServers;
export type { GameServer };

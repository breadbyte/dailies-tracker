import { z } from 'zod';
import { regionSchema, serverKindSchema } from '../../game-data/regions/regions';

// Pure application shape: vendor field names and parsing do not belong here.
const isIana = (tz: string) => {
	try {
		new Intl.DateTimeFormat('en', { timeZone: tz });
		return true;
	} catch {
		return false;
	}
};

const slugify = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
   .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const GameServerSchema = z
	.object({
		game: z.string().min(1),
		server: z.string().min(1),
		serverTimezone: z.string().refine(isIana, 'Unknown IANA timezone'),
		reset: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:mm, 24-hour'),
		resetAt: z.enum(['tz', 'utc']).default('tz'),
		icon: z.string().regex(/^[a-z0-9-]+$/),
		menuName: z.string().optional(),
		regions: z.array(regionSchema).readonly().optional(),
		serverKind: serverKindSchema.optional()
	}).strict()
.transform((e) => ({
		...e,
		gameSlug: slugify(e.game),
		serverSlug: slugify(e.server),
		ref: `${slugify(e.game)}:${slugify(e.server)}`,
		}))
	.readonly();

export type GameServer = z.output<typeof GameServerSchema>;
export type GameServerInput = z.input<typeof GameServerSchema>;

export const gameServerKey = (s: Pick<GameServer, 'game' | 'server'>) => `${s.game}|${s.server}`;
export const resetZone = (s: GameServer) => (s.resetAt === 'utc' ? 'Etc/UTC' : s.serverTimezone);

const noDuplicates = (xs: readonly GameServer[]) => new Set(xs.map(gameServerKey)).size === xs.length;

export const GameDatasetSchema = z
	.array(GameServerSchema)
	.readonly()
	.refine(noDuplicates, 'Duplicate game + server pair');

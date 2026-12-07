import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { z } from 'zod';


export const task = sqliteTable('task', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	title: text('title').notNull(),
	priority: integer('priority').notNull().default(1)
});

const isIana = (tz: string) => {
	try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; }
	catch { return false; }
};

export const GameServerSchema = z
	.object({
		game: z.string().min(1), // Game name
		server: z.string().min(1), // Server location
		serverTimezone: z.string().refine(isIana, 'Unknown IANA timezone'), // Server timezone
		reset: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:mm, 24-hour'), // Reset time
		resetAt: z.enum(['tz', 'utc']).default('tz'), // Should the reset be based on timezone or utc time?
		icon: z.string().regex(/^[a-z0-9-]+$/), // icon slug
		menuName: z.string().optional() // aliases
	})
	.strict()
	.readonly();

export type GameServer = z.output<typeof GameServerSchema>; // resetAt is always present here

export const GameDatasetSchema = z
	.array(GameServerSchema)
	.readonly()
	.refine(
		(xs) => new Set(xs.map((x) => `${x.game}|${x.server}`)).size === xs.length,
		"Duplicate game + server pair",
	);

// The only place the field is interpreted:
export const resetZone = (s: GameServer) =>
	s.resetAt === "utc" ? "Etc/UTC" : s.serverTimezone;
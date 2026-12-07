import rawVendorData from 'virtual:game-data';
import { z } from 'zod';
import {
	GameServerSchema,
	type GameServer,
	type GameServerInput
} from '../server/games/schema';
import { SERVER_META } from './regions/server-map';

// Define the Zod schema for the vendor data. Legacy is the raw data.
const LegacyGameServerSchema = z

	// Create a new Zod object. This is the shape of the vendor data.
	.object({
		game: z.string(),
		server: z.string(),
		timezone: z.string().transform((tz) => tz.replace(/^ETC\//, 'Etc/')),
		dailyReset: z
			.string()
			.regex(/^([01]?\d|2[0-3]):[0-5]\d$/)
			.transform((time) => time.padStart(5, '0')),
		icon: z.string(),
		utcDailyReset: z.boolean().optional(),
		menuName: z.string().optional()
	})
	// Ensure that it follows the defined shape. If it doesn't, then it doesn't belong
	.strict()
	// Add additional data 
	.transform(({ timezone, dailyReset, utcDailyReset, server, ...rest }): GameServerInput => {
		// SERVER_META is a mapping of server to regions.
		// Ensure that all objects are mapped, otherwise error.
		const meta = SERVER_META[server];
		if (!meta) throw new Error(`Unmapped game-time-master server: ${server}`);

		return {
			...rest,
			server,
			serverTimezone: timezone,
			reset: dailyReset,
			resetAt: utcDailyReset ? 'utc' : 'tz',
			regions: meta.regions,
			serverKind: meta.kind
		};
	});

// Convert the typed vendor schema into our application schema.
export const VendorDatasetSchema = z
	.array(LegacyGameServerSchema.pipe(GameServerSchema))
	.readonly();

// Convert the vendor data into typed vendor schema.
export const vendorGameServers: readonly GameServer[] =
	VendorDatasetSchema.parse(rawVendorData);

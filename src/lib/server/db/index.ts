import { error } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';
import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

export const getDb = (d1: D1Database) => drizzle(d1, { schema });

export const getDbForRequest = (platform: App.Platform | undefined) => {
	const d1 = platform?.env?.dailies_tracker_db ?? env.dailies_tracker_db;
	if (!d1) throw error(500, 'Database binding is not configured');
	return getDb(d1);
};

import { error } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requireUserId } from '#lib/server/auth.ts';
import { getDbForRequest } from '#lib/server/db/index.ts';
import { createUser, getUser, setUserCollection } from '#lib/server/db/users.ts';

const collectionSchema = z.array(z.string().regex(/^[a-z0-9-]+:[a-z0-9-]+$/)).max(500);

export const PUT: RequestHandler = async ({ locals, request, platform }) => {
	const userId = requireUserId(locals);
	let body: { collectionSlugs?: unknown };
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}

	const parsed = collectionSchema.safeParse(body.collectionSlugs);
	if (!parsed.success) throw error(400, 'Invalid server collection');

	const db = getDbForRequest(platform);
	if (!(await getUser(db, userId))) await createUser(db, userId);

	const collectionSlugs = [...new Set(parsed.data)];
	await setUserCollection(db, userId, collectionSlugs);
	return Response.json({ collectionSlugs });
};

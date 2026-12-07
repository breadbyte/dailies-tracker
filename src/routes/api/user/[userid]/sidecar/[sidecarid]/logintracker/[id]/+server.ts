import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserId } from '#lib/server/auth.ts';
import { getDbForRequest } from '#lib/server/db/index.ts';
import {
	deleteLoginTracker,
	getLoginTracker,
	getUserSidecar,
	updateLoginTracker
} from '#lib/server/db/logintracker.ts';

export const GET: RequestHandler = async ({ locals, params, platform }) => {
	requireUserId(locals, params.userid);
	const db = getDbForRequest(platform);
	if (!(await getUserSidecar(db, params.userid, params.sidecarid))) {
		throw error(404, 'Sidecar not found');
	}

	const record = await getLoginTracker(db, params.sidecarid, params.id);
	if (!record) throw error(404, 'Login tracker entry not found');
	return Response.json(record);
};

export const PUT: RequestHandler = async ({ locals, params, request, platform }) => {
	requireUserId(locals, params.userid);
	let body: { date?: unknown; time?: unknown };
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}
	if (
		typeof body.date !== 'string' ||
		!body.date.trim() ||
		typeof body.time !== 'string' ||
		!body.time.trim()
	) {
		throw error(400, 'Both date and time are required');
	}

	const db = getDbForRequest(platform);
	if (!(await getUserSidecar(db, params.userid, params.sidecarid))) {
		throw error(404, 'Sidecar not found');
	}

	const updated = await updateLoginTracker(
		db,
		params.sidecarid,
		params.id,
		body.date.trim(),
		body.time.trim()
	);
	if (!updated) throw error(404, 'Login tracker entry not found');
	return Response.json(updated);
};

export const DELETE: RequestHandler = async ({ locals, params, platform }) => {
	requireUserId(locals, params.userid);
	const db = getDbForRequest(platform);
	if (!(await getUserSidecar(db, params.userid, params.sidecarid))) {
		throw error(404, 'Sidecar not found');
	}

	const deleted = await deleteLoginTracker(db, params.sidecarid, params.id);
	if (!deleted) throw error(404, 'Login tracker entry not found');
	return Response.json(deleted);
};

import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserId } from '#lib/server/auth.ts';
import { getDbForRequest } from '#lib/server/db/index.ts';
import {
	createLoginTracker,
	getLoginTrackerForDate,
	getLoginTrackers,
	getUserSidecar
} from '#lib/server/db/logintracker.ts';

export const GET: RequestHandler = async ({ locals, params, platform }) => {
	requireUserId(locals, params.userid);
	const db = getDbForRequest(platform);
	if (!(await getUserSidecar(db, params.userid, params.sidecarid))) {
		throw error(404, 'Sidecar not found');
	}

	return Response.json(await getLoginTrackers(db, params.sidecarid));
};

export const POST: RequestHandler = async ({ locals, params, request, platform }) => {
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

	const date = body.date.trim();
	if (await getLoginTrackerForDate(db, params.sidecarid, date)) {
		throw error(409, 'A login is already recorded for this date');
	}

	const created = await createLoginTracker(db, params.sidecarid, date, body.time.trim());
	return Response.json(created, { status: 201 });
};

import { and, eq } from 'drizzle-orm';
import { getDb } from './index';
import { logintracker, sidecar } from './schema';

export type LoginTrackerDb = ReturnType<typeof getDb>;

export async function getLoginTrackers(db: LoginTrackerDb, sidecarid: string) {
	return db.select().from(logintracker).where(eq(logintracker.sidecarid, sidecarid)).all();
}

export async function getLoginTracker(db: LoginTrackerDb, sidecarid: string, id: string) {
	return db
		.select()
		.from(logintracker)
		.where(and(eq(logintracker.sidecarid, sidecarid), eq(logintracker.id, id)))
		.get();
}

export async function getLoginTrackerForDate(db: LoginTrackerDb, sidecarid: string, date: string) {
	const [entry] = await db
		.select()
		.from(logintracker)
		.where(and(eq(logintracker.sidecarid, sidecarid), eq(logintracker.date, date)))
		.limit(1)
		.all();
	return entry;
}

export async function createLoginTracker(
	db: LoginTrackerDb,
	sidecarid: string,
	date: string,
	time: string
) {
	const [created] = await db.insert(logintracker).values({ sidecarid, date, time }).returning();
	return created;
}

export async function updateLoginTracker(
	db: LoginTrackerDb,
	sidecarid: string,
	id: string,
	date: string,
	time: string
) {
	const [updated] = await db
		.update(logintracker)
		.set({ date, time })
		.where(and(eq(logintracker.sidecarid, sidecarid), eq(logintracker.id, id)))
		.returning();
	return updated;
}

export async function deleteLoginTracker(db: LoginTrackerDb, sidecarid: string, id: string) {
	const [deleted] = await db
		.delete(logintracker)
		.where(and(eq(logintracker.sidecarid, sidecarid), eq(logintracker.id, id)))
		.returning();
	return deleted;
}

export async function getUserSidecar(db: LoginTrackerDb, userid: string, sidecarid: string) {
	return db
		.select()
		.from(sidecar)
		.where(and(eq(sidecar.userid, userid), eq(sidecar.sidecarid, sidecarid)))
		.get();
}

export async function getUserGameSidecar(
	db: LoginTrackerDb,
	userid: string,
	gameSlug: string,
	serverSlug: string
) {
	return db
		.select()
		.from(sidecar)
		.where(
			and(
				eq(sidecar.userid, userid),
				eq(sidecar.gameSlug, gameSlug),
				eq(sidecar.serverSlug, serverSlug)
			)
		)
		.get();
}

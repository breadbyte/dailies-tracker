import { and, eq } from 'drizzle-orm';
import { sidecar, userconfig } from './schema';
import { getDb } from './index';

export type UserDb = ReturnType<typeof getDb>;

export async function createUser(db: UserDb, userid?: string) {
	const values = userid ? { userid } : {};
	const [user] = await db.insert(userconfig).values(values).returning();
	return user;
}

export async function ensureUser(db: UserDb, userid: string) {
	const [created] = await db
		.insert(userconfig)
		.values({ userid })
		.onConflictDoNothing()
		.returning();
	if (created) return created;

	const existing = await getUser(db, userid);
	if (!existing) throw new Error(`Could not create user ${userid}`);
	return existing;
}

export async function getUser(db: UserDb, userid: string) {
	return db.select().from(userconfig).where(eq(userconfig.userid, userid)).get();
}

export async function getUserCollection(db: UserDb, userid: string) {
	const user = await db
		.select({ collection: userconfig.collection })
		.from(userconfig)
		.where(eq(userconfig.userid, userid))
		.get();
	if (!user || user.collection === null) return null;

	const collection: unknown = JSON.parse(user.collection);
	if (!Array.isArray(collection) || !collection.every((slug) => typeof slug === 'string')) {
		throw new Error(`User ${userid} has an invalid server collection`);
	}
	return [...new Set(collection)];
}

export async function setUserCollection(db: UserDb, userid: string, collection: string[]) {
	const [user] = await db
		.update(userconfig)
		.set({ collection: JSON.stringify([...new Set(collection)]) })
		.where(eq(userconfig.userid, userid))
		.returning();
	if (!user) throw new Error(`User ${userid} does not exist`);
	return user;
}

export async function deleteUser(db: UserDb, userid: string) {
	const [deleted] = await db.delete(userconfig).where(eq(userconfig.userid, userid)).returning();
	return deleted;
}

export async function getOrCreateSidecar(
	db: UserDb,
	userid: string,
	gameSlug: string,
	serverSlug: string
) {
	const existing = await db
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

	if (existing) return existing;

	const [created] = await db.insert(sidecar).values({ userid, gameSlug, serverSlug }).returning();
	return created;
}

export async function getSidecars(db: UserDb, userid: string) {
	return db.select().from(sidecar).where(eq(sidecar.userid, userid)).all();
}

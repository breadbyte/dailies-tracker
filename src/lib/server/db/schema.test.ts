import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';
import { eq } from 'drizzle-orm';
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from 'drizzle-kit/api';
import { drizzle, type RemoteCallback } from 'drizzle-orm/sqlite-proxy';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as schema from './schema';
import {
	createLoginTracker,
	deleteLoginTracker,
	getLoginTracker,
	getLoginTrackerForDate,
	getLoginTrackers,
	getUserGameSidecar,
	type LoginTrackerDb,
	updateLoginTracker
} from './logintracker';
import { deleteUser, ensureUser, getUserCollection, setUserCollection, type UserDb } from './users';

const mockUser = { userid: 'user-1' };
const mockSidecar = {
	sidecarid: 'sidecar-1',
	userid: mockUser.userid,
	gameSlug: 'wuthering-waves',
	serverSlug: 'asia'
};
const mockLogin = {
	id: 'login-1',
	sidecarid: mockSidecar.sidecarid,
	date: '2026-12-04',
	time: '04:09:12'
};
const mockTimer = {
	id: 'timer-1',
	sidecarid: mockSidecar.sidecarid,
	name: 'Daily reset',
	interval: { type: 'daily', secondsFromMidnight: 14_400 } as const,
	timezone: 'Asia/Tokyo',
	startTime: new Date('2026-12-01T00:00:00.000Z')
};
const mockCounter = {
	id: 'counter-1',
	sidecarid: mockSidecar.sidecarid,
	name: 'Energy',
	maxCount: 180,
	startTime: new Date('2026-12-01T00:00:00.000Z')
};

describe('database schema', () => {
	let sqlite: DatabaseSync;
	let db: ReturnType<typeof drizzle<typeof schema>>;

	beforeEach(async () => {
		sqlite = new DatabaseSync(':memory:');
		sqlite.exec('PRAGMA foreign_keys = ON');

		const currentSchema = await generateSQLiteDrizzleJson(schema);
		const emptySchema = { ...currentSchema, tables: {}, views: {} };
		const migration = await generateSQLiteMigration(emptySchema, currentSchema);
		sqlite.exec(migration.join('\n'));

		const execute: RemoteCallback = async (query, params, method) => {
			const statement = sqlite.prepare(query);
			const columnNames = statement.columns().map(({ name }) => name);
			const toRow = (row: Record<string, SQLOutputValue>) => columnNames.map((name) => row[name]);

			if (method === 'run') {
				if (columnNames.length > 0) {
					return { rows: statement.all(...params).map(toRow) };
				}
				statement.run(...params);
				return { rows: [] };
			}

			if (method === 'get') {
				const row = statement.get(...params);
				return { rows: row ? toRow(row) : [] };
			}

			return { rows: statement.all(...params).map(toRow) };
		};

		db = drizzle(execute, { schema });
	});

	afterEach(() => {
		sqlite.close();
	});

	it('stores mock records, resolves relations, applies defaults, and cascades deletes', async () => {
		await db.insert(schema.userconfig).values(mockUser);
		await db.insert(schema.sidecar).values(mockSidecar);
		await db.insert(schema.logintracker).values(mockLogin);
		await db.insert(schema.customtimer).values(mockTimer);
		await db.insert(schema.counter).values(mockCounter);

		const [user] = await db.query.userconfig.findMany({
			where: eq(schema.userconfig.userid, mockUser.userid),
			with: {
				sidecars: {
					with: {
						logintrackers: true,
						customtimers: true,
						counters: true
					}
				}
			}
		});

		expect(user?.sidecars).toEqual([
			{
				...mockSidecar,
				customtimers: [
					{
						...mockTimer,
						info: ''
					}
				],
				logintrackers: [mockLogin],
				counters: [
					{
						...mockCounter,
						initialCount: 0,
						intervalMinutes: 1
					}
				]
			}
		]);

		await expect(
			db.insert(schema.sidecar).values({
				...mockSidecar,
				sidecarid: 'duplicate-sidecar'
			})
		).rejects.toThrow();

		await db.delete(schema.userconfig).where(eq(schema.userconfig.userid, mockUser.userid));
		expect(await db.select().from(schema.sidecar)).toEqual([]);
		expect(await db.select().from(schema.logintracker)).toEqual([]);
		expect(await db.select().from(schema.customtimer)).toEqual([]);
		expect(await db.select().from(schema.counter)).toEqual([]);
	});

	it('allows the same game and server for different users', async () => {
		await db.insert(schema.userconfig).values([{ userid: 'user-1' }, { userid: 'user-2' }]);
		await expect(
			db.insert(schema.sidecar).values([
				{ ...mockSidecar, sidecarid: 'sidecar-1', userid: 'user-1' },
				{ ...mockSidecar, sidecarid: 'sidecar-2', userid: 'user-2' }
			])
		).resolves.toBeDefined();
	});

	it('stores and restores a user collection using server slug refs', async () => {
		await db.insert(schema.userconfig).values(mockUser);
		const userDb = db as unknown as UserDb;

		expect(await getUserCollection(userDb, mockUser.userid)).toBeNull();
		await setUserCollection(userDb, mockUser.userid, ['wuthering-waves:asia']);
		expect(await getUserCollection(userDb, mockUser.userid)).toEqual(['wuthering-waves:asia']);
	});

	it('ensures a Clerk user config can be created repeatedly and deleted', async () => {
		const userDb = db as unknown as UserDb;

		expect(await ensureUser(userDb, mockUser.userid)).toMatchObject(mockUser);
		expect(await ensureUser(userDb, mockUser.userid)).toMatchObject(mockUser);
		expect(await deleteUser(userDb, mockUser.userid)).toMatchObject(mockUser);
		expect(await deleteUser(userDb, mockUser.userid)).toBeUndefined();
	});

	it('supports sidecar-scoped login tracker CRUD', async () => {
		await db.insert(schema.userconfig).values(mockUser);
		await db.insert(schema.sidecar).values(mockSidecar);

		const loginDb = db as unknown as LoginTrackerDb;
		expect(
			await getUserGameSidecar(
				loginDb,
				mockUser.userid,
				mockSidecar.gameSlug,
				mockSidecar.serverSlug
			)
		).toMatchObject(mockSidecar);
		expect(
			(
				await getUserGameSidecar(
					loginDb,
					'another-user',
					mockSidecar.gameSlug,
					mockSidecar.serverSlug
				)
			)?.userid
		).toBeUndefined();

		const created = await createLoginTracker(
			loginDb,
			mockSidecar.sidecarid,
			'2026-12-05',
			'04:09:12'
		);
		expect(await getLoginTrackers(loginDb, mockSidecar.sidecarid)).toEqual([created]);
		expect(await getLoginTracker(loginDb, mockSidecar.sidecarid, created.id)).toEqual(created);
		expect(await getLoginTrackerForDate(loginDb, mockSidecar.sidecarid, '2026-12-05')).toEqual(
			created
		);
		expect(
			await getLoginTrackerForDate(loginDb, mockSidecar.sidecarid, '2026-12-06')
		).toBeUndefined();
		expect(await getLoginTrackers(loginDb, 'another-sidecar')).toEqual([]);

		const updated = await updateLoginTracker(
			loginDb,
			mockSidecar.sidecarid,
			created.id,
			'2026-12-06',
			'05:10:13'
		);
		expect(updated).toMatchObject({ date: '2026-12-06', time: '05:10:13' });

		expect(await deleteLoginTracker(loginDb, mockSidecar.sidecarid, created.id)).toEqual(updated);
		expect(await getLoginTrackers(loginDb, mockSidecar.sidecarid)).toEqual([]);
	});
});

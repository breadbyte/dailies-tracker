import { relations } from 'drizzle-orm';
import { integer, real, sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';

// We get the user id from our login source

export const userconfig = sqliteTable('config', {
	userid: text('uid')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	collection: text('collection'),
});

// The sidecar tracks the following information:
// Game and Server slug (the game and server the sidecar is tied to)
// Login tracker (Days logged in)
// Custom timer (Additional trackers for weeklies/monthlies/etc)
// Counter (for time-based resources)
// The whole system runs on unix time (seconds).
// Millisecond precision is not required.

export const sidecar = sqliteTable(
	'sidecar',
	{
		sidecarid: text('sidecarid')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		userid: text('uid')
			.notNull()
			.references(() => userconfig.userid, { onDelete: 'cascade' }),
		gameSlug: text('game_slug').notNull(),
		serverSlug: text('server_slug').notNull(),
	},
	(t) => [unique().on(t.userid, t.gameSlug, t.serverSlug)],
);

export const logintracker = sqliteTable('logins', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	sidecarid: text('sidecarid')
		.notNull()
		.references(() => sidecar.sidecarid, { onDelete: 'cascade' }),
	date: text('date').notNull(),
	time: text('time').notNull(),
});

export const customtimer = sqliteTable('timer', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	sidecarid: text('sidecarid')
		.notNull()
		.references(() => sidecar.sidecarid, { onDelete: 'cascade' }),
	name: text('name').notNull(),
	interval: text('interval', { mode: 'json' }).$type<TimerInterval>().notNull(),
	timezone: text('timezone').notNull(), // IANA timezone, e.g. "UTC", "Asia/Tokyo"
	startTime: integer('start_time', { mode: 'timestamp' }) // Unix seconds
		.notNull()
		.$defaultFn(() => new Date()),
	info: text('info').notNull().default(''),
});

// Counter for replenishable resources
export const counter = sqliteTable('counter', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	sidecarid: text('sidecarid')
		.notNull()
		.references(() => sidecar.sidecarid, { onDelete: 'cascade' }),
	name: text('name').notNull(),
	initialCount: integer('initial_count').notNull().default(0),
	maxCount: integer('max_count').notNull(),
	intervalMinutes: real('interval_minutes').notNull().default(1),
	startTime: integer('start_time', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date()),
});

export const userconfigRelations = relations(userconfig, ({ many }) => ({
	sidecars: many(sidecar),
}));

export const sidecarRelations = relations(sidecar, ({ one, many }) => ({
	userconfig: one(userconfig, {
		fields: [sidecar.userid],
		references: [userconfig.userid],
	}),
	customtimers: many(customtimer),
	logintrackers: many(logintracker),
	counters: many(counter),
}));

export const counterRelations = relations(counter, ({ one }) => ({
	sidecar: one(sidecar, {
		fields: [counter.sidecarid],
		references: [sidecar.sidecarid],
	}),
}));

export const customtimerRelations = relations(customtimer, ({ one }) => ({
	sidecar: one(sidecar, {
		fields: [customtimer.sidecarid],
		references: [sidecar.sidecarid],
	}),
}));

export const logintrackerRelations = relations(logintracker, ({ one }) => ({
	sidecar: one(sidecar, {
		fields: [logintracker.sidecarid],
		references: [sidecar.sidecarid],
	}),
}));

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday, 6 = Saturday

export type TimerInterval =
	| {
			type: 'fixed';
			durationSeconds: number; // e.g. 72 hours = 259_200
	  }
	| {
			type: 'daily';
			everyDays?: number; // defaults to 1
			secondsFromMidnight: number; // 0 - 86399 (e.g. 04:00:00 = 14_400)
	  }
	| {
			type: 'weekly';
			everyWeeks?: number; // defaults to 1 (2 = biweekly, anchored by startTime)
			daysOfWeek: Weekday[];
			secondsFromMidnight: number; // 0 - 86399
	  }
	| {
			type: 'monthly';
			dayOfMonth: number; // 1 - 31 (or -1 for last day of month)
			secondsFromMidnight: number; // 0 - 86399
	  };
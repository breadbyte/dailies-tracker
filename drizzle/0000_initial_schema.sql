CREATE TABLE `counter` (
	`id` text PRIMARY KEY NOT NULL,
	`sidecarid` text NOT NULL,
	`name` text NOT NULL,
	`initial_count` integer DEFAULT 0 NOT NULL,
	`max_count` integer NOT NULL,
	`interval_minutes` real DEFAULT 1 NOT NULL,
	`start_time` integer NOT NULL,
	FOREIGN KEY (`sidecarid`) REFERENCES `sidecar`(`sidecarid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `timer` (
	`id` text PRIMARY KEY NOT NULL,
	`sidecarid` text NOT NULL,
	`name` text NOT NULL,
	`interval` text NOT NULL,
	`timezone` text NOT NULL,
	`start_time` integer NOT NULL,
	`info` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`sidecarid`) REFERENCES `sidecar`(`sidecarid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `logins` (
	`id` text PRIMARY KEY NOT NULL,
	`sidecarid` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	FOREIGN KEY (`sidecarid`) REFERENCES `sidecar`(`sidecarid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `sidecar` (
	`sidecarid` text PRIMARY KEY NOT NULL,
	`uid` text NOT NULL,
	`game_slug` text NOT NULL,
	`server_slug` text NOT NULL,
	FOREIGN KEY (`uid`) REFERENCES `config`(`uid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sidecar_uid_game_slug_server_slug_unique` ON `sidecar` (`uid`,`game_slug`,`server_slug`);--> statement-breakpoint
CREATE TABLE `config` (
	`uid` text PRIMARY KEY NOT NULL,
	`collection` text
);

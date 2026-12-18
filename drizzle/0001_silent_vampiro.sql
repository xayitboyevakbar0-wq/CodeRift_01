CREATE TABLE `arenas` (
	`code` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`stamp` integer NOT NULL,
	`state` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `active_arena` ON `arenas` (`stamp`);--> statement-breakpoint
CREATE TABLE `signals` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`stamp` integer NOT NULL,
	`packet` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `room_updates` ON `signals` (`room`,`stamp`);
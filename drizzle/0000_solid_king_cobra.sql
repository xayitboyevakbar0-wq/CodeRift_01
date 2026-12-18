CREATE TABLE `pilots` (
	`id` text PRIMARY KEY NOT NULL,
	`tag` text NOT NULL,
	`avatar` integer NOT NULL,
	`nickname` text NOT NULL,
	`xp` integer NOT NULL,
	`done` integer NOT NULL,
	`record` text NOT NULL,
	`stamp` integer NOT NULL,
	`version` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pilots_tag_unique` ON `pilots` (`tag`);--> statement-breakpoint
CREATE INDEX `pilot_rank` ON `pilots` (`xp`,`stamp`,`tag`);
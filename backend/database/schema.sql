CREATE TABLE `candidates` (
	`id` text PRIMARY KEY NOT NULL,
	`job` text NOT NULL,
	`name` text NOT NULL,
	`status` text NOT NULL,
	`note` text NOT NULL,
	`date` text NOT NULL,
	`body` text NOT NULL,
	`filename` text NOT NULL,
	`fingerprint` text NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`job`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `candidates_fingerprint_unique` ON `candidates` (`fingerprint`);--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`skills` text NOT NULL,
	`version` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `jobs_name_unique` ON `jobs` (`name`);
CREATE TABLE `votes` (
	`id` text PRIMARY KEY NOT NULL,
	`voter_id` text NOT NULL,
	`artist` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `votes_voter_id_unique` ON `votes` (`voter_id`);
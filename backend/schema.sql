CREATE TABLE `paintings` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`name` text NOT NULL,
	`image` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`rate_key` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `paintings_status` ON `paintings` (`status`);--> statement-breakpoint
CREATE INDEX `paintings_rate_key` ON `paintings` (`rate_key`);
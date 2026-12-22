CREATE TABLE `ai_reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`owner_id` text NOT NULL,
	`tier` text NOT NULL,
	`neurons` integer NOT NULL,
	`observed_estimate` integer,
	`state` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_reservations_day` ON `ai_reservations` (`day`,`tier`,`owner_id`);--> statement-breakpoint
CREATE TABLE `ai_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`idea` text NOT NULL,
	`context` text NOT NULL,
	`locale` text NOT NULL,
	`status` text NOT NULL,
	`discovery_json` text,
	`plan_json` text,
	`metrics_json` text DEFAULT '[]' NOT NULL,
	`attempt_id` text,
	`lease_until` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_sessions_owner` ON `ai_sessions` (`owner_id`);
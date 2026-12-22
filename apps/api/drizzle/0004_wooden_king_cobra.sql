CREATE TABLE `approved_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`content_json` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `ai_sessions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `approved_snapshots_session` ON `approved_snapshots` (`session_id`);--> statement-breakpoint
ALTER TABLE `ai_sessions` ADD `approved_snapshot_id` text;--> statement-breakpoint
ALTER TABLE `ai_sessions` ADD `approved_at` text;
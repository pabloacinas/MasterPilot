ALTER TABLE `ai_sessions` ADD `title` text;--> statement-breakpoint
ALTER TABLE `ai_sessions` ADD `experiment_kind` text DEFAULT 'project' NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_sessions` ADD `archived_at` text;--> statement-breakpoint
ALTER TABLE `ai_sessions` ADD `deleted_at` text;
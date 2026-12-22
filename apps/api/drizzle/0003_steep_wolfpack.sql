ALTER TABLE `ai_sessions` ADD `clarifications_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `github_exports` ADD `content_hash` text;
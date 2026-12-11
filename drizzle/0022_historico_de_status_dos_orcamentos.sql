CREATE TABLE `quote_status_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`quote_id` integer NOT NULL,
	`status` text NOT NULL,
	`changed_by_name` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `quote_status_history` (`quote_id`, `status`, `changed_by_name`, `created_at`)
SELECT `id`, 'Novo', '', `created_at` FROM `quotes`;

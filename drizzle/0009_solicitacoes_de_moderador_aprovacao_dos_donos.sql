CREATE TABLE `office_change_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`requester_id` integer NOT NULL,
	`requester_name` text DEFAULT '' NOT NULL,
	`requester_email` text DEFAULT '' NOT NULL,
	`action_type` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`details` text DEFAULT '' NOT NULL,
	`payload_json` text DEFAULT '{}' NOT NULL,
	`status` text DEFAULT 'Pendente' NOT NULL,
	`decided_by_id` integer,
	`decided_by_name` text DEFAULT '' NOT NULL,
	`error_note` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`decided_at` integer
);

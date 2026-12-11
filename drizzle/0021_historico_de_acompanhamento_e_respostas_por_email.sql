CREATE TABLE `followup_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entity` text NOT NULL,
	`entity_id` integer NOT NULL,
	`kind` text NOT NULL,
	`from_status` text DEFAULT '' NOT NULL,
	`to_status` text DEFAULT '' NOT NULL,
	`detail` text DEFAULT '' NOT NULL,
	`recipient` text DEFAULT '' NOT NULL,
	`actor_name` text DEFAULT '' NOT NULL,
	`email_status` text DEFAULT '' NOT NULL,
	`email_note` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `followup_events` (`entity`, `entity_id`, `kind`, `from_status`, `to_status`, `detail`, `recipient`, `actor_name`, `email_status`, `email_note`, `created_at`)
SELECT 'ticket', `id`, 'status', '', 'Novo', '', '', '', '', '', `created_at` FROM `support_tickets`;
--> statement-breakpoint
INSERT INTO `followup_events` (`entity`, `entity_id`, `kind`, `from_status`, `to_status`, `detail`, `recipient`, `actor_name`, `email_status`, `email_note`, `created_at`)
SELECT 'referral', `id`, 'status', '', 'Novo', '', '', '', '', '', `created_at` FROM `business_referrals`;

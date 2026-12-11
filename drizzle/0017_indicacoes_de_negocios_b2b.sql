CREATE TABLE `business_referrals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`business_name` text NOT NULL,
	`contact` text NOT NULL DEFAULT '',
	`business_type` text DEFAULT 'maquininha' NOT NULL,
	`referred_by_code` text DEFAULT '' NOT NULL,
	`referred_by_name` text DEFAULT '' NOT NULL,
	`referred_by_role` text DEFAULT '' NOT NULL,
	`referred_by_kind` text DEFAULT '' NOT NULL,
	`referred_by_id` integer,
	`status` text DEFAULT 'Novo' NOT NULL,
	`office_note` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);

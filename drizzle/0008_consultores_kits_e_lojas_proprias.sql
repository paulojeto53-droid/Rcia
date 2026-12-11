CREATE TABLE `consultant_kits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`store_type` text DEFAULT 'complete' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`price_cents` integer DEFAULT 0 NOT NULL,
	`published` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `store_type` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `store_name` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `store_description` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `store_slug` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `kit_id` integer;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `kit_status` text DEFAULT 'Sem kit' NOT NULL;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `store_published` integer DEFAULT 0 NOT NULL;

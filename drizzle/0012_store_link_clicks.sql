CREATE TABLE `store_link_clicks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`registration_id` integer NOT NULL,
	`store_slug` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL
);

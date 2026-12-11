ALTER TABLE `office_users` ADD COLUMN `referral_code` text;
--> statement-breakpoint
ALTER TABLE `office_users` ADD COLUMN `sponsor_id` integer;
--> statement-breakpoint
ALTER TABLE `office_users` ADD COLUMN `network_seq` integer;
--> statement-breakpoint
ALTER TABLE `office_invites` ADD COLUMN `invited_by_id` integer;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `referred_by_code` text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `referred_by_name` text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `referred_by_kind` text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `referred_by_id` integer;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `referral_code` text;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `network_seq` integer;
--> statement-breakpoint
ALTER TABLE `registrations` ADD COLUMN `network_label` text NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE `network_sales` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `buyer_registration_id` integer,
  `buyer_name` text NOT NULL DEFAULT '',
  `kind` text NOT NULL DEFAULT 'kit',
  `amount_cents` integer NOT NULL DEFAULT 0,
  `note` text NOT NULL DEFAULT '',
  `created_by_name` text NOT NULL DEFAULT '',
  `created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `commissions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `sale_id` integer,
  `beneficiary_kind` text NOT NULL DEFAULT '',
  `beneficiary_id` integer NOT NULL DEFAULT 0,
  `beneficiary_name` text NOT NULL DEFAULT '',
  `beneficiary_role` text NOT NULL DEFAULT '',
  `source_name` text NOT NULL DEFAULT '',
  `reason` text NOT NULL DEFAULT '',
  `sale_amount_cents` integer NOT NULL DEFAULT 0,
  `percent_bp` integer NOT NULL DEFAULT 0,
  `amount_cents` integer NOT NULL DEFAULT 0,
  `status` text NOT NULL DEFAULT 'Pendente',
  `created_at` integer NOT NULL
);

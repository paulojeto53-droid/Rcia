ALTER TABLE `boletos` ADD COLUMN `payer_cpf` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `boletos` ADD COLUMN `pix_payload` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `boletos` ADD COLUMN `installment_number` integer;
--> statement-breakpoint
ALTER TABLE `boletos` ADD COLUMN `installment_count` integer;
--> statement-breakpoint
ALTER TABLE `boletos` ADD COLUMN `series_id` text DEFAULT '' NOT NULL;

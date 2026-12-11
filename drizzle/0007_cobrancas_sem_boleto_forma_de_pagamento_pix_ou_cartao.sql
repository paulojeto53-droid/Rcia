ALTER TABLE `boletos` ADD COLUMN `payment_method` text DEFAULT 'pix' NOT NULL;
--> statement-breakpoint
UPDATE `boletos` SET `digitable_line` = '', `payment_link` = '' WHERE `digitable_line` <> '' OR `payment_link` <> '';

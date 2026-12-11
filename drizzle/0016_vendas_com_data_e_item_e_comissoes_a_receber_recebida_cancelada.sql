ALTER TABLE `network_sales` ADD COLUMN `sale_date` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `network_sales` ADD COLUMN `item_name` text DEFAULT '' NOT NULL;
--> statement-breakpoint
UPDATE `commissions` SET `status` = 'A receber' WHERE `status` = 'Pendente';
--> statement-breakpoint
UPDATE `commissions` SET `status` = 'Recebida' WHERE `status` = 'Pago';
--> statement-breakpoint
UPDATE `commissions` SET `status` = 'Cancelada' WHERE `status` = 'Cancelado';

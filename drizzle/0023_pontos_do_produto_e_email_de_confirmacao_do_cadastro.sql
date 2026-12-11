ALTER TABLE products ADD COLUMN points integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE registrations ADD COLUMN email_status text NOT NULL DEFAULT 'Não enviado';
--> statement-breakpoint
ALTER TABLE registrations ADD COLUMN email_note text NOT NULL DEFAULT '';

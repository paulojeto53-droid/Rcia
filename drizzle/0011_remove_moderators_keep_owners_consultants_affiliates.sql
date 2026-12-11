DELETE FROM office_sessions WHERE office_user_id IN (SELECT id FROM office_users WHERE role = 'moderator');
--> statement-breakpoint
UPDATE office_users SET sponsor_id = NULL WHERE sponsor_id IN (SELECT id FROM office_users WHERE role = 'moderator');
--> statement-breakpoint
DELETE FROM office_users WHERE role = 'moderator';
--> statement-breakpoint
DELETE FROM office_invites;
--> statement-breakpoint
DELETE FROM office_change_requests;
--> statement-breakpoint
UPDATE registrations SET network_label = 'Meu Afiliado ' || network_seq WHERE network_label LIKE 'Meu Moderador %' AND network_seq IS NOT NULL;
--> statement-breakpoint
UPDATE commissions SET beneficiary_role = 'Afiliado' WHERE beneficiary_role = 'Moderador';

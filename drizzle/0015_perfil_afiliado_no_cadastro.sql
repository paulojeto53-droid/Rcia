-- Cadastro ganha o terceiro perfil: "affiliate" (Afiliado), ao lado de
-- "consumer" e "consultant". A coluna registrations.profile é TEXT sem
-- constraint CHECK (criada assim na migration 0002), então nenhum DDL é
-- necessário: esta migration só registra a mudança de modelo. Nenhuma
-- linha existente muda — cadastros antigos continuam "consumer" ou
-- "consultant", com os rótulos de rede já gravados intactos.
SELECT 1;

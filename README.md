# RCI — Rede de Consumo Inteligente

Site completo da RCI publicado a partir do projeto do Muse:

- **Frontend completo**: `client/src` (React + Tailwind) e `client/index.html`.
- **Servidor completo**: `server/src/actions.ts` (todas as ações do site) e
  `server/src/schema.ts` (o esquema do banco).
- **Banco de dados**: `drizzle/` com todas as migrações Drizzle e o journal.
- **Publicação**: `api/` (funções serverless da Vercel),
  `server-adapter/` (banco, arquivos, e-mails e exportação fora do Muse),
  `packages/space-sdk/` e `packages/space-privileged/` (substitutos locais
  do SDK), `vite.config.ts`, `vercel.json` e `drizzle.config.ts`.
- **Logo e fontes**: no GitHub vão como texto `.b64` em
  `client/src/assets/`; `scripts/restore-assets.mjs` devolve os arquivos
  originais, byte a byte, antes de compilar.

## O que NÃO vai neste repositório

- **Nenhum dado do site**: dono, códigos, cadastros, produtos, curso,
  apostila, comissões e ajustes vivem no banco privado da Vercel
  (Vercel Blob privado, `database/rci.db`), nunca no GitHub.
- **Nenhum arquivo enviado**: fotos de produtos e o PDF da apostila ficam
  no mesmo Blob privado, em `files/`, e só são servidos por `/api/files`
  com endereço assinado e temporário.
- **Nenhum segredo**: chave Pix, CNPJ, WhatsApp, percentuais, senhas e
  tokens não estão no código. São dados do Escritório ou variáveis de
  ambiente da Vercel.

## Publicar na Vercel

1. Importe o repositório `paulojeto53-droid/rcia` como projeto Vite.
   O `vercel.json` já traz build (`npm run build`) e saída `client/dist`.
2. Conecte um **Vercel Blob privado** ao projeto. A Vercel cria
   `BLOB_READ_WRITE_TOKEN` e/ou `BLOB_STORE_ID`; é nele que ficam o banco
   e os arquivos enviados.
3. Cadastre `FILE_URL_SECRET` com um valor longo e aleatório.
4. Para os e-mails automáticos, cadastre `GMAIL_SENDER` (o e-mail
   oficial) e UM canal de envio, nesta ordem de prioridade:
   `BREVO_API_KEY` (Brevo, com o e-mail oficial verificado como
   remetente), `MAILJET_API_KEY` + `MAILJET_SECRET_KEY` (Mailjet, idem),
   `AGENTMAIL_API_KEY` + `AGENTMAIL_INBOX_ID` (AgentMail verificado),
   `GMAIL_CLIENT_ID` + `GMAIL_CLIENT_SECRET` + `GMAIL_REFRESH_TOKEN`
   (Gmail API da conta oficial), `EMAIL_RELAY_SECRET` (fila de envio
   pelo Gmail oficial via Muse, rota /api/email-relay) ou
   `FORMSUBMIT_ALIAS` + `EMAIL_RELAY_ORIGIN` (relay FormSubmit ligado
   ao e-mail oficial). Sem nenhum canal o site não
   inventa envio: registra a falha com o motivo, sem usar outra conta.
5. Deploy. As funções `api/actions.ts` e `api/files.ts` viram as rotas
   `/api/actions` e `/api/files`. Toda a interface chama `/api/actions`.

## Banco de dados

- Com Blob privado conectado, o SQLite fica em `database/rci.db` dentro
  do Blob: cada ação baixa o arquivo, trabalha nele e regrava com trava
  de versão (ETag). As migrações de `drizzle/` são aplicadas sozinhas na
  primeira abertura de um banco vazio; um banco que já tem as tabelas
  (cópia do site real) não roda migração nenhuma de novo.
- Alternativa: `DATABASE_URL` de um libSQL hospedado (ex.: Turso), com
  `DATABASE_AUTH_TOKEN` quando ele exigir.
- Local: sem Blob e sem `DATABASE_URL` remoto, o banco é o arquivo
  `./.data/rci.db` e os arquivos enviados ficam em `./.data/blobs`.

## E-mails automáticos

No Muse, quem envia é uma tarefa do agente pelo Gmail oficial. Fora do
Muse, cada pedido de e-mail carrega uma linha estruturada
(`RCI_PORTABLE_EMAIL_BASE64`) com remetente, destinatário, assunto, corpo
e a ação de registro do resultado. O adaptador envia pelo primeiro canal
configurado — Brevo (`BREVO_API_KEY`), Mailjet (`MAILJET_API_KEY` +
`MAILJET_SECRET_KEY`), AgentMail (`AGENTMAIL_API_KEY` +
`AGENTMAIL_INBOX_ID`), Gmail API (`GMAIL_*`, somente se
`GMAIL_SENDER` for exatamente o e-mail oficial configurado no site),
fila do Gmail oficial (`EMAIL_RELAY_SECRET`: o e-mail entra numa fila
no banco e um processo do Muse envia da caixa oficial pelo Gmail
conectado, confirmando pela rota protegida /api/email-relay) ou relay
FormSubmit (`FORMSUBMIT_ALIAS` + `EMAIL_RELAY_ORIGIN`) — tenta até 3
vezes e registra enviado/falhou, com o canal usado, na mesma linha que
as telas acompanham. Sem nenhum canal configurado, a falha é registrada
com o motivo, sem inventar envio. No site publicado (rcia.vercel.app) o
canal ativo é a fila do Gmail oficial: o remetente é o próprio e-mail
oficial, sem depender dos segredos OAuth `GMAIL_*`. A conta AgentMail
rci-oficial@agentmail.to já existe (criada com o e-mail oficial, sem
senha); quando o código de verificação que chegou na caixa oficial for
confirmado, os envios passam a sair direto pelo AgentMail, sem mudar
código. O relay FormSubmit foi testado e recusado (403) a partir das
funções da Vercel, por isso não é o canal ativo.

## Desenvolvimento local

    npm install
    npm run build

Para testar as funções `api/` com o caminho completo, use `vercel dev`.

## Publicação atual (dez/2026)

O site está publicado na Vercel em https://rcia.vercel.app (projeto
`rcia`), com o banco real e o PDF da apostila no Blob privado. Como a
integração Git da Vercel não conseguiu ler este repositório
(`git_info_fail`), o deploy é feito direto dos arquivos do projeto
(upload arquivo a arquivo pela API da Vercel, com os arquivos grandes
empacotados em partes e o servidor compilado em `server-bundle/`, sem
a rota temporária de semeadura). Este repositório continua sendo o
código-fonte completo e legível do site; para atualizar o site
publicado, repita o deploy direto a partir dele.

E-mails automáticos no site publicado: o canal ativo é a fila do Gmail
oficial (`EMAIL_RELAY_SECRET` na Vercel; um processo do Muse busca a
fila em `/api/email-relay`, envia da caixa oficial
rededeconsumointeligenterci@gmail.com pelo Gmail conectado e registra
o resultado). O remetente é o próprio e-mail oficial, sem os segredos
OAuth `GMAIL_*`. A conta gratuita AgentMail rci-oficial@agentmail.to já
foi criada com o e-mail oficial (sem senha) e a chave está nas
variáveis da Vercel; falta confirmar o código de verificação que
chegou na caixa oficial — depois disso os envios saem direto pelo
AgentMail. O relay FormSubmit foi ativado e testado, mas recusa envios
vindos das funções da Vercel (403), por isso não é o canal ativo.
Para o remetente ser o e-mail oficial sem o Muse no caminho, cadastre
uma chave Brevo/Mailjet com o e-mail oficial verificado como remetente
ou as variáveis `GMAIL_*`, e faça redeploy.

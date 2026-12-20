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
4. E-mails: cadastre `GMAIL_SENDER` (e-mail oficial) e `BREVO_API_KEY` (prioridade) ou `RESEND_API_KEY` (reserva), com remetente verificado. Sem canal, a falha é registrada com o motivo.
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

Envio direto pela HTTP API do primeiro canal configurado: Brevo
(`BREVO_API_KEY`, `POST https://api.brevo.com/v3/smtp/email`) e, como
reserva, Resend (`RESEND_API_KEY`). Remetente `GMAIL_SENDER` (e-mail
oficial verificado), `replyTo` para a caixa oficial. Sem fila, sem
rota `/api/email-relay` ativa (responde 410) e sem processo externo:
cada envio é aguardado (`await`) e o resultado, com canal ou motivo
da falha, é registrado na mesma linha que as telas acompanham. Sem
nenhum canal, nenhum envio é inventado. Timeout de 15s por chamada;
retry automático (1x) em falha transitória (5xx/rede) e em 429
(rate limit, espera de 3s); sem retry em 4xx.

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

E-mails automáticos no site publicado: envio direto via HTTP API (Brevo, com Resend como reserva se configurado), remetente oficial (`GMAIL_SENDER`) e replyTo para a caixa oficial. Sem fila nem processo externo no caminho.

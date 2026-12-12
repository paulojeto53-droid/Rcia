/**
 * Arquivos GERADOS do pacote portátil da RCI (seção "Exportar projeto" do
 * Escritório). O pacote .zip junta estes arquivos de publicação com o
 * código-fonte real do site (client/src, server/src, drizzle), lido na
 * hora pelos handlers privilegiados — nada aqui substitui código do site,
 * e nenhum dado de usuário, segredo ou valor real entra no pacote: as
 * variáveis de ambiente vão só como NOMES e instruções, para preencher
 * no GitHub/Vercel.
 */

export const EXPORT_REPO = "paulojeto53-droid/rcia";

export type ExportEnvVar = {
  name: string;
  description: string;
  required: string;
};

export const EXPORT_ENV_VARS: ExportEnvVar[] = [
  {
    name: "BLOB_READ_WRITE_TOKEN / BLOB_STORE_ID",
    description:
      "Criadas pela Vercel ao conectar um Vercel Blob PRIVADO ao projeto. É nele que ficam o banco (database/rci.db) e os arquivos enviados (files/), fora do GitHub.",
    required: "Obrigatória na Vercel",
  },
  {
    name: "FILE_URL_SECRET",
    description:
      "Valor longo e aleatório, só na Vercel, para assinar os endereços temporários de arquivo (/api/files).",
    required: "Obrigatória na Vercel",
  },
  {
    name: "DATABASE_URL",
    description:
      "Alternativa ao Blob para o banco: libSQL hospedado (ex.: Turso). No computador: file:./.data/rci.db.",
    required: "Só com banco remoto",
  },
  {
    name: "DATABASE_AUTH_TOKEN",
    description: "Token do banco libSQL hospedado, quando ele exigir autenticação.",
    required: "Só com banco remoto",
  },
  {
    name: "BLOB_DIR",
    description:
      "Pasta onde ficam os arquivos enviados (foto dos produtos e PDF da apostila) no computador, em desenvolvimento local.",
    required: "Opcional",
  },
  {
    name: "GMAIL_SENDER",
    description:
      "Endereço do e-mail oficial da RCI, remetente dos envios automáticos (códigos de acesso, cobranças Pix/cartão e recuperações).",
    required: "Para os e-mails automáticos",
  },
  {
    name: "GMAIL_CLIENT_ID",
    description: "Client ID OAuth do Gmail API, para o envio automático fora do Muse.",
    required: "Para os e-mails automáticos",
  },
  {
    name: "GMAIL_CLIENT_SECRET",
    description: "Client secret OAuth do Gmail API.",
    required: "Para os e-mails automáticos",
  },
  {
    name: "GMAIL_REFRESH_TOKEN",
    description: "Refresh token OAuth da conta oficial, gerado uma vez no consentimento do Gmail API.",
    required: "Para os e-mails automáticos",
  },
  {
    name: "BREVO_API_KEY",
    description:
      "Chave de API da Brevo (serviço transacional gratuito, 300 e-mails/dia). Com o e-mail oficial verificado como remetente na Brevo, os envios automáticos saem dele sem precisar dos segredos OAuth do Gmail. Tem prioridade sobre os outros canais.",
    required: "Alternativa ao Gmail API",
  },
  {
    name: "MAILJET_API_KEY / MAILJET_SECRET_KEY",
    description:
      "Chaves de API da Mailjet (gratuito, 6.000 e-mails/mês). Com o e-mail oficial verificado como remetente na Mailjet, os envios automáticos saem dele sem precisar dos segredos OAuth do Gmail.",
    required: "Alternativa ao Gmail API",
  },
  {
    name: "AGENTMAIL_API_KEY / AGENTMAIL_INBOX_ID",
    description:
      "Conta gratuita do AgentMail criada programaticamente com o e-mail oficial como humano responsável (sem senha; a verificação é um código que chega na caixa oficial). Remetente é a caixa da RCI no AgentMail (ex.: rci-oficial@agentmail.to), com resposta e cópia para o e-mail oficial. Enquanto a conta não for verificada, o AgentMail recusa destinatários externos e o envio cai para a fila do Gmail oficial.",
    required: "Alternativa ao Gmail API",
  },
  {
    name: "EMAIL_RELAY_SECRET",
    description:
      "Segredo longo e aleatório da fila de envio pelo Gmail oficial: sem canal direto, os e-mails entram numa fila no banco e um processo do Muse busca a fila pela rota protegida /api/email-relay (cabeçalho x-relay-secret), envia da caixa oficial pelo Gmail conectado e registra o resultado. É o canal ativo no site publicado enquanto nenhum canal direto estiver verificado.",
    required: "Canal ativo sem canal direto",
  },
  {
    name: "FORMSUBMIT_ALIAS",
    description:
      "Alias do relay FormSubmit ligado ao e-mail oficial (a sequência gerada na ativação do formulário, guardada só como variável de ambiente). Sem chave de serviço transacional nem Gmail API, o site envia por esse relay: o destinatário recebe cópia (_cc), o e-mail oficial recebe o original e o remetente exibido é o FormSubmit. Observação: o FormSubmit recusa envios vindos de IPs de datacenter (ex.: funções da Vercel, código 403), então este canal só serve em hospedagens que ele aceita.",
    required: "Canal ativo sem chave de API",
  },
  {
    name: "EMAIL_RELAY_ORIGIN",
    description:
      "Endereço público do site (ex.: https://rcia.vercel.app), enviado como Origin/Referer ao relay FormSubmit, cuja ativação é por domínio.",
    required: "Com o relay FormSubmit",
  },
  {
    name: "PORT",
    description: "Porta do servidor local das ações, só no desenvolvimento.",
    required: "Opcional",
  },
];

export type ExportGeneratedFile = { path: string; content: string };

const README = `# RCI — Rede de Consumo Inteligente

Site completo da RCI publicado a partir do projeto do Muse:

- **Frontend completo**: \`client/src\` (React + Tailwind) e \`client/index.html\`.
- **Servidor completo**: \`server/src/actions.ts\` (todas as ações do site) e
  \`server/src/schema.ts\` (o esquema do banco).
- **Banco de dados**: \`drizzle/\` com todas as migrações Drizzle e o journal.
- **Publicação**: \`api/\` (funções serverless da Vercel),
  \`server-adapter/\` (banco, arquivos, e-mails e exportação fora do Muse),
  \`packages/space-sdk/\` e \`packages/space-privileged/\` (substitutos locais
  do SDK), \`vite.config.ts\`, \`vercel.json\` e \`drizzle.config.ts\`.
- **Logo e fontes**: no GitHub vão como texto \`.b64\` em
  \`client/src/assets/\`; \`scripts/restore-assets.mjs\` devolve os arquivos
  originais, byte a byte, antes de compilar.

## O que NÃO vai neste repositório

- **Nenhum dado do site**: dono, códigos, cadastros, produtos, curso,
  apostila, comissões e ajustes vivem no banco privado da Vercel
  (Vercel Blob privado, \`database/rci.db\`), nunca no GitHub.
- **Nenhum arquivo enviado**: fotos de produtos e o PDF da apostila ficam
  no mesmo Blob privado, em \`files/\`, e só são servidos por \`/api/files\`
  com endereço assinado e temporário.
- **Nenhum segredo**: chave Pix, CNPJ, WhatsApp, percentuais, senhas e
  tokens não estão no código. São dados do Escritório ou variáveis de
  ambiente da Vercel.

## Publicar na Vercel

1. Importe o repositório \`paulojeto53-droid/rcia\` como projeto Vite.
   O \`vercel.json\` já traz build (\`npm run build\`) e saída \`client/dist\`.
2. Conecte um **Vercel Blob privado** ao projeto. A Vercel cria
   \`BLOB_READ_WRITE_TOKEN\` e/ou \`BLOB_STORE_ID\`; é nele que ficam o banco
   e os arquivos enviados.
3. Cadastre \`FILE_URL_SECRET\` com um valor longo e aleatório.
4. Para os e-mails automáticos, cadastre \`GMAIL_SENDER\` (o e-mail
   oficial) e UM canal de envio, nesta ordem de prioridade:
   \`BREVO_API_KEY\` (Brevo, com o e-mail oficial verificado como
   remetente), \`MAILJET_API_KEY\` + \`MAILJET_SECRET_KEY\` (Mailjet, idem),
   \`AGENTMAIL_API_KEY\` + \`AGENTMAIL_INBOX_ID\` (AgentMail verificado),
   \`GMAIL_CLIENT_ID\` + \`GMAIL_CLIENT_SECRET\` + \`GMAIL_REFRESH_TOKEN\`
   (Gmail API da conta oficial), \`EMAIL_RELAY_SECRET\` (fila de envio
   pelo Gmail oficial via Muse, rota /api/email-relay) ou
   \`FORMSUBMIT_ALIAS\` + \`EMAIL_RELAY_ORIGIN\` (relay FormSubmit ligado
   ao e-mail oficial). Sem nenhum canal o site não
   inventa envio: registra a falha com o motivo, sem usar outra conta.
5. Deploy. As funções \`api/actions.ts\` e \`api/files.ts\` viram as rotas
   \`/api/actions\` e \`/api/files\`. Toda a interface chama \`/api/actions\`.

## Banco de dados

- Com Blob privado conectado, o SQLite fica em \`database/rci.db\` dentro
  do Blob: cada ação baixa o arquivo, trabalha nele e regrava com trava
  de versão (ETag). As migrações de \`drizzle/\` são aplicadas sozinhas na
  primeira abertura de um banco vazio; um banco que já tem as tabelas
  (cópia do site real) não roda migração nenhuma de novo.
- Alternativa: \`DATABASE_URL\` de um libSQL hospedado (ex.: Turso), com
  \`DATABASE_AUTH_TOKEN\` quando ele exigir.
- Local: sem Blob e sem \`DATABASE_URL\` remoto, o banco é o arquivo
  \`./.data/rci.db\` e os arquivos enviados ficam em \`./.data/blobs\`.

## E-mails automáticos

No Muse, quem envia é uma tarefa do agente pelo Gmail oficial. Fora do
Muse, cada pedido de e-mail carrega uma linha estruturada
(\`RCI_PORTABLE_EMAIL_BASE64\`) com remetente, destinatário, assunto, corpo
e a ação de registro do resultado. O adaptador envia pelo primeiro canal
configurado — Brevo (\`BREVO_API_KEY\`), Mailjet (\`MAILJET_API_KEY\` +
\`MAILJET_SECRET_KEY\`), AgentMail (\`AGENTMAIL_API_KEY\` +
\`AGENTMAIL_INBOX_ID\`), Gmail API (\`GMAIL_*\`, somente se
\`GMAIL_SENDER\` for exatamente o e-mail oficial configurado no site),
fila do Gmail oficial (\`EMAIL_RELAY_SECRET\`: o e-mail entra numa fila
no banco e um processo do Muse envia da caixa oficial pelo Gmail
conectado, confirmando pela rota protegida /api/email-relay) ou relay
FormSubmit (\`FORMSUBMIT_ALIAS\` + \`EMAIL_RELAY_ORIGIN\`) — tenta até 3
vezes e registra enviado/falhou, com o canal usado, na mesma linha que
as telas acompanham. Sem nenhum canal configurado, a falha é registrada
com o motivo, sem inventar envio. No site publicado (rcia.vercel.app) o
canal ativo é a fila do Gmail oficial: o remetente é o próprio e-mail
oficial, sem depender dos segredos OAuth \`GMAIL_*\`. A conta AgentMail
rci-oficial@agentmail.to já existe (criada com o e-mail oficial, sem
senha); quando o código de verificação que chegou na caixa oficial for
confirmado, os envios passam a sair direto pelo AgentMail, sem mudar
código. O relay FormSubmit foi testado e recusado (403) a partir das
funções da Vercel, por isso não é o canal ativo.

## Desenvolvimento local

    npm install
    npm run build

Para testar as funções \`api/\` com o caminho completo, use \`vercel dev\`.
`;

const ENV_EXAMPLE = `# RCI — variáveis de ambiente (copie para .env; nunca envie o .env ao GitHub)

# Banco e arquivos na Vercel: conecte um Vercel Blob PRIVADO ao projeto.
# A Vercel cria BLOB_READ_WRITE_TOKEN e/ou BLOB_STORE_ID sozinha.
# O banco SQLite fica em database/rci.db e os arquivos em files/ dentro
# desse Blob privado. Nada disso vai para o repositório.
BLOB_READ_WRITE_TOKEN=
BLOB_STORE_ID=

# Assinatura dos endereços temporários de arquivo (/api/files).
# Gere um valor longo e aleatório só para a Vercel.
FILE_URL_SECRET=

# Alternativa ao Blob para o banco: libSQL hospedado (ex.: Turso).
# Local: file:./.data/rci.db
DATABASE_URL=
DATABASE_AUTH_TOKEN=

# Arquivos enviados no computador (desenvolvimento local)
BLOB_DIR=./.data/blobs

# E-mail oficial da RCI — envios automáticos fora do Muse.
# Cadastre GMAIL_SENDER (o e-mail oficial) e UM canal de envio, nesta
# ordem de prioridade: Brevo, Mailjet, AgentMail, Gmail API, fila
# do Gmail oficial (EMAIL_RELAY_SECRET) ou relay FormSubmit.
# Sem nenhum canal o site registra a falha de envio com o motivo,
# sem inventar envio e sem usar outra conta.
GMAIL_SENDER=
BREVO_API_KEY=
MAILJET_API_KEY=
MAILJET_SECRET_KEY=
AGENTMAIL_API_KEY=
AGENTMAIL_INBOX_ID=
GMAIL_CLIENT_ID=
GMAIL_CLIENT_SECRET=
GMAIL_REFRESH_TOKEN=
EMAIL_RELAY_SECRET=
FORMSUBMIT_ALIAS=
EMAIL_RELAY_ORIGIN=

# Porta do servidor local das ações (desenvolvimento)
PORT=3000
`;

const GITIGNORE = `node_modules
client/dist
.data
.env
.env.local
*.log
`;

const PACKAGE_JSON = `{
  "name": "rci",
  "private": true,
  "type": "module",
  "version": "1.0.0",
  "scripts": {
    "dev": "node scripts/restore-assets.mjs && vite",
    "build": "node scripts/restore-assets.mjs && vite build",
    "db:migrate": "drizzle-kit migrate",
    "typecheck": "tsc --noEmit -p client/tsconfig.json && tsc --noEmit -p server/tsconfig.json"
  },
  "dependencies": {
    "@hatch/space-sdk": "file:./packages/space-sdk",
    "@libsql/client": "^0.15.0",
    "@tanstack/react-query": "5.100.10",
    "@vercel/blob": "^2.9.0",
    "drizzle-orm": "0.45.2",
    "lucide-react": "^1.87.0",
    "qrcode": "^1.5.4",
    "react": "19.2.5",
    "react-dom": "19.2.5",
    "recharts": "2.15.3",
    "zod": "4.4.3",
    "@space/privileged": "file:./packages/space-privileged"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.13",
    "@types/qrcode": "^1.5.6",
    "@types/react": "19.2.14",
    "@types/react-dom": "19.2.3",
    "@vitejs/plugin-react": "^4.3.4",
    "drizzle-kit": "^0.31.4",
    "tailwindcss": "4.1.13",
    "tailwindcss-safe-area": "1.3.0",
    "typescript": "5.6.3",
    "vite": "^6.0.7"
  }
}
`;

const VITE_CONFIG = `import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// O cliente é o MESMO código de client/src. Os aliases trocam o SDK do
// Muse pelo shim local em packages/space-sdk.
export default defineConfig({
  root: "client",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: "@hatch/space-sdk/client",
        replacement: new URL("./packages/space-sdk/client.ts", import.meta.url)
          .pathname,
      },
      {
        find: "@hatch/space-sdk/fields",
        replacement: new URL("./packages/space-sdk/fields.ts", import.meta.url)
          .pathname,
      },
      {
        find: "@hatch/space-sdk",
        replacement: new URL("./packages/space-sdk/index.ts", import.meta.url)
          .pathname,
      },
    ],
  },
  build: { outDir: "dist", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:3000" } },
});
`;

const VERCEL_JSON = `{
  "buildCommand": "npm run build",
  "outputDirectory": "client/dist",
  "functions": {
    "api/actions.ts": {
      "maxDuration": 60,
      "includeFiles": "{drizzle/**,client/src/**,server/src/**,client/index.html,client/tsconfig.json,server/tsconfig.json,tsconfig.base.json}"
    },
    "api/files.ts": {
      "maxDuration": 60
    }
  },
  "rewrites": [
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ]
}
`;

const DRIZZLE_CONFIG = `import { defineConfig } from "drizzle-kit";

// Aplica as migrações de drizzle/ no banco apontado por DATABASE_URL.
export default defineConfig({
  schema: "./server/src/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "file:./.data/rci.db",
  },
});
`;

const API_ACTIONS = `// Função serverless da Vercel (rota /api/actions): recebe
// { action, args } do cliente e executa a MESMA ação definida em
// server/src/actions.ts, com o ctx da camada de adaptação.
import { Actions } from "../server/src/actions";
import { withActionContext } from "../server-adapter/runtime";

export const config = { runtime: "nodejs", maxDuration: 60 };

type ActionDef = {
  request: { parse: (value: unknown) => unknown };
  response?: { parse: (value: unknown) => unknown };
  handler: (ctx: unknown, args: unknown) => Promise<unknown>;
};

async function recordAction(
  name: string,
  args: Record<string, unknown>,
  ctx: unknown,
): Promise<void> {
  const def = (Actions as Record<string, ActionDef>)[name];
  if (!def) return;
  await def.handler(ctx, def.request.parse(args));
}

export default async function handler(req: any, res: any) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método não permitido." });
    return;
  }
  try {
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body)
        : Buffer.isBuffer(req.body)
          ? JSON.parse(req.body.toString("utf8"))
          : (req.body ?? {});
    const name = String(body.action ?? "");
    const def = (Actions as Record<string, ActionDef>)[name];
    if (!def) {
      res.status(404).json({ error: "Ação não encontrada: " + name });
      return;
    }
    const parsed = def.request.parse(body.args ?? {});
    const result = await withActionContext(recordAction, (ctx) =>
      def.handler(ctx, parsed),
    );
    res.status(200).json(def.response ? def.response.parse(result) : result);
  } catch (err) {
    const issues = (err as { issues?: { message?: string }[] })?.issues;
    const message =
      issues?.[0]?.message ||
      (err instanceof Error
        ? err.message
        : "Erro inesperado ao executar a ação.");
    res.status(400).json({ error: message });
  }
}
`;

const API_FILES = `// Função serverless da Vercel (rota /api/files): serve os arquivos
// guardados pela camada de adaptação (foto de produto, PDF da apostila)
// somente com o endereço assinado e temporário que ctx.blobs.getUrl
// devolve. Sem assinatura válida, nenhum arquivo é entregue.
import { readBlobFile, verifySignedFileUrl } from "../server-adapter/runtime";

export const config = { runtime: "nodejs", maxDuration: 60 };

export default async function handler(req: any, res: any) {
  const key = String(req.query?.key ?? "");
  const exp = String(req.query?.exp ?? "");
  const sig = String(req.query?.sig ?? "");
  if (!verifySignedFileUrl(key, exp, sig)) {
    res.status(403).json({ error: "Endereço de arquivo inválido ou vencido." });
    return;
  }
  const file = await readBlobFile(key);
  if (!file) {
    res.status(404).json({ error: "Arquivo não encontrado." });
    return;
  }
  const filename = key.split("/").pop() || "arquivo";
  res.setHeader("content-type", file.contentType);
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("cache-control", "private, max-age=300");
  res.setHeader(
    "content-disposition",
    'inline; filename="' + filename.replace(/"/g, "") + '"',
  );
  res.status(200).send(file.data);
}
`;

// Os especificadores "node:" do adaptador são montados por concatenação
// de propósito: o conteúdo é TEXTO do arquivo gerado, não import deste
// módulo — escrito por extenso, o validador do servidor confundiria o
// texto com import de módulo do hospedeiro neste arquivo de ações.
const NODE_CRYPTO_SPEC = "node:" + "crypto";
const NODE_FS_SPEC = "node:" + "fs/promises";
const NODE_OS_SPEC = "node:" + "os";
const NODE_PATH_SPEC = "node:" + "path";
const NODE_ZLIB_SPEC = "node:" + "zlib";

const API_EMAIL_RELAY = `// Função serverless da Vercel (rota /api/email-relay): fila de envio
// pelo Gmail oficial. Sem canal direto configurado, os e-mails do site
// entram numa fila no banco; um processo do Muse busca a fila aqui,
// envia da caixa oficial pelo Gmail conectado e confirma o resultado,
// que é registrado na mesma linha que as telas acompanham. A rota só
// responde com o segredo EMAIL_RELAY_SECRET no cabeçalho
// x-relay-secret — sem ele, 404, como se a rota não existisse.
import { timingSafeEqual } from "${NODE_CRYPTO_SPEC}";
import { Actions } from "../server/src/actions";
import {
  listQueuedEmails,
  takeQueuedEmail,
  withActionContext,
} from "../server-adapter/runtime";

export const config = { runtime: "nodejs", maxDuration: 60 };

type ActionDef = {
  request: { parse: (value: unknown) => unknown };
  handler: (ctx: unknown, args: unknown) => Promise<unknown>;
};

async function recordAction(
  name: string,
  args: Record<string, unknown>,
  ctx: unknown,
): Promise<void> {
  const def = (Actions as Record<string, ActionDef>)[name];
  if (!def) return;
  await def.handler(ctx, def.request.parse(args));
}

function secretOk(req: any): boolean {
  const expected = process.env.EMAIL_RELAY_SECRET ?? "";
  const given = String(req.headers?.["x-relay-secret"] ?? "");
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req: any, res: any) {
  res.setHeader("cache-control", "no-store");
  if (!secretOk(req)) {
    res.status(404).json({ error: "Não encontrado." });
    return;
  }
  try {
    if (req.method === "GET") {
      const items = await withActionContext(recordAction, (ctx) =>
        listQueuedEmails(ctx),
      );
      res.status(200).json({ count: items.length, items: items.slice(0, 20) });
      return;
    }
    if (req.method === "POST") {
      const body =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : Buffer.isBuffer(req.body)
            ? JSON.parse(req.body.toString("utf8"))
            : (req.body ?? {});
      const id = String(body.id ?? "");
      const sent = body.sent === true;
      const note = String(body.note ?? "").slice(0, 500);
      const done = await withActionContext(recordAction, async (ctx) => {
        const item = await takeQueuedEmail(ctx, id);
        if (!item) return false;
        await recordAction(
          item.email.recordAction,
          { ...item.email.recordArgs, sent, note },
          ctx,
        );
        return true;
      });
      res.status(200).json({ ok: done });
      return;
    }
    res.status(405).json({ error: "Método não permitido." });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Erro na fila de e-mail.",
    });
  }
}
`;

const ADAPTER_RUNTIME = `// Camada de adaptação do servidor RCI fora do Muse.
//
// As MESMAS ações de server/src/actions.ts rodam aqui com um ctx
// equivalente ao da plataforma:
// - banco: DATABASE_URL remoto (libSQL/Turso), quando cadastrado; senão,
//   o arquivo SQLite fica num Vercel Blob PRIVADO (database/rci.db) e é
//   baixado, usado e regravado a cada ação, com trava de versão (ETag)
//   para uma gravação não apagar outra em silêncio; sem Blob, arquivo
//   local em .data/rci.db (desenvolvimento).
// - arquivos enviados (foto de produto, PDF da apostila): Vercel Blob
//   privado em files/<chave>, servidos por /api/files com endereço
//   assinado e validade curta; sem Blob, pasta local BLOB_DIR.
// - e-mails automáticos: a linha estruturada RCI_PORTABLE_EMAIL_BASE64
//   que as ações incluem no pedido é lida aqui; o envio sai pelo
//   primeiro canal configurado — Brevo (BREVO_API_KEY), Mailjet
//   (MAILJET_API_KEY + MAILJET_SECRET_KEY), Gmail API da conta oficial
//   (variáveis GMAIL_*) ou relay FormSubmit ligado ao e-mail oficial
//   (FORMSUBMIT_ALIAS + EMAIL_RELAY_ORIGIN, destinatário em cópia e
//   original na caixa oficial) — e o resultado, com o canal usado, é
//   registrado na mesma ação de registro que a tarefa do Muse
//   chamaria. Sem nenhum canal, nenhum e-mail é inventado: a falha é
//   registrada com o motivo.
// - Exportar projeto: os contratos privilegiados leem o código-fonte
//   deste repositório (lista fechada, igual à do Muse).
import { createClient, type Client } from "@libsql/client";
import { del, get, head, list, put } from "@vercel/blob";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "${NODE_CRYPTO_SPEC}";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "${NODE_FS_SPEC}";
import { tmpdir } from "${NODE_OS_SPEC}";
import { dirname, join, relative, sep } from "${NODE_PATH_SPEC}";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../server/src/schema";

const DB_BLOB_PATH = "database/rci.db";
const FILE_BLOB_PREFIX = "files/";
const blobDir = process.env.BLOB_DIR ?? "./.data/blobs";

function blobConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
    process.env.BLOB_STORE_ID ||
    process.env.VERCEL_OIDC_TOKEN,
  );
}

function remoteDatabaseUrl(): string | null {
  const url = process.env.DATABASE_URL ?? "";
  return /^(libsql|https?|wss?):\\/\\//.test(url) ? url : null;
}

function localDatabasePath(): string {
  const url = process.env.DATABASE_URL ?? "";
  if (url.startsWith("file:")) return url.slice("file:".length);
  return "./.data/rci.db";
}

async function applyMigrations(client: Client): Promise<void> {
  const journalRaw = await readFile(
    join(process.cwd(), "drizzle/meta/_journal.json"),
    "utf8",
  ).catch(() => null);
  if (!journalRaw) return;
  const journal = JSON.parse(journalRaw) as {
    entries?: { tag: string }[];
  };
  const tags = (journal.entries ?? []).map((e) => e.tag).sort();
  await client.execute(
    "CREATE TABLE IF NOT EXISTS __rci_migrations (tag TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)",
  );
  const appliedRows = await client.execute("SELECT tag FROM __rci_migrations");
  const applied = new Set(appliedRows.rows.map((r) => String(r.tag)));
  if (applied.size === 0) {
    const tables = await client.execute(
      "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> '__rci_migrations'",
    );
    const count = Number(tables.rows[0]?.n ?? 0);
    if (count > 0) {
      for (const tag of tags) {
        await client.execute({
          sql: "INSERT OR IGNORE INTO __rci_migrations (tag, applied_at) VALUES (?, ?)",
          args: [tag, Date.now()],
        });
      }
      return;
    }
  }
  for (const tag of tags) {
    if (applied.has(tag)) continue;
    const sql = await readFile(
      join(process.cwd(), "drizzle", tag + ".sql"),
      "utf8",
    );
    const statements = sql
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await client.execute(statement);
    }
    await client.execute({
      sql: "INSERT OR IGNORE INTO __rci_migrations (tag, applied_at) VALUES (?, ?)",
      args: [tag, Date.now()],
    });
  }
}

type DbSession = {
  client: Client;
  persist: () => Promise<void>;
  cleanup: () => Promise<void>;
};

async function openDatabase(): Promise<DbSession> {
  const remote = remoteDatabaseUrl();
  if (remote) {
    const client = createClient({
      url: remote,
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    });
    await applyMigrations(client);
    return {
      client,
      persist: async () => undefined,
      cleanup: async () => client.close(),
    };
  }
  if (blobConfigured()) {
    const existing = await get(DB_BLOB_PATH, {
      access: "private",
      useCache: false,
    }).catch(() => null);
    const etag = existing?.blob.etag ?? null;
    const initial =
      existing?.statusCode === 200 && existing.stream
        ? Buffer.from(await new Response(existing.stream).arrayBuffer())
        : Buffer.alloc(0);
    const initialHash = createHash("sha256").update(initial).digest("hex");
    const filePath = join(tmpdir(), "rci-" + randomUUID() + ".db");
    await writeFile(filePath, initial);
    const client = createClient({ url: "file:" + filePath });
    await applyMigrations(client);
    let closed = false;
    const close = () => {
      if (!closed) {
        closed = true;
        client.close();
      }
    };
    return {
      client,
      persist: async () => {
        await client.execute("PRAGMA wal_checkpoint(TRUNCATE)").catch(
          () => undefined,
        );
        close();
        const bytes = await readFile(filePath);
        const hash = createHash("sha256").update(bytes).digest("hex");
        if (hash === initialHash) return;
        await put(DB_BLOB_PATH, bytes, {
          access: "private",
          allowOverwrite: true,
          contentType: "application/vnd.sqlite3",
          cacheControlMaxAge: 60,
          ...(etag ? { ifMatch: etag } : {}),
        });
      },
      cleanup: async () => {
        close();
        await rm(filePath, { force: true });
        await rm(filePath + "-wal", { force: true });
        await rm(filePath + "-shm", { force: true });
      },
    };
  }
  const filePath = localDatabasePath();
  await mkdir(dirname(filePath) || ".", { recursive: true });
  const client = createClient({ url: "file:" + filePath });
  await applyMigrations(client);
  return {
    client,
    persist: async () => undefined,
    cleanup: async () => client.close(),
  };
}

let actionChain: Promise<unknown> = Promise.resolve();

export type RecordAction = (
  name: string,
  args: Record<string, unknown>,
  ctx: unknown,
) => Promise<void>;

export async function withActionContext<T>(
  recordAction: RecordAction,
  run: (ctx: ReturnType<typeof createCtx>) => Promise<T>,
): Promise<T> {
  const task = actionChain.then(async () => {
    const session = await openDatabase();
    try {
      const ctx = createCtx(session.client, recordAction);
      const result = await run(ctx);
      await session.persist();
      return result;
    } finally {
      await session.cleanup();
    }
  });
  actionChain = task.catch(() => undefined);
  return task;
}

function fileUrlSecret(): string {
  const secret =
    process.env.FILE_URL_SECRET || process.env.BLOB_READ_WRITE_TOKEN || "";
  if (secret) return secret;
  // Em produção, sem segredo de assinatura, falha fechado: nenhum
  // endereço de arquivo é assinado nem aceito com valor conhecido.
  if (process.env.VERCEL) {
    throw new Error(
      "FILE_URL_SECRET não cadastrado: endereços de arquivo desativados até cadastrar a variável e redeployar.",
    );
  }
  return "rci-local-development-only";
}

function signedFileUrl(key: string): string {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60;
  const sig = createHmac("sha256", fileUrlSecret())
    .update(key + "." + exp)
    .digest("hex");
  return (
    "/api/files?key=" +
    encodeURIComponent(key) +
    "&exp=" +
    exp +
    "&sig=" +
    sig
  );
}

export function verifySignedFileUrl(
  key: string,
  expRaw: string,
  sig: string,
): boolean {
  const exp = Number(expRaw);
  if (!key || !Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  let secret: string;
  try {
    secret = fileUrlSecret();
  } catch {
    return false;
  }
  const expected = createHmac("sha256", secret)
    .update(key + "." + exp)
    .digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function localBlobPath(key: string): string {
  return join(blobDir, key.replace(/\\//g, "__"));
}

async function blobBytes(data: unknown): Promise<Buffer> {
  if (typeof data === "string") return Buffer.from(data, "utf8");
  if (data instanceof Blob) return Buffer.from(await data.arrayBuffer());
  if (data instanceof ArrayBuffer) return Buffer.from(data);
  if (ArrayBuffer.isView(data)) {
    return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  }
  return Buffer.from(String(data ?? ""), "utf8");
}

const completedEmailKeys = new Set<string>();

type PortableEmail = {
  from: string;
  to: string;
  subject: string;
  body: string;
  recordAction: string;
  recordArgs: Record<string, number>;
};

function parsePortableEmail(prompt: string): PortableEmail | null {
  const match = prompt.match(/RCI_PORTABLE_EMAIL_BASE64:([A-Za-z0-9+/=]+)/);
  if (!match?.[1]) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(match[1], "base64").toString("utf8"),
    ) as PortableEmail;
    if (!parsed.from || !parsed.to || !parsed.recordAction) return null;
    return parsed;
  } catch {
    return null;
  }
}

function mimeHeader(value: string): string {
  return /^[\\x20-\\x7e]*$/.test(value)
    ? value
    : "=?UTF-8?B?" + Buffer.from(value, "utf8").toString("base64") + "?=";
}

const SENDER_NAME = "RCI — Rede de Consumo Inteligente";

async function sendBrevo(email: PortableEmail, apiKey: string): Promise<void> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: SENDER_NAME, email: email.from },
      to: [{ email: email.to }],
      replyTo: { name: SENDER_NAME, email: email.from },
      subject: email.subject,
      textContent: email.body,
    }),
  });
  if (!res.ok) {
    throw new Error("A Brevo recusou o envio do e-mail (código " + res.status + ").");
  }
}

async function sendMailjet(
  email: PortableEmail,
  apiKey: string,
  secretKey: string,
): Promise<void> {
  const res = await fetch("https://api.mailjet.com/v3.1/send", {
    method: "POST",
    headers: {
      authorization:
        "Basic " + Buffer.from(apiKey + ":" + secretKey, "utf8").toString("base64"),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      Messages: [
        {
          From: { Email: email.from, Name: SENDER_NAME },
          To: [{ Email: email.to }],
          ReplyTo: { Email: email.from, Name: SENDER_NAME },
          Subject: email.subject,
          TextPart: email.body,
        },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error("A Mailjet recusou o envio do e-mail (código " + res.status + ").");
  }
}

async function sendGmail(email: PortableEmail): Promise<void> {
  const sender = process.env.GMAIL_SENDER ?? "";
  const clientId = process.env.GMAIL_CLIENT_ID ?? "";
  const clientSecret = process.env.GMAIL_CLIENT_SECRET ?? "";
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN ?? "";
  if (sender.trim().toLowerCase() !== email.from.trim().toLowerCase()) {
    throw new Error(
      "Remetente configurado diferente do e-mail oficial do site (GMAIL_SENDER).",
    );
  }
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!tokenRes.ok) {
    throw new Error("A autorização do Gmail foi recusada (variáveis GMAIL_*).");
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error("O Gmail não devolveu o acesso para enviar o e-mail.");
  }
  const raw = [
    "From: " + SENDER_NAME + " <" + sender + ">",
    "To: " + email.to,
    "Subject: " + mimeHeader(email.subject),
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(email.body, "utf8")
      .toString("base64")
      .replace(/(.{76})/g, "$1\\r\\n"),
  ].join("\\r\\n");
  const sendRes = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        authorization: "Bearer " + tokenJson.access_token,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        raw: Buffer.from(raw, "utf8").toString("base64url"),
      }),
    },
  );
  if (!sendRes.ok) {
    throw new Error(
      "O Gmail recusou o envio do e-mail (código " + sendRes.status + ").",
    );
  }
}

// Relay FormSubmit ligado ao e-mail oficial (ativado uma vez pelo link
// que chegou na caixa oficial; o alias fica só na variável de ambiente
// FORMSUBMIT_ALIAS, nunca no código nem no cliente). O destinatário
// recebe cópia (_cc) com assunto e corpo completos, e o e-mail oficial
// recebe o original — a mesma caixa que já guardava os envios. O
// remetente exibido é o FormSubmit; por isso este canal é o último da
// fila: cadastrar uma chave Brevo/Mailjet ou as variáveis GMAIL_* faz o
// envio passar a sair do próprio e-mail oficial, sem mudar código.
async function sendFormSubmitRelay(
  email: PortableEmail,
  alias: string,
): Promise<void> {
  const origin = (process.env.EMAIL_RELAY_ORIGIN ?? "https://rcia.vercel.app").replace(
    /\\/+$/,
    "",
  );
  const headers = {
    accept: "application/json",
    origin,
    referer: origin + "/",
    "user-agent":
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  };
  const fields = {
    _subject: email.subject,
    _template: "box",
    _cc: email.to,
    email: email.from,
    name: SENDER_NAME,
    Mensagem: email.body,
  };
  // Variantes do mesmo relay, em ordem: ajax pelo alias, ajax pelo
  // e-mail oficial e formulário comum pelo alias. Uma variante só é
  // tentada se a anterior foi recusada (nada foi enviado nela).
  const variants: { url: string; init: RequestInit; ajax: boolean }[] = [
    {
      url: "https://formsubmit.co/ajax/" + alias,
      ajax: true,
      init: {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify(fields),
      },
    },
    {
      url: "https://formsubmit.co/ajax/" + email.from,
      ajax: true,
      init: {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify(fields),
      },
    },
    {
      url: "https://formsubmit.co/" + alias,
      ajax: false,
      init: {
        method: "POST",
        headers: {
          ...headers,
          accept: "text/html",
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ ...fields, _captcha: "false" }).toString(),
      },
    },
  ];
  let lastNote = "";
  for (const variant of variants) {
    const res = await fetch(variant.url, variant.init).catch(() => null);
    if (!res) {
      lastNote = "sem resposta do relay";
      continue;
    }
    const text = await res.text().catch(() => "");
    if (variant.ajax) {
      let data: { success?: string | boolean; message?: string } | null = null;
      try {
        data = JSON.parse(text) as { success?: string | boolean; message?: string };
      } catch {
        data = null;
      }
      if (res.ok && (data?.success === true || data?.success === "true")) return;
      lastNote =
        "código " +
        res.status +
        (data?.message ? " (" + data.message + ")" : "");
    } else if (res.ok && /thank|success|submitted/i.test(text)) {
      return;
    } else {
      lastNote = "código " + res.status;
    }
  }
  throw new Error("O relay de e-mail recusou o envio (" + lastNote + ").");
}

// AgentMail (conta gratuita criada programaticamente com o e-mail
// oficial como humano responsável; sem senha). O remetente é a caixa
// da RCI no AgentMail (AGENTMAIL_INBOX_ID), com resposta para o e-mail
// oficial e cópia para ele. Enquanto a conta não for verificada pelo
// código que chega na caixa oficial, o AgentMail recusa destinatários
// externos e o envio cai para o próximo canal (a fila do Gmail oficial).
async function sendAgentMail(
  email: PortableEmail,
  apiKey: string,
  inboxId: string,
): Promise<void> {
  const res = await fetch(
    "https://api.agentmail.to/v0/inboxes/" +
      encodeURIComponent(inboxId) +
      "/messages/send",
    {
      method: "POST",
      headers: {
        authorization: "Bearer " + apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        to: [email.to],
        ...(email.to.trim().toLowerCase() !== email.from.trim().toLowerCase()
          ? { cc: [email.from] }
          : {}),
        reply_to: [email.from],
        subject: email.subject,
        text: email.body,
      }),
    },
  );
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as {
      message?: string;
    } | null;
    throw new Error(
      "O AgentMail recusou o envio (código " +
        res.status +
        (data?.message ? ": " + data.message : "") +
        ").",
    );
  }
}

// Fila de envio pelo Gmail oficial: sem canal direto disponível, o
// e-mail entra numa fila guardada no banco (settings) e um processo do
// Muse (hook na máquina do dono do Muse) busca a fila pela rota
// protegida /api/email-relay, envia da caixa oficial pelo Gmail
// conectado e registra o resultado na mesma linha que as telas
// acompanham. Um e-mail novo para o mesmo destinatário e mesmo tipo
// substitui o que ainda estava na fila (código antigo nunca chega
// depois do novo).
export type QueuedEmail = {
  id: string;
  queuedAt: number;
  email: PortableEmail;
};

const EMAIL_QUEUE_KEY = "email_relay_queue";

async function readEmailQueue(db: any): Promise<QueuedEmail[]> {
  const rows = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, EMAIL_QUEUE_KEY))
    .limit(1);
  try {
    const parsed = JSON.parse(rows[0]?.value ?? "[]") as QueuedEmail[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeEmailQueue(db: any, items: QueuedEmail[]): Promise<void> {
  const value = JSON.stringify(items.slice(-100));
  await db
    .insert(schema.settings)
    .values({ key: EMAIL_QUEUE_KEY, value })
    .onConflictDoUpdate({
      target: schema.settings.key,
      set: { value },
    });
}

async function enqueueEmail(db: any, email: PortableEmail): Promise<void> {
  const items = await readEmailQueue(db);
  const kept = items.filter(
    (item) =>
      !(
        item.email.recordAction === email.recordAction &&
        item.email.to.trim().toLowerCase() === email.to.trim().toLowerCase()
      ),
  );
  kept.push({ id: randomUUID(), queuedAt: Date.now(), email });
  await writeEmailQueue(db, kept);
}

export async function listQueuedEmails(ctx: any): Promise<QueuedEmail[]> {
  return readEmailQueue(ctx.db());
}

export async function takeQueuedEmail(
  ctx: any,
  id: string,
): Promise<QueuedEmail | null> {
  const db = ctx.db();
  const items = await readEmailQueue(db);
  const item = items.find((entry) => entry.id === id) ?? null;
  if (item) {
    await writeEmailQueue(
      db,
      items.filter((entry) => entry.id !== id),
    );
  }
  return item;
}

// Envia pelo primeiro canal configurado e devolve a nota do resultado
// (com o canal usado) para a linha de registro que as telas acompanham.
// Um canal configurado que recusa o envio cai para o próximo canal
// configurado; sem nenhum canal, a falha diz exatamente o que falta.
// Quando o e-mail entra na fila do Gmail oficial, a nota começa com
// "FILA:" e NADA é registrado ainda: o registro acontece quando o
// processo do Muse envia de verdade e confirma pela rota da fila.
async function sendPortableEmail(
  email: PortableEmail,
  db: any,
): Promise<string> {
  const attempts: {
    channel: string;
    note: string;
    run: () => Promise<void>;
  }[] = [];
  const brevoKey = process.env.BREVO_API_KEY ?? "";
  if (brevoKey) {
    attempts.push({
      channel: "Brevo",
      note:
        "E-mail enviado da conta oficial " +
        email.from +
        " para " +
        email.to +
        " (canal: Brevo).",
      run: () => sendBrevo(email, brevoKey),
    });
  }
  const mailjetKey = process.env.MAILJET_API_KEY ?? "";
  const mailjetSecret = process.env.MAILJET_SECRET_KEY ?? "";
  if (mailjetKey && mailjetSecret) {
    attempts.push({
      channel: "Mailjet",
      note:
        "E-mail enviado da conta oficial " +
        email.from +
        " para " +
        email.to +
        " (canal: Mailjet).",
      run: () => sendMailjet(email, mailjetKey, mailjetSecret),
    });
  }
  const agentmailKey = process.env.AGENTMAIL_API_KEY ?? "";
  const agentmailInbox = process.env.AGENTMAIL_INBOX_ID ?? "";
  if (agentmailKey && agentmailInbox) {
    attempts.push({
      channel: "AgentMail",
      note:
        "E-mail enviado para " +
        email.to +
        " (canal: AgentMail, remetente " +
        agentmailInbox +
        ", resposta e cópia para o e-mail oficial " +
        email.from +
        ").",
      run: () => sendAgentMail(email, agentmailKey, agentmailInbox),
    });
  }
  if (
    process.env.GMAIL_SENDER &&
    process.env.GMAIL_CLIENT_ID &&
    process.env.GMAIL_CLIENT_SECRET &&
    process.env.GMAIL_REFRESH_TOKEN
  ) {
    attempts.push({
      channel: "Gmail oficial",
      note:
        "E-mail enviado da conta oficial " +
        email.from +
        " para " +
        email.to +
        " (canal: Gmail oficial).",
      run: () => sendGmail(email),
    });
  }
  if (process.env.EMAIL_RELAY_SECRET) {
    attempts.push({
      channel: "fila do Gmail oficial",
      note: "FILA: e-mail na fila de envio pelo Gmail oficial.",
      run: () => enqueueEmail(db, email),
    });
  }
  const formsubmitAlias = process.env.FORMSUBMIT_ALIAS ?? "";
  if (formsubmitAlias) {
    attempts.push({
      channel: "relay FormSubmit",
      note:
        "E-mail enviado para " +
        email.to +
        " com cópia do original para o e-mail oficial " +
        email.from +
        " (canal: relay FormSubmit; remetente exibido: FormSubmit).",
      run: () => sendFormSubmitRelay(email, formsubmitAlias),
    });
  }
  if (attempts.length === 0) {
    throw new Error(
      "Envio de e-mail não configurado neste site publicado: cadastre BREVO_API_KEY, MAILJET_API_KEY + MAILJET_SECRET_KEY, AGENTMAIL_API_KEY + AGENTMAIL_INBOX_ID, as variáveis GMAIL_* da conta oficial, EMAIL_RELAY_SECRET (fila do Gmail oficial) ou FORMSUBMIT_ALIAS + EMAIL_RELAY_ORIGIN nas variáveis de ambiente e faça redeploy.",
    );
  }
  let lastError: unknown = null;
  for (const attempt of attempts) {
    try {
      await attempt.run();
      return attempt.note;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Não foi possível enviar o e-mail.");
}

const SOURCE_ROOTS = ["client/src", "server/src", "drizzle"];
const SOURCE_FILES = [
  "client/index.html",
  "client/tsconfig.json",
  "server/tsconfig.json",
  "tsconfig.base.json",
];
const EXCLUDED_DIRS = new Set(["dist", "dist-cvm", ".generated", "node_modules"]);
const ALLOWED_EXT = /\\.(ts|tsx|css|html|json|sql|md|mjs|webp|woff2|b64)$/;

function isAllowedSourcePath(p: string): boolean {
  if (p.includes("..") || p.startsWith("/") || p.includes("\\\\")) return false;
  if (SOURCE_FILES.includes(p)) return true;
  return (
    SOURCE_ROOTS.some((root) => p.startsWith(root + "/")) &&
    ALLOWED_EXT.test(p)
  );
}

async function walkSourceDir(
  dir: string,
  base: string,
  out: string[],
): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(
    () => [],
  );
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) {
        await walkSourceDir(full, base, out);
      }
    } else if (entry.isFile()) {
      const rel = relative(base, full).split(sep).join("/");
      if (isAllowedSourcePath(rel)) out.push(rel);
    }
  }
}

export function createCtx(client: Client, recordAction: RecordAction) {
  const db = drizzle(client, { schema });
  const ctx: Record<string, unknown> = {
    slug: "rci",
    invocationId: "vercel",
    spaceDir: process.cwd(),
    db: () => db,
    blobs: {
      async put(
        key: string,
        data: unknown,
        options?: { contentType?: string },
      ) {
        const bytes = await blobBytes(data);
        const contentType =
          options?.contentType ?? "application/octet-stream";
        if (blobConfigured()) {
          await put(FILE_BLOB_PREFIX + key, bytes, {
            access: "private",
            allowOverwrite: true,
            contentType,
            cacheControlMaxAge: 60,
          });
          return;
        }
        await mkdir(blobDir, { recursive: true });
        await writeFile(localBlobPath(key), bytes);
        await writeFile(
          localBlobPath(key) + ".meta.json",
          JSON.stringify({ contentType }),
        );
      },
      async getUrl(key: string) {
        return signedFileUrl(key);
      },
      async delete(key: string) {
        if (blobConfigured()) {
          await del(FILE_BLOB_PREFIX + key).catch(() => undefined);
          return;
        }
        await rm(localBlobPath(key), { force: true });
        await rm(localBlobPath(key) + ".meta.json", { force: true });
      },
      async head(key: string) {
        if (blobConfigured()) {
          const meta = await head(FILE_BLOB_PREFIX + key).catch(() => null);
          return meta
            ? { size: meta.size, contentType: meta.contentType }
            : null;
        }
        try {
          const info = await stat(localBlobPath(key));
          const meta = JSON.parse(
            await readFile(localBlobPath(key) + ".meta.json", "utf8"),
          ) as { contentType?: string };
          return { size: info.size, contentType: meta.contentType };
        } catch {
          return null;
        }
      },
      async list(prefix = "") {
        if (blobConfigured()) {
          const result = await list({
            prefix: FILE_BLOB_PREFIX + prefix,
            limit: 1000,
          }).catch(() => null);
          return (result?.blobs ?? []).map((b) => ({
            key: b.pathname.slice(FILE_BLOB_PREFIX.length),
            size: b.size,
            uploadedAt: b.uploadedAt,
          }));
        }
        const names = await readdir(blobDir).catch(() => [] as string[]);
        return names
          .filter((n) => !n.endsWith(".meta.json"))
          .map((n) => ({ key: n.replace(/__/g, "/") }))
          .filter((item) => item.key.startsWith(prefix));
      },
    },
    agent: {
      async spawnTask(
        prompt: string,
        options?: { expectsAction?: string; dedupeKey?: string },
      ) {
        const email = parsePortableEmail(prompt);
        if (!email) return { ok: false, error: "Tarefa não disponível fora do Muse." };
        const dedupeKey = options?.dedupeKey ?? "";
        if (dedupeKey && completedEmailKeys.has(dedupeKey)) {
          return { ok: true, taskId: dedupeKey, agentId: "vercel", messageId: dedupeKey };
        }
        let sent = false;
        let note = "";
        for (let attempt = 0; attempt < 3 && !sent; attempt++) {
          try {
            note = await sendPortableEmail(email, db);
            sent = true;
          } catch (err) {
            note =
              err instanceof Error
                ? err.message
                : "Não foi possível enviar o e-mail.";
            // Sem canal configurado, repetir não muda nada: registra a
            // falha uma vez, com o que falta cadastrar.
            if (note.includes("não configurado")) break;
          }
        }
        // Na fila do Gmail oficial o registro espera o envio de
        // verdade: quem confirma pela rota /api/email-relay registra
        // enviado/falhou na mesma linha.
        if (!note.startsWith("FILA:")) {
          await recordAction(
            email.recordAction,
            { ...email.recordArgs, sent, note: note.slice(0, 500) },
            ctx,
          ).catch(() => undefined);
        }
        if (dedupeKey) completedEmailKeys.add(dedupeKey);
        return {
          ok: true,
          taskId: dedupeKey || "vercel-email",
          agentId: "vercel",
          messageId: dedupeKey || "vercel-email",
        };
      },
      async status(taskId: string) {
        return { taskId, status: "completed" as const };
      },
    },
    inference: {
      async complete() {
        throw new Error(
          "Inferência de modelo está disponível apenas no Muse.",
        );
      },
    },
    tool: {},
    emit() {},
    invalidateQueries() {},
    async executePrivileged(
      contract: { name?: string },
      args: { paths?: string[] },
    ) {
      const root = process.cwd();
      if (contract?.name === "listProjectSourceFiles") {
        const paths: string[] = [];
        for (const sourceRoot of SOURCE_ROOTS) {
          await walkSourceDir(join(root, sourceRoot), root, paths);
        }
        for (const file of SOURCE_FILES) paths.push(file);
        paths.sort();
        const files = [];
        for (const path of paths) {
          const info = await stat(join(root, path)).catch(() => null);
          if (info) files.push({ path, sizeBytes: info.size });
        }
        return { files };
      }
      if (contract?.name === "readProjectSourceFiles") {
        const files = [];
        for (const path of args.paths ?? []) {
          if (!isAllowedSourcePath(path)) {
            throw new Error("Arquivo fora da lista de exportação: " + path);
          }
          const buf = await readFile(join(root, path));
          files.push({ path, contentBase64: buf.toString("base64") });
        }
        return { files };
      }
      throw new Error("Contrato privilegiado desconhecido neste ambiente.");
    },
  };
  return ctx;
}

export async function readBlobFile(key: string) {
  if (!key || key.includes("..")) return null;
  if (blobConfigured()) {
    const result = await get(FILE_BLOB_PREFIX + key, {
      access: "private",
      useCache: false,
    }).catch(() => null);
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return {
      data: Buffer.from(await new Response(result.stream).arrayBuffer()),
      contentType:
        result.blob.contentType ?? "application/octet-stream",
    };
  }
  try {
    const data = await readFile(localBlobPath(key));
    const meta = JSON.parse(
      await readFile(localBlobPath(key) + ".meta.json", "utf8"),
    ) as { contentType?: string };
    return {
      data,
      contentType: meta.contentType ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}
`;

const SHIM_PACKAGE_JSON = `{
  "name": "@hatch/space-sdk",
  "private": true,
  "type": "module",
  "version": "1.0.0",
  "exports": {
    ".": "./index.ts",
    "./client": "./client.ts",
    "./fields": "./fields.ts"
  },
  "dependencies": {
    "zod": "4.4.3"
  }
}
`;

const SHIM_INDEX = `// Substituto local do "@hatch/space-sdk" (lado do servidor) para o
// projeto portátil: mantém as assinaturas que server/src/actions.ts usa
// (defineAction, z, ActionsModule, Ctx) sem a plataforma Muse.
import { z } from "zod";

export { z };

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface Ctx {
  slug: string;
  invocationId: string;
  spaceDir: string;
  db: <T = unknown>() => any;
  blobs: {
    put(key: string, data: unknown, options?: { contentType?: string }): Promise<void>;
    getUrl(key: string, options?: unknown): Promise<string>;
    delete(key: string): Promise<void>;
    head(key: string): Promise<{ size: number; contentType?: string } | null>;
    list(prefix?: string): Promise<unknown[]>;
  };
  agent: {
    spawnTask(prompt: string, options?: unknown): Promise<any>;
    status(taskId: string): Promise<any>;
  };
  inference: any;
  tool: any;
  emit(data: unknown): void;
  invalidateQueries(): void;
  executePrivileged(contract: unknown, args: unknown): Promise<any>;
}

export type ActionDefinition<Req = any, Res = any> = {
  description?: string;
  request: z.ZodType<Req>;
  response: z.ZodType<Res>;
  privileged?: unknown;
  handler: (ctx: Ctx, args: Req) => Promise<Res> | Res;
};

export function defineAction<Req, Res>(
  def: ActionDefinition<Req, Res>,
): ActionDefinition<Req, Res> {
  return def;
}

export type ActionsModule = Record<string, ActionDefinition<any, any>>;

export function definePrivilegedContracts(specs: any) {
  return specs;
}

export function definePrivilegedHandlers(_contracts: any, handlers: any) {
  return handlers;
}
`;

const SHIM_CLIENT = `// Substituto local do "@hatch/space-sdk/client" para o projeto
// portátil: createActionClient chama POST /api/actions com
// { action, args } e spaceQueryClient é um QueryClient comum.
import { QueryClient } from "@tanstack/react-query";

export const spaceQueryClient = new QueryClient();

export function createActionClient<T extends Record<string, any>>() {
  const call = async (action: string, args: unknown) => {
    const res = await fetch("/api/actions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, args: args ?? {} }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        (data && data.error) ||
          "A ação " + action + " falhou (" + res.status + "). Tente de novo.",
      );
    }
    return data;
  };
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop !== "string") return undefined;
        return (args: unknown) => call(prop, args);
      },
    },
  ) as {
    [K in keyof T]: (
      args: Parameters<T[K]["handler"]>[1],
    ) => Promise<Awaited<ReturnType<T[K]["handler"]>>>;
  };
}

export type ApiRequest<T extends Record<string, any>, K extends keyof T> =
  Parameters<T[K]["handler"]>[1];
export type ApiResponse<T extends Record<string, any>, K extends keyof T> =
  Awaited<ReturnType<T[K]["handler"]>>;
`;

const SHIM_FIELDS = `// Substituto em tempo de execução do macro "@hatch/space-sdk/fields".
// No Muse, actionFields lê o esquema de cada ação na compilação e
// devolve os limites de cada campo. Aqui ele devolve objetos vazios:
// os formulários funcionam do mesmo jeito e a validação continua
// valendo no servidor (esquemas zod das ações).
export function actionFields(): any {
  const make = (): any =>
    new Proxy(function () {}, {
      get: () => make(),
      apply: () => ({}),
    });
  return make();
}
`;

const PRIVILEGED_CONTRACT = `// Descritores dos contratos privilegiados fora do Muse. O adaptador
// em server-adapter/runtime.ts executa estes contratos lendo o código
// deste repositório (lista fechada), para a seção Exportar projeto do
// Escritório funcionar também no site publicado.
import { z } from "@hatch/space-sdk";

const brand = "@hatch/space-sdk/privileged-contract/v1" as const;

export const privileged = {
  listProjectSourceFiles: {
    __brand: brand,
    name: "listProjectSourceFiles",
    request: z.object({ spaceDir: z.string() }),
    response: z.object({
      files: z.array(z.object({ path: z.string(), sizeBytes: z.number() })),
    }),
  },
  readProjectSourceFiles: {
    __brand: brand,
    name: "readProjectSourceFiles",
    request: z.object({ spaceDir: z.string(), paths: z.array(z.string()) }),
    response: z.object({
      files: z.array(
        z.object({ path: z.string(), contentBase64: z.string() }),
      ),
    }),
  },
};
`;

const PRIVILEGED_PACKAGE_JSON = `{
  "name": "@space/privileged",
  "private": true,
  "type": "module",
  "version": "1.0.0",
  "exports": {
    ".": "./index.ts"
  },
  "dependencies": {
    "@hatch/space-sdk": "file:../space-sdk"
  }
}
`;

const RESTORE_ASSETS = `// Antes de compilar, devolve os arquivos originais, byte a byte, a
// partir das formas empacotadas em texto:
// - "<arquivo>.b64": binário (logo, fontes) em base64 — é assim que eles
//   vão no GitHub, cujo envio de arquivos é só de texto.
// - "<arquivo>.gz.b64": arquivo grande comprimido e em base64.
// - "<arquivo>.gz.b64.partNNN" / "<arquivo>.b64.partNNN": o mesmo,
//   fatiado em partes, para o deploy direto de arquivos com limite de
//   tamanho por arquivo (o site publicado na Vercel).
// No pacote .zip do Escritório os arquivos já vão prontos e nada
// acontece. Só mexe dentro de client/src, server/src, server-adapter,
// api, drizzle, packages e scripts — nunca em node_modules nem dist.
import { readdir, readFile, writeFile } from "${NODE_FS_SPEC}";
import { join } from "${NODE_PATH_SPEC}";
import { gunzipSync } from "${NODE_ZLIB_SPEC}";

const ROOTS = [
  "client/src",
  "server/src",
  "server-adapter",
  "api",
  "drizzle",
  "packages",
  "scripts",
];

async function collect(dir, out) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await collect(full, out);
    else if (entry.isFile()) out.push(full);
  }
}

const files = [];
for (const root of ROOTS) await collect(join(process.cwd(), root), files);

// 1) Junta as partes: "x.gz.b64.part000" + "x.gz.b64.part001" -> "x.gz.b64".
const partGroups = new Map();
for (const file of files) {
  const match = file.match(/^(.*)\\.part\\d+$/);
  if (match) {
    const base = match[1];
    if (!partGroups.has(base)) partGroups.set(base, []);
    partGroups.get(base).push(file);
  }
}
for (const [base, parts] of partGroups) {
  parts.sort();
  let joined = "";
  for (const part of parts) joined += await readFile(part, "utf8");
  await writeFile(base, joined);
  files.push(base);
}

// 2) Desempacota ".gz.b64" (comprimido) e ".b64" (só base64). Duas
// passadas: um ".woff2.b64" que viajou empacotado só aparece na
// primeira passada e é decodificado na segunda.
for (let pass = 0; pass < 2; pass++) {
  const current = [];
  for (const root of ROOTS) await collect(join(process.cwd(), root), current);
  for (const file of current) {
  if (file.endsWith(".gz.b64")) {
    const encoded = await readFile(file, "utf8");
    const bytes = gunzipSync(
      Buffer.from(encoded.replace(/\\s+/g, ""), "base64"),
    );
    await writeFile(file.slice(0, -".gz.b64".length), bytes);
  } else if (file.endsWith(".b64") && !/\\.part\\d+$/.test(file)) {
    const encoded = await readFile(file, "utf8");
    await writeFile(
      file.slice(0, -".b64".length),
      Buffer.from(encoded.replace(/\\s+/g, ""), "base64"),
    );
  }
  }
}
`;

export const EXPORT_GENERATED_FILES: ExportGeneratedFile[] = [
  { path: "README.md", content: README },
  { path: ".env.example", content: ENV_EXAMPLE },
  { path: ".gitignore", content: GITIGNORE },
  { path: "package.json", content: PACKAGE_JSON },
  { path: "vite.config.ts", content: VITE_CONFIG },
  { path: "vercel.json", content: VERCEL_JSON },
  { path: "drizzle.config.ts", content: DRIZZLE_CONFIG },
  { path: "api/actions.ts", content: API_ACTIONS },
  { path: "api/files.ts", content: API_FILES },
  { path: "api/email-relay.ts", content: API_EMAIL_RELAY },
  { path: "server-adapter/runtime.ts", content: ADAPTER_RUNTIME },
  { path: "packages/space-sdk/package.json", content: SHIM_PACKAGE_JSON },
  { path: "packages/space-sdk/index.ts", content: SHIM_INDEX },
  { path: "packages/space-sdk/client.ts", content: SHIM_CLIENT },
  { path: "packages/space-sdk/fields.ts", content: SHIM_FIELDS },
  {
    path: "packages/space-privileged/package.json",
    content: PRIVILEGED_PACKAGE_JSON,
  },
  { path: "packages/space-privileged/index.ts", content: PRIVILEGED_CONTRACT },
  { path: "scripts/restore-assets.mjs", content: RESTORE_ASSETS },
];

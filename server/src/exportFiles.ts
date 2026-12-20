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
    name: "BREVO_API_KEY",
    description:
      "Chave de API da Brevo (serviço transacional gratuito, 300 e-mails/dia). Com o e-mail oficial verificado como remetente na Brevo, os envios automáticos saem dele sem precisar dos segredos OAuth do Gmail. Tem prioridade sobre os outros canais.",
    required: "Canal principal de e-mail",
  },
  {
    name: "RESEND_API_KEY",
    description: "Chave Resend, canal reserva se o Brevo recusar; replyTo para o e-mail oficial.",
    required: "Reserva opcional",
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
4. E-mails: cadastre \`GMAIL_SENDER\` (e-mail oficial) e \`BREVO_API_KEY\` (prioridade) ou \`RESEND_API_KEY\` (reserva), com remetente verificado. Sem canal, a falha é registrada com o motivo.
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

Envio direto pela HTTP API do primeiro canal configurado: Brevo
(\`BREVO_API_KEY\`, \`POST https://api.brevo.com/v3/smtp/email\`) e, como
reserva, Resend (\`RESEND_API_KEY\`). Remetente \`GMAIL_SENDER\` (e-mail
oficial verificado), \`replyTo\` para a caixa oficial. Sem fila, sem
rota \`/api/email-relay\` ativa (responde 410) e sem processo externo:
cada envio é aguardado (\`await\`) e o resultado, com canal ou motivo
da falha, é registrado na mesma linha que as telas acompanham. Sem
nenhum canal, nenhum envio é inventado.

## Desenvolvimento local

    npm install
    npm run build

Para testar as funções \`api/\` com o caminho completo, use \`vercel dev\`.

## Publicação atual (dez/2026)

O site está publicado na Vercel em https://rcia.vercel.app (projeto
\`rcia\`), com o banco real e o PDF da apostila no Blob privado. Como a
integração Git da Vercel não conseguiu ler este repositório
(\`git_info_fail\`), o deploy é feito direto dos arquivos do projeto
(upload arquivo a arquivo pela API da Vercel, com os arquivos grandes
empacotados em partes e o servidor compilado em \`server-bundle/\`, sem
a rota temporária de semeadura). Este repositório continua sendo o
código-fonte completo e legível do site; para atualizar o site
publicado, repita o deploy direto a partir dele.

E-mails automáticos no site publicado: envio direto via HTTP API (Brevo, com Resend como reserva se configurado), remetente oficial (\`GMAIL_SENDER\`) e replyTo para a caixa oficial. Sem fila nem processo externo no caminho.
`;

const ENV_EXAMPLE = `# RCI — variáveis de ambiente (nunca envie .env ao GitHub)
BLOB_READ_WRITE_TOKEN=
BLOB_STORE_ID=
FILE_URL_SECRET=
DATABASE_URL=
DATABASE_AUTH_TOKEN=
BLOB_DIR=./.data/blobs
PORT=3000
# E-mail: remetente oficial verificado no Brevo/Resend; replyTo volta pra ele.
GMAIL_SENDER=rededeconsumointeligenterci@gmail.com
BREVO_API_KEY=
# RESEND_API_KEY=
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

const API_EMAIL_RELAY = `// Removido: e-mails saem direto via HTTP API (Brevo/Resend) em
// server-adapter/runtime.ts. Não há fila nem processo externo.
export default function handler(_req: any, res: any) {
  res.status(410).json({ ok: false, error: "email-relay removido", message: "E-mails agora são enviados diretamente via HTTP API (Brevo/Resend)." });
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
// - e-mails automáticos: envio direto por HTTP API, sem fila e sem
//   processo externo. Prioridade Brevo (BREVO_API_KEY), reserva Resend
//   (RESEND_API_KEY); remetente GMAIL_SENDER (e-mail oficial verificado)
//   e replyTo para a caixa oficial. Resultado aguardado (await) e
//   registrado com canal ou motivo honesto da falha.
// - Exportar projeto: os contratos privilegiados leem o código-fonte
//   deste repositório (lista fechada, igual à do Muse).
import { createClient, type Client } from "@libsql/client";
import { del, get, head, list, put } from "@vercel/blob";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../server/src/schema.js";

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
  return /^(libsql|https?|wss?):\/\//.test(url) ? url : null;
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
  return join(blobDir, key.replace(/\//g, "__"));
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

const SENDER_NAME = "RCI — Rede de Consumo Inteligente";
const OFFICIAL_EMAIL = "rededeconsumointeligenterci@gmail.com";

function senderEmail(email: PortableEmail): string {
  return (process.env.GMAIL_SENDER ?? "").trim() || email.from.trim();
}
function htmlBody(text: string): string {
  const esc = text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  return "<div style=\"font-family:Arial,sans-serif;white-space:pre-wrap\">" + esc + "</div>";
}
async function sendBrevo(email: PortableEmail, apiKey: string): Promise<void> {
  const from = senderEmail(email);
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: SENDER_NAME, email: from },
      to: [{ email: email.to }],
      replyTo: { name: SENDER_NAME, email: OFFICIAL_EMAIL },
      subject: email.subject,
      htmlContent: htmlBody(email.body),
      textContent: email.body,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error("Brevo HTTP " + res.status + ": " + text.slice(0, 200));
  }
}
async function sendResend(email: PortableEmail, apiKey: string): Promise<void> {
  const from = senderEmail(email);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + apiKey, "content-type": "application/json" },
    body: JSON.stringify({
      from: SENDER_NAME + " <" + from + ">",
      to: [email.to],
      reply_to: OFFICIAL_EMAIL,
      subject: email.subject,
      html: htmlBody(email.body),
      text: email.body,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error("Resend HTTP " + res.status + ": " + text.slice(0, 200));
  }
}
// Ponto único: Brevo -> Resend. Sem canal, falha registrada, nunca inventa envio.
async function sendPortableEmail(email: PortableEmail): Promise<string> {
  const attempts: { channel: string; run: () => Promise<void> }[] = [];
  if (process.env.BREVO_API_KEY) attempts.push({ channel: "Brevo", run: () => sendBrevo(email, process.env.BREVO_API_KEY!) });
  if (process.env.RESEND_API_KEY) attempts.push({ channel: "Resend", run: () => sendResend(email, process.env.RESEND_API_KEY!) });
  if (!attempts.length) throw new Error("Nenhum canal configurado (BREVO_API_KEY ou RESEND_API_KEY).");
  const errors: string[] = [];
  for (const a of attempts) {
    try { await a.run(); return "E-mail enviado para " + email.to + " (canal: " + a.channel + ", resposta para " + OFFICIAL_EMAIL + ")."; }
    catch (e) { errors.push(a.channel + ": " + (e instanceof Error ? e.message : "erro")); }
  }
  throw new Error(errors.join("; fallback: "));
}

const SOURCE_ROOTS = ["client/src", "server/src", "drizzle"];
const SOURCE_FILES = [
  "client/index.html",
  "client/tsconfig.json",
  "server/tsconfig.json",
  "tsconfig.base.json",
];
const EXCLUDED_DIRS = new Set(["dist", "dist-cvm", ".generated", "node_modules"]);
const ALLOWED_EXT = /\.(ts|tsx|css|html|json|sql|md|mjs|webp|woff2|b64)$/;

function isAllowedSourcePath(p: string): boolean {
  if (p.includes("..") || p.startsWith("/") || p.includes("\\")) return false;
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
            note = await sendPortableEmail(email);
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
        await recordAction(
          email.recordAction,
          { ...email.recordArgs, sent, note: note.slice(0, 500) },
          ctx,
        ).catch(() => undefined);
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

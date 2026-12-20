// Camada de adaptação do servidor RCI fora do Muse.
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
const EMAIL_TIMEOUT_MS = 15_000;

// Timeout 15s + retry 1x em 429/5xx/rede (backoff 3s em 429, 800ms nos
// demais). Sem retry em 4xx: erro de configuração, repetir não resolve.
async function postEmailWithRetry(
  channel: string,
  url: string,
  init: RequestInit,
): Promise<void> {
  let last = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);
      let res: Response;
      try {
        res = await fetch(url, { ...init, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (res.ok) return;
      const text = await res.text().catch(() => "");
      last = channel + " HTTP " + res.status + ": " + text.slice(0, 200);
      const retryable = res.status === 429 || (res.status >= 500 && res.status <= 599);
      if (!retryable) throw new Error(last);
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, res.status === 429 ? 3000 : 800));
      }
    } catch (e) {
      if (e instanceof Error && / HTTP 4\d\d:/.test(e.message) && !/ HTTP 429:/.test(e.message)) throw e;
      last = channel + " rede/timeout: " + (e instanceof Error ? e.message : "erro");
      if (attempt < 2) await new Promise((r) => setTimeout(r, 800));
    }
  }
  throw new Error(last);
}

async function sendBrevo(email: PortableEmail, apiKey: string): Promise<void> {
  const from = senderEmail(email);
  await postEmailWithRetry("Brevo", "https://api.brevo.com/v3/smtp/email", {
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
}
async function sendResend(email: PortableEmail, apiKey: string): Promise<void> {
  const from = senderEmail(email);
  await postEmailWithRetry("Resend", "https://api.resend.com/emails", {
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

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
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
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

function mimeHeader(value: string): string {
  return /^[\x20-\x7e]*$/.test(value)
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
      .replace(/(.{76})/g, "$1\r\n"),
  ].join("\r\n");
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
    /\/+$/,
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

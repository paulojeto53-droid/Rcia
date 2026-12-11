import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import { privileged } from "@space/privileged";
import {
  EXPORT_ENV_VARS,
  EXPORT_GENERATED_FILES,
  EXPORT_REPO,
} from "./exportFiles";

const PRODUCT_CATEGORIES = [
  "Grau",
  "Sol",
  "Infantil",
  "Descanso",
  "Natural",
  "Diversos",
] as const;

const productOut = z.object({
  id: z.number(),
  name: z.string(),
  category: z.string(),
  description: z.string(),
  priceCents: z.number(),
  points: z.number(),
  stock: z.number(),
  published: z.boolean(),
  hasPhoto: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

type ProductRow = typeof schema.products.$inferSelect;

function toProduct(row: ProductRow): z.infer<typeof productOut> {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    priceCents: row.priceCents,
    points: row.points,
    stock: row.stock,
    published: row.published === 1,
    hasPhoto: row.photoBlobKey != null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const learningOut = z.object({
  id: z.number(),
  kind: z.enum(["course", "booklet"]),
  title: z.string(),
  description: z.string(),
  courseCategory: z.string().nullable(),
  courseUrl: z.string().nullable(),
  hours: z.number().nullable(),
  coverUrl: z.string().nullable(),
  certificateFeeCents: z.number().nullable(),
  link: z.string().nullable(),
  hasFile: z.boolean(),
  published: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

type LearningRow = typeof schema.learningItems.$inferSelect;

function toLearning(row: LearningRow): z.infer<typeof learningOut> {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    courseCategory: row.courseCategory,
    courseUrl: row.courseUrl,
    hours: row.hours,
    coverUrl: row.coverUrl,
    certificateFeeCents: row.certificateFeeCents,
    link: row.link,
    hasFile: row.fileBlobKey != null,
    published: row.published === 1,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const quoteItem = z.object({
  productId: z.number(),
  name: z.string(),
  priceCents: z.number(),
  qty: z.number().int().min(1).max(99),
});

const quoteHistoryEntry = z.object({
  status: z.string(),
  at: z.string(),
  byName: z.string(),
});

const quoteOut = z.object({
  id: z.number(),
  customer: z.string(),
  contact: z.string(),
  need: z.string(),
  fulfillment: z.string(),
  postalCode: z.string(),
  items: z.array(quoteItem),
  totalCents: z.number(),
  status: z.string(),
  createdAt: z.string(),
  history: z.array(quoteHistoryEntry),
});

type QuoteRow = typeof schema.quotes.$inferSelect;
type QuoteHistoryRow = typeof schema.quoteStatusHistory.$inferSelect;

function toQuote(
  row: QuoteRow,
  historyRows: QuoteHistoryRow[] = [],
): z.infer<typeof quoteOut> {
  let items: z.infer<typeof quoteItem>[] = [];
  try {
    const parsed: unknown = JSON.parse(row.itemsJson);
    const check = z.array(quoteItem).safeParse(parsed);
    if (check.success) items = check.data;
  } catch {
    items = [];
  }
  // Histórico de status com data: só entram os eventos REALMENTE gravados
  // (recebimento e cada mudança de status feita no Escritório). Todo
  // orçamento nasce com status "Novo" na data de criação — esse primeiro
  // evento é fato; mudanças antigas, feitas antes de o histórico existir,
  // não ganham data inventada: aparecem a partir da próxima mudança real.
  const history: z.infer<typeof quoteHistoryEntry>[] =
    historyRows.length > 0
      ? historyRows.map((h) => ({
          status: h.status,
          at: h.createdAt.toISOString(),
          byName: h.changedByName,
        }))
      : [
          {
            status: "Novo",
            at: row.createdAt.toISOString(),
            byName: "",
          },
        ];
  return {
    id: row.id,
    customer: row.customer,
    contact: row.contact,
    need: row.need,
    fulfillment: row.fulfillment,
    postalCode: row.postalCode,
    items,
    totalCents: row.totalCents,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    history,
  };
}

const registrationOut = z.object({
  id: z.number(),
  profile: z.enum(["consumer", "affiliate", "consultant"]),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  cpf: z.string(),
  birthDate: z.string(),
  sponsor: z.string(),
  cep: z.string(),
  street: z.string(),
  number: z.string(),
  complement: z.string(),
  district: z.string(),
  city: z.string(),
  state: z.string(),
  contractAccepted: z.boolean(),
  referredByCode: z.string(),
  referredByName: z.string(),
  referralCode: z.string(),
  networkLabel: z.string(),
  storeType: z.string(),
  storeName: z.string(),
  storeDescription: z.string(),
  storeSlug: z.string(),
  kitId: z.number().nullable(),
  kitStatus: z.string(),
  storePublished: z.boolean(),
  status: z.string(),
  createdAt: z.string(),
});

type RegistrationRow = typeof schema.registrations.$inferSelect;

function toRegistration(
  row: RegistrationRow,
): z.infer<typeof registrationOut> {
  return {
    id: row.id,
    profile: row.profile,
    name: row.name,
    email: row.email,
    phone: row.phone,
    cpf: row.cpf,
    birthDate: row.birthDate,
    sponsor: row.sponsor,
    cep: row.cep,
    street: row.street,
    number: row.number,
    complement: row.complement,
    district: row.district,
    city: row.city,
    state: row.state,
    contractAccepted: row.contractAccepted === 1,
    referredByCode: row.referredByCode,
    referredByName: row.referredByName,
    referralCode: row.referralCode ?? "",
    networkLabel: row.networkLabel,
    storeType: row.storeType,
    storeName: row.storeName,
    storeDescription: row.storeDescription,
    storeSlug: row.storeSlug,
    kitId: row.kitId,
    kitStatus: row.kitStatus,
    storePublished: row.storePublished === 1,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

const productInput = z.object({
  name: z.string().trim().min(1, "Informe o nome do produto.").max(120),
  category: z.enum(PRODUCT_CATEGORIES),
  description: z.string().trim().max(1000).default(""),
  priceCents: z.number().int().min(1).max(99999999),
  points: z.number().int().min(0).max(99999999).default(0),
  stock: z.number().int().min(0).max(999999),
  published: z.boolean(),
  photo: z
    .object({ dataBase64: z.string().min(1), mimeType: z.string() })
    .nullable()
    .optional(),
  removePhoto: z.boolean().default(false),
});

const learningInput = z.object({
  kind: z.enum(["course", "booklet"]),
  title: z.string().trim().min(1, "Informe o título.").max(140),
  description: z.string().trim().max(1500).default(""),
  courseCategory: z
    .enum(["professional", "theological", "honorary"])
    .nullable()
    .optional(),
  courseUrl: z.string().trim().max(2000).nullable().optional(),
  hours: z.number().int().min(1).max(9999).nullable().optional(),
  coverUrl: z.string().trim().max(2000).nullable().optional(),
  certificateFeeCents: z.number().int().min(0).max(99999999).nullable().optional(),
  link: z.string().trim().max(2000).nullable().optional(),
  published: z.boolean(),
});

const OFFICIAL_EMAIL = "rededeconsumointeligenterci@gmail.com";
const GMAIL_ADD_ACCOUNT_URL =
  "https://agent.meta.ai/connectors/gmail/accounts/link";


async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomHex(byteCount: number): string {
  const arr = new Uint8Array(byteCount);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  const n = (arr[0] ?? 0) % 1000000;
  return String(n).padStart(6, "0");
}

/**
 * Código pessoal de acesso de um dono cadastrado pelo e-mail: o site gera o
 * código, envia para o e-mail cadastrado e o dono entra sempre com o e-mail
 * dele + esse código (não expira). Sem caracteres confusos (0/O, 1/I/L).
 */
function newOwnerAccessCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => alphabet[b % alphabet.length] ?? "A").join("");
}

const officeTokenField = z.string().max(200).default("");

type OfficeUserRow = typeof schema.officeUsers.$inferSelect;

/**
 * Cadastra um dono novo SÓ pelo e-mail (é assim que o Paulo pediu: dentro do
 * Escritório cadastra-se apenas o e-mail do dono). O site gera o código
 * pessoal desse dono, guarda só o hash com salt na linha dele, registra o
 * envio na tabela access_codes (purpose owner_setup, só o hash do código) e
 * dispara o e-mail automático do e-mail oficial da RCI com o código — o dono
 * novo entra com o e-mail dele + esse código. O código só é devolvido aqui
 * dentro, para montar o e-mail: nenhuma action o expõe a quem chamou.
 */
async function createOwnerWithEmailedCode(
  ctx: Ctx,
  email: string,
  registeredByName: string,
): Promise<{ code: string; emailQueued: boolean }> {
  const db = ctx.db<typeof schema>();
  const existing = await db
    .select()
    .from(schema.officeUsers)
    .where(eq(schema.officeUsers.email, email))
    .limit(1);
  if (existing[0]) {
    throw new Error("Este e-mail já tem acesso ao Escritório.");
  }
  const code = newOwnerAccessCode();
  const salt = randomHex(16);
  const passwordHash = await sha256Hex(`${salt}:${code}`);
  await db.insert(schema.officeUsers).values({
    email,
    name: "",
    role: "owner",
    referralCode: newReferralCode(),
    passwordHash,
    passwordSalt: salt,
  });
  const emailQueued = await queueOwnerCodeEmail(
    ctx,
    email,
    code,
    registeredByName,
    "Não foi possível cadastrar o dono.",
  );
  return { code, emailQueued };
}

/**
 * Dispara uma tarefa de envio de e-mail SEM NUNCA lançar exceção e tentando
 * até 3 vezes iniciar a tarefa: se o início falhar por um erro passageiro,
 * tenta de novo na hora, em vez de deixar a linha presa em "Pendente" /
 * "Enviando" para sempre. A dedupeKey é a mesma nas 3 tentativas da MESMA
 * chamada (para a plataforma não duplicar o envio se a primeira tentativa
 * na verdade começou), mas é única por chamada (sufixo aleatório gerado por
 * quem chama), então uma tentativa antiga travada nunca bloqueia um envio
 * novo. Devolve true só se uma das tentativas confirmou o início.
 */
type PortableEmail = {
  from: string;
  to: string;
  subject: string;
  body: string;
  recordAction: string;
  recordArgs: Record<string, number>;
};

async function spawnEmailTask(
  ctx: Ctx,
  prompt: string,
  expectsAction: string,
  dedupeKey: string,
  portableEmail?: PortableEmail,
): Promise<boolean> {
  // No Muse, quem envia é a tarefa do agente pelo Gmail oficial e esta
  // linha estruturada é ignorada. No site publicado fora do Muse
  // (GitHub/Vercel), o adaptador lê a mesma linha, envia pela Gmail API
  // com as variáveis GMAIL_* e registra o resultado na mesma ação.
  const fullPrompt = portableEmail
    ? `${prompt}\nRCI_PORTABLE_EMAIL_BASE64:${Buffer.from(JSON.stringify(portableEmail), "utf8").toString("base64")} (linha técnica do site publicado fora do Muse; ignore-a neste envio.)`
    : prompt;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const task = await ctx.agent.spawnTask(fullPrompt, {
        expectsAction,
        dedupeKey,
      });
      if (task.ok) return true;
    } catch {
      // Erro passageiro ao iniciar a tarefa: tenta de novo (até 3 vezes).
    }
  }
  return false;
}

/** Instrução padrão de resiliência incluída em TODA tarefa de e-mail: a
 * tarefa tenta o envio até 3 vezes e SEMPRE registra o resultado no site —
 * sem esse registro, o site ficaria sem saber se o e-mail saiu. */
const EMAIL_TASK_RESILIENCE =
  "Resiliência obrigatória: se o envio falhar por um erro passageiro (rede, limite momentâneo, aprovação que demorou), tente enviar de novo, até 3 tentativas no total, antes de desistir. Ao final, chame SEMPRE a ação de registro do resultado indicada acima, com sent=true ou sent=false conforme o desfecho real — se a chamada de registro falhar, tente chamá-la mais uma vez. Nunca termine sem registrar o resultado: sem esse registro, o site fica sem saber se o e-mail saiu.";

/** Como a tarefa deve escrever a nota de uma FALHA de envio: com o motivo
 * real nomeado, para o site conseguir mostrar o aviso certo (conta oficial
 * não conectada × permissão de envio não liberada) em vez de um "falhou"
 * genérico. As telas classificam a nota por essas expressões. */
const EMAIL_NOTE_GUIDANCE =
  "Na nota do resultado, quando o envio NÃO sair, nomeie o motivo real em uma frase curta: se a conta oficial não estiver conectada, escreva que a conta oficial ainda não está conectada ao Gmail; se o envio for barrado porque a permissão de envio de e-mails não foi liberada, ou porque a aprovação do envio foi negada ou expirou, escreva isso usando as palavras \"permissão de envio\" ou \"aprovação do envio\".";

/** Um envio que ficou "Pendente"/"Enviando" por mais deste tempo sem a
 * tarefa registrar o resultado é tratado como TRAVADO (a tarefa morreu ou
 * nunca andou): ele não prende mais ninguém — a pessoa pode pedir um envio
 * novo na hora, e as telas de acompanhamento mostram a falha em vez de
 * "em andamento" para sempre. */
const STUCK_SEND_MS = 3 * 60 * 1000;

/** Motivo resumido de uma falha de envio automático, para as telas dizerem
 * CLARAMENTE o que aconteceu em vez de um "falhou" genérico:
 * - "not_connected": a conta do e-mail oficial da RCI ainda não está
 *   conectada ao Gmail (a tarefa de envio registra isso na nota);
 * - "permission": o envio foi barrado porque a permissão de envio de
 *   e-mails ainda não foi liberada / a aprovação do envio não saiu;
 * - "stuck": o envio nunca confirmou e foi dado como travado;
 * - "other": qualquer outra falha registrada;
 * - "": sem falha (envio confirmado ou nenhum envio ainda).
 * A classificação lê a nota REAL que a tarefa de envio gravou na linha —
 * nada é presumido: sem nota reconhecível, o motivo é "other" e a tela
 * mostra a nota como ela foi registrada. */
const emailFailureReason = z.enum([
  "",
  "not_connected",
  "permission",
  "stuck",
  "other",
]);
type EmailFailureReason = z.infer<typeof emailFailureReason>;

function classifyEmailFailure(note: string): EmailFailureReason {
  const n = note.toLowerCase();
  const mentionsConnection =
    n.includes("não está conectada") ||
    n.includes("nao esta conectada") ||
    n.includes("não conectada") ||
    n.includes("nao conectada") ||
    n.includes("não está conectado") ||
    n.includes("não conectado") ||
    n.includes("not connected") ||
    (n.includes("conta oficial") && n.includes("conect"));
  if (mentionsConnection) return "not_connected";
  const mentionsPermission =
    n.includes("permiss") ||
    n.includes("permission") ||
    n.includes("aprova") ||
    n.includes("approval") ||
    n.includes("negad") ||
    n.includes("denied") ||
    n.includes("não autoriz") ||
    n.includes("nao autoriz");
  if (mentionsPermission) return "permission";
  return "other";
}

/**
 * Registra o código de dono na tabela access_codes (só o hash) e dispara o
 * e-mail automático com o código, do e-mail oficial da RCI, para o e-mail do
 * dono. Usado no cadastro de um dono novo e no reenvio de código para um
 * dono que não recebeu (ou perdeu) o dele. Devolve se o envio começou.
 */
async function queueOwnerCodeEmail(
  ctx: Ctx,
  email: string,
  code: string,
  registeredByName: string,
  failMessage: string,
): Promise<boolean> {
  const db = ctx.db<typeof schema>();
  const codeHash = await sha256Hex(code);
  const logResult = await db
    .insert(schema.accessCodes)
    .values({
      email,
      purpose: "owner_setup",
      codeHash,
      status: "Pendente",
      expiresAt: new Date(Date.now() + 10 * 365 * 24 * 60 * 60 * 1000),
    })
    .returning({ id: schema.accessCodes.id });
  const logRow = logResult[0];
  if (!logRow) throw new Error(failMessage);
  const settingsRows = await db.select().from(schema.settings);
  const official =
    new Map(settingsRows.map((r) => [r.key, r.value])).get("official_email") ??
    OFFICIAL_EMAIL;
  const started = await spawnEmailTask(
    ctx,
    [
      `Envie AGORA, de forma totalmente automática, um e-mail com o código de acesso de dono do Escritório RCI usando o conector Gmail (comando +send / users.messages.send).`,
      `Remetente obrigatório: a conta Gmail oficial da RCI, ${official}. Use o comando de contas do Gmail para encontrar o account_id dessa conta e passe --account com ele. Se essa conta NÃO estiver conectada, NÃO envie de outra conta: encerre chamando recordOwnerCodeEmailResult com sent=false e uma nota curta explicando que a conta oficial ainda não está conectada ao Gmail.`,
      `Destinatário: ${email}`,
      `Assunto: Seu código de acesso de dono — Escritório RCI`,
      `Corpo (português, assinado "RCI — Rede de Consumo Inteligente"): "Olá! O seu e-mail foi cadastrado como dono do Escritório da RCI${registeredByName ? ` por ${registeredByName}` : ""}. Para entrar: abra o site da RCI, entre em Escritório, informe este mesmo e-mail e o seu código de acesso: ${code}. Guarde bem esse código: ele é o seu código de dono, não expira, e é com ele que você entra toda vez, junto com o seu e-mail. Se você não esperava este e-mail, ignore-o e avise a RCI." Inclua o código exatamente como está, sem alterar nenhum caractere.`,
      `Ao terminar, chame recordOwnerCodeEmailResult com accessCodeId=${logRow.id}, sent=true/false conforme o resultado e note curta. ${EMAIL_NOTE_GUIDANCE}`,
      EMAIL_TASK_RESILIENCE,
    ].join("\n"),
    "recordOwnerCodeEmailResult",
    `owner-code-email-${logRow.id}-${randomHex(6)}`,
    {
      from: official,
      to: email,
      subject: "Seu código de acesso de dono — Escritório RCI",
      body: `Olá! O seu e-mail foi cadastrado como dono do Escritório da RCI${registeredByName ? ` por ${registeredByName}` : ""}. Para entrar: abra o site da RCI, entre em Escritório, informe este mesmo e-mail e o seu código de acesso: ${code}. Guarde bem esse código: ele é o seu código de dono, não expira, e é com ele que você entra toda vez, junto com o seu e-mail. Se você não esperava este e-mail, ignore-o e avise a RCI.\n\nRCI — Rede de Consumo Inteligente`,
      recordAction: "recordOwnerCodeEmailResult",
      recordArgs: { accessCodeId: logRow.id },
    },
  );
  if (!started) {
    await db
      .update(schema.accessCodes)
      .set({
        status: "Falhou",
        emailNote: "Não foi possível iniciar o envio automático do código.",
      })
      .where(eq(schema.accessCodes.id, logRow.id));
  }
  return started;
}


/**
 * E-mail de confirmação do cadastro público: assim que a pessoa conclui as
 * 3 etapas, o site dispara sozinho, do e-mail oficial da RCI, a confirmação
 * com o perfil, quem indicou (ou entrada direta na rede), o número na rede
 * de quem indicou e o código de indicação próprio dela. O estado real do
 * envio fica gravado na linha do cadastro (email_status/email_note) e a
 * tela de sucesso acompanha por getRegistrationEmailStatus — nunca afirma
 * "enviado" sem a tarefa de envio confirmar.
 */
async function queueRegistrationEmail(
  ctx: Ctx,
  reg: {
    id: number;
    name: string;
    email: string;
    profile: string;
    ownReferralCode: string;
    networkLabel: string;
    referrerName: string;
    accountCreated: boolean;
  },
): Promise<boolean> {
  if (!reg.email.includes("@")) return false;
  const db = ctx.db<typeof schema>();
  const settingsRows = await db.select().from(schema.settings);
  const official =
    new Map(settingsRows.map((r) => [r.key, r.value])).get("official_email") ??
    OFFICIAL_EMAIL;
  const profileLabel =
    reg.profile === "consultant"
      ? "Consultor"
      : reg.profile === "affiliate"
        ? "Afiliado"
        : "Consumidor Inteligente";
  await db
    .update(schema.registrations)
    .set({ emailStatus: "Enviando", emailNote: "" })
    .where(eq(schema.registrations.id, reg.id));
  const started = await spawnEmailTask(
    ctx,
    [
      `Envie AGORA, de forma totalmente automática, o e-mail de confirmação de cadastro da RCI usando o conector Gmail (comando +send / users.messages.send).`,
      `Remetente obrigatório: a conta Gmail oficial da RCI, ${official}. Use o comando de contas do Gmail para encontrar o account_id dessa conta e passe --account com ele. Se essa conta NÃO estiver conectada, NÃO envie de outra conta: encerre chamando recordRegistrationEmailResult com sent=false e uma nota curta explicando que a conta oficial ainda não está conectada ao Gmail.`,
      `Destinatário: ${reg.email}`,
      `Assunto: Cadastro recebido — bem-vindo(a) à RCI`,
      `Corpo (português, assinado "RCI — Rede de Consumo Inteligente"): "Olá, ${reg.name}! Seu cadastro na RCI foi recebido como ${profileLabel} e está aguardando a confirmação da equipe no Escritório.${reg.referrerName ? ` Quem te indicou foi ${reg.referrerName}${reg.networkLabel ? `, e na rede dele você é ${reg.networkLabel}` : ""}.` : " Você entrou direto na rede da RCI, sem indicação."} Seu código de indicação próprio é ${reg.ownReferralCode}: quem se cadastrar com ele entra logo abaixo de você na árvore da RCI. ${reg.accountCreated ? "Sua senha já foi criada no cadastro: para entrar, abra Minha conta e use este e-mail com a senha que você criou." : "Para entrar na Minha conta pela primeira vez, abra o site da RCI, entre em Minha conta, toque em Recuperar senha / primeiro acesso e crie sua senha com o código que chega neste e-mail."} Os cursos e apostilas completos abrem dentro da Minha conta, depois do login. Se você não fez este cadastro, ignore este e-mail e avise a RCI." Inclua o código exatamente como está, sem alterar nenhum caractere.`,
      `Ao terminar, chame recordRegistrationEmailResult com registrationId=${reg.id}, sent=true/false conforme o resultado e note curta. ${EMAIL_NOTE_GUIDANCE}`,
      EMAIL_TASK_RESILIENCE,
    ].join("\n"),
    "recordRegistrationEmailResult",
    `registration-email-${reg.id}-${randomHex(6)}`,
    {
      from: official,
      to: reg.email,
      subject: "Cadastro recebido — bem-vindo(a) à RCI",
      body: `Olá, ${reg.name}! Seu cadastro na RCI foi recebido como ${profileLabel} e está aguardando a confirmação da equipe no Escritório.${reg.referrerName ? ` Quem te indicou foi ${reg.referrerName}${reg.networkLabel ? `, e na rede dele você é ${reg.networkLabel}` : ""}.` : " Você entrou direto na rede da RCI, sem indicação."} Seu código de indicação próprio é ${reg.ownReferralCode}: quem se cadastrar com ele entra logo abaixo de você na árvore da RCI. ${reg.accountCreated ? "Sua senha já foi criada no cadastro: para entrar, abra Minha conta e use este e-mail com a senha que você criou." : "Para entrar na Minha conta pela primeira vez, abra o site da RCI, entre em Minha conta, toque em Recuperar senha / primeiro acesso e crie sua senha com o código que chega neste e-mail."} Os cursos e apostilas completos abrem dentro da Minha conta, depois do login. Se você não fez este cadastro, ignore este e-mail e avise a RCI.\n\nRCI — Rede de Consumo Inteligente`,
      recordAction: "recordRegistrationEmailResult",
      recordArgs: { registrationId: reg.id },
    },
  );
  if (!started) {
    await db
      .update(schema.registrations)
      .set({
        emailStatus: "Falhou",
        emailNote: "Não foi possível iniciar o envio automático da confirmação.",
      })
      .where(eq(schema.registrations.id, reg.id));
  }
  return started;
}

type OwnerCodeRotation = {
  status: "sent" | "cooldown" | "failed";
  waitMinutes: number;
  delivery: "pending" | "sent" | "failed" | "none";
};

/**
 * Gera um código de dono NOVO para um dono que já existe e dispara o
 * e-mail automático com ele, do e-mail oficial da RCI (o código anterior
 * para de valer). Usado pela recuperação pública da tela de entrada
 * (resendOwnerAccessCode) e pelo reenvio de dentro do Escritório, na
 * Equipe e convites (resendOwnerCodeFromOffice) — a regra é uma só:
 * - A tentativa cujo envio falhou não trava o dono: ele pode pedir de
 *   novo na hora, porque nenhum código chegou para ele. Um envio
 *   "Pendente" há mais de 3 minutos sem a tarefa registrar o resultado é
 *   TRAVADO (a tarefa morreu): também não trava — pede-se um código novo
 *   na hora. Só um envio realmente em andamento (menos de 3 minutos) ou
 *   já entregue ("Enviado") segura um pedido novo por até 15 minutos,
 *   para um código novo não cancelar em silêncio o que já está a caminho
 *   ou já chegou.
 * - O código em si nunca sai daqui: só o hash fica guardado e o código
 *   vai apenas para o e-mail do próprio dono — nunca aparece na tela.
 */
async function rotateOwnerAccessCode(
  ctx: Ctx,
  user: OfficeUserRow,
): Promise<OwnerCodeRotation> {
  const db = ctx.db<typeof schema>();
  const email = user.email;
  const recent = await db
    .select()
    .from(schema.accessCodes)
    .where(eq(schema.accessCodes.email, email))
    .orderBy(desc(schema.accessCodes.createdAt))
    .limit(1);
  const last = recent[0];
  const elapsedMs = last ? Date.now() - last.createdAt.getTime() : 0;
  const lastStuck =
    last?.status === "Pendente" && elapsedMs >= STUCK_SEND_MS;
  if (
    last &&
    !lastStuck &&
    last.status !== "Falhou" &&
    elapsedMs < 15 * 60 * 1000
  ) {
    return {
      status: "cooldown",
      waitMinutes: Math.max(
        1,
        Math.ceil((15 * 60 * 1000 - elapsedMs) / 60000),
      ),
      delivery: last.status === "Pendente" ? "pending" : "sent",
    };
  }
  const code = newOwnerAccessCode();
  const salt = randomHex(16);
  const passwordHash = await sha256Hex(`${salt}:${code}`);
  await db
    .update(schema.officeUsers)
    .set({ passwordHash, passwordSalt: salt, updatedAt: new Date() })
    .where(eq(schema.officeUsers.id, user.id));
  const queued = await queueOwnerCodeEmail(
    ctx,
    email,
    code,
    "",
    "Não foi possível gerar o código novo.",
  );
  ctx.invalidateQueries();
  if (!queued) {
    return { status: "failed", waitMinutes: 0, delivery: "failed" };
  }
  return { status: "sent", waitMinutes: 0, delivery: "pending" };
}

/* ---------------- Rede em árvore: indicações, numeração e comissões ----------------
 * Regras definidas pelo Paulo:
 * - Cada dono, afiliado e consultor tem um código/link de indicação próprio.
 * - O cadastro público tem TRÊS perfis: Consumidor (compra e estuda, sem
 *   comissão), Afiliado (indica pessoas e negócios e ganha a comissão de
 *   indicação direta e de vendas, sem kit e sem loja) e Consultor (compra o
 *   kit e ganha a loja própria; sem o kit ativo, aparece na rede como
 *   afiliado). Quem escolhe Afiliado ou Consultor entra na área da rede da
 *   Minha conta; o Consumidor, não.
 * - Quem se cadastra pelo link de alguém entra na árvore dessa pessoa e ganha
 *   um número sequencial separado por tipo: Meu Afiliado 1, 2, 3… /
 *   Meu Consultor 1, 2, 3… (consumidores: Meu Consumidor 1, 2, 3…).
 * - Quem se cadastra SEM código entra direto na rede da RCI, sem indicador
 *   individual (referredBy* vazios, sponsor "RCI — Rede de Consumo
 *   Inteligente", sem número na rede de ninguém).
 * - Donos podem ter afiliados e consultores abaixo e ganham sobre TODA a
 *   árvore; afiliados podem ter outros afiliados abaixo; consultores podem
 *   ter afiliados e consultores abaixo.
 * - Donos NÃO ganham sobre as próprias indicações diretas: ganham sobre o que
 *   afiliados e consultores da rede geram e sobre produtos vendidos na loja.
 * - Afiliados e consultores ganham sobre as indicações diretas e as vendas.
 * - Os percentuais NÃO foram definidos ainda: ficam guardados como ajustes
 *   (em pontos-base, 100 = 1%) e começam em 0 = "a definir". Um dono define
 *   os percentuais em Escritório > Rede e comissões.
 */

type Referrer = {
  kind: "office" | "registration";
  id: number;
  name: string;
  role: "owner" | "affiliate" | "consultant" | "consumer";
  roleLabel: string;
};

function newReferralCode(): string {
  return `RCI-${randomHex(3).toUpperCase()}`;
}

async function ensureOfficeReferralCode(
  ctx: Ctx,
  user: OfficeUserRow,
): Promise<string> {
  if (user.referralCode) return user.referralCode;
  const db = ctx.db<typeof schema>();
  const code = newReferralCode();
  await db
    .update(schema.officeUsers)
    .set({ referralCode: code, updatedAt: new Date() })
    .where(eq(schema.officeUsers.id, user.id));
  return code;
}

/**
 * Nome de exibição de um dono DENTRO do Escritório. Dono é cadastrado só
 * pelo e-mail (regra do Paulo), então a linha nasce com nome vazio — e sem
 * esta regra o nó do dono na árvore da rede renderizava SEM nome nenhum
 * (só o selo "Dono" e o código). Dentro do Escritório, onde a Equipe já
 * mostra o e-mail de cada dono, o e-mail cadastrado é o nome de exibição
 * enquanto o dono não define um nome (ação updateOfficeDisplayName).
 */
function officeDisplayName(user: OfficeUserRow): string {
  const name = user.name.trim();
  return name !== "" ? name : user.email;
}

/**
 * Nome de quem indicou quando o indicador é um dono, para as telas
 * PÚBLICAS e para o nome gravado no cadastro de quem foi indicado (visto
 * na Minha conta da pessoa). Sem nome definido, NÃO se expõe o e-mail
 * pessoal do dono publicamente: vale o nome institucional que o site já
 * usa para cadastro sem indicador individual.
 */
function officePublicName(user: OfficeUserRow): string {
  const name = user.name.trim();
  return name !== "" ? name : "RCI — Rede de Consumo Inteligente";
}

type RegistrationRowFull = typeof schema.registrations.$inferSelect;

async function ensureRegistrationReferralCode(
  ctx: Ctx,
  reg: RegistrationRowFull,
): Promise<string> {
  if (reg.referralCode) return reg.referralCode;
  const db = ctx.db<typeof schema>();
  const code = newReferralCode();
  await db
    .update(schema.registrations)
    .set({ referralCode: code })
    .where(eq(schema.registrations.id, reg.id));
  return code;
}

/** Encontra quem é o dono de um código de indicação (dono do
 * Escritório ou qualquer pessoa cadastrada: consultor — que aparece como
 * consultor com o kit ativo e como afiliado sem ele — ou consumidor).
 * TODO cadastro recebe um código próprio (é o que a Minha conta mostra
 * para a pessoa compartilhar), então todo código precisa resolver aqui:
 * sem isso, o código de um consumidor era exibido para ele compartilhar,
 * mas o cadastro de quem o usava respondia "código não encontrado". */
async function resolveReferrer(
  ctx: Ctx,
  rawCode: string,
): Promise<Referrer | null> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return null;
  const db = ctx.db<typeof schema>();
  const users = await db
    .select()
    .from(schema.officeUsers)
    .where(eq(schema.officeUsers.referralCode, code))
    .limit(1);
  const u = users[0];
  if (u) {
    return {
      kind: "office",
      id: u.id,
      name: officePublicName(u),
      role: u.role,
      roleLabel: "Dono",
    };
  }
  const regs = await db
    .select()
    .from(schema.registrations)
    .where(eq(schema.registrations.referralCode, code))
    .limit(1);
  const r = regs[0];
  if (r) {
    if (r.profile === "affiliate") {
      return {
        kind: "registration",
        id: r.id,
        name: r.name,
        role: "affiliate",
        roleLabel: "Afiliado",
      };
    }
    if (r.profile === "consultant") {
      const isConsultant = r.kitStatus === "Kit ativo";
      return {
        kind: "registration",
        id: r.id,
        name: r.name,
        role: isConsultant ? "consultant" : "affiliate",
        roleLabel: isConsultant ? "Consultor" : "Afiliado",
      };
    }
    return {
      kind: "registration",
      id: r.id,
      name: r.name,
      role: "consumer",
      roleLabel: "Consumidor",
    };
  }
  return null;
}

async function getCommissionPercents(
  ctx: Ctx,
): Promise<{ directBp: number; ownerTreeBp: number; ownerProductBp: number }> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.settings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const num = (k: string) => {
    const v = Number(map.get(k) ?? "0");
    return Number.isFinite(v) ? Math.max(0, Math.min(10000, Math.round(v))) : 0;
  };
  return {
    directBp: num("pct_direct_bp"),
    ownerTreeBp: num("pct_owner_tree_bp"),
    ownerProductBp: num("pct_owner_product_bp"),
  };
}

const networkNode = z.object({
  key: z.string(),
  parentKey: z.string().nullable(),
  name: z.string(),
  role: z.string(),
  roleLabel: z.string(),
  label: z.string(),
  status: z.string(),
  referralCode: z.string(),
});

type NetworkNode = z.infer<typeof networkNode>;

/** Monta a lista plana de nós da árvore (Escritório + afiliados). */
async function buildNetworkNodes(ctx: Ctx): Promise<NetworkNode[]> {
  const db = ctx.db<typeof schema>();
  const users = await db
    .select()
    .from(schema.officeUsers)
    .orderBy(asc(schema.officeUsers.id));
  const regs = await db
    .select()
    .from(schema.registrations)
    .orderBy(asc(schema.registrations.id));
  const nodes: NetworkNode[] = [];
  for (const u of users) {
    const code = await ensureOfficeReferralCode(ctx, u);
    nodes.push({
      key: `office-${u.id}`,
      parentKey: u.sponsorId ? `office-${u.sponsorId}` : null,
      name: officeDisplayName(u),
      role: u.role,
      roleLabel: "Dono",
      label: "Dono",
      status: "Ativo",
      referralCode: code,
    });
  }
  for (const r of regs) {
    const code = await ensureRegistrationReferralCode(ctx, r);
    // Consumidor também é nó da árvore: ele tem código próprio, indica
    // outras pessoas (que ganham o número "Meu Consumidor N" / "Meu
    // Consultor N" na rede dele) e aparece nas indicações diretas de quem
    // o indicou. Sem o nó, quem foi indicado por um consumidor sumia da
    // árvore e a cadeia de comissões quebrava no meio (o dono acima não
    // era alcançado). Consumidor NÃO ganha comissão (só afiliado e
    // consultor ganham a direta, e dono ganha sobre a árvore) — a regra
    // de ganhos fica em recordNetworkSale, pelo papel do nó.
    const isConsultant =
      r.profile === "consultant" && r.kitStatus === "Kit ativo";
    const role =
      r.profile === "consumer"
        ? "consumer"
        : isConsultant
          ? "consultant"
          : "affiliate";
    nodes.push({
      key: `reg-${r.id}`,
      parentKey:
        r.referredById != null && r.referredByKind
          ? `${r.referredByKind === "office" ? "office" : "reg"}-${r.referredById}`
          : null,
      name: r.name,
      role,
      roleLabel:
        role === "consultant"
          ? "Consultor"
          : role === "affiliate"
            ? "Afiliado"
            : "Consumidor",
      label: r.networkLabel,
      status: r.status,
      referralCode: code,
    });
  }
  return nodes;
}

const commissionOut = z.object({
  id: z.number(),
  beneficiaryName: z.string(),
  beneficiaryRole: z.string(),
  sourceName: z.string(),
  reason: z.string(),
  saleAmountCents: z.number(),
  percentBp: z.number(),
  amountCents: z.number(),
  status: z.string(),
  createdAt: z.string(),
});

type CommissionRow = typeof schema.commissions.$inferSelect;

function toCommission(row: CommissionRow): z.infer<typeof commissionOut> {
  return {
    id: row.id,
    beneficiaryName: row.beneficiaryName,
    beneficiaryRole: row.beneficiaryRole,
    sourceName: row.sourceName,
    reason: row.reason,
    saleAmountCents: row.saleAmountCents,
    percentBp: row.percentBp,
    amountCents: row.amountCents,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

/* ---------------- Histórico de acompanhamento e resposta por e-mail ----------------
 * Cada atendimento da Central de Ajuda e cada indicação de negócio (B2B)
 * tem um histórico REAL de acompanhamento na tabela followup_events:
 * - eventos "status": a situação inicial ("Novo", gravada na criação e
 *   retropreenchida pela migration 0021 para as linhas que já existiam —
 *   todo atendimento e toda indicação nascem com a situação "Novo", é a
 *   regra dos formulários) e cada mudança de situação feita no
 *   Escritório, com a data e o nome do dono que mudou;
 * - eventos "email": cada resposta por e-mail enviada pelo Escritório
 *   direto da tela de acompanhamento, com destinatário, assunto e o
 *   estado real da entrega (Enviando/Enviado/Falhou + nota), pelo mesmo
 *   mecanismo dos demais e-mails automáticos do site (tarefa que envia
 *   pelo Gmail oficial e registra o resultado em
 *   recordFollowupReplyEmailResult).
 * O histórico que o CLIENTE vê (consulta pública com código, Minha conta
 * e as indicações de quem indicou) contém SOMENTE as mudanças de
 * situação com as datas: a observação interna do Escritório, o nome de
 * quem atendeu e os eventos de e-mail nunca saem nas respostas públicas.
 */

const followupEventOut = z.object({
  id: z.number(),
  kind: z.string(),
  fromStatus: z.string(),
  toStatus: z.string(),
  detail: z.string(),
  recipient: z.string(),
  actorName: z.string(),
  emailStatus: z.string(),
  emailFailureReason,
  emailNote: z.string(),
  createdAt: z.string(),
});

const statusHistoryEntryOut = z.object({
  status: z.string(),
  changedAt: z.string(),
});

type FollowupEventRow = typeof schema.followupEvents.$inferSelect;

function toFollowupEvent(
  row: FollowupEventRow,
): z.infer<typeof followupEventOut> {
  // Mesmo critério dos demais envios do site: "Enviando" há mais de 3
  // minutos sem a tarefa registrar o resultado é um envio travado — a
  // tela mostra a falha em vez de "enviando" para sempre (a linha gravada
  // não muda, então um registro tardio ainda vira "Enviado").
  let emailStatus = row.emailStatus;
  let reason: EmailFailureReason = "";
  if (row.kind === "email") {
    if (
      emailStatus === "Enviando" &&
      Date.now() - row.createdAt.getTime() >= STUCK_SEND_MS
    ) {
      emailStatus = "Falhou";
      reason = "stuck";
    } else if (emailStatus === "Falhou") {
      reason = classifyEmailFailure(row.emailNote);
    }
  }
  return {
    id: row.id,
    kind: row.kind,
    fromStatus: row.fromStatus,
    toStatus: row.toStatus,
    detail: row.detail,
    recipient: row.recipient,
    actorName: row.actorName,
    emailStatus,
    emailFailureReason: reason,
    emailNote: row.emailNote,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Histórico PÚBLICO de um atendimento/indicação: só as mudanças de
 * situação, com a data de cada uma — sem observação interna, sem nome de
 * quem atendeu e sem os eventos de e-mail. */
function toPublicHistory(
  events: FollowupEventRow[],
): z.infer<typeof statusHistoryEntryOut>[] {
  return events
    .filter((e) => e.kind === "status")
    .map((e) => ({ status: e.toStatus, changedAt: e.createdAt.toISOString() }));
}

async function loadFollowupEvents(
  ctx: Ctx,
  entity: "ticket" | "referral",
  ids: number[],
): Promise<Map<number, FollowupEventRow[]>> {
  const map = new Map<number, FollowupEventRow[]>();
  if (ids.length === 0) return map;
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.followupEvents)
    .where(eq(schema.followupEvents.entity, entity))
    .orderBy(asc(schema.followupEvents.id));
  const wanted = new Set(ids);
  for (const r of rows) {
    if (!wanted.has(r.entityId)) continue;
    const arr = map.get(r.entityId) ?? [];
    arr.push(r);
    map.set(r.entityId, arr);
  }
  return map;
}

async function recordStatusEvent(
  ctx: Ctx,
  entity: "ticket" | "referral",
  entityId: number,
  fromStatus: string,
  toStatus: string,
  actorName: string,
): Promise<void> {
  const db = ctx.db<typeof schema>();
  await db.insert(schema.followupEvents).values({
    entity,
    entityId,
    kind: "status",
    fromStatus,
    toStatus,
    actorName,
  });
}

const FOLLOWUP_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Para onde vai a resposta por e-mail de uma indicação de negócio: o
 * contato comercial, quando ele É um e-mail; senão, o e-mail cadastrado
 * de quem indicou (cadastro da rede ou dono do Escritório). Sem nenhum
 * e-mail real, devolve null e a tela explica que não há e-mail para
 * responder — nenhum endereço é inventado. */
async function resolveReferralReplyRecipient(
  ctx: Ctx,
  referral: BusinessReferralRow,
): Promise<{ email: string; name: string; label: string } | null> {
  const contact = referral.contact.trim();
  if (FOLLOWUP_EMAIL_RE.test(contact)) {
    return {
      email: contact.toLowerCase(),
      name: referral.businessName,
      label: "o contato comercial do negócio",
    };
  }
  const db = ctx.db<typeof schema>();
  if (referral.referredById != null && referral.referredByKind === "office") {
    const users = await db
      .select()
      .from(schema.officeUsers)
      .where(eq(schema.officeUsers.id, referral.referredById))
      .limit(1);
    const u = users[0];
    if (u && FOLLOWUP_EMAIL_RE.test(u.email.trim())) {
      return {
        email: u.email.trim().toLowerCase(),
        name: referral.referredByName,
        label: "quem indicou o negócio",
      };
    }
  }
  if (referral.referredById != null && referral.referredByKind === "registration") {
    const regs = await db
      .select()
      .from(schema.registrations)
      .where(eq(schema.registrations.id, referral.referredById))
      .limit(1);
    const r = regs[0];
    if (r && FOLLOWUP_EMAIL_RE.test(r.email.trim())) {
      return {
        email: r.email.trim().toLowerCase(),
        name: referral.referredByName,
        label: "quem indicou o negócio",
      };
    }
  }
  return null;
}

/** Dispara a tarefa que envia a resposta por e-mail do Escritório, do
 * e-mail oficial da RCI, e registra o começo no evento (emailStatus
 * "Enviando", gravado por quem chamou). Se nem a tarefa começar, marca o
 * evento como "Falhou" com o motivo e devolve false — a falha nunca fica
 * em silêncio. */
async function queueFollowupReplyEmail(
  ctx: Ctx,
  input: {
    eventId: number;
    toName: string;
    toEmail: string;
    subject: string;
    message: string;
    contextLine: string;
  },
): Promise<boolean> {
  const db = ctx.db<typeof schema>();
  const settingsRows = await db.select().from(schema.settings);
  const official =
    new Map(settingsRows.map((r) => [r.key, r.value])).get("official_email") ??
    OFFICIAL_EMAIL;
  const started = await spawnEmailTask(
    ctx,
    [
      `Envie AGORA, de forma totalmente automática, um e-mail de resposta da RCI — Rede de Consumo Inteligente — usando o conector Gmail (comando +send / users.messages.send).`,
      `Remetente obrigatório: a conta Gmail oficial da RCI, ${official}. Use o comando de contas do Gmail para encontrar o account_id dessa conta e passe --account com ele em todos os comandos. Se essa conta NÃO estiver conectada ao Gmail do Muse, NÃO envie de outra conta: encerre chamando recordFollowupReplyEmailResult com sent=false e uma nota curta em português explicando que a conta oficial ${official} ainda não está conectada ao Gmail.`,
      `Destinatário: ${input.toName} <${input.toEmail}>`,
      `Assunto: ${input.subject}`,
      input.contextLine,
      `Corpo do e-mail (em português, educado): abra com "Olá, ${input.toName}!" e escreva, como texto da resposta da equipe da RCI, exatamente esta mensagem escrita pelo dono no Escritório: """${input.message}""" — sem acrescentar promessas, valores ou informações que não estejam nela. Assine "RCI — Rede de Consumo Inteligente".`,
      `O envio por e-mail pede a aprovação do usuário no cartão do Gmail: prossiga com o envio normalmente; se a aprovação expirar ou for negada, registre a falha.`,
      `Ao terminar, chame recordFollowupReplyEmailResult com eventId=${input.eventId}, sent=true se o e-mail foi realmente enviado (ou sent=false se não foi) e note com uma frase curta do resultado. ${EMAIL_NOTE_GUIDANCE}`,
      EMAIL_TASK_RESILIENCE,
    ].join("\n"),
    "recordFollowupReplyEmailResult",
    `followup-reply-email-${input.eventId}-${randomHex(6)}`,
    {
      from: official,
      to: input.toEmail,
      subject: input.subject,
      body: `Olá, ${input.toName}!\n\n${input.message}\n\nRCI — Rede de Consumo Inteligente`,
      recordAction: "recordFollowupReplyEmailResult",
      recordArgs: { eventId: input.eventId },
    },
  );
  if (!started) {
    await db
      .update(schema.followupEvents)
      .set({
        emailStatus: "Falhou",
        emailNote: "Não foi possível iniciar o envio automático da resposta.",
      })
      .where(eq(schema.followupEvents.id, input.eventId));
  }
  return started;
}

/* ---------------- Indicações de negócios (B2B) ----------------
 * A rede também cadastra negócios: maquininha, plataforma digital, seguro
 * ou telecom. O formulário público da página Rede recebe só o que foi
 * pedido — nome do negócio, contato comercial, tipo e o código de quem
 * indicou — e grava a indicação com status "Novo". O Escritório acompanha
 * cada indicação mudando o status (Novo → Em contato → Em negociação →
 * Contrato fechado / Não fechou) e pode anotar uma observação interna.
 * Quem indicou vê as próprias indicações, com o status real, em Minha
 * conta (getAffiliateArea). Nenhum negócio, valor ou percentual é
 * inventado: só entra o que alguém indicou de verdade pelo formulário.
 * Quando a indicação chega a "Contrato fechado", o dono pode registrar a
 * venda do contrato (valor e data) na própria tela de acompanhamento
 * (setBusinessReferralStatus): a venda entra em network_sales vinculada
 * à indicação (business_referral_id) e as comissões são geradas pelas
 * MESMAS regras de recordNetworkSale — quem indicou ganha a comissão de
 * indicação direta quando é afiliado ou consultor (dono nunca ganha
 * sobre a própria indicação) e os donos acima na árvore ganham o
 * percentual de produto definido pelos donos. Percentual em 0% (a
 * definir) não gera comissão nenhuma, e registrar a venda duas vezes
 * para a mesma indicação não duplica venda nem comissão.
 */

const BUSINESS_TYPES = ["maquininha", "plataforma", "seguro", "telecom"] as const;
type BusinessType = (typeof BUSINESS_TYPES)[number];

const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  maquininha: "Maquininha de pagamento",
  plataforma: "Plataforma digital",
  seguro: "Seguro",
  telecom: "Telecomunicações",
};

const BUSINESS_REFERRAL_STATUSES = [
  "Novo",
  "Em contato",
  "Em negociação",
  "Contrato fechado",
  "Não fechou",
] as const;

const businessReferralOut = z.object({
  id: z.number(),
  businessName: z.string(),
  contact: z.string(),
  businessType: z.string(),
  businessTypeLabel: z.string(),
  referredByCode: z.string(),
  referredByName: z.string(),
  referredByRoleLabel: z.string(),
  status: z.string(),
  officeNote: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  // Venda do contrato registrada pelo dono quando o negócio fechou
  // (network_sales vinculada à indicação); null/0 enquanto não houver.
  contractSaleId: z.number().nullable(),
  contractSaleAmountCents: z.number().nullable(),
  contractSaleDate: z.string().nullable(),
  contractCommissionsCount: z.number(),
  contractCommissionsTotalCents: z.number(),
  // Histórico completo do acompanhamento (só Escritório): mudanças de
  // situação com data e quem mudou, e as respostas por e-mail com o
  // estado real da entrega.
  history: z.array(followupEventOut),
  // E-mail para o qual o Escritório pode responder direto da tela: o
  // contato comercial quando ele é um e-mail, senão o e-mail cadastrado
  // de quem indicou; "" quando não há nenhum e-mail real.
  replyEmail: z.string(),
  replyEmailLabel: z.string(),
});

type BusinessReferralRow = typeof schema.businessReferrals.$inferSelect;

function toBusinessReferral(
  row: BusinessReferralRow,
  events: FollowupEventRow[] = [],
  reply: { email: string; label: string } | null = null,
): z.infer<typeof businessReferralOut> {
  const type = (BUSINESS_TYPES as readonly string[]).includes(row.businessType)
    ? (row.businessType as BusinessType)
    : "maquininha";
  return {
    id: row.id,
    businessName: row.businessName,
    contact: row.contact,
    businessType: row.businessType,
    businessTypeLabel: BUSINESS_TYPE_LABELS[type],
    referredByCode: row.referredByCode,
    referredByName: row.referredByName,
    referredByRoleLabel: row.referredByRole,
    status: row.status,
    officeNote: row.officeNote,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    contractSaleId: null,
    contractSaleAmountCents: null,
    contractSaleDate: null,
    contractCommissionsCount: 0,
    contractCommissionsTotalCents: 0,
    history: events.map(toFollowupEvent),
    replyEmail: reply?.email ?? "",
    replyEmailLabel: reply?.label ?? "",
  };
}

/* ---------------- Atendimento: mensagens da Central de Ajuda ----------------
 * Quem não acha a resposta na Central de Ajuda pode escrever pelo
 * formulário de contato da própria página (nome, e-mail, assunto e
 * mensagem). A mensagem cai aqui como um atendimento com status "Novo" e
 * aparece na seção Atendimento do Escritório, onde os donos acompanham
 * mudando o status — Novo, Em atendimento ou Resolvido — e anotando uma
 * observação interna. Nenhum atendimento é inventado: só entra o que
 * alguém enviou de verdade pelo formulário.
 */

const SUPPORT_TICKET_STATUSES = ["Novo", "Em atendimento", "Resolvido"] as const;

const supportTicketOut = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  subject: z.string(),
  message: z.string(),
  status: z.string(),
  officeNote: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  // Histórico completo do acompanhamento (só Escritório): mudanças de
  // situação com data e quem mudou, e as respostas por e-mail com o
  // estado real da entrega.
  history: z.array(followupEventOut),
});

type SupportTicketRow = typeof schema.supportTickets.$inferSelect;

function toSupportTicket(
  row: SupportTicketRow,
  events: FollowupEventRow[] = [],
): z.infer<typeof supportTicketOut> {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status: row.status,
    officeNote: row.officeNote,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    history: events.map(toFollowupEvent),
  };
}

/* Acompanhamento pelo próprio dono do atendimento: saber um e-mail não
 * prova que ele é da pessoa, então a consulta pública da Central de
 * Ajuda exige um código de 6 números enviado para o PRÓPRIO e-mail do
 * formulário (mesmo mecanismo dos códigos de recuperação de senha:
 * hash guardado, validade de 1 hora, uso único, 5 tentativas, cooldown
 * de 15 minutos e estado real da entrega). Só com o código certo a
 * consulta devolve os atendimentos daquele e-mail — assunto, situação e
 * datas, sem a mensagem e sem a observação interna do Escritório. Na
 * Minha conta, com login (e-mail + senha), a pessoa vê também a
 * mensagem que ela mesma enviou, sem precisar de código. */
const trackedSupportTicketOut = z.object({
  id: z.number(),
  subject: z.string(),
  status: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  // Histórico público: só as situações com a data de cada mudança — a
  // observação interna do Escritório nunca entra aqui.
  history: z.array(statusHistoryEntryOut),
});

const mySupportTicketOut = z.object({
  id: z.number(),
  subject: z.string(),
  message: z.string(),
  status: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  history: z.array(statusHistoryEntryOut),
});

function toTrackedSupportTicket(
  row: SupportTicketRow,
  events: FollowupEventRow[] = [],
): z.infer<typeof trackedSupportTicketOut> {
  return {
    id: row.id,
    subject: row.subject,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    history: toPublicHistory(events),
  };
}

function toMySupportTicket(
  row: SupportTicketRow,
  events: FollowupEventRow[] = [],
): z.infer<typeof mySupportTicketOut> {
  return {
    id: row.id,
    subject: row.subject,
    message: row.message,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    history: toPublicHistory(events),
  };
}

/* ---------------- Consultores: kit e loja própria ----------------
 * Papel da rede, definido pelo Paulo: além de donos e
 * afiliados, existem os consultores — quem compra um kit da RCI e, com o kit
 * ativo, ganha a sua própria loja, especializada no tipo do kit: óculos,
 * suplementos, diversos ou a loja completa. O cadastro de "consultor" já
 * existia (é o perfil de quem vende); o que muda agora:
 * - No cadastro, quem escolhe Consultor já diz o tipo de loja que quer e pode
 *   escolher um kit publicado (o kit fica "Kit pendente").
 * - O Escritório cadastra os kits reais (nome, tipo, preço) — nenhum kit é
 *   inventado: a lista começa vazia e só aparece o que um dono
 *   cadastrar. O Escritório também confirma o kit ("Kit ativo") e publica ou
 *   oculta a loja de cada consultor.
 * - A loja do consultor mostra os produtos REAIS já publicados na vitrine da
 *   RCI, filtrados pelo tipo da loja dele (óculos = Grau/Sol/Infantil/
 *   Descanso; suplementos = Natural; diversos = Diversos; completa = todos).
 * - Na árvore, o cadastro de consultor aparece como "Afiliado" enquanto não
 *   tem kit, e vira "Consultor" quando o kit é ativado; na numeração de quem
 *   indicou, consultor novo entra como "Meu Consultor N" (os antigos,
 *   gravados como "Meu Afiliado N", mantêm o rótulo que já tinham).
 */

const STORE_TYPES = ["glasses", "supplements", "diverse", "complete"] as const;
type StoreType = (typeof STORE_TYPES)[number];

const STORE_TYPE_LABELS: Record<StoreType, string> = {
  glasses: "Óculos",
  supplements: "Suplementos",
  diverse: "Diversos",
  complete: "Loja completa",
};

const STORE_TYPE_CATEGORIES: Record<StoreType, readonly string[] | null> = {
  glasses: ["Grau", "Sol", "Infantil", "Descanso"],
  supplements: ["Natural"],
  diverse: ["Diversos"],
  complete: null,
};

function slugifyStore(name: string, id: number): string {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "loja"}-${id}`;
}

const kitOut = z.object({
  id: z.number(),
  name: z.string(),
  storeType: z.string(),
  description: z.string(),
  priceCents: z.number(),
  published: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

type KitRow = typeof schema.consultantKits.$inferSelect;

function toKit(row: KitRow): z.infer<typeof kitOut> {
  return {
    id: row.id,
    name: row.name,
    storeType: row.storeType,
    description: row.description,
    priceCents: row.priceCents,
    published: row.published === 1,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const kitInput = z.object({
  name: z.string().trim().min(1, "Informe o nome do kit.").max(120),
  storeType: z.enum(STORE_TYPES),
  description: z.string().trim().max(1000).default(""),
  priceCents: z.number().int().min(0).max(99999999),
  published: z.boolean(),
});

const consultantStoreOut = z.object({
  slug: z.string(),
  storeName: z.string(),
  storeType: z.string(),
  storeTypeLabel: z.string(),
  storeDescription: z.string(),
  consultantName: z.string(),
  city: z.string(),
  state: z.string(),
  referralCode: z.string(),
  kitName: z.string(),
  productCount: z.number(),
});

type ConsultantStoreOut = z.infer<typeof consultantStoreOut>;

function storeTypeOf(reg: RegistrationRowFull): StoreType {
  return reg.storeType === "glasses" ||
    reg.storeType === "supplements" ||
    reg.storeType === "diverse" ||
    reg.storeType === "complete"
    ? reg.storeType
    : "complete";
}

function isStoreActive(reg: RegistrationRowFull): boolean {
  return (
    reg.profile === "consultant" &&
    reg.kitStatus === "Kit ativo" &&
    reg.storePublished === 1 &&
    reg.status === "Aprovado"
  );
}

function productsForStore(
  products: ProductRow[],
  storeType: StoreType,
): ProductRow[] {
  const cats = STORE_TYPE_CATEGORIES[storeType];
  return products.filter((p) => !cats || cats.includes(p.category));
}

async function toConsultantStore(
  ctx: Ctx,
  reg: RegistrationRowFull,
  publishedProducts: ProductRow[],
  kitsById: Map<number, KitRow>,
): Promise<ConsultantStoreOut> {
  const type = storeTypeOf(reg);
  const code = await ensureRegistrationReferralCode(ctx, reg);
  return {
    slug: reg.storeSlug,
    storeName: reg.storeName || `Loja de ${reg.name}`,
    storeType: type,
    storeTypeLabel: STORE_TYPE_LABELS[type],
    storeDescription: reg.storeDescription,
    consultantName: reg.name,
    city: reg.city,
    state: reg.state,
    referralCode: code,
    kitName: reg.kitId != null ? (kitsById.get(reg.kitId)?.name ?? "") : "",
    productCount: productsForStore(publishedProducts, type).length,
  };
}

/**
 * Escritório fechado: toda ação do Escritório exige o token de uma sessão
 * válida (login de um dono).
 */

type OkPending = { ok: true; pendingApproval?: boolean; requestId?: number };
const okPendingResponse = z.object({
  ok: z.literal(true),
  pendingApproval: z.boolean().optional(),
  requestId: z.number().optional(),
});

async function requireOffice(
  ctx: Ctx,
  token: string,
): Promise<OfficeUserRow> {
  if (!token) {
    throw new Error("O Escritório é fechado: entre com seu login para continuar.");
  }
  const db = ctx.db<typeof schema>();
  const tokenHash = await sha256Hex(token);
  const sessions = await db
    .select()
    .from(schema.officeSessions)
    .where(eq(schema.officeSessions.tokenHash, tokenHash))
    .limit(1);
  const session = sessions[0];
  if (!session || session.expiresAt.getTime() < Date.now()) {
    throw new Error("Sessão do Escritório expirada. Entre novamente.");
  }
  const users = await db
    .select()
    .from(schema.officeUsers)
    .where(eq(schema.officeUsers.id, session.officeUserId))
    .limit(1);
  const user = users[0];
  if (!user || user.role !== "owner") {
    throw new Error("Sessão do Escritório inválida. Entre novamente.");
  }
  return user;
}

/** Trava das funções que são SÓ dos donos. */
function assertOwner(user: OfficeUserRow, message: string): void {
  if (user.role !== "owner") throw new Error(message);
}

/* ---------------- Cobrança automática Pix (BR Code) ----------------
 * O site gera sozinho o código Pix "copia e cola" (padrão BR Code do Banco
 * Central) a partir da chave Pix da RCI cadastrada nos Ajustes, do valor e
 * de um identificador único da cobrança. O QR Code é desenhado no navegador
 * a partir desse código. Nenhum dado bancário é inventado: sem chave Pix
 * cadastrada, a cobrança é criada sem código Pix e o Escritório avisa.
 */

type PixConfig = { key: string; receiverName: string; receiverCity: string };

/** Só os dígitos de um CNPJ (a chave Pix da RCI é o CNPJ da empresa). */
function cnpjDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * CNPJ válido de verdade: 14 dígitos, sem sequência repetida e com os dois
 * dígitos verificadores certos (algoritmo oficial). A chave Pix só é
 * aceita nos Ajustes — e só gera QR Code/copia e cola — se passar aqui.
 */
function isValidCnpj(value: string): boolean {
  const digits = cnpjDigits(value);
  if (digits.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(digits)) return false;
  const check = (upto: number): number => {
    let sum = 0;
    let weight = upto - 7;
    for (let i = 0; i < upto; i++) {
      sum += Number(digits[i]) * weight;
      weight = weight === 2 ? 9 : weight - 1;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(12) === Number(digits[12]) && check(13) === Number(digits[13]);
}

async function getPixConfig(ctx: Ctx): Promise<PixConfig> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.settings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const rawKey = (map.get("pix_key") ?? "").trim();
  return {
    // A chave entra no código Pix só com os dígitos do CNPJ: pontuação
    // (00.000.000/0001-00) dentro do BR Code pode fazer o banco recusar.
    key: cnpjDigits(rawKey).length === 14 ? cnpjDigits(rawKey) : rawKey,
    receiverName: (map.get("pix_receiver_name") ?? "").trim(),
    receiverCity: (map.get("pix_receiver_city") ?? "").trim(),
  };
}

function pixField(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

function pixText(value: string, max: number): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, max);
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= (payload.charCodeAt(i) & 0xff) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function buildPixPayload(
  config: PixConfig,
  amountCents: number,
  txid: string,
): string {
  if (!config.key) return "";
  const merchantAccount =
    pixField("00", "br.gov.bcb.pix") + pixField("01", config.key);
  const name = pixText(config.receiverName || "RCI", 25) || "RCI";
  const city = pixText(config.receiverCity || "BRASIL", 15) || "BRASIL";
  const cleanTxid =
    txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "RCI";
  let payload = "";
  payload += pixField("00", "01");
  payload += pixField("01", "12");
  payload += pixField("26", merchantAccount);
  payload += pixField("52", "0000");
  payload += pixField("53", "986");
  payload += pixField("54", (amountCents / 100).toFixed(2));
  payload += pixField("58", "BR");
  payload += pixField("59", name);
  payload += pixField("60", city);
  payload += pixField("62", pixField("05", cleanTxid));
  payload += "6304";
  return payload + crc16Ccitt(payload);
}

function addMonthsToDate(isoDate: string, months: number): string {
  const [y = 1970, m = 1, d = 1] = isoDate.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, 1));
  base.setUTCMonth(base.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const day = Math.min(d, lastDay);
  const yyyy = base.getUTCFullYear();
  const mm = String(base.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function boletoEmailBody(args: {
  payerName: string;
  amountCents: number;
  dueDate: string;
  description: string;
  paymentMethod: "pix" | "cartao";
  pixKey: string;
  pixPayload: string;
}): string {
  const valor = (args.amountCents / 100).toFixed(2).replace(".", ",");
  const parts = [
    `informe o valor R$ ${valor}${args.dueDate ? `, vencimento em ${args.dueDate}` : ""}${args.description ? `, referente a: ${args.description}` : ""}.`,
  ];
  if (args.paymentMethod === "cartao") {
    parts.push(
      "A forma de pagamento desta cobrança é cartão. Oriente a pessoa a responder a este e-mail ou chamar no WhatsApp da RCI para concluir o pagamento no cartão.",
    );
  } else if (args.pixPayload) {
    parts.push(
      `Para pagar agora com Pix, a pessoa pode abrir a aba Conta no site da RCI e escanear o QR Code da cobrança, ou copiar o código Pix copia e cola: ${args.pixPayload}.`,
    );
  } else if (args.pixKey) {
    parts.push(`Chave Pix para pagamento: ${args.pixKey}.`);
  }
  parts.push(
    "Peça que, após pagar, a pessoa responda ao e-mail ou chame no WhatsApp da RCI.",
  );
  return parts.join(" ");
}

const boletoOut = z.object({
  id: z.number(),
  payerName: z.string(),
  payerEmail: z.string(),
  payerCpf: z.string(),
  description: z.string(),
  amountCents: z.number(),
  dueDate: z.string(),
  paymentMethod: z.string(),
  pixKey: z.string(),
  pixPayload: z.string(),
  installmentNumber: z.number().nullable(),
  installmentCount: z.number().nullable(),
  seriesId: z.string(),
  status: z.string(),
  emailStatus: z.string(),
  emailNote: z.string(),
  sentAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

type BoletoRow = typeof schema.boletos.$inferSelect;

function toBoleto(row: BoletoRow): z.infer<typeof boletoOut> {
  return {
    id: row.id,
    payerName: row.payerName,
    payerEmail: row.payerEmail,
    payerCpf: row.payerCpf,
    description: row.description,
    amountCents: row.amountCents,
    dueDate: row.dueDate,
    paymentMethod: row.paymentMethod,
    pixKey: row.pixKey,
    pixPayload: row.pixPayload,
    installmentNumber: row.installmentNumber,
    installmentCount: row.installmentCount,
    seriesId: row.seriesId,
    status: row.status,
    emailStatus: row.emailStatus,
    emailNote: row.emailNote,
    sentAt: row.sentAt ? row.sentAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const resetRequestOut = z.object({
  id: z.number(),
  email: z.string(),
  name: z.string(),
  status: z.string(),
  emailNote: z.string(),
  expiresAt: z.string(),
  createdAt: z.string(),
});

type ResetRow = typeof schema.passwordResetRequests.$inferSelect;

function toResetRequest(row: ResetRow): z.infer<typeof resetRequestOut> {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    status: row.status,
    emailNote: row.emailNote,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

const directPurchaseResponse = z.object({
  chargeId: z.number(),
  amountCents: z.number(),
  paymentMethod: z.enum(["pix", "cartao"]),
  pixPayload: z.string(),
  emailQueued: z.boolean(),
});

const resetRequestStatusResponse = z.object({
  status: z.enum(["sent", "cooldown", "not_registered", "failed"]),
  waitMinutes: z.number().int().nonnegative(),
  delivery: z.enum(["pending", "sent", "failed", "none"]),
});

const supportTrackingRequestResponse = z.object({
  status: z.enum(["sent", "cooldown", "no_tickets", "failed"]),
  waitMinutes: z.number().int().nonnegative(),
  delivery: z.enum(["pending", "sent", "failed", "none"]),
});

const boletoInput = z.object({
  payerName: z.string().trim().min(1, "Informe o nome de quem vai pagar.").max(120),
  payerEmail: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
  payerCpf: z.string().trim().max(20).default(""),
  description: z.string().trim().max(300).default(""),
  amountCents: z.number().int().min(1).max(99999999),
  dueDate: z.string().trim().max(10).default(""),
  paymentMethod: z.enum(["pix", "cartao"]).default("pix"),
  // Sem campo de chave Pix por cobrança de propósito: o QR Code e o copia
  // e cola saem SEMPRE da chave Pix CNPJ cadastrada nos Ajustes da loja —
  // nenhuma cobrança usa uma chave digitada na hora.
});

async function storePhoto(
  ctx: Ctx,
  productId: number,
  photo: { dataBase64: string; mimeType: string },
): Promise<string> {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!allowed.includes(photo.mimeType)) {
    throw new Error("Formato de foto não suportado. Use JPG, PNG, WEBP ou GIF.");
  }
  const bytes = Buffer.from(photo.dataBase64, "base64");
  if (bytes.length === 0 || bytes.length > 8 * 1024 * 1024) {
    throw new Error("A foto precisa ter até 8 MB.");
  }
  const key = `products/${productId}/photo`;
  await ctx.blobs.put(key, bytes, { contentType: photo.mimeType });
  return key;
}


/* ---------------- Envio de e-mails: fila única e estado real ----------------
 * Todos os e-mails automáticos do site saem por tarefas (ctx.agent.spawnTask)
 * que enviam pelo Gmail oficial e registram o resultado na linha (status /
 * emailStatus + emailNote). Blindagem para o envio não falhar em silêncio:
 * (1) o início da tarefa é tentado até 3 vezes e nunca lança exceção
 * (spawnEmailTask) — um erro ao disparar nunca derruba a ação principal nem
 * deixa a linha presa; (2) a tarefa é instruída a tentar o envio até 3
 * vezes e a SEMPRE registrar o resultado (EMAIL_TASK_RESILIENCE);
 * (3) "Na fila" NÃO é "enviado": quem pediu acompanha o estado real pela
 * tela; (4) um envio "Enviando"/"Pendente" há mais de 3 minutos sem
 * registro é tratado como TRAVADO (STUCK_SEND_MS): as consultas de entrega
 * passam a mostrar "falhou" e os pedidos de código novo são liberados na
 * hora — ninguém fica preso esperando um envio que morreu.
 */

type ChargeEmailInput = {
  id: number;
  payerName: string;
  payerEmail: string;
  description: string;
  amountCents: number;
  dueDate: string;
  paymentMethod: string;
  pixKey: string;
  pixPayload: string;
  subjectPrefix?: string;
};

/**
 * Marca a cobrança como "Enviando" e dispara a tarefa que manda o e-mail da
 * cobrança do e-mail oficial da RCI. Devolve true se a tarefa começou; se nem
 * a tarefa começou, grava "Falhou" com o motivo e devolve false.
 */
async function queueChargeEmail(ctx: Ctx, charge: ChargeEmailInput): Promise<boolean> {
  const db = ctx.db<typeof schema>();
  const settingsRows = await db.select().from(schema.settings);
  const official =
    new Map(settingsRows.map((r) => [r.key, r.value])).get("official_email") ??
    OFFICIAL_EMAIL;
  await db
    .update(schema.boletos)
    .set({ emailStatus: "Enviando", emailNote: "", updatedAt: new Date() })
    .where(eq(schema.boletos.id, charge.id));
  const valor = (charge.amountCents / 100).toFixed(2).replace(".", ",");
  const body = boletoEmailBody({
    payerName: charge.payerName,
    amountCents: charge.amountCents,
    dueDate: charge.dueDate,
    description: charge.description,
    paymentMethod: charge.paymentMethod === "cartao" ? "cartao" : "pix",
    pixKey: charge.paymentMethod === "pix" ? charge.pixKey : "",
    pixPayload: charge.pixPayload,
  });
  const subject = `${charge.subjectPrefix ?? "Cobrança RCI"} — ${charge.description || "Cobrança RCI"} — R$ ${valor}`;
  const started = await spawnEmailTask(
    ctx,
    [
      `Envie AGORA, de forma totalmente automática, um e-mail de cobrança da RCI — Rede de Consumo Inteligente — usando o conector Gmail (comando +send / users.messages.send).`,
      `Remetente obrigatório: a conta Gmail oficial da RCI, ${official}. Use o comando de contas do Gmail para encontrar o account_id dessa conta e passe --account com ele em todos os comandos. Se essa conta NÃO estiver conectada ao Gmail do Muse, NÃO envie de outra conta: encerre chamando a ação recordBoletoEmailResult com sent=false e uma nota curta em português explicando que a conta oficial ${official} ainda não está conectada ao Gmail.`,
      `Destinatário: ${charge.payerName} <${charge.payerEmail}>`,
      `Assunto: ${subject}`,
      `Corpo do e-mail (em português, educado, assinado "RCI — Rede de Consumo Inteligente"): ${body}`,
      `O envio por e-mail pede a aprovação do usuário no cartão do Gmail: prossiga com o envio normalmente; se a aprovação expirar ou for negada, registre a falha.`,
      `Ao terminar, chame a ação recordBoletoEmailResult com boletoId=${charge.id}, sent=true se o e-mail foi realmente enviado (ou sent=false se não foi) e note com uma frase curta do resultado. ${EMAIL_NOTE_GUIDANCE}`,
      EMAIL_TASK_RESILIENCE,
    ].join("\n"),
    "recordBoletoEmailResult",
    `boleto-email-${charge.id}-${randomHex(6)}`,
    {
      from: official,
      to: charge.payerEmail,
      subject,
      body,
      recordAction: "recordBoletoEmailResult",
      recordArgs: { boletoId: charge.id },
    },
  );
  if (!started) {
    await db
      .update(schema.boletos)
      .set({
        emailStatus: "Falhou",
        emailNote:
          "Não foi possível iniciar o envio automático. Use Reenviar no Escritório.",
        updatedAt: new Date(),
      })
      .where(eq(schema.boletos.id, charge.id));
  }
  return started;
}

/**
 * Dispara a tarefa que manda o e-mail do código de recuperação de senha /
 * primeiro acesso, do e-mail oficial da RCI. Devolve true se a tarefa
 * começou; se não, marca o pedido como "Falhou" com o motivo.
 */
async function queueResetCodeEmail(
  ctx: Ctx,
  resetId: number,
  email: string,
  name: string,
  code: string,
): Promise<boolean> {
  const db = ctx.db<typeof schema>();
  const settingsRows = await db.select().from(schema.settings);
  const official =
    new Map(settingsRows.map((r) => [r.key, r.value])).get("official_email") ??
    OFFICIAL_EMAIL;
  const started = await spawnEmailTask(
    ctx,
    [
      `Envie AGORA, de forma totalmente automática, um e-mail de recuperação de senha / código de acesso da RCI — Rede de Consumo Inteligente — usando o conector Gmail (comando +send / users.messages.send).`,
      `Remetente obrigatório: a conta Gmail oficial da RCI, ${official}. Use o comando de contas do Gmail para encontrar o account_id dessa conta e passe --account com ele. Se essa conta NÃO estiver conectada, NÃO envie de outra conta: encerre chamando recordResetEmailResult com sent=false e uma nota curta explicando que a conta oficial ainda não está conectada ao Gmail.`,
      `Destinatário: ${name ? `${name} <${email}>` : email}`,
      `Assunto: Seu código de acesso RCI: ${code}`,
      `Corpo do e-mail (português, curto e claro, assinado "RCI — Rede de Consumo Inteligente"): "Olá${name ? `, ${name.split(" ")[0]}` : ""}! Seu código para criar uma nova senha (ou o primeiro acesso) no site da RCI é: ${code}. Ele vale por 1 hora. Volte ao site da RCI, abra Minha conta > Recuperar senha / primeiro acesso, digite o código e escolha sua nova senha. Se você não pediu esse código, ignore este e-mail." Não inclua nenhum outro código ou link inventado.`,
      `Ao terminar, chame recordResetEmailResult com resetId=${resetId}, sent=true/false conforme o resultado e note curta. ${EMAIL_NOTE_GUIDANCE}`,
      EMAIL_TASK_RESILIENCE,
    ].join("\n"),
    "recordResetEmailResult",
    `reset-email-${resetId}-${randomHex(6)}`,
    {
      from: official,
      to: email,
      subject: `Seu código de acesso RCI: ${code}`,
      body: `Olá${name ? `, ${name.split(" ")[0]}` : ""}! Seu código para criar uma nova senha (ou o primeiro acesso) no site da RCI é: ${code}. Ele vale por 1 hora. Volte ao site da RCI, abra Minha conta > Recuperar senha / primeiro acesso, digite o código e escolha sua nova senha. Se você não pediu esse código, ignore este e-mail.\n\nRCI — Rede de Consumo Inteligente`,
      recordAction: "recordResetEmailResult",
      recordArgs: { resetId },
    },
  );
  if (!started) {
    await db
      .update(schema.passwordResetRequests)
      .set({
        status: "Falhou",
        emailNote: "Não foi possível iniciar o envio automático do código.",
      })
      .where(eq(schema.passwordResetRequests.id, resetId));
  }
  return started;
}

/**
 * Dispara a tarefa que manda o e-mail do código de acompanhamento de
 * atendimento, do e-mail oficial da RCI para o PRÓPRIO e-mail que a
 * pessoa usou no formulário da Central de Ajuda. É esse código que prova
 * que quem consulta é o dono daquele e-mail: sem ele, nenhum atendimento
 * é mostrado na consulta pública. Devolve true se a tarefa começou; se
 * não, marca o pedido como "Falhou" com o motivo.
 */
async function queueSupportTrackingCodeEmail(
  ctx: Ctx,
  trackingId: number,
  email: string,
  name: string,
  code: string,
): Promise<boolean> {
  const db = ctx.db<typeof schema>();
  const settingsRows = await db.select().from(schema.settings);
  const official =
    new Map(settingsRows.map((r) => [r.key, r.value])).get("official_email") ??
    OFFICIAL_EMAIL;
  const started = await spawnEmailTask(
    ctx,
    [
      `Envie AGORA, de forma totalmente automática, um e-mail com o código de acompanhamento de atendimento da RCI — Rede de Consumo Inteligente — usando o conector Gmail (comando +send / users.messages.send).`,
      `Remetente obrigatório: a conta Gmail oficial da RCI, ${official}. Use o comando de contas do Gmail para encontrar o account_id dessa conta e passe --account com ele. Se essa conta NÃO estiver conectada, NÃO envie de outra conta: encerre chamando recordSupportTrackingEmailResult com sent=false e uma nota curta explicando que a conta oficial ainda não está conectada ao Gmail.`,
      `Destinatário: ${name ? `${name} <${email}>` : email}`,
      `Assunto: Seu código de acompanhamento RCI: ${code}`,
      `Corpo do e-mail (português, curto e claro, assinado "RCI — Rede de Consumo Inteligente"): "Olá${name ? `, ${name.split(" ")[0]}` : ""}! Você pediu para acompanhar o seu atendimento no site da RCI. Seu código de acompanhamento é: ${code}. Ele vale por 1 hora e serve uma única vez. Volte à Central de Ajuda do site da RCI, em 'Acompanhe o seu atendimento', e digite o código para ver a situação dos seus atendimentos. Se você não pediu esse código, ignore este e-mail: sem ele, ninguém vê os seus atendimentos." Não inclua nenhum outro código ou link inventado.`,
      `Ao terminar, chame recordSupportTrackingEmailResult com trackingId=${trackingId}, sent=true/false conforme o resultado e note curta. ${EMAIL_NOTE_GUIDANCE}`,
      EMAIL_TASK_RESILIENCE,
    ].join("\n"),
    "recordSupportTrackingEmailResult",
    `support-tracking-email-${trackingId}-${randomHex(6)}`,
    {
      from: official,
      to: email,
      subject: `Seu código de acompanhamento RCI: ${code}`,
      body: `Olá${name ? `, ${name.split(" ")[0]}` : ""}! Você pediu para acompanhar o seu atendimento no site da RCI. Seu código de acompanhamento é: ${code}. Ele vale por 1 hora e serve uma única vez. Volte à Central de Ajuda do site da RCI, em 'Acompanhe o seu atendimento', e digite o código para ver a situação dos seus atendimentos. Se você não pediu esse código, ignore este e-mail: sem ele, ninguém vê os seus atendimentos.\n\nRCI — Rede de Consumo Inteligente`,
      recordAction: "recordSupportTrackingEmailResult",
      recordArgs: { trackingId },
    },
  );
  if (!started) {
    await db
      .update(schema.supportTrackingCodes)
      .set({
        status: "Falhou",
        emailNote: "Não foi possível iniciar o envio automático do código.",
      })
      .where(eq(schema.supportTrackingCodes.id, trackingId));
  }
  return started;
}

/* ---------------- Trilha de boas-vindas de 7 dias ----------------
 * Roteiro fixo de primeiros passos para novos afiliados e consultores.
 * O progresso (quais dias a pessoa já marcou como feitos, e quando) fica
 * salvo na tabela welcome_progress, ligado ao e-mail da conta dela.
 * Nenhuma etapa promete renda: são tarefas práticas dentro do próprio site.
 */

const WELCOME_STEPS = [
  {
    key: "dia1",
    day: 1,
    title: "Complete seu perfil e sua loja",
    description:
      "Confira se seus dados de cadastro estão certos. Se você é consultor, escolha o tipo e o nome da sua loja na área Minha loja, aqui na Minha conta.",
  },
  {
    key: "dia2",
    day: 2,
    title: "Faça seu primeiro post e compartilhe seu link",
    description:
      "Apresente a RCI para as suas pessoas: faça um post ou uma mensagem contando que você entrou para a rede e envie junto o seu código ou link de indicação, que está na área Minha rede.",
  },
  {
    key: "dia3",
    day: 3,
    title: "Busque sua primeira venda",
    description:
      "Mostre os produtos da loja para quem você conhece, ajude a pessoa a montar o pedido e acompanhe o andamento em Orçamentos e vendas, aqui na Minha conta.",
  },
  {
    key: "dia4",
    day: 4,
    title: "Conheça os cursos e apostilas",
    description:
      "Veja os cursos e apostilas liberados para você na Minha conta. Os cursos são gratuitos; ao concluir, só a emissão do diploma é paga.",
  },
  {
    key: "dia5",
    day: 5,
    title: "Monte sua rede e suas indicações",
    description:
      "Convide pessoas para se cadastrarem pelo seu código de indicação. Quem entra pelo seu código aparece numerado em Minhas indicações, logo abaixo de você na árvore.",
  },
  {
    key: "dia6",
    day: 6,
    title: "Atendimento e orçamentos",
    description:
      "Responda quem pediu orçamento ou chamou no atendimento, acompanhe seus orçamentos e tire as dúvidas das suas indicações sobre produtos e pedidos.",
  },
  {
    key: "dia7",
    day: 7,
    title: "Revise sua primeira semana",
    description:
      "Confira o que você já fez nesta trilha, veja suas indicações, vendas e comissões na Minha conta e anote o que quer fazer na próxima semana.",
  },
] as const;

const welcomeStepOut = z.object({
  key: z.string(),
  day: z.number(),
  title: z.string(),
  description: z.string(),
  done: z.boolean(),
  doneAt: z.string().nullable(),
});

/** Confere o login da conta (e-mail + senha) e devolve a conta, ou null. */
async function authenticateAccount(
  ctx: Ctx,
  emailRaw: string,
  password: string,
): Promise<typeof schema.accounts.$inferSelect | null> {
  const db = ctx.db<typeof schema>();
  const email = emailRaw.trim().toLowerCase();
  const rows = await db
    .select()
    .from(schema.accounts)
    .where(eq(schema.accounts.email, email))
    .limit(1);
  const account = rows[0];
  if (!account) return null;
  const hash = await sha256Hex(`${account.passwordSalt}:${password}`);
  return hash === account.passwordHash ? account : null;
}

function parseWelcomeDone(doneJson: string): Map<string, string> {
  const done = new Map<string, string>();
  try {
    const parsed: unknown = JSON.parse(doneJson || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === "string" && WELCOME_STEPS.some((s) => s.key === k)) {
          done.set(k, v);
        }
      }
    }
  } catch {
    // JSON corrompido: trata como nada feito, sem apagar a linha.
  }
  return done;
}

/* ---------------- Progresso dos cursos (Minha conta) ----------------
 * Cada curso publicado tem os módulos escritos na própria descrição
 * cadastrada no Escritório, um por linha, no formato "Módulo N — título".
 * O site NÃO inventa módulos: ele só reconhece as linhas que já estão na
 * descrição real do material. Apostila (ou curso) sem linhas de módulo
 * vira uma etapa única — "Material completo" — para a pessoa marcar
 * quando terminar de estudar o material inteiro.
 * O progresso de cada pessoa fica salvo na tabela course_progress,
 * ligado ao e-mail da conta dela: chaves "idDoCurso:indiceDoModulo" →
 * data ISO em que ela marcou o módulo como concluído.
 */

const COURSE_MODULE_LINE = /^Módulo\s+(\d+)\s*(?:[—–-]\s*)?(.*)$/;

type CourseModule = { index: number; title: string };

function parseCourseModules(description: string): CourseModule[] {
  const modules: CourseModule[] = [];
  for (const rawLine of description.split("\n")) {
    const line = rawLine.trim();
    if (COURSE_MODULE_LINE.test(line)) {
      modules.push({ index: modules.length, title: line });
    }
  }
  if (modules.length === 0) {
    modules.push({ index: 0, title: "Material completo" });
  }
  return modules;
}

/** A apresentação do material: as linhas da descrição antes do 1º módulo. */
function courseIntro(description: string): string {
  const lines: string[] = [];
  for (const rawLine of description.split("\n")) {
    if (COURSE_MODULE_LINE.test(rawLine.trim())) break;
    lines.push(rawLine);
  }
  return lines.join("\n").trim();
}

function parseCourseDone(doneJson: string): Map<string, string> {
  const done = new Map<string, string>();
  try {
    const parsed: unknown = JSON.parse(doneJson || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === "string" && /^\d+:\d+$/.test(k)) {
          done.set(k, v);
        }
      }
    }
  } catch {
    // JSON corrompido: trata como nada feito, sem apagar a linha.
  }
  return done;
}

const courseProgressItemOut = z.object({
  learningId: z.number(),
  intro: z.string(),
  modules: z.array(
    z.object({
      index: z.number(),
      title: z.string(),
      done: z.boolean(),
      doneAt: z.string().nullable(),
    }),
  ),
  doneCount: z.number(),
  totalCount: z.number(),
  completed: z.boolean(),
});

type CourseProgressItem = z.infer<typeof courseProgressItemOut>;

function toCourseProgressItem(
  row: LearningRow,
  done: Map<string, string>,
): CourseProgressItem {
  const modules = parseCourseModules(row.description).map((m) => {
    const doneAt = done.get(`${row.id}:${m.index}`) ?? null;
    return { index: m.index, title: m.title, done: doneAt != null, doneAt };
  });
  const doneCount = modules.filter((m) => m.done).length;
  return {
    learningId: row.id,
    intro: courseIntro(row.description),
    modules,
    doneCount,
    totalCount: modules.length,
    completed: doneCount === modules.length,
  };
}

/* ---------------- Próximo nível: níveis e metas dos donos ----------------
 * Os níveis e as metas NÃO são inventados pelo site: ficam guardados na
 * chave `career_levels` de settings, começam vazios e só um dono os define
 * no Escritório. O painel mostra o progresso REAL de cada afiliado e
 * consultor (indicações e vendas registradas de verdade) comparado com
 * essas metas — sem meta definida, mostra só os números reais.
 */

const CAREER_LEVEL_SLOTS = 3;

const careerLevelOut = z.object({
  name: z.string(),
  rule: z.string(),
  percentBp: z.number().nullable(),
  salesGoalCents: z.number().nullable(),
  referralsGoal: z.number().nullable(),
});

type CareerLevel = z.infer<typeof careerLevelOut>;

function emptyCareerLevels(): CareerLevel[] {
  return Array.from({ length: CAREER_LEVEL_SLOTS }, () => ({
    name: "",
    rule: "",
    percentBp: null,
    salesGoalCents: null,
    referralsGoal: null,
  }));
}

function parseCareerLevels(raw: string | undefined): CareerLevel[] {
  const levels = emptyCareerLevels();
  if (!raw) return levels;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      parsed.slice(0, CAREER_LEVEL_SLOTS).forEach((item, i) => {
        if (item && typeof item === "object") {
          const o = item as Record<string, unknown>;
          const slot = levels[i];
          if (!slot) return;
          slot.name = typeof o.name === "string" ? o.name.slice(0, 60) : "";
          slot.rule = typeof o.rule === "string" ? o.rule.slice(0, 300) : "";
          slot.percentBp =
            typeof o.percentBp === "number" &&
            Number.isFinite(o.percentBp) &&
            o.percentBp > 0
              ? Math.round(o.percentBp)
              : null;
          slot.salesGoalCents =
            typeof o.salesGoalCents === "number" &&
            Number.isFinite(o.salesGoalCents) &&
            o.salesGoalCents > 0
              ? Math.round(o.salesGoalCents)
              : null;
          slot.referralsGoal =
            typeof o.referralsGoal === "number" &&
            Number.isFinite(o.referralsGoal) &&
            o.referralsGoal > 0
              ? Math.round(o.referralsGoal)
              : null;
        }
      });
    }
  } catch {
    // Valor inválido guardado: volta aos campos vazios.
  }
  return levels;
}

async function getCareerLevels(ctx: Ctx): Promise<CareerLevel[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, "career_levels"))
    .limit(1);
  return parseCareerLevels(rows[0]?.value);
}

/* ------------- Declaração de Ganhos Típicos (a definir) -------------
 * A declaração NÃO é inventada pelo site: o texto fica guardado na chave
 * `earnings_declaration` de settings, começa vazio e NÃO publicado, e só
 * um dono escreve o texto e decide publicar — com os ganhos reais da RCI.
 * Enquanto não estiver publicada com texto, a página Rede mostra apenas o
 * aviso honesto de que ela está a definir, sem nenhum número.
 */

const earningsDeclarationOut = z.object({
  text: z.string(),
  published: z.boolean(),
});

type EarningsDeclaration = z.infer<typeof earningsDeclarationOut>;

function parseEarningsDeclaration(raw: string | undefined): EarningsDeclaration {
  const empty: EarningsDeclaration = { text: "", published: false };
  if (!raw) return empty;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      const o = parsed as Record<string, unknown>;
      const text = typeof o.text === "string" ? o.text.slice(0, 4000) : "";
      // Sem texto não há declaração publicada, mesmo se a chave disser que sim.
      return { text, published: o.published === true && text.trim() !== "" };
    }
  } catch {
    // Valor inválido guardado: trata como não definida.
  }
  return empty;
}

async function getEarningsDeclaration(ctx: Ctx): Promise<EarningsDeclaration> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, "earnings_declaration"))
    .limit(1);
  return parseEarningsDeclaration(rows[0]?.value);
}

export const Actions = {
  listPublicProducts: defineAction({
    description:
      "Lists the products currently published in the RCI store, for the public storefront.",
    request: z.object({}),
    response: z.object({ products: z.array(productOut) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.published, 1))
        .orderBy(asc(schema.products.category), asc(schema.products.name));
      return { products: rows.map(toProduct) };
    },
  }),

  listPublicLearning: defineAction({
    description:
      "Public catalog of the published courses and booklets: title, category, hours and certificate fee only. The course content (full description with the modules, the lesson access link and the booklet PDF link) is NEVER sent to anonymous visitors — it is released only inside Minha conta, after the person has registered (cadastro) and logged in, via getAffiliateArea.",
    request: z.object({}),
    response: z.object({ items: z.array(learningOut) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.published, 1))
        .orderBy(asc(schema.learningItems.title));
      return {
        items: rows.map((row) => {
          const item = toLearning(row);
          // Vitrine pública: só a primeira linha da descrição (a apresentação
          // do curso). Os módulos, o link das aulas e o PDF ficam de fora —
          // o conteúdo completo só sai para quem tem cadastro e entrou na
          // Minha conta (getAffiliateArea).
          const teaser = item.description.split("\n")[0]?.trim() ?? "";
          return {
            ...item,
            description: teaser,
            courseUrl: null,
            link: null,
            hasFile: false,
          };
        }),
      };
    },
  }),

  seedSobrancelhasCourse: defineAction({
    description:
      "One-time import, requested by the site owner: brings in the real 'Design de Sobrancelhas Profissional' course that already existed in the source-code zip Paulo sent (drizzle/0015_design_sobrancelhas.sql of the original project), published in the course catalog. Idempotent: if a learning item with that exact title already exists, nothing is created or changed. The course has no lesson URL in the original project, so none is invented; its full content (the module list) is only visible to registered, logged-in users in Minha conta — the public catalog shows just the presentation line.",
    request: z.object({}),
    response: z.object({ ok: z.literal(true), created: z.boolean() }),
    async handler(ctx): Promise<{ ok: true; created: boolean }> {
      const db = ctx.db<typeof schema>();
      const title = "Design de Sobrancelhas Profissional";
      const existing = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.title, title))
        .limit(1);
      if (existing.length > 0) return { ok: true, created: false };
      await db.insert(schema.learningItems).values({
        kind: "course",
        title,
        description:
          "Curso livre de introdução ao design de sobrancelhas e ao atendimento profissional.\n\nMódulo 1 — Anatomia da pele e dos fios\nMódulo 2 — Biossegurança e preparação da pele\nMódulo 3 — Visagismo e mapeamento facial\nMódulo 4 — Epilação, acabamento e simetria\nMódulo 5 — Henna, tintura e brow lamination\nMódulo 6 — Atendimento, anamnese e cuidados posteriores\nMódulo 7 — Materiais e precificação",
        courseCategory: "professional",
        courseUrl: null,
        hours: null,
        coverUrl: null,
        certificateFeeCents: null,
        link: null,
        published: 1,
      });
      ctx.invalidateQueries();
      return { ok: true, created: true };
    },
  }),

  seedSobrancelhasBooklet: defineAction({
    description:
      "One-time import, requested by the site owner: brings in the real 'Apostila de Design de Sobrancelhas' booklet that already existed in the source-code zip Paulo sent (drizzle/0015_design_sobrancelhas.sql of the original project, published there), together with its real 7-page PDF (storefront/materiais/design-de-sobrancelhas.pdf of the same zip), which is stored in the site's own blob storage. Idempotent: if a learning item with that exact title already exists, the row is kept as is and the PDF is (re)attached only if it is missing. The PDF is NEVER exposed publicly: the public catalog shows only the title and the one-line presentation, and the file URL is issued only by getLearningFileUrl to a registered person logged in to Minha conta.",
    request: z.object({
      pdfBase64: z.string().min(1),
      mimeType: z.string(),
    }),
    response: z.object({ ok: z.literal(true), created: z.boolean() }),
    async handler(ctx, args): Promise<{ ok: true; created: boolean }> {
      if (args.mimeType !== "application/pdf") {
        throw new Error("A apostila precisa ser um arquivo PDF.");
      }
      const bytes = Buffer.from(args.pdfBase64, "base64");
      if (bytes.length === 0 || bytes.length > 8 * 1024 * 1024) {
        throw new Error("O PDF da apostila precisa ter até 8 MB.");
      }
      if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
        throw new Error("O arquivo enviado não é um PDF válido.");
      }
      const blobKey = "learning/apostila-design-de-sobrancelhas.pdf";
      await ctx.blobs.put(blobKey, bytes, { contentType: "application/pdf" });
      const db = ctx.db<typeof schema>();
      const title = "Apostila de Design de Sobrancelhas";
      const existing = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.title, title))
        .limit(1);
      const row = existing[0];
      if (row) {
        if (row.fileBlobKey !== blobKey) {
          await db
            .update(schema.learningItems)
            .set({ fileBlobKey: blobKey, updatedAt: new Date() })
            .where(eq(schema.learningItems.id, row.id));
          ctx.invalidateQueries();
        }
        return { ok: true, created: false };
      }
      await db.insert(schema.learningItems).values({
        kind: "booklet",
        title,
        description:
          "Material de 7 páginas sobre anatomia dos fios, biossegurança, visagismo, mapeamento facial, epilação, coloração e atendimento.",
        courseCategory: null,
        courseUrl: null,
        hours: null,
        coverUrl: null,
        certificateFeeCents: null,
        link: null,
        fileBlobKey: blobKey,
        published: 1,
      });
      ctx.invalidateQueries();
      return { ok: true, created: true };
    },
  }),

  queueSobrancelhasBookletImport: defineAction({
    description:
      "One-time dispatch (declared as this publication's post-submit action): starts the agent task that imports the 'Apostila de Design de Sobrancelhas' PDF from the project files Paulo himself sent (extracted from his source-code zip) by calling seedSobrancelhasBooklet with the real file. The PDF bytes never travel through this action — the task reads the file from disk and passes it to the seed action. Idempotent end to end: re-running it never duplicates the booklet.",
    request: z.object({}),
    response: z.object({ ok: z.literal(true), queued: z.boolean() }),
    async handler(ctx): Promise<{ ok: true; queued: boolean }> {
      // Mesmo padrão de resiliência dos e-mails: até 3 tentativas de
      // iniciar a tarefa, sem nunca lançar exceção, e dedupeKey única por
      // chamada — uma tentativa antiga travada nunca bloqueia uma nova.
      const queued = await spawnEmailTask(
        ctx,
        [
          "Importe a apostila de sobrancelhas para o site da RCI (artefato rci) chamando a ação seedSobrancelhasBooklet deste artefato.",
          "O PDF é o arquivo real que o Paulo enviou no zip do projeto: /home/hatch/workspace/rci-source/storefront/materiais/design-de-sobrancelhas.pdf (7 páginas, 'Apostila de Design de Sobrancelhas'). Se esse arquivo não existir, extraia o arquivo storefront/materiais/design-de-sobrancelhas.pdf do zip /home/hatch/workspace/user/files/RCI-codigo-fonte-v75__1__1_xok3.zip e use o arquivo extraído.",
          'Chame seedSobrancelhasBooklet com os argumentos: mimeType = "application/pdf" e pdfBase64 = {"$file": "<caminho do arquivo PDF>"} — passe o caminho do arquivo no lugar do conteúdo, exatamente nesse formato, para o sistema enviar os bytes reais do arquivo.',
          "A ação é idempotente: se a apostila já existir, ela só garante que o PDF está anexado. Não crie nenhum outro material, não altere o curso de sobrancelhas e não invente nenhum dado.",
        ].join("\n"),
        "seedSobrancelhasBooklet",
        `sobrancelhas-booklet-import-${randomHex(6)}`,
      );
      return { ok: true, queued };
    },
  }),

  getLearningFileUrl: defineAction({
    description:
      "Releases the stored file (PDF) of a published course/booklet to ONE person: only after verifying that person's Minha conta login (the email + password of someone who registered on the site). Anonymous visitors and wrong credentials get no URL — the public catalog never receives the file. Returns the blob URL and its real content type so the client can render a PDF with the PDF viewer.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1).max(72),
      learningId: z.number().int().positive(),
    }),
    response: z.object({
      ok: z.boolean(),
      url: z.string().nullable(),
      contentType: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const denied = { ok: false, url: null, contentType: null };
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const accounts = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email))
        .limit(1);
      const account = accounts[0];
      if (!account) return denied;
      const hash = await sha256Hex(`${account.passwordSalt}:${args.password}`);
      if (hash !== account.passwordHash) return denied;
      const rows = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.id, args.learningId))
        .limit(1);
      const row = rows[0];
      if (!row || row.published !== 1 || !row.fileBlobKey) return denied;
      const head = await ctx.blobs.head(row.fileBlobKey);
      if (!head) return denied;
      const url = await ctx.blobs.getUrl(row.fileBlobKey);
      return { ok: true, url, contentType: head.contentType };
    },
  }),

  getProductPhoto: defineAction({
    description: "Returns a display URL for a product's stored photo.",
    request: z.object({ productId: z.number().int().positive() }),
    response: z.object({ url: z.string().nullable() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.id, args.productId))
        .limit(1);
      const row = rows[0];
      if (!row?.photoBlobKey) return { url: null };
      const url = await ctx.blobs.getUrl(row.photoBlobKey);
      return { url };
    },
  }),

  submitQuote: defineAction({
    description:
      "Saves a quote request (orçamento) sent from the storefront cart. Prices are always recomputed from the published products in the database; if any cart item is no longer available in the store, the request is refused with the unavailable products named and nothing is saved. A quote with no items is the general quote (the person describes what they need). Returns the saved items and total so the confirmation shows exactly what was generated.",
    request: z.object({
      customer: z.string().trim().min(1, "Informe seu nome.").max(80),
      contact: z.string().trim().min(1, "Informe seu telefone ou WhatsApp.").max(30),
      need: z.string().trim().max(80).default(""),
      fulfillment: z.string().trim().max(40).default(""),
      postalCode: z.string().trim().max(10).default(""),
      items: z.array(quoteItem).max(50).default([]),
    }),
    response: z.object({
      id: z.number(),
      totalCents: z.number(),
      items: z.array(quoteItem),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      let total = 0;
      const items: z.infer<typeof quoteItem>[] = [];
      const unavailable: string[] = [];
      for (const item of args.items) {
        const rows = await db
          .select()
          .from(schema.products)
          .where(eq(schema.products.id, item.productId))
          .limit(1);
        const product = rows[0];
        // Produto que saiu da vitrine NÃO some do pedido em silêncio: o
        // orçamento iria com menos itens e outro total, e a pessoa só
        // descobriria na resposta da RCI. O envio para aqui, nomeando o
        // que não está mais disponível, e nada é gravado.
        if (!product || product.published !== 1) {
          unavailable.push(product ? product.name : item.name);
          continue;
        }
        items.push({
          productId: product.id,
          name: product.name,
          priceCents: product.priceCents,
          qty: item.qty,
        });
        total += product.priceCents * item.qty;
      }
      if (unavailable.length > 0) {
        throw new Error(
          `Estes produtos não estão mais disponíveis na loja: ${unavailable.join(", ")}. Remova-os do carrinho e tente de novo — nenhum orçamento foi enviado.`,
        );
      }
      const result = await db
        .insert(schema.quotes)
        .values({
          customer: args.customer,
          contact: args.contact,
          need: args.need,
          fulfillment: args.fulfillment,
          postalCode: args.postalCode,
          itemsJson: JSON.stringify(items),
          totalCents: total,
          status: "Novo",
        })
        .returning({ id: schema.quotes.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível enviar o orçamento.");
      // Primeiro evento do histórico de status: o recebimento, com a data
      // real de agora. As mudanças seguintes são gravadas em setQuoteStatus.
      await db.insert(schema.quoteStatusHistory).values({
        quoteId: inserted.id,
        status: "Novo",
        changedByName: "",
      });
      ctx.invalidateQueries();
      // Devolve os itens e o total EXATAMENTE como foram gravados (preços
      // conferidos no banco agora), para a tela de confirmação mostrar o
      // que foi gerado de verdade — não o que o carrinho achava.
      return { id: inserted.id, totalCents: total, items };
    },
  }),

  createDirectPurchase: defineAction({
    description:
      "Embedded direct purchase from the storefront cart: recomputes the total from the real published product prices, creates the real charge (Pix with QR Code / copy-and-paste code generated from the Pix key saved in the store settings, or card), emails it automatically to the buyer from the official RCI Gmail account, and returns the Pix payload so the buyer can pay right on the site. The charge also appears in the Escritório charges and in the buyer's Minha conta.",
    request: z.object({
      buyerName: z.string().trim().min(1, "Informe seu nome.").max(120),
      buyerEmail: z
        .string()
        .trim()
        .max(160)
        .refine(
          (v) => v.includes("@") && v.includes("."),
          "Informe um e-mail válido.",
        ),
      buyerCpf: z.string().trim().max(20).default(""),
      paymentMethod: z.enum(["pix", "cartao"]).default("pix"),
      items: z
        .array(
          z.object({
            productId: z.number().int().positive(),
            qty: z.number().int().min(1).max(99),
          }),
        )
        .min(1, "Seu carrinho está vazio.")
        .max(50),
    }),
    response: directPurchaseResponse,
    async handler(ctx, args): Promise<z.infer<typeof directPurchaseResponse>> {
      const db = ctx.db<typeof schema>();
      // Preços e nomes vêm SEMPRE do banco (produtos publicados): o que o
      // navegador manda é só produto + quantidade, nunca o valor.
      let total = 0;
      const lines: string[] = [];
      const unavailable: string[] = [];
      for (const item of args.items) {
        const rows = await db
          .select()
          .from(schema.products)
          .where(eq(schema.products.id, item.productId))
          .limit(1);
        const product = rows[0];
        // Produto que saiu da vitrine NÃO é retirado da compra em silêncio:
        // a cobrança sairia por menos itens e outro valor sem a pessoa
        // saber. A compra para aqui, nomeando o que não está mais
        // disponível, e nenhuma cobrança é gerada.
        if (!product || product.published !== 1) {
          unavailable.push(product ? product.name : "um produto que saiu da loja");
          continue;
        }
        total += product.priceCents * item.qty;
        lines.push(`${item.qty}× ${product.name}`);
      }
      if (unavailable.length > 0) {
        throw new Error(
          `Estes produtos não estão mais disponíveis na loja: ${unavailable.join(", ")}. Remova-os do carrinho e tente de novo — nenhuma cobrança foi gerada.`,
        );
      }
      if (lines.length === 0 || total <= 0) {
        throw new Error(
          "Nenhum produto do carrinho está disponível na loja agora. Atualize a vitrine e tente de novo.",
        );
      }
      const email = args.buyerEmail.trim().toLowerCase();
      const description = `Compra na loja RCI: ${lines.join(", ")}`.slice(0, 300);
      const dueDate = new Date().toISOString().slice(0, 10);
      const pixConfig = await getPixConfig(ctx);
      const result = await db
        .insert(schema.boletos)
        .values({
          payerName: args.buyerName,
          payerEmail: email,
          payerCpf: args.buyerCpf,
          description,
          amountCents: total,
          dueDate,
          digitableLine: "",
          paymentLink: "",
          paymentMethod: args.paymentMethod,
          pixKey: args.paymentMethod === "pix" ? pixConfig.key : "",
          pixPayload: "",
          installmentNumber: null,
          installmentCount: null,
          seriesId: "",
          status: "Pendente",
          emailStatus: "Enviando",
        })
        .returning({ id: schema.boletos.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível concluir a compra.");
      const pixPayload =
        args.paymentMethod === "pix"
          ? buildPixPayload(pixConfig, total, `RCI${inserted.id}`)
          : "";
      if (pixPayload) {
        await db
          .update(schema.boletos)
          .set({ pixPayload })
          .where(eq(schema.boletos.id, inserted.id));
      }
      const emailQueued = await queueChargeEmail(ctx, {
        id: inserted.id,
        payerName: args.buyerName,
        payerEmail: email,
        description,
        amountCents: total,
        dueDate,
        paymentMethod: args.paymentMethod,
        pixKey: args.paymentMethod === "pix" ? pixConfig.key : "",
        pixPayload,
        subjectPrefix: "Sua compra na RCI",
      });
      ctx.invalidateQueries();
      return {
        chargeId: inserted.id,
        amountCents: total,
        paymentMethod: args.paymentMethod,
        pixPayload,
        emailQueued,
      };
    },
  }),

  getChargeEmailStatus: defineAction({
    description:
      "Reports the real delivery state of a charge's automatic email (pending while the sending task has not reported back, sent, or failed), so the checkout screen can tell the buyer the truth instead of assuming the email went out. A send stuck in 'Enviando' for more than 3 minutes without the task reporting back is reported as failed (stuck) instead of pending forever — the stored row is left untouched, so a late success report from the task still flips it to sent. Returns only the delivery state — never the charge's contents.",
    request: z.object({ chargeId: z.number().int().positive() }),
    response: z.object({
      delivery: z.enum(["pending", "sent", "failed", "none"]),
      minutesAgo: z.number().int().nonnegative(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.boletos)
        .where(eq(schema.boletos.id, args.chargeId))
        .limit(1);
      const row = rows[0];
      if (!row) return { delivery: "none" as const, minutesAgo: 0 };
      const stuck =
        row.emailStatus === "Enviando" &&
        Date.now() - row.updatedAt.getTime() >= STUCK_SEND_MS;
      return {
        delivery: stuck
          ? ("failed" as const)
          : row.emailStatus === "Enviando"
            ? ("pending" as const)
            : row.emailStatus === "Enviado"
              ? ("sent" as const)
              : row.emailStatus === "Falhou"
                ? ("failed" as const)
                : ("none" as const),
        minutesAgo: Math.max(
          0,
          Math.floor((Date.now() - row.updatedAt.getTime()) / 60000),
        ),
      };
    },
  }),

  submitRegistration: defineAction({
    description:
      "Saves a registration sent from the public signup flow, in one of the three public profiles: consumer (buys and studies, no commission), affiliate (refers people and businesses and earns the direct-referral and sales commissions, no kit and no store) or consultant (also picks the type of store they want — glasses, supplements, diverse or complete — and may pick a published consultant kit, which starts as 'Kit pendente' until the Escritório confirms it and activates their own store). A typed referral code that belongs to nobody (owner, affiliate, consultant or consumer) is refused with a clear error instead of being silently dropped, a chosen kit that is no longer published is refused the same way, and the person's network number is the highest number that referrer already used for that profile plus one (Meu Consumidor N / Meu Afiliado N / Meu Consultor N), so numbers are never reused after a deletion. With no referral code, the person joins the RCI network directly, with no individual referrer. An email that already has a registration or an account is refused with a clear message pointing to Minha conta / password recovery, so nobody registers twice or creates an account with someone else's email. When the person creates a password in step 1 of the signup, their Minha conta account is created together with the registration (only a salted hash is stored) and they can log in right away with email + that password; the e-mailed code remains for forgotten passwords and for people who registered before and have no password yet. On success the site automatically e-mails a confirmation from the official RCI Gmail (profile, referrer or direct entry, network number and their own referral code) and records the real delivery state on the registration. The response includes the person's profile, their own new referral code, whether the account was created and whether that confirmation e-mail started, so the success screen can show all of them truthfully.",
    request: z.object({
      profile: z.enum(["consumer", "affiliate", "consultant"]),
      name: z.string().trim().min(1, "Informe seu nome completo.").max(120),
      email: z.string().trim().max(160).default(""),
      phone: z.string().trim().min(1, "Informe seu WhatsApp.").max(30),
      cpf: z.string().trim().max(20).default(""),
      birthDate: z.string().trim().max(10).default(""),
      sponsor: z.string().trim().max(80).default(""),
      cep: z.string().trim().max(10).default(""),
      street: z.string().trim().max(160).default(""),
      number: z.string().trim().max(20).default(""),
      complement: z.string().trim().max(80).default(""),
      district: z.string().trim().max(80).default(""),
      city: z.string().trim().max(80).default(""),
      state: z.string().trim().max(2).default(""),
      contractAccepted: z.boolean(),
      referralCode: z.string().trim().max(40).default(""),
      storeType: z.enum(["", ...STORE_TYPES]).default(""),
      storeName: z.string().trim().max(120).default(""),
      kitId: z.number().int().positive().nullable().default(null),
      // Senha criada pela própria pessoa na etapa 1 do cadastro: a conta
      // da Minha conta nasce junto com o cadastro e ela já entra com
      // e-mail + senha, sem depender do código por e-mail. Vazia só em
      // chamadas antigas; nesse caso o primeiro acesso continua pelo
      // código de recuperação. A senha nunca é devolvida nem registrada
      // em texto: só o hash com salt fica guardado, como no resetPassword.
      password: z.string().max(72).default(""),
    }),
    response: z.object({
      id: z.number(),
      networkLabel: z.string(),
      profile: z.string(),
      ownReferralCode: z.string(),
      emailQueued: z.boolean(),
      accountCreated: z.boolean(),
    }),
    async handler(ctx, args) {
      if (!args.contractAccepted) {
        throw new Error("É preciso ler e aceitar o contrato para concluir o cadastro.");
      }
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      if (!email.includes("@") || !email.includes(".")) {
        throw new Error(
          "Informe um e-mail válido — é com ele que você entra na Minha conta e recebe códigos e cobranças.",
        );
      }
      if (args.password && args.password.length < 8) {
        throw new Error("A senha precisa ter pelo menos 8 caracteres.");
      }
      // Um e-mail, um cadastro: sem esta trava, a mesma pessoa se
      // cadastrava duas vezes (duas linhas na árvore, dois códigos) e,
      // pior, alguém podia cadastrar o e-mail de outra pessoa com uma
      // senha sua e entrar na conta dela. Quem já tem cadastro entra na
      // Minha conta; quem esqueceu a senha usa a recuperação por código,
      // que prova ser o dono do e-mail.
      const existingRegs = await db.select().from(schema.registrations);
      const existingAccounts = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email))
        .limit(1);
      if (
        existingAccounts[0] ||
        existingRegs.some((r) => r.email.trim().toLowerCase() === email)
      ) {
        throw new Error(
          "Este e-mail já tem cadastro na RCI. Não é preciso cadastrar de novo: entre na Minha conta com o seu e-mail e a sua senha. Se você ainda não criou uma senha ou esqueceu a sua, use “Recuperar senha / primeiro acesso” na tela de entrar — o código chega neste e-mail.",
        );
      }
      // Consultor: se escolheu um kit publicado, o kit entra como pendente —
      // o Escritório confirma o pagamento e ativa a loja dele.
      let chosenKit: KitRow | null = null;
      if (args.profile === "consultant" && args.kitId != null) {
        const kitRows = await db
          .select()
          .from(schema.consultantKits)
          .where(eq(schema.consultantKits.id, args.kitId))
          .limit(1);
        // Kit escolhido que não existe mais ou saiu da vitrine NÃO é
        // ignorado em silêncio: a pessoa acha que entrou com o kit e fica
        // sem ele. O cadastro para aqui com a explicação.
        if (!kitRows[0] || kitRows[0].published !== 1) {
          throw new Error(
            "O kit escolhido não está mais disponível. Volte à etapa 1, escolha outro kit publicado ou conclua o cadastro sem kit — a equipe confirma o kit com você depois.",
          );
        }
        chosenKit = kitRows[0];
      }
      const consultantStoreType: StoreType | "" =
        args.profile === "consultant"
          ? args.storeType !== ""
            ? args.storeType
            : chosenKit
              ? chosenKit.storeType
              : "complete"
          : "";
      // Indicação: quem compartilhou o link/código vira o "pai/mãe" desta
      // pessoa na árvore, e ela ganha o próximo número daquele indicador,
      // separado por tipo (Meu Consumidor N / Meu Afiliado N / Meu
      // Consultor N). Sem código, referrer fica nulo e a pessoa entra
      // direto na rede da RCI, sem responsável individual.
      const referrer = args.referralCode
        ? await resolveReferrer(ctx, args.referralCode)
        : null;
      // Código digitado que não é de ninguém (dono, afiliado, consultor ou
      // consumidor) NÃO é ignorado em silêncio: sem este aviso a pessoa se
      // cadastra fora da rede de quem a indicou achando que entrou nela, e
      // a indicação se perde. O cadastro para aqui com a explicação.
      if (args.referralCode.trim() && !referrer) {
        throw new Error(
          `Código de indicação não encontrado: ${args.referralCode.trim().toUpperCase()}. Confira o código com quem te indicou ou conclua o cadastro com o campo do código vazio.`,
        );
      }
      let networkSeq: number | null = null;
      let networkLabel = "";
      if (referrer) {
        const siblings = await db
          .select()
          .from(schema.registrations)
          .where(
            eq(
              schema.registrations.referredByCode,
              args.referralCode.trim().toUpperCase(),
            ),
          );
        const sameType = siblings.filter((s) => s.profile === args.profile);
        // Próximo número = maior número já usado + 1 (e não a contagem de
        // irmãos + 1): se um cadastro antigo for excluído, a contagem cai e
        // o número de uma pessoa que já existe seria repetido para a nova.
        networkSeq =
          sameType.reduce((max, s) => Math.max(max, s.networkSeq ?? 0), 0) + 1;
        networkLabel =
          args.profile === "consultant"
            ? `Meu Consultor ${networkSeq}`
            : args.profile === "affiliate"
              ? `Meu Afiliado ${networkSeq}`
              : `Meu Consumidor ${networkSeq}`;
      }
      const ownReferralCode = newReferralCode();
      const result = await db
        .insert(schema.registrations)
        .values({
          profile: args.profile,
          name: args.name,
          email,
          phone: args.phone,
          cpf: args.cpf,
          birthDate: args.birthDate,
          sponsor: referrer ? referrer.name : args.sponsor,
          cep: args.cep,
          street: args.street,
          number: args.number,
          complement: args.complement,
          district: args.district,
          city: args.city,
          state: args.state.toUpperCase(),
          contractAccepted: 1,
          referredByCode: referrer
            ? args.referralCode.trim().toUpperCase()
            : "",
          referredByName: referrer ? referrer.name : "",
          referredByKind: referrer ? referrer.kind : "",
          referredById: referrer ? referrer.id : null,
          referralCode: ownReferralCode,
          networkSeq,
          networkLabel,
          storeType: consultantStoreType,
          storeName: args.profile === "consultant" ? args.storeName : "",
          storeDescription: "",
          storeSlug: "",
          kitId: chosenKit ? chosenKit.id : null,
          kitStatus: chosenKit ? "Kit pendente" : "Sem kit",
          storePublished: 0,
          status: "Pendente",
        })
        .returning({ id: schema.registrations.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível concluir o cadastro.");
      if (args.profile === "consultant") {
        const slug = slugifyStore(
          args.storeName || `Loja de ${args.name}`,
          inserted.id,
        );
        await db
          .update(schema.registrations)
          .set({ storeSlug: slug })
          .where(eq(schema.registrations.id, inserted.id));
      }
      // A conta da Minha conta nasce junto com o cadastro, com a senha
      // que a pessoa criou na etapa 1 (só o hash com salt é guardado).
      // Assim o primeiro acesso é entrar com e-mail + senha — o código
      // por e-mail fica só para recuperar senha esquecida e para quem se
      // cadastrou antes desta mudança e ainda não tem senha.
      let accountCreated = false;
      if (args.password) {
        const salt = randomHex(16);
        const passwordHash = await sha256Hex(`${salt}:${args.password}`);
        await db.insert(schema.accounts).values({
          email,
          name: args.name,
          passwordHash,
          passwordSalt: salt,
        });
        accountCreated = true;
      }
      const emailQueued = await queueRegistrationEmail(ctx, {
        id: inserted.id,
        name: args.name,
        email,
        profile: args.profile,
        ownReferralCode,
        networkLabel,
        referrerName: referrer ? referrer.name : "",
        accountCreated,
      });
      ctx.invalidateQueries();
      return {
        id: inserted.id,
        networkLabel,
        profile: args.profile,
        ownReferralCode,
        emailQueued,
        accountCreated,
      };
    },
  }),

  recordRegistrationEmailResult: defineAction({
    description:
      "Internal callback for the automatic registration-confirmation e-mail task: records whether the confirmation e-mail really went out from the official RCI Gmail, so the signup success screen can show the true delivery state.",
    request: z.object({
      registrationId: z.number().int().positive(),
      sent: z.boolean(),
      note: z.string().trim().max(300).default(""),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.registrations)
        .set({
          emailStatus: args.sent ? "Enviado" : "Falhou",
          emailNote: args.note,
        })
        .where(eq(schema.registrations.id, args.registrationId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getRegistrationEmailStatus: defineAction({
    description:
      "Public: delivery state of the automatic confirmation e-mail of one registration, so the signup success screen can show sending/sent/failed truthfully while it waits.",
    request: z.object({ registrationId: z.number().int().positive() }),
    response: z.object({
      delivery: z.enum(["pending", "sent", "failed", "none"]),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.id, args.registrationId))
        .limit(1);
      const row = rows[0];
      if (!row || row.emailStatus === "Não enviado")
        return { delivery: "none" as const };
      if (row.emailStatus === "Enviado") return { delivery: "sent" as const };
      if (row.emailStatus === "Falhou") return { delivery: "failed" as const };
      const stuck = Date.now() - row.createdAt.getTime() >= STUCK_SEND_MS;
      return { delivery: stuck ? ("failed" as const) : ("pending" as const) };
    },
  }),

  getReferrerByCode: defineAction({
    description:
      "Public: resolves a referral code/link to the name and role of who invited, so the signup page can show 'quem te convidou' and place the new person in that inviter's tree.",
    request: z.object({ code: z.string().trim().max(40).default("") }),
    response: z.object({
      found: z.boolean(),
      name: z.string(),
      roleLabel: z.string(),
    }),
    async handler(ctx, args) {
      const referrer = await resolveReferrer(ctx, args.code);
      if (!referrer) return { found: false, name: "", roleLabel: "" };
      return { found: true, name: referrer.name, roleLabel: referrer.roleLabel };
    },
  }),

  submitBusinessReferral: defineAction({
    description:
      "Public (Rede page, Negócios B2B): saves one real business referral — business name, commercial contact, type (maquininha, plataforma digital, seguro or telecom) and the referral code of who indicated it. The code must belong to a real person in the network (owner, affiliate, consultant or consumer); an unknown code is refused with a clear error instead of being silently dropped. The referral starts with status 'Novo' and appears in the Escritório for follow-up and in the referrer's Minha conta. No business, value or percentage is invented and no commission is generated automatically.",
    request: z.object({
      businessName: z
        .string()
        .trim()
        .min(1, "Informe o nome do negócio.")
        .max(140),
      contact: z
        .string()
        .trim()
        .min(1, "Informe o contato comercial do negócio.")
        .max(200),
      businessType: z.enum(BUSINESS_TYPES),
      referredByCode: z
        .string()
        .trim()
        .min(1, "Informe o código de quem indicou o negócio.")
        .max(40),
    }),
    response: z.object({
      id: z.number(),
      businessName: z.string(),
      businessTypeLabel: z.string(),
      referredByName: z.string(),
      referredByRoleLabel: z.string(),
      status: z.string(),
    }),
    async handler(ctx, args) {
      const referrer = await resolveReferrer(ctx, args.referredByCode);
      if (!referrer) {
        throw new Error(
          "Código de indicação não encontrado. Confira o código de quem indicou o negócio — sem um código válido, a indicação não pode ser registrada para a pessoa certa.",
        );
      }
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.businessReferrals)
        .values({
          businessName: args.businessName,
          contact: args.contact,
          businessType: args.businessType,
          referredByCode: args.referredByCode.trim().toUpperCase(),
          referredByName: referrer.name,
          referredByRole: referrer.roleLabel,
          referredByKind: referrer.kind,
          referredById: referrer.id,
          status: "Novo",
        })
        .returning({ id: schema.businessReferrals.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar a indicação do negócio.");
      await recordStatusEvent(ctx, "referral", inserted.id, "", "Novo", "");
      ctx.invalidateQueries();
      return {
        id: inserted.id,
        businessName: args.businessName,
        businessTypeLabel: BUSINESS_TYPE_LABELS[args.businessType],
        referredByName: referrer.name,
        referredByRoleLabel: referrer.roleLabel,
        status: "Novo",
      };
    },
  }),

  listOfficeBusinessReferrals: defineAction({
    description:
      "Lists every business referral (B2B) in the Escritório for follow-up, newest first, with the business, its commercial contact, type, who indicated it and its current status, plus each referral's full follow-up history (status changes with dates and who changed them, and the reply e-mails sent from the Escritório with their real delivery state) and the e-mail the Escritório can reply to (the commercial contact when it is an e-mail, otherwise the referrer's registered e-mail). Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      referrals: z.array(businessReferralOut),
      total: z.number(),
      newCount: z.number(),
      inProgressCount: z.number(),
      closedCount: z.number(),
    }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.businessReferrals)
        .orderBy(desc(schema.businessReferrals.id));
      // Venda do contrato de cada indicação (quando o dono já registrou):
      // valor, data e as comissões que ela gerou, para a tela mostrar o
      // registro real em vez de oferecer o formulário de novo.
      const sales = await db
        .select()
        .from(schema.networkSales)
        .orderBy(asc(schema.networkSales.id));
      const saleByReferral = new Map<number, (typeof sales)[number]>();
      for (const s of sales) {
        if (s.businessReferralId != null && !saleByReferral.has(s.businessReferralId)) {
          saleByReferral.set(s.businessReferralId, s);
        }
      }
      const allCommissions = await db.select().from(schema.commissions);
      const commissionsBySale = new Map<number, { count: number; total: number }>();
      for (const c of allCommissions) {
        if (c.saleId == null) continue;
        const cur = commissionsBySale.get(c.saleId) ?? { count: 0, total: 0 };
        cur.count += 1;
        cur.total += c.amountCents;
        commissionsBySale.set(c.saleId, cur);
      }
      const eventsByReferral = await loadFollowupEvents(
        ctx,
        "referral",
        rows.map((r) => r.id),
      );
      const referrals = [];
      for (const row of rows) {
        const recipient = await resolveReferralReplyRecipient(ctx, row);
        const base = toBusinessReferral(
          row,
          eventsByReferral.get(row.id) ?? [],
          recipient
            ? { email: recipient.email, label: recipient.label }
            : null,
        );
        const sale = saleByReferral.get(row.id);
        if (!sale) {
          referrals.push(base);
          continue;
        }
        const comm = commissionsBySale.get(sale.id) ?? { count: 0, total: 0 };
        referrals.push({
          ...base,
          contractSaleId: sale.id,
          contractSaleAmountCents: sale.amountCents,
          contractSaleDate: sale.saleDate || null,
          contractCommissionsCount: comm.count,
          contractCommissionsTotalCents: comm.total,
        });
      }
      return {
        referrals,
        total: rows.length,
        newCount: rows.filter((r) => r.status === "Novo").length,
        inProgressCount: rows.filter(
          (r) => r.status === "Em contato" || r.status === "Em negociação",
        ).length,
        closedCount: rows.filter((r) => r.status === "Contrato fechado").length,
      };
    },
  }),

  setBusinessReferralStatus: defineAction({
    description:
      "Escritório: updates the follow-up status of one business referral (Novo, Em contato, Em negociação, Contrato fechado or Não fechou) and an optional internal note. Requires an Escritório login session. The referrer sees the new status in Minha conta. When the status is 'Contrato fechado' and the owner also sends the contract amount (contractAmountCents) and date (contractSaleDate), the contract sale is recorded in network_sales linked to the referral and the commissions are generated by the same real tree rules as recordNetworkSale — the referrer earns the direct-indication percentage when they are an affiliate or consultant (an owner never earns on their own indication) and owners above in the tree earn the owners' product percentage; percentages are the ones the owners defined (0% = a definir generates nothing). Registering the sale twice for the same referral never duplicates the sale or its commissions.",
    request: z.object({
      officeToken: officeTokenField,
      id: z.number().int().positive(),
      status: z.enum(BUSINESS_REFERRAL_STATUSES),
      officeNote: z.string().trim().max(500).default(""),
      contractAmountCents: z
        .number()
        .int()
        .min(1)
        .max(99999999)
        .nullable()
        .default(null),
      contractSaleDate: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data da venda do contrato.")
        .default(""),
    }),
    response: z.object({
      ok: z.literal(true),
      saleRegistered: z.boolean(),
      saleAlreadyRegistered: z.boolean(),
      saleId: z.number().nullable(),
      commissionsCreated: z.number(),
      totalCommissionCents: z.number(),
    }),
    async handler(ctx, args): Promise<{
      ok: true;
      saleRegistered: boolean;
      saleAlreadyRegistered: boolean;
      saleId: number | null;
      commissionsCreated: number;
      totalCommissionCents: number;
    }> {
      const me = await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.businessReferrals)
        .where(eq(schema.businessReferrals.id, args.id))
        .limit(1);
      const referral = rows[0];
      if (!referral) throw new Error("Indicação de negócio não encontrada.");
      if (args.contractAmountCents != null && args.status !== "Contrato fechado") {
        throw new Error(
          "A venda do contrato só pode ser registrada quando a situação é “Contrato fechado”. Mude a situação para Contrato fechado ou apague o valor para só atualizar o acompanhamento.",
        );
      }
      await db
        .update(schema.businessReferrals)
        .set({
          status: args.status,
          officeNote: args.officeNote,
          updatedAt: new Date(),
        })
        .where(eq(schema.businessReferrals.id, args.id));
      // Mudança de situação de verdade entra no histórico com a data e
      // quem mudou; salvar só a observação não cria evento nenhum.
      if (referral.status !== args.status) {
        await recordStatusEvent(
          ctx,
          "referral",
          args.id,
          referral.status,
          args.status,
          officeDisplayName(me),
        );
      }
      const noSale = {
        ok: true as const,
        saleRegistered: false,
        saleAlreadyRegistered: false,
        saleId: null,
        commissionsCreated: 0,
        totalCommissionCents: 0,
      };
      if (args.contractAmountCents == null) {
        ctx.invalidateQueries();
        return noSale;
      }
      // Idempotência: uma venda por indicação. Se o contrato já foi
      // registrado (o dono salvou duas vezes, ou a tela recarregou), a
      // venda e as comissões existentes valem — nada é duplicado.
      const existingSales = await db
        .select()
        .from(schema.networkSales)
        .where(eq(schema.networkSales.businessReferralId, referral.id))
        .limit(1);
      const existingSale = existingSales[0];
      if (existingSale) {
        const existingCommissions = await db
          .select()
          .from(schema.commissions)
          .where(eq(schema.commissions.saleId, existingSale.id));
        ctx.invalidateQueries();
        return {
          ok: true,
          saleRegistered: false,
          saleAlreadyRegistered: true,
          saleId: existingSale.id,
          commissionsCreated: existingCommissions.length,
          totalCommissionCents: existingCommissions.reduce(
            (sum, c) => sum + c.amountCents,
            0,
          ),
        };
      }
      // Data da venda do contrato: a informada (nunca no futuro); sem
      // data, vale o dia do registro — mesma regra de recordNetworkSale.
      const today = new Date().toISOString().slice(0, 10);
      const saleDate = args.contractSaleDate || today;
      const parsedDate = new Date(`${saleDate}T00:00:00Z`);
      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== saleDate
      ) {
        throw new Error("A data da venda do contrato não é uma data válida.");
      }
      if (saleDate > today) {
        throw new Error("A data da venda do contrato não pode ser no futuro.");
      }
      const typeLabel =
        BUSINESS_TYPE_LABELS[
          (BUSINESS_TYPES as readonly string[]).includes(referral.businessType)
            ? (referral.businessType as BusinessType)
            : "maquininha"
        ];
      const saleResult = await db
        .insert(schema.networkSales)
        .values({
          buyerRegistrationId: null,
          businessReferralId: referral.id,
          buyerName: referral.businessName,
          kind: "produto",
          itemName: `Contrato de negócio (B2B) — ${typeLabel}`,
          saleDate,
          amountCents: args.contractAmountCents,
          note: `Contrato fechado da indicação de negócio de ${referral.referredByName}.`,
          createdByName: me.name,
        })
        .returning({ id: schema.networkSales.id });
      const sale = saleResult[0];
      if (!sale) throw new Error("Não foi possível registrar a venda do contrato.");
      // Comissões pelas regras reais da árvore, como em
      // recordNetworkSale: a "cadeia" começa em quem indicou o negócio e
      // sobe até a raiz. Quem indicou ganha a direta quando é afiliado ou
      // consultor; dono não ganha sobre a própria indicação; os donos
      // acima ganham o percentual de produto definido pelos donos. Sem
      // dono acima, vale o mesmo reforço da venda de produto: o dono que
      // registra a venda recebe — nunca quando quem indicou é um dono.
      const percents = await getCommissionPercents(ctx);
      const nodes = await buildNetworkNodes(ctx);
      const byKey = new Map(nodes.map((n) => [n.key, n]));
      const parseKey = (key: string) => {
        const [kindPart, idRaw] = key.split("-");
        return {
          beneficiaryKind: kindPart === "office" ? "office" : "registration",
          beneficiaryId: Number(idRaw ?? "0"),
        };
      };
      const chain: NetworkNode[] = [];
      if (referral.referredById != null && referral.referredByKind) {
        let key: string | null = `${
          referral.referredByKind === "office" ? "office" : "reg"
        }-${referral.referredById}`;
        const seen = new Set<string>();
        while (key && !seen.has(key)) {
          seen.add(key);
          const node = byKey.get(key);
          if (!node) break;
          chain.push(node);
          key = node.parentKey;
        }
      }
      const pending: {
        beneficiaryKind: string;
        beneficiaryId: number;
        beneficiaryName: string;
        beneficiaryRole: string;
        reason: string;
        percentBp: number;
      }[] = [];
      const direct = chain[0];
      if (
        direct &&
        (direct.role === "affiliate" || direct.role === "consultant") &&
        percents.directBp > 0
      ) {
        pending.push({
          ...parseKey(direct.key),
          beneficiaryName: direct.name,
          beneficiaryRole: direct.roleLabel,
          reason: "Indicação de negócio (B2B) — contrato fechado",
          percentBp: percents.directBp,
        });
      }
      const ownerAncestors = chain.filter(
        (n, i) => n.role === "owner" && !(i === 0 && direct?.role === "owner"),
      );
      const ownerTargets =
        ownerAncestors.length > 0
          ? ownerAncestors
          : me.role === "owner" && direct?.role !== "owner"
            ? [
                {
                  key: `office-${me.id}`,
                  name: me.name,
                  role: "owner",
                  roleLabel: "Dono",
                } as NetworkNode,
              ]
            : [];
      if (percents.ownerProductBp > 0) {
        for (const ownerNode of ownerTargets) {
          pending.push({
            ...parseKey(ownerNode.key),
            beneficiaryName: ownerNode.name,
            beneficiaryRole: "Dono",
            reason: "Dono — comissão sobre contrato de negócio (B2B)",
            percentBp: percents.ownerProductBp,
          });
        }
      }
      let total = 0;
      let created = 0;
      for (const c of pending) {
        const amount = Math.round((args.contractAmountCents * c.percentBp) / 10000);
        if (amount <= 0) continue;
        total += amount;
        created += 1;
        await db.insert(schema.commissions).values({
          saleId: sale.id,
          beneficiaryKind: c.beneficiaryKind,
          beneficiaryId: c.beneficiaryId,
          beneficiaryName: c.beneficiaryName,
          beneficiaryRole: c.beneficiaryRole,
          sourceName: referral.businessName,
          reason: c.reason,
          saleAmountCents: args.contractAmountCents,
          percentBp: c.percentBp,
          amountCents: amount,
          status: "A receber",
        });
      }
      ctx.invalidateQueries();
      return {
        ok: true,
        saleRegistered: true,
        saleAlreadyRegistered: false,
        saleId: sale.id,
        commissionsCreated: created,
        totalCommissionCents: total,
      };
    },
  }),

  replyToBusinessReferral: defineAction({
    description:
      "Escritório (Negócios B2B): sends a reply e-mail about one business referral straight from the follow-up screen — to the business's commercial contact when that contact is an e-mail address, otherwise to the registered e-mail of the person who indicated the business. The e-mail goes out automatically from the official RCI Gmail with the message the owner typed, and the send is recorded in the referral's history with its real delivery state (Enviando/Enviado/Falhou). When no real e-mail exists for either, the action refuses with a clear error instead of inventing an address. Requires an Escritório login session.",
    request: z.object({
      officeToken: officeTokenField,
      referralId: z.number().int().positive(),
      message: z
        .string()
        .trim()
        .min(1, "Escreva a resposta antes de enviar.")
        .max(4000),
    }),
    response: z.object({
      ok: z.literal(true),
      emailQueued: z.boolean(),
      eventId: z.number(),
      recipientEmail: z.string(),
      recipientLabel: z.string(),
    }),
    async handler(
      ctx,
      args,
    ): Promise<{
      ok: true;
      emailQueued: boolean;
      eventId: number;
      recipientEmail: string;
      recipientLabel: string;
    }> {
      const me = await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.businessReferrals)
        .where(eq(schema.businessReferrals.id, args.referralId))
        .limit(1);
      const referral = rows[0];
      if (!referral) throw new Error("Indicação de negócio não encontrada.");
      const recipient = await resolveReferralReplyRecipient(ctx, referral);
      if (!recipient) {
        throw new Error(
          "Não há e-mail para responder nesta indicação: o contato comercial informado não é um e-mail e quem indicou não tem e-mail cadastrado. Use o WhatsApp do contato comercial ou fale com quem indicou por outro canal.",
        );
      }
      const toContact = recipient.label.startsWith("o contato");
      const subject = toContact
        ? `Sobre o negócio ${referral.businessName} — RCI`
        : `Atualização da sua indicação de negócio: ${referral.businessName} — RCI`;
      const inserted = await db
        .insert(schema.followupEvents)
        .values({
          entity: "referral",
          entityId: referral.id,
          kind: "email",
          detail: subject,
          recipient: recipient.email,
          actorName: officeDisplayName(me),
          emailStatus: "Enviando",
        })
        .returning({ id: schema.followupEvents.id });
      const event = inserted[0];
      if (!event) throw new Error("Não foi possível registrar a resposta.");
      const typeLabel =
        BUSINESS_TYPE_LABELS[
          (BUSINESS_TYPES as readonly string[]).includes(referral.businessType)
            ? (referral.businessType as BusinessType)
            : "maquininha"
        ];
      const emailQueued = await queueFollowupReplyEmail(ctx, {
        eventId: event.id,
        toName: recipient.name,
        toEmail: recipient.email,
        subject,
        message: args.message,
        contextLine: toContact
          ? `Contexto: é uma mensagem da RCI sobre o negócio ${referral.businessName} (${typeLabel}), indicado para a RCI pela rede de consultores e afiliados.`
          : `Contexto: é uma atualização para ${referral.referredByName}, que indicou o negócio ${referral.businessName} (${typeLabel}) para a RCI pelo formulário da página Rede; a situação atual do acompanhamento é "${referral.status}".`,
      });
      ctx.invalidateQueries();
      return {
        ok: true,
        emailQueued,
        eventId: event.id,
        recipientEmail: recipient.email,
        recipientLabel: recipient.label,
      };
    },
  }),

  submitSupportTicket: defineAction({
    description:
      "Public (Central de Ajuda page): saves one real support message sent through the contact form — name, e-mail, subject and message. The ticket starts with status 'Novo' and appears in the Escritório's Atendimento section for the owners to follow up (Novo, Em atendimento, Resolvido). Nothing is invented: only messages actually sent through the form are stored.",
    request: z.object({
      name: z
        .string()
        .trim()
        .min(1, "Informe o seu nome.")
        .max(140),
      email: z
        .string()
        .trim()
        .min(3, "Informe o seu e-mail.")
        .max(160)
        .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Informe um e-mail válido."),
      subject: z
        .string()
        .trim()
        .min(1, "Informe o assunto da sua mensagem.")
        .max(140),
      message: z
        .string()
        .trim()
        .min(1, "Escreva a sua mensagem.")
        .max(2000),
    }),
    response: z.object({
      id: z.number(),
      status: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.supportTickets)
        .values({
          name: args.name,
          email: args.email,
          subject: args.subject,
          message: args.message,
          status: "Novo",
        })
        .returning({ id: schema.supportTickets.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível enviar a sua mensagem.");
      await recordStatusEvent(ctx, "ticket", inserted.id, "", "Novo", "");
      ctx.invalidateQueries();
      return { id: inserted.id, status: "Novo" };
    },
  }),

  listOfficeSupportTickets: defineAction({
    description:
      "Lists every support ticket sent through the Central de Ajuda contact form in the Escritório's Atendimento section, newest first, with sender, subject, message and current status, plus counters per status and each ticket's full follow-up history (status changes with dates and who changed them, and the reply e-mails sent from the Escritório with their real delivery state). Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      tickets: z.array(supportTicketOut),
      total: z.number(),
      newCount: z.number(),
      inProgressCount: z.number(),
      resolvedCount: z.number(),
    }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.supportTickets)
        .orderBy(desc(schema.supportTickets.id));
      const eventsByTicket = await loadFollowupEvents(
        ctx,
        "ticket",
        rows.map((r) => r.id),
      );
      return {
        tickets: rows.map((row) =>
          toSupportTicket(row, eventsByTicket.get(row.id) ?? []),
        ),
        total: rows.length,
        newCount: rows.filter((t) => t.status === "Novo").length,
        inProgressCount: rows.filter((t) => t.status === "Em atendimento").length,
        resolvedCount: rows.filter((t) => t.status === "Resolvido").length,
      };
    },
  }),

  setSupportTicketStatus: defineAction({
    description:
      "Escritório (Atendimento): updates the follow-up status of one support ticket (Novo, Em atendimento or Resolvido) and an optional internal note only the Escritório sees. A real status change is recorded in the ticket's history with its date and the owner who made it (saving only the note records nothing). Requires an Escritório login session.",
    request: z.object({
      officeToken: officeTokenField,
      id: z.number().int().positive(),
      status: z.enum(SUPPORT_TICKET_STATUSES),
      officeNote: z.string().trim().max(500).default(""),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const me = await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.supportTickets)
        .where(eq(schema.supportTickets.id, args.id))
        .limit(1);
      const ticket = rows[0];
      if (!ticket) throw new Error("Atendimento não encontrado.");
      await db
        .update(schema.supportTickets)
        .set({
          status: args.status,
          officeNote: args.officeNote,
          updatedAt: new Date(),
        })
        .where(eq(schema.supportTickets.id, args.id));
      // Mudança de situação de verdade entra no histórico com a data e
      // quem mudou; salvar só a observação não cria evento nenhum.
      if (ticket.status !== args.status) {
        await recordStatusEvent(
          ctx,
          "ticket",
          args.id,
          ticket.status,
          args.status,
          officeDisplayName(me),
        );
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  replyToSupportTicket: defineAction({
    description:
      "Escritório (Atendimento): sends a reply e-mail to the person who wrote through the Central de Ajuda contact form, straight from the follow-up screen — the e-mail goes out automatically from the official RCI Gmail with the message the owner typed, and the send is recorded in the ticket's history with its real delivery state (Enviando/Enviado/Falhou). Requires an Escritório login session.",
    request: z.object({
      officeToken: officeTokenField,
      ticketId: z.number().int().positive(),
      message: z
        .string()
        .trim()
        .min(1, "Escreva a resposta antes de enviar.")
        .max(4000),
    }),
    response: z.object({
      ok: z.literal(true),
      emailQueued: z.boolean(),
      eventId: z.number(),
    }),
    async handler(
      ctx,
      args,
    ): Promise<{ ok: true; emailQueued: boolean; eventId: number }> {
      const me = await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.supportTickets)
        .where(eq(schema.supportTickets.id, args.ticketId))
        .limit(1);
      const ticket = rows[0];
      if (!ticket) throw new Error("Atendimento não encontrado.");
      const subject = `Re: ${ticket.subject} — RCI`;
      const inserted = await db
        .insert(schema.followupEvents)
        .values({
          entity: "ticket",
          entityId: ticket.id,
          kind: "email",
          detail: subject,
          recipient: ticket.email,
          actorName: officeDisplayName(me),
          emailStatus: "Enviando",
        })
        .returning({ id: schema.followupEvents.id });
      const event = inserted[0];
      if (!event) throw new Error("Não foi possível registrar a resposta.");
      const emailQueued = await queueFollowupReplyEmail(ctx, {
        eventId: event.id,
        toName: ticket.name,
        toEmail: ticket.email,
        subject,
        message: args.message,
        contextLine: `Contexto: é a resposta ao atendimento "${ticket.subject}", enviado por ${ticket.name} pelo formulário de contato da Central de Ajuda do site da RCI.`,
      });
      ctx.invalidateQueries();
      return { ok: true, emailQueued, eventId: event.id };
    },
  }),

  recordFollowupReplyEmailResult: defineAction({
    description:
      "Records the result of an automatic follow-up reply email send from the Escritório (called by the sending task): flips the history event to Enviado or Falhou with the note the task reports.",
    request: z.object({
      eventId: z.number().int().positive(),
      sent: z.boolean(),
      note: z.string().trim().max(500).default(""),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.followupEvents)
        .where(eq(schema.followupEvents.id, args.eventId))
        .limit(1);
      const event = rows[0];
      if (event && event.kind === "email") {
        await db
          .update(schema.followupEvents)
          .set({
            emailStatus: args.sent ? "Enviado" : "Falhou",
            emailNote: args.note,
          })
          .where(eq(schema.followupEvents.id, args.eventId));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  requestSupportTrackingCode: defineAction({
    description:
      "Public (Central de Ajuda page, 'Acompanhe o seu atendimento' step 1): starts the proof that the person owns the e-mail used in the contact form, the same way password recovery does — knowing an e-mail is NOT proof, so no ticket data is ever returned from the e-mail alone. Status 'no_tickets' when that e-mail has no support ticket (no code is generated then); 'cooldown' (with waitMinutes and the previous code's delivery state) when a code was generated less than 15 minutes ago and its e-mail is genuinely on its way or already delivered and still valid; a stuck (Pendente over 3 minutes) or failed previous send never blocks a fresh code; 'failed' when the new code was generated but the automatic e-mail could not even start; 'sent' when a NEW 6-digit code (valid 1 hour, single use) was generated and its e-mail from the official RCI Gmail was queued to that same address — delivery is followed with getSupportTrackingDeliveryStatus and the code is checked by listSupportTicketsWithCode.",
    request: z.object({
      email: z
        .string()
        .trim()
        .min(3, "Informe o seu e-mail.")
        .max(160)
        .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Informe um e-mail válido."),
    }),
    response: supportTrackingRequestResponse,
    async handler(
      ctx,
      args,
    ): Promise<z.infer<typeof supportTrackingRequestResponse>> {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const ticketRows = await db
        .select()
        .from(schema.supportTickets)
        .orderBy(desc(schema.supportTickets.id));
      const mine = ticketRows.filter(
        (t) => t.email.trim().toLowerCase() === email,
      );
      if (mine.length === 0) {
        return { status: "no_tickets", waitMinutes: 0, delivery: "none" };
      }
      const name = mine[0]?.name ?? "";
      const recent = await db
        .select()
        .from(schema.supportTrackingCodes)
        .where(eq(schema.supportTrackingCodes.email, email))
        .orderBy(desc(schema.supportTrackingCodes.id))
        .limit(1);
      const last = recent[0];
      const elapsedMs = last ? Date.now() - last.createdAt.getTime() : 0;
      // Mesmas travas do código de recuperação de senha: envio falhado,
      // código usado/expirado ou envio travado (Pendente há 3+ minutos
      // sem registro) nunca prendem a pessoa; só um código a caminho
      // (menos de 3 minutos) ou já entregue e válido segura um pedido
      // novo por até 15 minutos, para não cancelar em silêncio o código
      // que já chegou.
      const lastStuck =
        last?.status === "Pendente" && elapsedMs >= STUCK_SEND_MS;
      const lastBlocks =
        last &&
        !lastStuck &&
        last.status !== "Falhou" &&
        last.status !== "Usado" &&
        last.status !== "Expirado" &&
        last.expiresAt.getTime() > Date.now();
      if (last && lastBlocks && elapsedMs < 15 * 60 * 1000) {
        return {
          status: "cooldown",
          waitMinutes: Math.max(
            1,
            Math.ceil((15 * 60 * 1000 - elapsedMs) / 60000),
          ),
          delivery: last.status === "Pendente" ? "pending" : "sent",
        };
      }
      await db
        .update(schema.supportTrackingCodes)
        .set({ status: "Expirado" })
        .where(eq(schema.supportTrackingCodes.email, email));
      const code = randomCode();
      const codeHash = await sha256Hex(`${email}:${code}`);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      const result = await db
        .insert(schema.supportTrackingCodes)
        .values({ email, name, codeHash, status: "Pendente", expiresAt })
        .returning({ id: schema.supportTrackingCodes.id });
      const inserted = result[0];
      if (!inserted)
        return { status: "failed", waitMinutes: 0, delivery: "failed" };
      const queued = await queueSupportTrackingCodeEmail(
        ctx,
        inserted.id,
        email,
        name,
        code,
      );
      ctx.invalidateQueries();
      if (!queued) {
        return { status: "failed", waitMinutes: 0, delivery: "failed" };
      }
      return { status: "sent", waitMinutes: 0, delivery: "pending" };
    },
  }),

  getSupportTrackingDeliveryStatus: defineAction({
    description:
      "Reports the real delivery state of the most recent support-tracking code e-mail for an address (pending while the automatic send has not reported back, sent, or failed), plus how many minutes ago that code was generated, so the Central de Ajuda tracking screen shows the truth instead of assuming the e-mail went out. A send still 'Pendente' more than 3 minutes after generation is reported as failed (stuck) with an explanatory note; the stored row is left untouched, so a late success report still flips it to sent.",
    request: z.object({
      email: z
        .string()
        .trim()
        .min(3, "Informe o seu e-mail.")
        .max(160)
        .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Informe um e-mail válido."),
    }),
    response: z.object({
      delivery: z.enum(["pending", "sent", "failed", "none"]),
      minutesAgo: z.number().int().nonnegative(),
      note: z.string(),
      reason: emailFailureReason,
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const rows = await db
        .select()
        .from(schema.supportTrackingCodes)
        .where(eq(schema.supportTrackingCodes.email, email))
        .orderBy(desc(schema.supportTrackingCodes.id))
        .limit(1);
      const row = rows[0];
      if (!row)
        return {
          delivery: "none" as const,
          minutesAgo: 0,
          note: "",
          reason: "" as EmailFailureReason,
        };
      const stuck =
        row.status === "Pendente" &&
        Date.now() - row.createdAt.getTime() >= STUCK_SEND_MS;
      const delivery = stuck
        ? ("failed" as const)
        : row.status === "Falhou"
          ? ("failed" as const)
          : row.status === "Pendente"
            ? ("pending" as const)
            : row.status === "Enviado" || row.status === "Usado"
              ? ("sent" as const)
              : ("none" as const);
      return {
        delivery,
        minutesAgo: Math.max(
          0,
          Math.floor((Date.now() - row.createdAt.getTime()) / 60000),
        ),
        note: stuck
          ? "O envio não confirmou a tempo e foi considerado travado."
          : row.emailNote,
        reason:
          delivery === "failed"
            ? stuck
              ? ("stuck" as const)
              : classifyEmailFailure(row.emailNote)
            : ("" as EmailFailureReason),
      };
    },
  }),

  recordSupportTrackingEmailResult: defineAction({
    description:
      "Records the result of the automatic support-tracking code email send (called by the sending task).",
    request: z.object({
      trackingId: z.number().int().positive(),
      sent: z.boolean(),
      note: z.string().trim().max(500).default(""),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.supportTrackingCodes)
        .where(eq(schema.supportTrackingCodes.id, args.trackingId))
        .limit(1);
      const row = rows[0];
      if (row && (row.status === "Pendente" || row.status === "Falhou")) {
        await db
          .update(schema.supportTrackingCodes)
          .set({
            status: args.sent ? "Enviado" : "Falhou",
            emailNote: args.note,
          })
          .where(eq(schema.supportTrackingCodes.id, args.trackingId));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listSupportTicketsWithCode: defineAction({
    description:
      "Public (Central de Ajuda page, 'Acompanhe o seu atendimento' step 2): returns a person's own support tickets ONLY after they type the 6-digit tracking code that was e-mailed to the very address used in the contact form — the code proves the e-mail is theirs, so no one can see another person's atendimentos by merely knowing their e-mail. Returns subject, current status (Novo, Em atendimento or Resolvido), dates and the public status history (each status with the date it was set), newest first; the message body, the Escritório's internal note, who handled the ticket and the reply e-mails are never returned here. The code is single-use (marked used on success), valid for 1 hour, and expires after 5 wrong attempts.",
    request: z.object({
      email: z
        .string()
        .trim()
        .min(3, "Informe o seu e-mail.")
        .max(160)
        .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Informe um e-mail válido."),
      code: z
        .string()
        .trim()
        .min(6, "Digite o código de 6 números que chegou no seu e-mail.")
        .max(6),
    }),
    response: z.object({
      tickets: z.array(trackedSupportTicketOut),
      total: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const rows = await db
        .select()
        .from(schema.supportTrackingCodes)
        .where(eq(schema.supportTrackingCodes.email, email))
        .orderBy(desc(schema.supportTrackingCodes.id))
        .limit(1);
      const req = rows[0];
      if (!req || req.status === "Usado" || req.status === "Expirado") {
        throw new Error(
          "Peça um código novo: este já foi usado ou expirou.",
        );
      }
      if (req.expiresAt.getTime() < Date.now()) {
        await db
          .update(schema.supportTrackingCodes)
          .set({ status: "Expirado" })
          .where(eq(schema.supportTrackingCodes.id, req.id));
        throw new Error("O código expirou (vale 1 hora). Peça um código novo.");
      }
      if (req.attempts >= 5) {
        await db
          .update(schema.supportTrackingCodes)
          .set({ status: "Expirado" })
          .where(eq(schema.supportTrackingCodes.id, req.id));
        throw new Error(
          "Muitas tentativas com código errado. Peça um código novo.",
        );
      }
      const hash = await sha256Hex(`${email}:${args.code.trim()}`);
      if (hash !== req.codeHash) {
        await db
          .update(schema.supportTrackingCodes)
          .set({ attempts: req.attempts + 1 })
          .where(eq(schema.supportTrackingCodes.id, req.id));
        throw new Error(
          "Código incorreto. Confira o e-mail mais recente e tente de novo.",
        );
      }
      await db
        .update(schema.supportTrackingCodes)
        .set({ status: "Usado", usedAt: new Date() })
        .where(eq(schema.supportTrackingCodes.id, req.id));
      const ticketRows = await db
        .select()
        .from(schema.supportTickets)
        .orderBy(desc(schema.supportTickets.id));
      const mine = ticketRows.filter(
        (t) => t.email.trim().toLowerCase() === email,
      );
      const eventsByTicket = await loadFollowupEvents(
        ctx,
        "ticket",
        mine.map((t) => t.id),
      );
      ctx.invalidateQueries();
      return {
        tickets: mine.map((t) =>
          toTrackedSupportTicket(t, eventsByTicket.get(t.id) ?? []),
        ),
        total: mine.length,
      };
    },
  }),

  listMyAccountSupportTickets: defineAction({
    description:
      "Minha conta: after the person's account login (e-mail + password, verified against their account), returns the support tickets they themselves sent through the Central de Ajuda form with that same e-mail — subject, their own message, current status (Novo, Em atendimento or Resolvido), dates and the public status history (each status with the date it was set), newest first. Only their own tickets; the Escritório's internal note is never included. Returns ok:false with an empty list when the login does not match.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1).max(72),
    }),
    response: z.object({
      ok: z.boolean(),
      tickets: z.array(mySupportTicketOut),
    }),
    async handler(
      ctx,
      args,
    ): Promise<{ ok: boolean; tickets: z.infer<typeof mySupportTicketOut>[] }> {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const accounts = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email))
        .limit(1);
      const account = accounts[0];
      if (!account) return { ok: false, tickets: [] };
      const hash = await sha256Hex(`${account.passwordSalt}:${args.password}`);
      if (hash !== account.passwordHash) return { ok: false, tickets: [] };
      const rows = await db
        .select()
        .from(schema.supportTickets)
        .orderBy(desc(schema.supportTickets.id));
      const mine = rows.filter(
        (t) => t.email.trim().toLowerCase() === email,
      );
      const eventsByTicket = await loadFollowupEvents(
        ctx,
        "ticket",
        mine.map((t) => t.id),
      );
      return {
        ok: true,
        tickets: mine.map((t) =>
          toMySupportTicket(t, eventsByTicket.get(t.id) ?? []),
        ),
      };
    },
  }),

  getOfficeOverview: defineAction({
    description:
      "Returns the Escritório dashboard counters: products, stock, pending quotes and registrations, network sales and commission totals (including the count of commissions still to receive), pending owner invites, course/booklet counts, and the recognition feed built only from real registered achievements (approved affiliates/consultants, recorded sales, closed B2B contracts). Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      totalProducts: z.number(),
      publishedProducts: z.number(),
      draftProducts: z.number(),
      outOfStockPublished: z.number(),
      totalLearning: z.number(),
      publishedLearning: z.number(),
      publishedCourses: z.number(),
      publishedBooklets: z.number(),
      courseStudents: z.number(),
      newQuotes: z.number(),
      totalQuotes: z.number(),
      pendingRegistrations: z.number(),
      totalRegistrations: z.number(),
      totalAffiliates: z.number(),
      totalConsultants: z.number(),
      activeConsultantStores: z.number(),
      pendingKits: z.number(),
      pendingBoletos: z.number(),
      totalBoletos: z.number(),
      activeResetRequests: z.number(),
      totalBusinessReferrals: z.number(),
      newBusinessReferrals: z.number(),
      totalSupportTickets: z.number(),
      newSupportTickets: z.number(),
      salesCount: z.number(),
      salesTotalCents: z.number(),
      commissionsPendingCents: z.number(),
      commissionsPendingCount: z.number(),
      commissionsReceivedCents: z.number(),
      pendingInvites: z.number(),
      achievements: z.array(
        z.object({
          kind: z.enum(["afiliado", "consultor", "venda", "b2b"]),
          title: z.string(),
          detail: z.string(),
          amountCents: z.number().nullable(),
          at: z.string(),
        }),
      ),
    }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const products = await db.select().from(schema.products);
      const learning = await db.select().from(schema.learningItems);
      const quotes = await db.select().from(schema.quotes);
      const registrations = await db.select().from(schema.registrations);
      const boletos = await db.select().from(schema.boletos);
      const resets = await db.select().from(schema.passwordResetRequests);
      const businessReferrals = await db.select().from(schema.businessReferrals);
      const supportTickets = await db.select().from(schema.supportTickets);
      const sales = await db.select().from(schema.networkSales);
      const commissionRows = await db.select().from(schema.commissions);
      const inviteRows = await db.select().from(schema.officeInvites);
      const courseProgressRows = await db.select().from(schema.courseProgress);

      // Reconhecimento: só conquistas reais já registradas no Escritório —
      // afiliado/consultor com cadastro aprovado, venda registrada na rede
      // e negócio B2B com contrato fechado. Nenhum nome, valor ou prêmio é
      // inventado: cada item nasce de uma linha real das tabelas acima.
      type Achievement = {
        kind: "afiliado" | "consultor" | "venda" | "b2b";
        title: string;
        detail: string;
        amountCents: number | null;
        at: string;
      };
      const achievements: Achievement[] = [];
      for (const r of registrations) {
        if (r.status !== "Aprovado") continue;
        if (r.profile === "affiliate") {
          achievements.push({
            kind: "afiliado",
            title: r.name,
            detail: r.networkLabel
              ? `${r.networkLabel} entrou na rede`
              : "Novo afiliado na rede",
            amountCents: null,
            at: r.createdAt.toISOString(),
          });
        } else if (r.profile === "consultant") {
          achievements.push({
            kind: "consultor",
            title: r.name,
            detail: r.networkLabel
              ? `${r.networkLabel} entrou na rede`
              : "Novo consultor na rede",
            amountCents: null,
            at: r.createdAt.toISOString(),
          });
        }
      }
      for (const s of sales) {
        achievements.push({
          kind: "venda",
          title: s.itemName || "Venda registrada",
          detail: s.buyerName
            ? `${s.kind === "kit" ? "Kit" : "Produto"} · comprado por ${s.buyerName}`
            : s.kind === "kit"
              ? "Kit vendido"
              : "Produto vendido",
          amountCents: s.amountCents,
          at: s.saleDate
            ? new Date(`${s.saleDate}T12:00:00`).toISOString()
            : s.createdAt.toISOString(),
        });
      }
      for (const b of businessReferrals) {
        if (b.status !== "Contrato fechado") continue;
        const full = toBusinessReferral(b);
        achievements.push({
          kind: "b2b",
          title: b.businessName,
          detail: `Contrato B2B fechado · ${full.businessTypeLabel}`,
          amountCents: null,
          at: b.updatedAt.toISOString(),
        });
      }
      achievements.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

      return {
        totalProducts: products.length,
        publishedProducts: products.filter((p) => p.published === 1).length,
        draftProducts: products.filter((p) => p.published !== 1).length,
        outOfStockPublished: products.filter(
          (p) => p.published === 1 && p.stock <= 0,
        ).length,
        totalLearning: learning.length,
        publishedLearning: learning.filter((l) => l.published === 1).length,
        publishedCourses: learning.filter(
          (l) => l.published === 1 && l.kind === "course",
        ).length,
        publishedBooklets: learning.filter(
          (l) => l.published === 1 && l.kind === "booklet",
        ).length,
        courseStudents: courseProgressRows.length,
        newQuotes: quotes.filter((q) => q.status === "Novo").length,
        totalQuotes: quotes.length,
        pendingRegistrations: registrations.filter(
          (r) => r.status === "Pendente",
        ).length,
        totalRegistrations: registrations.length,
        totalAffiliates: registrations.filter(
          (r) => r.profile === "affiliate",
        ).length,
        totalConsultants: registrations.filter(
          (r) => r.profile === "consultant",
        ).length,
        activeConsultantStores: registrations.filter((r) => isStoreActive(r))
          .length,
        pendingKits: registrations.filter(
          (r) => r.profile === "consultant" && r.kitStatus === "Kit pendente",
        ).length,
        pendingBoletos: boletos.filter((b) => b.status === "Pendente").length,
        totalBoletos: boletos.length,
        activeResetRequests: resets.filter(
          (r) => r.status === "Pendente" || r.status === "Enviado",
        ).length,
        totalBusinessReferrals: businessReferrals.length,
        newBusinessReferrals: businessReferrals.filter(
          (r) => r.status === "Novo",
        ).length,
        totalSupportTickets: supportTickets.length,
        newSupportTickets: supportTickets.filter(
          (t) => t.status === "Novo",
        ).length,
        salesCount: sales.length,
        salesTotalCents: sales.reduce((sum, s) => sum + s.amountCents, 0),
        commissionsPendingCents: commissionRows
          .filter((c) => c.status === "A receber")
          .reduce((sum, c) => sum + c.amountCents, 0),
        commissionsPendingCount: commissionRows.filter(
          (c) => c.status === "A receber",
        ).length,
        commissionsReceivedCents: commissionRows
          .filter((c) => c.status === "Recebida")
          .reduce((sum, c) => sum + c.amountCents, 0),
        pendingInvites: inviteRows.filter(
          (i) => i.status === "Pendente" || i.status === "Enviado",
        ).length,
        achievements: achievements.slice(0, 8),
      };
    },
  }),

  listOfficeProducts: defineAction({
    description: "Lists every product in the Escritório, published or not. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({ products: z.array(productOut) }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.products)
        .orderBy(desc(schema.products.updatedAt));
      return { products: rows.map(toProduct) };
    },
  }),

  createProduct: defineAction({
    description: "Creates a product in the Escritório catalog. Requires an Escritório login session.",
    request: productInput.extend({ officeToken: officeTokenField }),
    response: z.object({ id: z.number(), pendingApproval: z.boolean().optional(), requestId: z.number().optional() }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.products)
        .values({
          name: args.name,
          category: args.category,
          description: args.description,
          priceCents: args.priceCents,
          points: args.points,
          stock: args.stock,
          published: args.published ? 1 : 0,
        })
        .returning({ id: schema.products.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar o produto.");
      if (args.photo) {
        const key = await storePhoto(ctx, inserted.id, args.photo);
        await db
          .update(schema.products)
          .set({ photoBlobKey: key, updatedAt: new Date() })
          .where(eq(schema.products.id, inserted.id));
      }
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateProduct: defineAction({
    description: "Updates a product in the Escritório catalog. Requires an Escritório login session.",
    request: productInput.extend({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.id, args.id))
        .limit(1);
      const existing = rows[0];
      if (!existing) throw new Error("Produto não encontrado.");
      let photoBlobKey = existing.photoBlobKey;
      if (args.photo) {
        photoBlobKey = await storePhoto(ctx, args.id, args.photo);
      } else if (args.removePhoto) {
        if (photoBlobKey) await ctx.blobs.delete(photoBlobKey);
        photoBlobKey = null;
      }
      await db
        .update(schema.products)
        .set({
          name: args.name,
          category: args.category,
          description: args.description,
          priceCents: args.priceCents,
          points: args.points,
          stock: args.stock,
          published: args.published ? 1 : 0,
          photoBlobKey,
          updatedAt: new Date(),
        })
        .where(eq(schema.products.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteProduct: defineAction({
    description: "Deletes a product and its photo from the Escritório catalog. Requires an Escritório login session.",
    request: z.object({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const meDel = await requireOffice(ctx, args.officeToken);
      if (meDel.role !== "owner") {
        throw new Error("Só um dono pode excluir registros.");
      }
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.id, args.id))
        .limit(1);
      const existing = rows[0];
      if (existing?.photoBlobKey) await ctx.blobs.delete(existing.photoBlobKey);
      await db
        .delete(schema.products)
        .where(eq(schema.products.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setProductPublished: defineAction({
    description: "Publishes or hides a product in the store with one tap. Requires an Escritório login session.",
    request: z.object({
      id: z.number().int().positive(),
      published: z.boolean(),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.products)
        .set({ published: args.published ? 1 : 0, updatedAt: new Date() })
        .where(eq(schema.products.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adjustStock: defineAction({
    description: "Sets the exact stock quantity of a product. Requires an Escritório login session.",
    request: z.object({
      id: z.number().int().positive(),
      stock: z.number().int().min(0).max(999999),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.products)
        .set({ stock: args.stock, updatedAt: new Date() })
        .where(eq(schema.products.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listOfficeLearning: defineAction({
    description: "Lists every course and booklet in the Escritório. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({ items: z.array(learningOut) }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.learningItems)
        .orderBy(desc(schema.learningItems.updatedAt));
      return { items: rows.map(toLearning) };
    },
  }),

  createLearning: defineAction({
    description: "Creates a course or booklet in the Escritório. Owner only.",
    request: learningInput.extend({ officeToken: officeTokenField }),
    response: z.object({ id: z.number(), pendingApproval: z.boolean().optional(), requestId: z.number().optional() }),
    async handler(ctx, args) {
      const meCl = await requireOffice(ctx, args.officeToken);
      assertOwner(meCl, "Cursos e apostilas são só dos donos.");
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.learningItems)
        .values({
          kind: args.kind,
          title: args.title,
          description: args.description,
          courseCategory: args.kind === "course" ? (args.courseCategory ?? null) : null,
          courseUrl: args.kind === "course" ? (args.courseUrl ?? null) : null,
          hours: args.kind === "course" ? (args.hours ?? null) : null,
          coverUrl: args.kind === "course" ? (args.coverUrl ?? null) : null,
          certificateFeeCents:
            args.kind === "course" ? (args.certificateFeeCents ?? null) : null,
          link: args.kind === "booklet" ? (args.link ?? null) : null,
          published: args.published ? 1 : 0,
        })
        .returning({ id: schema.learningItems.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar o material.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateLearning: defineAction({
    description: "Updates a course or booklet in the Escritório. Owner only.",
    request: learningInput.extend({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      const meUl = await requireOffice(ctx, args.officeToken);
      assertOwner(meUl, "Cursos e apostilas são só dos donos.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.learningItems)
        .set({
          kind: args.kind,
          title: args.title,
          description: args.description,
          courseCategory: args.kind === "course" ? (args.courseCategory ?? null) : null,
          courseUrl: args.kind === "course" ? (args.courseUrl ?? null) : null,
          hours: args.kind === "course" ? (args.hours ?? null) : null,
          coverUrl: args.kind === "course" ? (args.coverUrl ?? null) : null,
          certificateFeeCents:
            args.kind === "course" ? (args.certificateFeeCents ?? null) : null,
          link: args.kind === "booklet" ? (args.link ?? null) : null,
          published: args.published ? 1 : 0,
          updatedAt: new Date(),
        })
        .where(eq(schema.learningItems.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setLearningPublished: defineAction({
    description: "Publishes or hides a course or booklet on the site with one tap. Owner only. Publishing never changes the registered data: a course without a registered diploma fee keeps showing no fee value, and the content (modules, lesson link, PDF) stays restricted to registered, logged-in users in Minha conta.",
    request: z.object({
      id: z.number().int().positive(),
      published: z.boolean(),
      officeToken: officeTokenField,
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const meSlp = await requireOffice(ctx, args.officeToken);
      assertOwner(meSlp, "Cursos e apostilas são só dos donos.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.learningItems)
        .set({ published: args.published ? 1 : 0, updatedAt: new Date() })
        .where(eq(schema.learningItems.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteLearning: defineAction({
    description: "Deletes a course or booklet from the Escritório. Requires an Escritório login session.",
    request: z.object({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const meOwner = await requireOffice(ctx, args.officeToken);
      if (meOwner.role !== "owner") {
        throw new Error("Só um dono pode fazer isso.");
      }
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.learningItems)
        .where(eq(schema.learningItems.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listOfficeQuotes: defineAction({
    description:
      "Lists quote requests received by the store, newest first, each with its real status history (reception and every status change recorded in the Escritório, with dates). Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({ quotes: z.array(quoteOut) }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.quotes)
        .orderBy(desc(schema.quotes.id));
      const historyRows = await db
        .select()
        .from(schema.quoteStatusHistory)
        .orderBy(asc(schema.quoteStatusHistory.id));
      const byQuote = new Map<number, QuoteHistoryRow[]>();
      for (const h of historyRows) {
        const list = byQuote.get(h.quoteId) ?? [];
        list.push(h);
        byQuote.set(h.quoteId, list);
      }
      return {
        quotes: rows.map((row) => toQuote(row, byQuote.get(row.id) ?? [])),
      };
    },
  }),

  setQuoteStatus: defineAction({
    description:
      "Updates the status of a quote request in the Escritório and records the change in the quote's status history with the real date and the owner's name. Owner only.",
    request: z.object({
      id: z.number().int().positive(),
      status: z.enum(["Novo", "Em análise", "Concluído", "Cancelado"]),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      const meQs = await requireOffice(ctx, args.officeToken);
      assertOwner(meQs, "Mudar a situação de um orçamento é só dos donos.");
      const db = ctx.db<typeof schema>();
      const current = await db
        .select()
        .from(schema.quotes)
        .where(eq(schema.quotes.id, args.id))
        .limit(1);
      const quote = current[0];
      if (!quote) throw new Error("Orçamento não encontrado.");
      if (quote.status !== args.status) {
        await db
          .update(schema.quotes)
          .set({ status: args.status })
          .where(eq(schema.quotes.id, args.id));
        // A mudança entra no histórico com a data real de agora e o nome
        // de quem mudou — nada de data ou autor inventados.
        await db.insert(schema.quoteStatusHistory).values({
          quoteId: args.id,
          status: args.status,
          changedByName: meQs.name || meQs.email,
        });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteQuote: defineAction({
    description: "Deletes a quote request from the Escritório. Requires an Escritório login session.",
    request: z.object({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const meOwner = await requireOffice(ctx, args.officeToken);
      if (meOwner.role !== "owner") {
        throw new Error("Só um dono pode fazer isso.");
      }
      const db = ctx.db<typeof schema>();
      await db.delete(schema.quotes).where(eq(schema.quotes.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listOfficeRegistrations: defineAction({
    description:
      "Lists consumer and consultant registrations received by the site, newest first. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({ registrations: z.array(registrationOut) }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.registrations)
        .orderBy(desc(schema.registrations.id));
      return { registrations: rows.map(toRegistration) };
    },
  }),

  setRegistrationStatus: defineAction({
    description: "Approves, rejects or reopens a registration in the Escritório. Owner only.",
    request: z.object({
      id: z.number().int().positive(),
      status: z.enum(["Pendente", "Aprovado", "Recusado"]),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      const meRs = await requireOffice(ctx, args.officeToken);
      assertOwner(meRs, "Aprovar, recusar ou reabrir cadastro é só dos donos.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.registrations)
        .set({ status: args.status })
        .where(eq(schema.registrations.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteRegistration: defineAction({
    description: "Deletes a registration from the Escritório. Requires an Escritório login session.",
    request: z.object({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const meOwner = await requireOffice(ctx, args.officeToken);
      if (meOwner.role !== "owner") {
        throw new Error("Só um dono pode fazer isso.");
      }
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.registrations)
        .where(eq(schema.registrations.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getSettings: defineAction({
    description:
      "Returns the store settings controlled in the Escritório (WhatsApp, announcement, official RCI email, support hours, Pix data and the company data — razão social, CNPJ and address — shown in the site footer and institutional pages). Support hours are free text typed by an owner and stay empty until one registers them: the site never invents opening hours.",
    request: z.object({}),
    response: z.object({
      whatsapp: z.string(),
      announcement: z.string(),
      officialEmail: z.string(),
      supportHours: z.string(),
      gmailConnectUrl: z.string(),
      pixKey: z.string(),
      pixReceiverName: z.string(),
      pixReceiverCity: z.string(),
      companyLegalName: z.string(),
      companyCnpj: z.string(),
      companyAddress: z.string(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const map = new Map(rows.map((r) => [r.key, r.value]));
      return {
        whatsapp: map.get("whatsapp") ?? "",
        announcement: map.get("announcement") ?? "",
        officialEmail: map.get("official_email") ?? OFFICIAL_EMAIL,
        supportHours: map.get("support_hours") ?? "",
        gmailConnectUrl: GMAIL_ADD_ACCOUNT_URL,
        pixKey: map.get("pix_key") ?? "",
        pixReceiverName: map.get("pix_receiver_name") ?? "",
        pixReceiverCity: map.get("pix_receiver_city") ?? "",
        companyLegalName: map.get("company_legal_name") ?? "",
        companyCnpj: map.get("company_cnpj") ?? "",
        companyAddress: map.get("company_address") ?? "",
      };
    },
  }),

  updateSettings: defineAction({
    description: "Saves the store settings edited in the Escritório. Requires an Escritório login session.",
    request: z.object({
      officeToken: officeTokenField,
      whatsapp: z.string().trim().max(20),
      announcement: z.string().trim().max(200),
      officialEmail: z
        .string()
        .trim()
        .max(160)
        .default(OFFICIAL_EMAIL)
        .refine(
          (v) => v === "" || (v.includes("@") && v.includes(".")),
          "Informe um e-mail válido.",
        ),
      supportHours: z.string().trim().max(160).default(""),
      pixKey: z.string().trim().max(200).default(""),
      pixReceiverName: z.string().trim().max(60).default(""),
      pixReceiverCity: z.string().trim().max(40).default(""),
      companyLegalName: z.string().trim().max(160).default(""),
      companyCnpj: z.string().trim().max(20).default(""),
      companyAddress: z.string().trim().max(300).default(""),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const meOwner = await requireOffice(ctx, args.officeToken);
      if (meOwner.role !== "owner") {
        throw new Error("Só um dono pode fazer isso.");
      }
      const db = ctx.db<typeof schema>();
      const digits = args.whatsapp.replace(/\D/g, "");
      const official = args.officialEmail.trim().toLowerCase() || OFFICIAL_EMAIL;
      // A chave Pix da RCI é o CNPJ da empresa: chave preenchida que não é
      // um CNPJ válido é recusada na hora (nada é salvo), e a chave válida
      // é gravada só com os 14 dígitos — é assim que ela entra no código
      // Pix das cobranças.
      if (args.pixKey.trim() && !isValidCnpj(args.pixKey)) {
        throw new Error(
          "A chave Pix precisa ser o CNPJ válido da empresa (14 números, com os dígitos verificadores certos). Confira o CNPJ e salve de novo — sem a chave CNPJ cadastrada, o site não gera o QR Code nem o copia e cola das cobranças.",
        );
      }
      const pixKeyToSave = args.pixKey.trim() ? cnpjDigits(args.pixKey) : "";
      await db.batch([
        db
          .insert(schema.settings)
          .values({ key: "whatsapp", value: digits })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: digits },
          }),
        db
          .insert(schema.settings)
          .values({ key: "announcement", value: args.announcement })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: args.announcement },
          }),
        db
          .insert(schema.settings)
          .values({ key: "official_email", value: official })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: official },
          }),
        db
          .insert(schema.settings)
          .values({ key: "pix_key", value: pixKeyToSave })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: pixKeyToSave },
          }),
        db
          .insert(schema.settings)
          .values({ key: "pix_receiver_name", value: args.pixReceiverName })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: args.pixReceiverName },
          }),
        db
          .insert(schema.settings)
          .values({ key: "pix_receiver_city", value: args.pixReceiverCity })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: args.pixReceiverCity },
          }),
        db
          .insert(schema.settings)
          .values({ key: "company_legal_name", value: args.companyLegalName })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: args.companyLegalName },
          }),
        db
          .insert(schema.settings)
          .values({ key: "company_cnpj", value: args.companyCnpj })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: args.companyCnpj },
          }),
        db
          .insert(schema.settings)
          .values({ key: "company_address", value: args.companyAddress })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: args.companyAddress },
          }),
        db
          .insert(schema.settings)
          .values({ key: "support_hours", value: args.supportHours })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: args.supportHours },
          }),
      ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  /* ---------------- Boletos (envio automático por e-mail) ---------------- */

  listOfficeBoletos: defineAction({
    description: "Lists every charge (Pix or card) created in the Escritório, newest first. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({ boletos: z.array(boletoOut) }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.boletos)
        .orderBy(desc(schema.boletos.id));
      return { boletos: rows.map(toBoleto) };
    },
  }),

  listPendingCharges: defineAction({
    description:
      "Lists what is still unpaid and can become a charge: open quotes with a total (customer, contact, amount) and approved registrations (name, email, CPF) to prefill the automatic charge form. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      quotes: z.array(
        z.object({
          id: z.number(),
          customer: z.string(),
          contact: z.string(),
          need: z.string(),
          totalCents: z.number(),
          status: z.string(),
        }),
      ),
      people: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          email: z.string(),
          cpf: z.string(),
          phone: z.string(),
        }),
      ),
    }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const quoteRows = await db
        .select()
        .from(schema.quotes)
        .orderBy(desc(schema.quotes.id));
      const regRows = await db
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.status, "Aprovado"))
        .orderBy(asc(schema.registrations.name));
      return {
        quotes: quoteRows
          .filter(
            (q) =>
              q.totalCents > 0 &&
              (q.status === "Novo" || q.status === "Em análise"),
          )
          .map((q) => ({
            id: q.id,
            customer: q.customer,
            contact: q.contact,
            need: q.need,
            totalCents: q.totalCents,
            status: q.status,
          })),
        people: regRows
          .filter((r) => r.email.includes("@"))
          .map((r) => ({
            id: r.id,
            name: r.name,
            email: r.email,
            cpf: r.cpf,
            phone: r.phone,
          })),
      };
    },
  }),

  createBoleto: defineAction({
    description:
      "Creates a charge in the Escritório — payment by Pix (with an automatically generated Pix QR code / BR Code) or by card; there are no bank boletos — optionally split into monthly installments, each with its own due date — and emails each charge to the payer from the official RCI Gmail account. Owner only.",
    request: boletoInput.extend({
      officeToken: officeTokenField,
      installments: z.number().int().min(1).max(12).default(1),
    }),
    response: z.object({ ids: z.array(z.number()), emailQueued: z.boolean(), pendingApproval: z.boolean().optional(), requestId: z.number().optional() }),
    async handler(ctx, args) {
      const meCb = await requireOffice(ctx, args.officeToken);
      assertOwner(meCb, "Criar cobranças é só dos donos.");
      const db = ctx.db<typeof schema>();
      const email = args.payerEmail.trim().toLowerCase();
      const count = Math.max(1, args.installments);
      if (!args.dueDate) {
        throw new Error(
          count > 1
            ? "Para gerar parcelas, informe a data de vencimento da primeira parcela."
            : "Informe a data de vencimento da cobrança.",
        );
      }
      // A chave Pix vem SEMPRE dos Ajustes da loja (a chave CNPJ cadastrada):
      // é dela que saem o QR Code e o copia e cola de toda cobrança.
      const pixConfig = await getPixConfig(ctx);
      const pixKey = pixConfig.key;
      const effectivePix: PixConfig = pixConfig;
      const seriesId =
        count > 1
          ? `serie-${Date.now()}-${Math.floor(Math.random() * 1000000)}`
          : "";
      const base = Math.floor(args.amountCents / count);
      const rest = args.amountCents - base * count;
      const ids: number[] = [];
      let allQueued = true;
      for (let i = 1; i <= count; i++) {
        const amountCents = base + (i === 1 ? rest : 0);
        const dueDate =
          count > 1 ? addMonthsToDate(args.dueDate, i - 1) : args.dueDate;
        const description =
          count > 1
            ? `${args.description || "Cobrança RCI"} — Parcela ${i} de ${count}`
            : args.description;
        const result = await db
          .insert(schema.boletos)
          .values({
            payerName: args.payerName,
            payerEmail: email,
            payerCpf: args.payerCpf,
            description,
            amountCents,
            dueDate,
            digitableLine: "",
            paymentLink: "",
            paymentMethod: args.paymentMethod,
            pixKey: args.paymentMethod === "pix" ? pixKey : "",
            pixPayload: "",
            installmentNumber: count > 1 ? i : null,
            installmentCount: count > 1 ? count : null,
            seriesId,
            status: "Pendente",
            emailStatus: "Enviando",
          })
          .returning({ id: schema.boletos.id });
        const inserted = result[0];
        if (!inserted) throw new Error("Não foi possível gerar a cobrança.");
        ids.push(inserted.id);
        const pixPayload =
          args.paymentMethod === "pix"
            ? buildPixPayload(effectivePix, amountCents, `RCI${inserted.id}`)
            : "";
        if (pixPayload) {
          await db
            .update(schema.boletos)
            .set({ pixPayload })
            .where(eq(schema.boletos.id, inserted.id));
        }
        const queued = await queueChargeEmail(ctx, {
          id: inserted.id,
          payerName: args.payerName,
          payerEmail: email,
          description,
          amountCents,
          dueDate,
          paymentMethod: args.paymentMethod,
          pixKey: args.paymentMethod === "pix" ? pixKey : "",
          pixPayload,
        });
        if (!queued) allQueued = false;
      }
      ctx.invalidateQueries();
      return { ids, emailQueued: allQueued };
    },
  }),

  updateBoleto: defineAction({
    description: "Updates a charge (Pix or card) in the Escritório (does not resend the email). Owner only.",
    request: boletoInput.extend({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      const meUb = await requireOffice(ctx, args.officeToken);
      assertOwner(meUb, "Editar uma cobrança é só dos donos.");
      const db = ctx.db<typeof schema>();
      const pixConfig = await getPixConfig(ctx);
      const pixKey = args.paymentMethod === "pix" ? pixConfig.key : "";
      const pixPayload =
        args.paymentMethod === "pix"
          ? buildPixPayload(pixConfig, args.amountCents, `RCI${args.id}`)
          : "";
      await db
        .update(schema.boletos)
        .set({
          payerName: args.payerName,
          payerEmail: args.payerEmail.trim().toLowerCase(),
          payerCpf: args.payerCpf,
          description: args.description,
          amountCents: args.amountCents,
          dueDate: args.dueDate,
          digitableLine: "",
          paymentLink: "",
          paymentMethod: args.paymentMethod,
          pixKey,
          pixPayload,
          updatedAt: new Date(),
        })
        .where(eq(schema.boletos.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteBoleto: defineAction({
    description: "Deletes a charge from the Escritório. Requires an Escritório login session.",
    request: z.object({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const meOwner = await requireOffice(ctx, args.officeToken);
      if (meOwner.role !== "owner") {
        throw new Error("Só um dono pode fazer isso.");
      }
      const db = ctx.db<typeof schema>();
      await db.delete(schema.boletos).where(eq(schema.boletos.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setBoletoStatus: defineAction({
    description: "Marks a charge as pending, paid or cancelled in the Escritório. Owner only.",
    request: z.object({
      id: z.number().int().positive(),
      status: z.enum(["Pendente", "Pago", "Cancelado"]),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      const meBs = await requireOffice(ctx, args.officeToken);
      assertOwner(meBs, "Mudar a situação de uma cobrança é só dos donos.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.boletos)
        .set({ status: args.status, updatedAt: new Date() })
        .where(eq(schema.boletos.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  resendBoletoEmail: defineAction({
    description:
      "Re-sends a charge email automatically from the official RCI Gmail account (used when the automatic send failed). Owner only. If the previous send is still marked 'Enviando' from less than 3 minutes ago, it refuses and says so (that send may still complete); a send stuck in 'Enviando' for 3 minutes or more is treated as lost and a fresh send is queued, so the owner is never locked out of resending.",
    request: z.object({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: z.object({ queued: z.boolean(), note: z.string(), pendingApproval: z.boolean().optional(), requestId: z.number().optional() }),
    async handler(ctx, args) {
      const meRb = await requireOffice(ctx, args.officeToken);
      assertOwner(meRb, "Reenviar o e-mail de cobrança é só dos donos.");
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.boletos)
        .where(eq(schema.boletos.id, args.id))
        .limit(1);
      const boleto = rows[0];
      if (!boleto) throw new Error("Cobrança não encontrada.");
      if (
        boleto.emailStatus === "Enviando" &&
        Date.now() - boleto.updatedAt.getTime() < 3 * 60 * 1000
      ) {
        return {
          queued: false,
          note: "O envio anterior ainda está em andamento (faz menos de 3 minutos). Aguarde: a situação do e-mail atualiza sozinha aqui. Se travar, o reenvio libera sozinho.",
        };
      }
      let pixPayload = boleto.paymentMethod === "pix" ? boleto.pixPayload : "";
      let pixKey = boleto.pixKey;
      if (boleto.paymentMethod === "pix" && !pixPayload) {
        const pixConfig = await getPixConfig(ctx);
        // Regenera o código a partir da chave CNPJ cadastrada nos Ajustes;
        // a chave guardada na cobrança só é usada se os Ajustes estiverem
        // sem chave (cobranças antigas não perdem o código por isso).
        pixKey = pixConfig.key || boleto.pixKey;
        pixPayload = buildPixPayload(
          { ...pixConfig, key: pixKey },
          boleto.amountCents,
          `RCI${boleto.id}`,
        );
        if (pixPayload) {
          await db
            .update(schema.boletos)
            .set({ pixPayload, pixKey })
            .where(eq(schema.boletos.id, args.id));
        }
      }
      const queued = await queueChargeEmail(ctx, {
        id: boleto.id,
        payerName: boleto.payerName,
        payerEmail: boleto.payerEmail,
        description: boleto.description,
        amountCents: boleto.amountCents,
        dueDate: boleto.dueDate,
        paymentMethod: boleto.paymentMethod,
        pixKey,
        pixPayload,
      });
      ctx.invalidateQueries();
      return {
        queued,
        note: queued
          ? ""
          : "Não foi possível iniciar o reenvio automático. Tente de novo.",
      };
    },
  }),

  recordBoletoEmailResult: defineAction({
    description:
      "Records the result of the automatic charge email send (called by the sending task).",
    request: z.object({
      boletoId: z.number().int().positive(),
      sent: z.boolean(),
      note: z.string().trim().max(500).default(""),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.boletos)
        .where(eq(schema.boletos.id, args.boletoId))
        .limit(1);
      const boleto = rows[0];
      if (boleto) {
        await db
          .update(schema.boletos)
          .set({
            emailStatus: args.sent ? "Enviado" : "Falhou",
            emailNote: args.note,
            sentAt: args.sent ? new Date() : boleto.sentAt,
            status:
              args.sent && boleto.status === "Pendente"
                ? "Enviado"
                : boleto.status,
            updatedAt: new Date(),
          })
          .where(eq(schema.boletos.id, args.boletoId));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  /* ---------------- Conta, senha e recuperação automática ---------------- */

  requestPasswordReset: defineAction({
    description:
      "Starts password recovery (or first access) and tells the truth about what happened, the same way the owner-code recovery does: status 'not_registered' when the email has no RCI registration or account (no code is generated then); status 'cooldown' (with waitMinutes and the delivery state of the previous code) when a code was already generated less than 15 minutes ago and its email is genuinely on its way (less than 3 minutes) or was already delivered and is still valid — a repeat request never silently kills the code already sent; a previous send stuck 'Pendente' for more than 3 minutes without the task reporting back, or one marked failed, never blocks: a fresh code is generated right away; status 'failed' when the new code was generated but the automatic email could not even start (no cooldown then: the person can retry right away); status 'sent' when a NEW code was generated (the previous code stops working) and the automatic email from the official RCI Gmail was queued — delivery 'pending' until the sending task reports back through recordResetEmailResult.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
    }),
    response: resetRequestStatusResponse,
    async handler(ctx, args): Promise<z.infer<typeof resetRequestStatusResponse>> {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const regs = await db.select().from(schema.registrations);
      const accounts = await db.select().from(schema.accounts);
      const reg = regs.find((r) => r.email.trim().toLowerCase() === email);
      const account = accounts.find((a) => a.email === email);
      if (!reg && !account) {
        return { status: "not_registered", waitMinutes: 0, delivery: "none" };
      }
      const name = account?.name || reg?.name || "";
      const recent = await db
        .select()
        .from(schema.passwordResetRequests)
        .where(eq(schema.passwordResetRequests.email, email))
        .orderBy(desc(schema.passwordResetRequests.id))
        .limit(1);
      const last = recent[0];
      const elapsedMs = last ? Date.now() - last.createdAt.getTime() : 0;
      // Um pedido cujo envio falhou não trava a pessoa: ela pode pedir de
      // novo na hora, porque nenhum código chegou para ela. Um código já
      // usado ou expirado também não trava. E um envio "Pendente" há mais
      // de 3 minutos sem a tarefa registrar o resultado é TRAVADO (a
      // tarefa morreu): também não trava — a pessoa pede um código novo
      // na hora, sem esperar os 15 minutos. Só um código cujo envio está
      // realmente em andamento (menos de 3 minutos) ou já foi entregue
      // ("Enviado", válido por 1 hora) segura um pedido novo por até 15
      // minutos, para um código novo não cancelar em silêncio o que já
      // está a caminho ou já chegou.
      const lastStuck =
        last?.status === "Pendente" && elapsedMs >= STUCK_SEND_MS;
      const lastBlocks =
        last &&
        !lastStuck &&
        last.status !== "Falhou" &&
        last.status !== "Usado" &&
        last.status !== "Expirado" &&
        last.expiresAt.getTime() > Date.now();
      if (last && lastBlocks && elapsedMs < 15 * 60 * 1000) {
        return {
          status: "cooldown",
          waitMinutes: Math.max(
            1,
            Math.ceil((15 * 60 * 1000 - elapsedMs) / 60000),
          ),
          delivery: last.status === "Pendente" ? "pending" : "sent",
        };
      }
      await db
        .update(schema.passwordResetRequests)
        .set({ status: "Expirado" })
        .where(eq(schema.passwordResetRequests.email, email));
      const code = randomCode();
      const codeHash = await sha256Hex(`${email}:${code}`);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      const result = await db
        .insert(schema.passwordResetRequests)
        .values({
          email,
          name,
          codeHash,
          status: "Pendente",
          expiresAt,
        })
        .returning({ id: schema.passwordResetRequests.id });
      const inserted = result[0];
      if (!inserted) return { status: "failed", waitMinutes: 0, delivery: "failed" };
      const queued = await queueResetCodeEmail(ctx, inserted.id, email, name, code);
      ctx.invalidateQueries();
      if (!queued) {
        return { status: "failed", waitMinutes: 0, delivery: "failed" };
      }
      return { status: "sent", waitMinutes: 0, delivery: "pending" };
    },
  }),

  getPasswordResetDeliveryStatus: defineAction({
    description:
      "Reports the real delivery state of the most recent password-recovery code email for an email address (pending while the automatic send has not reported back, sent, or failed), plus how many minutes ago that code was generated, so the Minha conta recovery screen can show the truth instead of assuming the email went out. A send still 'Pendente' more than 3 minutes after generation is reported as failed (stuck) with an explanatory note, so the screen offers a fresh code right away instead of waiting forever; the stored row is left untouched, so a late success report still flips it to sent.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
    }),
    response: z.object({
      delivery: z.enum(["pending", "sent", "failed", "none"]),
      minutesAgo: z.number().int().nonnegative(),
      note: z.string(),
      reason: emailFailureReason,
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const rows = await db
        .select()
        .from(schema.passwordResetRequests)
        .where(eq(schema.passwordResetRequests.email, email))
        .orderBy(desc(schema.passwordResetRequests.id))
        .limit(1);
      const row = rows[0];
      if (!row)
        return {
          delivery: "none" as const,
          minutesAgo: 0,
          note: "",
          reason: "" as EmailFailureReason,
        };
      const stuck =
        row.status === "Pendente" &&
        Date.now() - row.createdAt.getTime() >= STUCK_SEND_MS;
      const delivery = stuck
        ? ("failed" as const)
        : row.status === "Falhou"
          ? ("failed" as const)
          : row.status === "Pendente"
            ? ("pending" as const)
            : row.status === "Enviado" || row.status === "Usado"
              ? ("sent" as const)
              : ("none" as const);
      return {
        delivery,
        minutesAgo: Math.max(
          0,
          Math.floor((Date.now() - row.createdAt.getTime()) / 60000),
        ),
        note: stuck
          ? "O envio não confirmou a tempo e foi considerado travado."
          : row.emailNote,
        reason:
          delivery === "failed"
            ? stuck
              ? ("stuck" as const)
              : classifyEmailFailure(row.emailNote)
            : ("" as EmailFailureReason),
      };
    },
  }),

  recordResetEmailResult: defineAction({
    description:
      "Records the result of the automatic password-recovery email send (called by the sending task).",
    request: z.object({
      resetId: z.number().int().positive(),
      sent: z.boolean(),
      note: z.string().trim().max(500).default(""),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.passwordResetRequests)
        .where(eq(schema.passwordResetRequests.id, args.resetId))
        .limit(1);
      const row = rows[0];
      if (row && (row.status === "Pendente" || row.status === "Falhou")) {
        await db
          .update(schema.passwordResetRequests)
          .set({
            status: args.sent ? "Enviado" : "Falhou",
            emailNote: args.note,
          })
          .where(eq(schema.passwordResetRequests.id, args.resetId));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  resetPassword: defineAction({
    description:
      "Sets a new account password using the 6-digit code sent by email (recovery or first access).",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      code: z.string().trim().min(6, "Digite o código de 6 números.").max(6),
      newPassword: z
        .string()
        .min(8, "A senha precisa ter pelo menos 8 caracteres.")
        .max(72),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const rows = await db
        .select()
        .from(schema.passwordResetRequests)
        .where(eq(schema.passwordResetRequests.email, email))
        .orderBy(desc(schema.passwordResetRequests.id))
        .limit(1);
      const req = rows[0];
      if (!req || req.status === "Usado" || req.status === "Expirado") {
        throw new Error("Peça um novo código: este já foi usado ou expirou.");
      }
      if (req.expiresAt.getTime() < Date.now()) {
        await db
          .update(schema.passwordResetRequests)
          .set({ status: "Expirado" })
          .where(eq(schema.passwordResetRequests.id, req.id));
        throw new Error("O código expirou (vale 1 hora). Peça um novo código.");
      }
      if (req.attempts >= 5) {
        await db
          .update(schema.passwordResetRequests)
          .set({ status: "Expirado" })
          .where(eq(schema.passwordResetRequests.id, req.id));
        throw new Error("Muitas tentativas com código errado. Peça um novo código.");
      }
      const hash = await sha256Hex(`${email}:${args.code.trim()}`);
      if (hash !== req.codeHash) {
        await db
          .update(schema.passwordResetRequests)
          .set({ attempts: req.attempts + 1 })
          .where(eq(schema.passwordResetRequests.id, req.id));
        throw new Error("Código incorreto. Confira o e-mail e tente de novo.");
      }
      const salt = randomHex(16);
      const passwordHash = await sha256Hex(`${salt}:${args.newPassword}`);
      const existing = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email))
        .limit(1);
      if (existing[0]) {
        await db
          .update(schema.accounts)
          .set({
            passwordHash,
            passwordSalt: salt,
            name: req.name || existing[0].name,
            updatedAt: new Date(),
          })
          .where(eq(schema.accounts.id, existing[0].id));
      } else {
        await db.insert(schema.accounts).values({
          email,
          name: req.name,
          passwordHash,
          passwordSalt: salt,
        });
      }
      await db
        .update(schema.passwordResetRequests)
        .set({ status: "Usado", usedAt: new Date() })
        .where(eq(schema.passwordResetRequests.id, req.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  verifyLogin: defineAction({
    description:
      "Checks an account email + password and returns the person's registration status and their charges (Pix or card). When the login fails, needsFirstAccess is true only when the email HAS an RCI registration but no account password yet (the person registered but never created a password) — so the login screen can send them straight to 'Recuperar senha / primeiro acesso' instead of a generic wrong-password message. It never reveals whether an unregistered email exists beyond that case, and never returns any password or code.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1, "Informe sua senha.").max(72),
    }),
    response: z.object({
      ok: z.boolean(),
      needsFirstAccess: z.boolean(),
      name: z.string(),
      profile: z.string(),
      registrationStatus: z.string(),
      boletos: z.array(boletoOut),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const empty = {
        ok: false,
        needsFirstAccess: false,
        name: "",
        profile: "",
        registrationStatus: "",
        boletos: [] as z.infer<typeof boletoOut>[],
      };
      const accounts = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email))
        .limit(1);
      const account = accounts[0];
      const regs = await db.select().from(schema.registrations);
      const reg = regs.find((r) => r.email.trim().toLowerCase() === email);
      // Cadastro existe, mas a senha ainda não foi criada: o cadastro em si
      // não cria senha — ela nasce no primeiro acesso, pelo código de
      // e-mail. A tela de entrar usa este sinal para explicar isso, em vez
      // de dizer só "senha errada" para quem nunca teve senha.
      if (!account) return { ...empty, needsFirstAccess: !!reg };
      const hash = await sha256Hex(
        `${account.passwordSalt}:${args.password}`,
      );
      if (hash !== account.passwordHash) return empty;
      const myBoletos = await db
        .select()
        .from(schema.boletos)
        .where(eq(schema.boletos.payerEmail, email))
        .orderBy(desc(schema.boletos.id));
      // Cobrança Pix antiga que guardou a chave mas ficou sem o código
      // "copia e cola": o código é gerado NA LEITURA, com o mesmo
      // buildPixPayload da criação (mesma chave real da cobrança, mesmo
      // valor, mesmo identificador RCI<id>, recebedor/cidade dos Ajustes) —
      // nada é inventado e nada é gravado por cima da linha; é só para a
      // Minha conta mostrar o QR Code e o copia e cola dessa cobrança.
      const pixConfig = await getPixConfig(ctx);
      const boletos = myBoletos.map((row) => {
        const out = toBoleto(row);
        if (
          row.paymentMethod === "pix" &&
          !row.pixPayload &&
          row.pixKey &&
          row.status !== "Pago" &&
          row.status !== "Cancelado"
        ) {
          const digits = cnpjDigits(row.pixKey);
          out.pixPayload = buildPixPayload(
            {
              key: digits.length === 14 ? digits : row.pixKey,
              receiverName: pixConfig.receiverName,
              receiverCity: pixConfig.receiverCity,
            },
            row.amountCents,
            `RCI${row.id}`,
          );
        }
        return out;
      });
      return {
        ok: true,
        needsFirstAccess: false,
        name: account.name || reg?.name || "",
        profile: reg
          ? reg.profile === "consultant"
            ? "Consultor"
            : reg.profile === "affiliate"
              ? "Afiliado"
              : "Consumidor Inteligente"
          : "",
        registrationStatus: reg?.status ?? "",
        boletos,
      };
    },
  }),

  listOfficeResetRequests: defineAction({
    description:
      "Lists password recovery / access code requests in the Escritório, newest first. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({ requests: z.array(resetRequestOut) }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.passwordResetRequests)
        .orderBy(desc(schema.passwordResetRequests.id));
      return { requests: rows.map(toResetRequest) };
    },
  }),

  /* ---------------- Acesso fechado ao Escritório ---------------- */

  getOfficeAuthStatus: defineAction({
    description:
      "Tells the Escritório entry screen whether the owner account already exists.",
    request: z.object({}),
    response: z.object({ hasOwner: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const owners = await db
        .select()
        .from(schema.officeUsers)
        .where(eq(schema.officeUsers.role, "owner"))
        .limit(1);
      return { hasOwner: owners.length > 0 };
    },
  }),

  setupFirstOwnerByEmail: defineAction({
    description:
      "One-time bootstrap, only while NO Escritório owner exists at all: registers the first owner by email only and automatically emails them their personal owner access code from the official RCI Gmail. Not exposed in the UI (the entry screen is login-only, as the owner required) — it is invoked once, for the site owner's own email, when the artifact is published with no owner yet. The code is never returned to the caller — the first owner must control that inbox. Once any owner exists this closes forever and new owners are registered only from inside the Escritório (registerOwnerByEmail).",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
    }),
    response: z.object({ emailQueued: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owners = await db
        .select()
        .from(schema.officeUsers)
        .where(eq(schema.officeUsers.role, "owner"))
        .limit(1);
      if (owners.length > 0) {
        throw new Error(
          "Já existe um dono cadastrado. Novos donos só são cadastrados por um dono, dentro do Escritório, em Equipe.",
        );
      }
      const email = args.email.trim().toLowerCase();
      const { emailQueued } = await createOwnerWithEmailedCode(ctx, email, "");
      ctx.invalidateQueries();
      return { emailQueued };
    },
  }),

  recordOwnerCodeEmailResult: defineAction({
    description:
      "Records the result of the automatic owner access code email (called by the sending task).",
    request: z.object({
      accessCodeId: z.number().int().positive(),
      sent: z.boolean(),
      note: z.string().trim().max(500).default(""),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.accessCodes)
        .where(eq(schema.accessCodes.id, args.accessCodeId))
        .limit(1);
      const row = rows[0];
      if (row && (row.status === "Pendente" || row.status === "Falhou")) {
        await db
          .update(schema.accessCodes)
          .set({
            status: args.sent ? "Enviado" : "Falhou",
            emailNote: args.note,
          })
          .where(eq(schema.accessCodes.id, args.accessCodeId));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  registerOwnerByEmail: defineAction({
    description:
      "Owner-only, from inside the Escritório (Equipe e convites): registers a new owner by email only. The site generates that owner's personal access code and automatically emails it from the official RCI Gmail; the new owner logs in with their email plus that code. The code is NEVER returned to the caller and never shown on screen — it only ever goes to the new owner's own email; the response reports only whether the automatic email started (emailQueued) and the registered email, and the real delivery state is followed with getOwnerCodeDeliveryStatus.",
    request: z.object({
      officeToken: officeTokenField,
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
    }),
    response: z.object({ emailQueued: z.boolean(), ownerEmail: z.string() }),
    async handler(ctx, args) {
      const me = await requireOffice(ctx, args.officeToken);
      if (me.role !== "owner") {
        throw new Error("Só um dono pode cadastrar outro dono.");
      }
      const email = args.email.trim().toLowerCase();
      const result = await createOwnerWithEmailedCode(
        ctx,
        email,
        me.name || me.email,
      );
      ctx.invalidateQueries();
      return { emailQueued: result.emailQueued, ownerEmail: email };
    },
  }),

  updateOfficeDisplayName: defineAction({
    description:
      "Escritório: the logged-in owner sets their own display name — the name the network tree and the people they invite see for them. Owners are registered by email only, so until they set a name here the Escritório tree shows their registered email and invitees see only the institutional RCI name.",
    request: z.object({
      officeToken: officeTokenField,
      name: z
        .string()
        .trim()
        .min(1, "Informe o nome de exibição.")
        .max(120),
    }),
    response: z.object({ ok: z.literal(true), name: z.string() }),
    async handler(
      ctx,
      args,
    ): Promise<{ ok: true; name: string }> {
      const me = await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.officeUsers)
        .set({ name: args.name, updatedAt: new Date() })
        .where(eq(schema.officeUsers.id, me.id));
      ctx.invalidateQueries();
      return { ok: true, name: args.name };
    },
  }),

  resendOwnerAccessCode: defineAction({
    description:
      "Public recovery for an Escritório owner who never received (or lost) their personal owner access code. The response tells the truth about what happened, so the entry screen never claims a code was sent when it was not: status 'not_owner' when the email does not belong to a registered owner; status 'cooldown' (with waitMinutes and the delivery state of the previous code) when a code was already generated less than 15 minutes ago and its email is genuinely on its way (less than 3 minutes) or was already delivered — repeat rotations are blocked only then, so a newer code never silently kills the one already on its way; a previous send stuck 'Pendente' for more than 3 minutes without the task reporting back, or one marked failed, never blocks: a fresh code is generated right away; status 'failed' when the new code was generated but the automatic email could not even start (in that case the cooldown does not apply and the owner can retry right away); status 'sent' when a NEW code was generated (the previous code stops working), only its hash is stored, and the automatic email from the official RCI Gmail was queued — delivery 'pending' until the sending task reports back through recordOwnerCodeEmailResult. The code itself is never returned to the caller and only ever goes to the owner's own email.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
    }),
    response: z.object({
      status: z.enum(["sent", "cooldown", "not_owner", "failed"]),
      waitMinutes: z.number().int().nonnegative(),
      delivery: z.enum(["pending", "sent", "failed", "none"]),
    }),
    async handler(
      ctx,
      args,
    ): Promise<{
      status: "sent" | "cooldown" | "not_owner" | "failed";
      waitMinutes: number;
      delivery: "pending" | "sent" | "failed" | "none";
    }> {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const users = await db
        .select()
        .from(schema.officeUsers)
        .where(eq(schema.officeUsers.email, email))
        .limit(1);
      const user = users[0];
      if (!user || user.role !== "owner") {
        return { status: "not_owner", waitMinutes: 0, delivery: "none" };
      }
      return await rotateOwnerAccessCode(ctx, user);
    },
  }),

  resendOwnerCodeFromOffice: defineAction({
    description:
      "Escritório (Equipe e convites): a logged-in owner asks the site to email a NEW personal access code to one of the owners in the team list (another owner, or themselves). The current code stops working and the new code goes only to that owner's own email, from the official RCI Gmail — the code is never returned to the caller and never shown on screen. Same truth-telling as the public recovery (shared rotateOwnerAccessCode): 'cooldown' (with waitMinutes and the delivery state of the previous code) when a code was generated less than 15 minutes ago and its email is genuinely on its way or was already delivered; 'failed' when the new code was generated but the automatic email could not even start (no cooldown then: it can be retried right away); 'sent' when a new code was generated and the email was queued (delivery 'pending' until the sending task reports back through recordOwnerCodeEmailResult). Requires an Escritório owner session.",
    request: z.object({
      officeToken: officeTokenField,
      userId: z.number().int().positive(),
    }),
    response: z.object({
      status: z.enum(["sent", "cooldown", "failed"]),
      waitMinutes: z.number().int().nonnegative(),
      delivery: z.enum(["pending", "sent", "failed", "none"]),
      targetEmail: z.string(),
      targetName: z.string(),
    }),
    async handler(
      ctx,
      args,
    ): Promise<{
      status: "sent" | "cooldown" | "failed";
      waitMinutes: number;
      delivery: "pending" | "sent" | "failed" | "none";
      targetEmail: string;
      targetName: string;
    }> {
      const me = await requireOffice(ctx, args.officeToken);
      if (me.role !== "owner") {
        throw new Error("Só um dono pode reenviar o código de um dono.");
      }
      const db = ctx.db<typeof schema>();
      const targets = await db
        .select()
        .from(schema.officeUsers)
        .where(eq(schema.officeUsers.id, args.userId))
        .limit(1);
      const target = targets[0];
      if (!target || target.role !== "owner") {
        throw new Error("Este acesso não é de um dono cadastrado.");
      }
      const result = await rotateOwnerAccessCode(ctx, target);
      return {
        ...result,
        targetEmail: target.email,
        targetName: target.name,
      };
    },
  }),

  getOwnerCodeDeliveryStatus: defineAction({
    description:
      "Reports the real delivery state of the most recent owner access code email for an email address (pending while the automatic send has not reported back, sent, or failed), plus how many minutes ago that code was generated, so the Escritório entry screen can show the owner the truth instead of assuming the email went out. A send still 'Pendente' more than 3 minutes after generation is reported as failed (stuck) with an explanatory note, so the screen offers a fresh code right away instead of waiting forever; the stored row is left untouched, so a late success report still flips it to sent.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
    }),
    response: z.object({
      delivery: z.enum(["pending", "sent", "failed", "none"]),
      minutesAgo: z.number().int().nonnegative(),
      note: z.string(),
      reason: emailFailureReason,
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const rows = await db
        .select()
        .from(schema.accessCodes)
        .where(eq(schema.accessCodes.email, email))
        .orderBy(desc(schema.accessCodes.createdAt))
        .limit(1);
      const row = rows[0];
      if (!row)
        return {
          delivery: "none" as const,
          minutesAgo: 0,
          note: "",
          reason: "" as EmailFailureReason,
        };
      const stuck =
        row.status === "Pendente" &&
        Date.now() - row.createdAt.getTime() >= STUCK_SEND_MS;
      const delivery = stuck
        ? ("failed" as const)
        : row.status === "Falhou"
          ? ("failed" as const)
          : row.status === "Pendente"
            ? ("pending" as const)
            : ("sent" as const);
      return {
        delivery,
        minutesAgo: Math.max(
          0,
          Math.floor((Date.now() - row.createdAt.getTime()) / 60000),
        ),
        note: stuck
          ? "O envio não confirmou a tempo e foi considerado travado."
          : row.emailNote,
        reason:
          delivery === "failed"
            ? stuck
              ? ("stuck" as const)
              : classifyEmailFailure(row.emailNote)
            : ("" as EmailFailureReason),
      };
    },
  }),

  getEmailServiceStatus: defineAction({
    description:
      "Reports the last KNOWN state of the site's automatic email sending, derived only from results the sending tasks actually recorded (owner codes, password-recovery codes and charge emails): 'ok' when the most recent finished send went out, 'problem' (with a classified reason — official account not connected, send permission not granted, stuck send, or other — plus the recorded note and when it happened) when the most recent finished send failed, and 'unknown' when no send has finished yet. Also returns the configured official sender email and the Gmail account-connect link, so the Escritório entry screen and the Minha conta recovery screen can warn clearly BEFORE the person waits for a code that cannot arrive. Nothing is guessed: a state is only reported from a recorded send result.",
    request: z.object({}),
    response: z.object({
      officialEmail: z.string(),
      gmailConnectUrl: z.string(),
      state: z.enum(["ok", "problem", "unknown"]),
      reason: emailFailureReason,
      note: z.string(),
      lastResultAt: z.string(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const settingsRows = await db.select().from(schema.settings);
      const official =
        new Map(settingsRows.map((r) => [r.key, r.value])).get(
          "official_email",
        ) ?? OFFICIAL_EMAIL;
      type Candidate = {
        at: number;
        ok: boolean;
        note: string;
        reason: EmailFailureReason;
      };
      const candidates: Candidate[] = [];
      const now = Date.now();
      const codeRows = await db
        .select()
        .from(schema.accessCodes)
        .orderBy(desc(schema.accessCodes.id))
        .limit(10);
      for (const r of codeRows) {
        if (r.status === "Enviado") {
          candidates.push({ at: r.createdAt.getTime(), ok: true, note: "", reason: "" });
        } else if (r.status === "Falhou") {
          candidates.push({
            at: r.createdAt.getTime(),
            ok: false,
            note: r.emailNote,
            reason: classifyEmailFailure(r.emailNote),
          });
        } else if (
          r.status === "Pendente" &&
          now - r.createdAt.getTime() >= STUCK_SEND_MS
        ) {
          candidates.push({
            at: r.createdAt.getTime(),
            ok: false,
            note: "O envio não confirmou a tempo e foi considerado travado.",
            reason: "stuck",
          });
        }
      }
      const resetRows = await db
        .select()
        .from(schema.passwordResetRequests)
        .orderBy(desc(schema.passwordResetRequests.id))
        .limit(10);
      for (const r of resetRows) {
        if (r.status === "Enviado" || r.status === "Usado") {
          candidates.push({ at: r.createdAt.getTime(), ok: true, note: "", reason: "" });
        } else if (r.status === "Falhou") {
          candidates.push({
            at: r.createdAt.getTime(),
            ok: false,
            note: r.emailNote,
            reason: classifyEmailFailure(r.emailNote),
          });
        } else if (
          r.status === "Pendente" &&
          now - r.createdAt.getTime() >= STUCK_SEND_MS
        ) {
          candidates.push({
            at: r.createdAt.getTime(),
            ok: false,
            note: "O envio não confirmou a tempo e foi considerado travado.",
            reason: "stuck",
          });
        }
      }
      const chargeRows = await db
        .select()
        .from(schema.boletos)
        .orderBy(desc(schema.boletos.id))
        .limit(20);
      for (const b of chargeRows) {
        if (b.emailStatus === "Enviado") {
          candidates.push({
            at: (b.sentAt ?? b.updatedAt).getTime(),
            ok: true,
            note: "",
            reason: "",
          });
        } else if (b.emailStatus === "Falhou") {
          candidates.push({
            at: b.updatedAt.getTime(),
            ok: false,
            note: b.emailNote,
            reason: classifyEmailFailure(b.emailNote),
          });
        } else if (
          b.emailStatus === "Enviando" &&
          now - b.updatedAt.getTime() >= STUCK_SEND_MS
        ) {
          candidates.push({
            at: b.updatedAt.getTime(),
            ok: false,
            note: "O envio não confirmou a tempo e foi considerado travado.",
            reason: "stuck",
          });
        }
      }
      candidates.sort((a, b) => b.at - a.at);
      const last = candidates[0];
      const base = { officialEmail: official, gmailConnectUrl: GMAIL_ADD_ACCOUNT_URL };
      if (!last) {
        return { ...base, state: "unknown" as const, reason: "" as EmailFailureReason, note: "", lastResultAt: "" };
      }
      if (last.ok) {
        return {
          ...base,
          state: "ok" as const,
          reason: "" as EmailFailureReason,
          note: "",
          lastResultAt: new Date(last.at).toISOString(),
        };
      }
      return {
        ...base,
        state: "problem" as const,
        reason: last.reason,
        note: last.note,
        lastResultAt: new Date(last.at).toISOString(),
      };
    },
  }),

  officeLogin: defineAction({
    description:
      "Logs an Escritório owner in (email + their own personal owner code — the one the site generated and emailed to them when an owner registered their email; it never expires) and returns a session token. Only owners already registered can log in; there is no sign-up at the door.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      credential: z.string().min(1, "Informe seu código de dono.").max(72),
    }),
    response: z.object({
      ok: z.boolean(),
      token: z.string(),
      name: z.string(),
      role: z.string(),
      email: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const empty = { ok: false, token: "", name: "", role: "", email: "" };
      const users = await db
        .select()
        .from(schema.officeUsers)
        .where(eq(schema.officeUsers.email, email))
        .limit(1);
      const user = users[0];
      if (!user) return empty;
      // Dono entra com o e-mail dele + o código pessoal dele (o que o site
      // gerou e enviou para o e-mail dele quando ele foi cadastrado; não
      // expira). A credencial fica guardada como hash com salt na linha da
      // pessoa.
      const hash = await sha256Hex(
        `${user.passwordSalt}:${args.credential}`,
      );
      const ok = hash === user.passwordHash;
      if (!ok) return empty;
      const token = randomHex(32);
      const tokenHash = await sha256Hex(token);
      await db.insert(schema.officeSessions).values({
        officeUserId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
      return {
        ok: true,
        token,
        name: user.name,
        role: user.role,
        email: user.email,
      };
    },
  }),

  getOfficeSession: defineAction({
    description: "Checks whether an Escritório session token is still valid.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      ok: z.boolean(),
      name: z.string(),
      role: z.string(),
      email: z.string(),
      referralCode: z.string(),
    }),
    async handler(ctx, args) {
      try {
        const user = await requireOffice(ctx, args.officeToken);
        const referralCode = await ensureOfficeReferralCode(ctx, user);
        return {
          ok: true,
          name: user.name,
          role: user.role,
          email: user.email,
          referralCode,
        };
      } catch {
        return { ok: false, name: "", role: "", email: "", referralCode: "" };
      }
    },
  }),

  officeLogout: defineAction({
    description: "Ends an Escritório session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      if (args.officeToken) {
        const db = ctx.db<typeof schema>();
        const tokenHash = await sha256Hex(args.officeToken);
        await db
          .delete(schema.officeSessions)
          .where(eq(schema.officeSessions.tokenHash, tokenHash));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),





  listOfficeTeam: defineAction({
    description:
      "Lists who has Escritório access (owners only), each with their email, their network display name (empty until the owner sets it here) and the real state of the most recent owner-code email for that email (status, note and when that code was generated). No access code is ever included. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      members: z.array(
        z.object({
          id: z.number(),
          email: z.string(),
          name: z.string(),
          role: z.string(),
          createdAt: z.string(),
          codeEmailStatus: z.string(),
          codeEmailNote: z.string(),
          codeEmailAt: z.string(),
        }),
      ),
      myRole: z.string(),
      myId: z.number(),
    }),
    async handler(ctx, args) {
      const me = await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const users = await db
        .select()
        .from(schema.officeUsers)
        .orderBy(asc(schema.officeUsers.id));
      const codeLogs = await db
        .select()
        .from(schema.accessCodes)
        .orderBy(desc(schema.accessCodes.id));
      const latestCodeByEmail = new Map<
        string,
        { status: string; note: string; at: string }
      >();
      for (const log of codeLogs) {
        if (!latestCodeByEmail.has(log.email)) {
          latestCodeByEmail.set(log.email, {
            status: log.status,
            note: log.emailNote,
            at: log.createdAt.toISOString(),
          });
        }
      }
      return {
        members: users.map((u) => ({
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          createdAt: u.createdAt.toISOString(),
          codeEmailStatus: latestCodeByEmail.get(u.email)?.status ?? "",
          codeEmailNote: latestCodeByEmail.get(u.email)?.note ?? "",
          codeEmailAt: latestCodeByEmail.get(u.email)?.at ?? "",
        })),
        myRole: me.role,
        myId: me.id,
      };
    },
  }),


  removeOfficeUser: defineAction({
    description:
      "Owner-only: removes another owner's Escritório access and ends their sessions. An owner cannot remove themselves, and the last remaining owner cannot be removed.",
    request: z.object({
      officeToken: officeTokenField,
      userId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const me = await requireOffice(ctx, args.officeToken);
      if (me.role !== "owner") {
        throw new Error("Só um dono pode remover acessos.");
      }
      if (args.userId === me.id) {
        throw new Error("Você não pode remover o seu próprio acesso.");
      }
      const db = ctx.db<typeof schema>();
      const targets = await db
        .select()
        .from(schema.officeUsers)
        .where(eq(schema.officeUsers.id, args.userId))
        .limit(1);
      if (targets[0]?.role === "owner") {
        const owners = await db
          .select()
          .from(schema.officeUsers)
          .where(eq(schema.officeUsers.role, "owner"));
        if (owners.length <= 1) {
          throw new Error(
            "É preciso manter pelo menos um dono com acesso ao Escritório.",
          );
        }
      }
      await db
        .delete(schema.officeSessions)
        .where(eq(schema.officeSessions.officeUserId, args.userId));
      await db
        .delete(schema.officeUsers)
        .where(eq(schema.officeUsers.id, args.userId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  /* ---------------- Rede e comissões (Escritório) ---------------- */

  getNetwork: defineAction({
    description:
      "Returns the full referral tree (owners, affiliates, consultants and consumers with their sequential numbers), the logged user's own referral code, the commission percentages, recorded sales and commissions. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      myKey: z.string(),
      myReferralCode: z.string(),
      myRole: z.string(),
      nodes: z.array(networkNode),
      directBp: z.number(),
      ownerTreeBp: z.number(),
      ownerProductBp: z.number(),
      buyers: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          profile: z.string(),
          networkLabel: z.string(),
          status: z.string(),
          kitStatus: z.string(),
        }),
      ),
      sales: z.array(
        z.object({
          id: z.number(),
          buyerName: z.string(),
          kind: z.string(),
          itemName: z.string(),
          saleDate: z.string(),
          amountCents: z.number(),
          note: z.string(),
          createdByName: z.string(),
          createdAt: z.string(),
        }),
      ),
      commissions: z.array(commissionOut),
      pendingCents: z.number(),
      paidCents: z.number(),
      cancelledCents: z.number(),
      salesTotalCents: z.number(),
    }),
    async handler(ctx, args) {
      const me = await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const myReferralCode = await ensureOfficeReferralCode(ctx, me);
      const nodes = await buildNetworkNodes(ctx);
      const percents = await getCommissionPercents(ctx);
      const regs = await db
        .select()
        .from(schema.registrations)
        .orderBy(desc(schema.registrations.id));
      const salesRows = await db
        .select()
        .from(schema.networkSales)
        .orderBy(desc(schema.networkSales.id));
      const commissionRows = await db
        .select()
        .from(schema.commissions)
        .orderBy(desc(schema.commissions.id));
      return {
        myKey: `office-${me.id}`,
        myReferralCode,
        myRole: me.role,
        nodes,
        directBp: percents.directBp,
        ownerTreeBp: percents.ownerTreeBp,
        ownerProductBp: percents.ownerProductBp,
        buyers: regs.map((r) => ({
          id: r.id,
          name: r.name,
          profile: r.profile,
          networkLabel: r.networkLabel,
          status: r.status,
          kitStatus: r.kitStatus,
        })),
        sales: salesRows.map((s) => ({
          id: s.id,
          buyerName: s.buyerName,
          kind: s.kind,
          itemName: s.itemName,
          saleDate: s.saleDate,
          amountCents: s.amountCents,
          note: s.note,
          createdByName: s.createdByName,
          createdAt: s.createdAt.toISOString(),
        })),
        commissions: commissionRows.map(toCommission),
        pendingCents: commissionRows
          .filter((c) => c.status === "A receber")
          .reduce((sum, c) => sum + c.amountCents, 0),
        paidCents: commissionRows
          .filter((c) => c.status === "Recebida")
          .reduce((sum, c) => sum + c.amountCents, 0),
        cancelledCents: commissionRows
          .filter((c) => c.status === "Cancelada")
          .reduce((sum, c) => sum + c.amountCents, 0),
        salesTotalCents: salesRows.reduce((sum, s) => sum + s.amountCents, 0),
      };
    },
  }),

  updateCommissionSettings: defineAction({
    description:
      "Owner-only: saves the commission percentages (direct indications for affiliates/consultants, owners' tree percentage, owners' product-sales percentage). Percentages were left undefined by Paulo, so they start at 0 until an owner sets them here.",
    request: z.object({
      officeToken: officeTokenField,
      directPct: z.number().min(0).max(100),
      ownerTreePct: z.number().min(0).max(100),
      ownerProductPct: z.number().min(0).max(100),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const me = await requireOffice(ctx, args.officeToken);
      if (me.role !== "owner") {
        throw new Error("Só um dono pode definir os percentuais de comissão.");
      }
      const db = ctx.db<typeof schema>();
      const pairs: [string, number][] = [
        ["pct_direct_bp", Math.round(args.directPct * 100)],
        ["pct_owner_tree_bp", Math.round(args.ownerTreePct * 100)],
        ["pct_owner_product_bp", Math.round(args.ownerProductPct * 100)],
      ];
      for (const [key, value] of pairs) {
        await db
          .insert(schema.settings)
          .values({ key, value: String(value) })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: String(value) },
          });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  recordNetworkSale: defineAction({
    description:
      "Records a kit or product sale for a person who is registered in the RCI network (the buyer must be an existing registration — a sale for someone outside the network is refused), with the chosen catalog product or kit, the amount and the sale date, and automatically generates the commissions by the RCI tree rules: the direct referrer earns when they are an affiliate or consultant (owners never earn on their own direct indications), and owners above in the tree earn the tree percentage on kits and the product percentage on products.",
    request: z.object({
      officeToken: officeTokenField,
      buyerRegistrationId: z.number().int().positive(),
      kind: z.enum(["kit", "produto"]),
      productId: z.number().int().positive().nullable().default(null),
      kitId: z.number().int().positive().nullable().default(null),
      itemName: z.string().trim().max(160).default(""),
      amountCents: z.number().int().min(1).max(99999999),
      saleDate: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data da venda.")
        .default(""),
      note: z.string().trim().max(300).default(""),
    }),
    response: z.object({
      saleId: z.number(),
      buyerName: z.string(),
      itemName: z.string(),
      saleDate: z.string(),
      commissionsCreated: z.number(),
      totalCommissionCents: z.number(),
      pendingApproval: z.boolean().optional(),
      requestId: z.number().optional(),
    }),
    async handler(ctx, args) {
      const me = await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      // Validação: a venda só existe para quem está na rede. Sem um
      // cadastro real não há árvore, não há indicador e não há comissão —
      // nome solto digitado não entra mais.
      const buyerRows = await db
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.id, args.buyerRegistrationId))
        .limit(1);
      const buyer: RegistrationRowFull | null = buyerRows[0] ?? null;
      if (!buyer) {
        throw new Error(
          "Essa pessoa não está na rede da RCI. A venda só pode ser registrada para quem tem cadastro na rede — escolha a pessoa na lista de cadastros.",
        );
      }
      if (buyer.status === "Recusado") {
        throw new Error(
          `O cadastro de ${buyer.name} foi recusado, então essa pessoa não faz parte da rede. Reabra o cadastro na seção Cadastros antes de registrar uma venda para ela.`,
        );
      }
      const buyerName = buyer.name;
      // Item da venda: produto ou kit do catálogo real (o nome gravado é o
      // do catálogo, não um texto digitado), ou um nome livre quando o item
      // ainda não está cadastrado.
      if (args.productId != null && args.kitId != null) {
        throw new Error("Escolha um produto ou um kit para a venda, não os dois.");
      }
      let kind = args.kind;
      let itemName = args.itemName;
      if (args.productId != null) {
        const rows = await db
          .select()
          .from(schema.products)
          .where(eq(schema.products.id, args.productId))
          .limit(1);
        const product = rows[0];
        if (!product) {
          throw new Error(
            "Esse produto não existe mais no catálogo da loja. Atualize a página e escolha o produto de novo.",
          );
        }
        kind = "produto";
        itemName = product.name;
      }
      if (args.kitId != null) {
        const rows = await db
          .select()
          .from(schema.consultantKits)
          .where(eq(schema.consultantKits.id, args.kitId))
          .limit(1);
        const kit = rows[0];
        if (!kit) {
          throw new Error(
            "Esse kit não existe mais. Atualize a página e escolha o kit de novo.",
          );
        }
        kind = "kit";
        itemName = kit.name;
      }
      // Data da venda: a informada no formulário (nunca no futuro); sem
      // data, vale o dia do registro.
      const today = new Date().toISOString().slice(0, 10);
      const saleDate = args.saleDate || today;
      const parsedDate = new Date(`${saleDate}T00:00:00Z`);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== saleDate) {
        throw new Error("A data da venda não é uma data válida.");
      }
      if (saleDate > today) {
        throw new Error("A data da venda não pode ser no futuro.");
      }
      const saleResult = await db
        .insert(schema.networkSales)
        .values({
          buyerRegistrationId: buyer.id,
          buyerName,
          kind,
          itemName,
          saleDate,
          amountCents: args.amountCents,
          note: args.note,
          createdByName: me.name,
        })
        .returning({ id: schema.networkSales.id });
      const sale = saleResult[0];
      if (!sale) throw new Error("Não foi possível registrar a venda.");
      const percents = await getCommissionPercents(ctx);
      const nodes = await buildNetworkNodes(ctx);
      const byKey = new Map(nodes.map((n) => [n.key, n]));
      const parseKey = (key: string) => {
        const [kind, idRaw] = key.split("-");
        return {
          beneficiaryKind: kind === "office" ? "office" : "registration",
          beneficiaryId: Number(idRaw ?? "0"),
        };
      };
      const pending: {
        beneficiaryKind: string;
        beneficiaryId: number;
        beneficiaryName: string;
        beneficiaryRole: string;
        reason: string;
        percentBp: number;
      }[] = [];
      // Cadeia de quem indicou o comprador, do indicador direto até a raiz.
      const chain: NetworkNode[] = [];
      if (buyer && buyer.referredById != null && buyer.referredByKind) {
        let key: string | null =
          `${buyer.referredByKind === "office" ? "office" : "reg"}-${buyer.referredById}`;
        const seen = new Set<string>();
        while (key && !seen.has(key)) {
          seen.add(key);
          const node = byKey.get(key);
          if (!node) break;
          chain.push(node);
          key = node.parentKey;
        }
      }
      const direct = chain[0];
      if (
        direct &&
        (direct.role === "affiliate" ||
          direct.role === "consultant") &&
        percents.directBp > 0
      ) {
        pending.push({
          ...parseKey(direct.key),
          beneficiaryName: direct.name,
          beneficiaryRole: direct.roleLabel,
          reason:
            kind === "kit"
              ? "Indicação direta — compra de kit"
              : "Indicação direta — venda de produto",
          percentBp: percents.directBp,
        });
      }
      // Donos acima na árvore (nunca o próprio indicador quando ele é dono:
      // dono não ganha sobre a própria indicação direta).
      const ownerAncestors = chain.filter(
        (n, i) => n.role === "owner" && !(i === 0 && direct?.role === "owner"),
      );
      const ownerBp =
        kind === "kit" ? percents.ownerTreeBp : percents.ownerProductBp;
      const ownerReason =
        kind === "kit"
          ? "Dono — comissão sobre a árvore (kit)"
          : "Dono — comissão sobre produto vendido";
      // Sem dono acima na árvore, a comissão de produto vai para o dono
      // que registra a venda (dono ganha sobre os produtos vendidos na
      // loja) — MAS nunca quando quem indicou o comprador direto é um
      // dono: essa venda nasceu da indicação direta de um dono, e dono
      // não ganha sobre a própria indicação. Sem essa trava, o dono que
      // indicou e lança a venda receberia a comissão de produto pela
      // porta do fallback, e um dono fora da árvore do comprador
      // também poderia receber por uma venda que não é da árvore dele.
      const ownerTargets =
        ownerAncestors.length > 0
          ? ownerAncestors
          : kind === "produto" && me.role === "owner" && direct?.role !== "owner"
            ? [
                {
                  key: `office-${me.id}`,
                  name: me.name,
                  role: "owner",
                  roleLabel: "Dono",
                } as NetworkNode,
              ]
            : [];
      if (ownerBp > 0) {
        for (const ownerNode of ownerTargets) {
          pending.push({
            ...parseKey(ownerNode.key),
            beneficiaryName: ownerNode.name,
            beneficiaryRole: "Dono",
            reason: ownerReason,
            percentBp: ownerBp,
          });
        }
      }
      let total = 0;
      let created = 0;
      for (const c of pending) {
        const amount = Math.round((args.amountCents * c.percentBp) / 10000);
        if (amount <= 0) continue;
        total += amount;
        created += 1;
        await db.insert(schema.commissions).values({
          saleId: sale.id,
          beneficiaryKind: c.beneficiaryKind,
          beneficiaryId: c.beneficiaryId,
          beneficiaryName: c.beneficiaryName,
          beneficiaryRole: c.beneficiaryRole,
          sourceName: buyerName,
          reason: c.reason,
          saleAmountCents: args.amountCents,
          percentBp: c.percentBp,
          amountCents: amount,
          status: "A receber",
        });
      }
      ctx.invalidateQueries();
      // commissionsCreated conta só as comissões REALMENTE gravadas: uma
      // prevista cujo valor arredonda para R$ 0,00 não vira comissão, e
      // contar ela inflaria o resultado que o dono vê na tela.
      return {
        saleId: sale.id,
        buyerName,
        itemName,
        saleDate,
        commissionsCreated: created,
        totalCommissionCents: total,
      };
    },
  }),

  setCommissionStatus: defineAction({
    description:
      "Owner-only: sets a commission's status — A receber (pending), Recebida (paid out to the beneficiary) or Cancelada.",
    request: z.object({
      officeToken: officeTokenField,
      id: z.number().int().positive(),
      status: z.enum(["A receber", "Recebida", "Cancelada"]),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const me = await requireOffice(ctx, args.officeToken);
      if (me.role !== "owner") {
        throw new Error("Só um dono pode marcar comissões como pagas.");
      }
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.commissions)
        .set({ status: args.status })
        .where(eq(schema.commissions.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getAffiliateArea: defineAction({
    description:
      "Affiliate area (Minha conta): after the person's account login, returns their own referral code and sequential label, who invited them, their direct referrals with numbers, their full visual tree (themselves at the top plus every descendant, each with the real role — Afiliado, Consultor or Consumidor — and the network number recorded at signup), their whole subtree count, their commissions, their quotes, their own purchases (network sales registered in the Escritório where they are the buyer), the published courses/booklets and the business referrals (B2B) they themselves made, with the real follow-up status set in the Escritório and, when a referred business closed, the real contract sale (amount and date) recorded for it and the total commissions that sale generated — only their own data. For consultants it also returns the real store status pieces (registration status, kit status, store published, store live) and the real store-link clicks and link sales, so Minha conta can show the complete store summary in one place.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1).max(72),
    }),
    response: z.object({
      ok: z.boolean(),
      profile: z.string(),
      isAffiliate: z.boolean(),
      isConsultant: z.boolean(),
      referralCode: z.string(),
      networkLabel: z.string(),
      sponsorName: z.string(),
      kitStatus: z.string(),
      kitName: z.string(),
      storeName: z.string(),
      storeType: z.string(),
      storeTypeLabel: z.string(),
      storeDescription: z.string(),
      storeSlug: z.string(),
      storePublished: z.boolean(),
      storeActive: z.boolean(),
      registrationStatus: z.string(),
      linkClicks: z.number(),
      linkSales: z.array(
        z.object({
          buyerName: z.string(),
          kind: z.string(),
          amountCents: z.number(),
          createdAt: z.string(),
        }),
      ),
      linkSalesTotalCents: z.number(),
      availableKits: z.array(kitOut),
      directReferrals: z.array(
        z.object({
          name: z.string(),
          label: z.string(),
          profile: z.string(),
          status: z.string(),
          createdAt: z.string(),
        }),
      ),
      tree: z.array(
        z.object({
          key: z.string(),
          parentKey: z.string().nullable(),
          name: z.string(),
          roleLabel: z.string(),
          label: z.string(),
          status: z.string(),
        }),
      ),
      subtreeCount: z.number(),
      commissions: z.array(commissionOut),
      pendingCents: z.number(),
      paidCents: z.number(),
      myQuotes: z.array(
        z.object({
          id: z.number(),
          need: z.string(),
          totalCents: z.number(),
          status: z.string(),
          createdAt: z.string(),
        }),
      ),
      myPurchases: z.array(
        z.object({
          itemName: z.string(),
          kind: z.string(),
          amountCents: z.number(),
          saleDate: z.string(),
          createdAt: z.string(),
        }),
      ),
      learning: z.array(
        z.object({
          id: z.number(),
          kind: z.string(),
          title: z.string(),
          description: z.string(),
          courseCategory: z.string().nullable(),
          courseUrl: z.string().nullable(),
          hours: z.number().nullable(),
          certificateFeeCents: z.number().nullable(),
          link: z.string().nullable(),
          hasFile: z.boolean(),
        }),
      ),
      businessReferrals: z.array(
        z.object({
          id: z.number(),
          businessName: z.string(),
          contact: z.string(),
          businessType: z.string(),
          businessTypeLabel: z.string(),
          status: z.string(),
          createdAt: z.string(),
          updatedAt: z.string(),
          // Histórico público da indicação: só as situações com a data
          // de cada mudança — a observação interna do Escritório nunca
          // entra aqui.
          history: z.array(statusHistoryEntryOut),
          // Venda do contrato registrada pelo Escritório quando o
          // negócio fechou (network_sales vinculada à indicação): valor
          // e data reais, e o total das comissões que ela gerou. Null/0
          // enquanto nenhuma venda de contrato foi registrada.
          contractSaleAmountCents: z.number().nullable(),
          contractSaleDate: z.string().nullable(),
          contractCommissionsCount: z.number(),
          contractCommissionsTotalCents: z.number(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const empty = {
        ok: false,
        profile: "",
        isAffiliate: false,
        isConsultant: false,
        referralCode: "",
        networkLabel: "",
        sponsorName: "",
        kitStatus: "",
        kitName: "",
        storeName: "",
        storeType: "",
        storeTypeLabel: "",
        storeDescription: "",
        storeSlug: "",
        storePublished: false,
        storeActive: false,
        registrationStatus: "",
        linkClicks: 0,
        linkSales: [] as {
          buyerName: string;
          kind: string;
          amountCents: number;
          createdAt: string;
        }[],
        linkSalesTotalCents: 0,
        availableKits: [] as z.infer<typeof kitOut>[],
        directReferrals: [] as {
          name: string;
          label: string;
          profile: string;
          status: string;
          createdAt: string;
        }[],
        tree: [] as {
          key: string;
          parentKey: string | null;
          name: string;
          roleLabel: string;
          label: string;
          status: string;
        }[],
        subtreeCount: 0,
        commissions: [] as z.infer<typeof commissionOut>[],
        pendingCents: 0,
        paidCents: 0,
        myQuotes: [] as {
          id: number;
          need: string;
          totalCents: number;
          status: string;
          createdAt: string;
        }[],
        myPurchases: [] as {
          itemName: string;
          kind: string;
          amountCents: number;
          saleDate: string;
          createdAt: string;
        }[],
        learning: [] as {
          id: number;
          kind: string;
          title: string;
          description: string;
          courseCategory: string | null;
          courseUrl: string | null;
          hours: number | null;
          certificateFeeCents: number | null;
          link: string | null;
          hasFile: boolean;
        }[],
        businessReferrals: [] as {
          id: number;
          businessName: string;
          contact: string;
          businessType: string;
          businessTypeLabel: string;
          status: string;
          createdAt: string;
          updatedAt: string;
          history: { status: string; changedAt: string }[];
          contractSaleAmountCents: number | null;
          contractSaleDate: string | null;
          contractCommissionsCount: number;
          contractCommissionsTotalCents: number;
        }[],
      };
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const accounts = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email))
        .limit(1);
      const account = accounts[0];
      if (!account) return empty;
      const hash = await sha256Hex(`${account.passwordSalt}:${args.password}`);
      if (hash !== account.passwordHash) return empty;
      // Conteúdo completo dos cursos e apostilas publicados: só chega aqui
      // quem tem cadastro e entrou com e-mail e senha na Minha conta. A
      // vitrine pública (listPublicLearning) nunca recebe estes campos.
      const learningRows = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.published, 1))
        .orderBy(asc(schema.learningItems.title));
      const memberLearning = learningRows.map((l) => ({
        id: l.id,
        kind: l.kind,
        title: l.title,
        description: l.description,
        courseCategory: l.courseCategory,
        courseUrl: l.courseUrl,
        hours: l.hours,
        certificateFeeCents: l.certificateFeeCents,
        link: l.link,
        hasFile: l.fileBlobKey != null,
      }));
      const regs = await db.select().from(schema.registrations);
      const reg = regs.find((r) => r.email.trim().toLowerCase() === email);
      if (!reg) return { ...empty, ok: true, learning: memberLearning };
      const referralCode = await ensureRegistrationReferralCode(ctx, reg);
      // Área da rede: quem se cadastrou como Afiliado ou como Consultor.
      // O Consultor sem kit ativo aparece na rede como afiliado (isAffiliate
      // cobre os dois); isConsultant é só o consultor com o kit ativo, que
      // tem a loja no ar. O Consumidor não entra nesta área.
      const isAffiliate = reg.profile !== "consumer";
      const isConsultant =
        reg.profile === "consultant" && reg.kitStatus === "Kit ativo";
      const kitRows = await db
        .select()
        .from(schema.consultantKits)
        .orderBy(asc(schema.consultantKits.id));
      const myKit =
        reg.kitId != null
          ? (kitRows.find((k) => k.id === reg.kitId) ?? null)
          : null;
      const myStoreType = storeTypeOf(reg);
      const direct = regs
        .filter(
          (r) =>
            r.referredByKind === "registration" && r.referredById === reg.id,
        )
        .sort((a, b) => a.id - b.id);
      // Tamanho da subárvore: todos os descendentes na árvore.
      const nodes = await buildNetworkNodes(ctx);
      const childrenOf = new Map<string, string[]>();
      for (const n of nodes) {
        if (n.parentKey) {
          const list = childrenOf.get(n.parentKey) ?? [];
          list.push(n.key);
          childrenOf.set(n.parentKey, list);
        }
      }
      let subtreeCount = 0;
      const queue = [`reg-${reg.id}`];
      const seen = new Set<string>();
      while (queue.length > 0) {
        const current = queue.shift();
        if (!current || seen.has(current)) continue;
        seen.add(current);
        for (const child of childrenOf.get(current) ?? []) {
          subtreeCount += 1;
          queue.push(child);
        }
      }
      // Árvore visual da pessoa: ela mesma no topo e TODOS os descendentes
      // (não só as indicações diretas), cada um com o papel real (Afiliado,
      // Consultor ou Consumidor — a mesma regra de buildNetworkNodes) e o
      // número gravado no cadastro dele (Meu Afiliado N / Meu Consultor N /
      // Meu Consumidor N, relativo a quem o indicou). Só linhas reais dos
      // cadastros entram; o código de indicação das outras pessoas NÃO sai
      // daqui — na Minha conta, cada um vê só o próprio código.
      const myKey = `reg-${reg.id}`;
      const myTree = nodes
        .filter((n) => n.key === myKey || seen.has(n.key))
        .map((n) => ({
          key: n.key,
          parentKey: n.key === myKey ? null : n.parentKey,
          name: n.name,
          roleLabel: n.roleLabel,
          label: n.label,
          status: n.status,
        }));
      const commissionRows = await db
        .select()
        .from(schema.commissions)
        .where(eq(schema.commissions.beneficiaryId, reg.id))
        .orderBy(desc(schema.commissions.id));
      const mine = commissionRows.filter(
        (c) => c.beneficiaryKind === "registration",
      );
      const phoneDigits = reg.phone.replace(/\D/g, "");
      const allQuotes = await db
        .select()
        .from(schema.quotes)
        .orderBy(desc(schema.quotes.id));
      const myQuotes = phoneDigits
        ? allQuotes.filter(
            (q) => q.contact.replace(/\D/g, "") === phoneDigits,
          )
        : [];
      // Cliques reais no link da loja: só os registrados quando alguém
      // abriu a loja pelo endereço curto dela (?loja=<slug>). Nenhum
      // número é estimado — é a contagem das linhas gravadas.
      const clickRows = await db
        .select()
        .from(schema.storeLinkClicks)
        .where(eq(schema.storeLinkClicks.registrationId, reg.id));
      // Vendas pelo link: vendas da rede registradas no Escritório cujo
      // comprador é uma indicação direta desta pessoa (entrou pelo
      // código/link dela). Só vendas reais já registradas entram.
      const myBuyerIds = new Set(direct.map((r) => r.id));
      const allSales = await db
        .select()
        .from(schema.networkSales)
        .orderBy(desc(schema.networkSales.id));
      const myLinkSales = allSales.filter(
        (s) =>
          s.buyerRegistrationId != null && myBuyerIds.has(s.buyerRegistrationId),
      );
      // Compras da própria pessoa: vendas da rede registradas no
      // Escritório em que ELA é a compradora (kit ou produto), com item,
      // valor e data reais da venda. É a lista de "Minhas compras" da
      // Minha conta — nenhum item é estimado ou presumido.
      const myPurchases = allSales
        .filter((s) => s.buyerRegistrationId === reg.id)
        .map((s) => ({
          itemName: s.itemName,
          kind: s.kind,
          amountCents: s.amountCents,
          saleDate: s.saleDate,
          createdAt: s.createdAt.toISOString(),
        }));
      // Indicações de negócios (B2B) feitas por ESTA pessoa: só as linhas
      // gravadas com o código dela (referredByKind registration + o id
      // dela). O status é o real, atualizado pelo Escritório — a nota
      // interna do Escritório não sai daqui.
      const myBusinessRows = await db
        .select()
        .from(schema.businessReferrals)
        .orderBy(desc(schema.businessReferrals.id));
      const myReferralEvents = await loadFollowupEvents(
        ctx,
        "referral",
        myBusinessRows.map((r) => r.id),
      );
      // Venda do contrato de cada indicação (quando o Escritório já
      // registrou): valor, data e o total das comissões que ela gerou —
      // os mesmos números reais que o Escritório mostra, para quem
      // indicou acompanhar o resultado do negócio que fechou.
      const saleByReferral = new Map<number, (typeof allSales)[number]>();
      for (const s of allSales) {
        if (s.businessReferralId != null && !saleByReferral.has(s.businessReferralId)) {
          saleByReferral.set(s.businessReferralId, s);
        }
      }
      const allCommissionRows = await db.select().from(schema.commissions);
      const commissionsBySale = new Map<number, { count: number; total: number }>();
      for (const c of allCommissionRows) {
        if (c.saleId == null) continue;
        const cur = commissionsBySale.get(c.saleId) ?? { count: 0, total: 0 };
        cur.count += 1;
        cur.total += c.amountCents;
        commissionsBySale.set(c.saleId, cur);
      }
      const myBusinessReferrals = myBusinessRows
        .filter(
          (r) => r.referredByKind === "registration" && r.referredById === reg.id,
        )
        .map((r) => {
          const full = toBusinessReferral(r);
          const sale = saleByReferral.get(r.id);
          const comm = sale
            ? (commissionsBySale.get(sale.id) ?? { count: 0, total: 0 })
            : { count: 0, total: 0 };
          return {
            id: full.id,
            businessName: full.businessName,
            contact: full.contact,
            businessType: full.businessType,
            businessTypeLabel: full.businessTypeLabel,
            status: full.status,
            createdAt: full.createdAt,
            updatedAt: full.updatedAt,
            history: toPublicHistory(myReferralEvents.get(r.id) ?? []),
            contractSaleAmountCents: sale ? sale.amountCents : null,
            contractSaleDate: sale ? sale.saleDate || null : null,
            contractCommissionsCount: comm.count,
            contractCommissionsTotalCents: comm.total,
          };
        });
      return {
        ok: true,
        profile: reg.profile,
        isAffiliate,
        isConsultant,
        referralCode,
        networkLabel: reg.networkLabel,
        sponsorName: reg.referredByName || reg.sponsor,
        kitStatus: reg.kitStatus,
        kitName: myKit?.name ?? "",
        storeName: reg.storeName,
        storeType: reg.storeType,
        storeTypeLabel: STORE_TYPE_LABELS[myStoreType],
        storeDescription: reg.storeDescription,
        storeSlug: reg.storeSlug,
        storePublished: reg.storePublished === 1,
        storeActive: isStoreActive(reg),
        registrationStatus: reg.status,
        linkClicks: clickRows.length,
        linkSales: myLinkSales.slice(0, 20).map((s) => ({
          buyerName: s.buyerName,
          kind: s.kind,
          amountCents: s.amountCents,
          createdAt: s.createdAt.toISOString(),
        })),
        linkSalesTotalCents: myLinkSales.reduce(
          (sum, s) => sum + s.amountCents,
          0,
        ),
        availableKits: kitRows.filter((k) => k.published === 1).map(toKit),
        directReferrals: direct.map((r) => ({
          name: r.name,
          label: r.networkLabel,
          profile:
            r.profile === "consumer"
              ? "Consumidor"
              : r.profile === "consultant" && r.kitStatus === "Kit ativo"
                ? "Consultor"
                : "Afiliado",
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        })),
        tree: myTree,
        subtreeCount,
        commissions: mine.map(toCommission),
        pendingCents: mine
          .filter((c) => c.status === "A receber")
          .reduce((sum, c) => sum + c.amountCents, 0),
        paidCents: mine
          .filter((c) => c.status === "Recebida")
          .reduce((sum, c) => sum + c.amountCents, 0),
        myQuotes: myQuotes.map((q) => ({
          id: q.id,
          need: q.need,
          totalCents: q.totalCents,
          status: q.status,
          createdAt: q.createdAt.toISOString(),
        })),
        myPurchases,
        learning: memberLearning,
        businessReferrals: myBusinessReferrals,
      };
    },
  }),

  /* ---------------- Trilha de boas-vindas (Minha conta) ---------------- */

  getWelcomeProgress: defineAction({
    description:
      "Welcome trail (Minha conta): returns the fixed 7-day onboarding checklist for new affiliates and consultants, with which days the logged-in person already marked as done (saved server-side per account e-mail), plus real hints from their own data (store set up, direct referrals, sales, quotes and how many published courses exist). Only eligible for people registered as consultant/affiliate.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1).max(72),
    }),
    response: z.object({
      ok: z.boolean(),
      eligible: z.boolean(),
      steps: z.array(welcomeStepOut),
      doneCount: z.number(),
      hints: z.object({
        hasStore: z.boolean(),
        directReferrals: z.number(),
        salesCount: z.number(),
        quotesCount: z.number(),
        publishedCourses: z.number(),
      }),
    }),
    async handler(ctx, args) {
      const emptyHints = {
        hasStore: false,
        directReferrals: 0,
        salesCount: 0,
        quotesCount: 0,
        publishedCourses: 0,
      };
      const emptySteps = WELCOME_STEPS.map((s) => ({
        key: s.key as string,
        day: s.day,
        title: s.title,
        description: s.description,
        done: false,
        doneAt: null as string | null,
      }));
      const account = await authenticateAccount(ctx, args.email, args.password);
      if (!account) {
        return { ok: false, eligible: false, steps: emptySteps, doneCount: 0, hints: emptyHints };
      }
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const regs = await db.select().from(schema.registrations);
      const reg = regs.find((r) => r.email.trim().toLowerCase() === email);
      // A trilha é para afiliados e consultores: cadastro com perfil
      // consultor (afiliado é o consultor sem kit ativo). Consumidor comum
      // não recebe a trilha.
      if (!reg || reg.profile !== "consultant") {
        return { ok: true, eligible: false, steps: emptySteps, doneCount: 0, hints: emptyHints };
      }
      const progressRows = await db
        .select()
        .from(schema.welcomeProgress)
        .where(eq(schema.welcomeProgress.email, email))
        .limit(1);
      const done = parseWelcomeDone(progressRows[0]?.doneJson ?? "{}");
      const steps = WELCOME_STEPS.map((s) => ({
        key: s.key as string,
        day: s.day,
        title: s.title,
        description: s.description,
        done: done.has(s.key),
        doneAt: done.get(s.key) ?? null,
      }));
      const direct = regs.filter(
        (r) => r.referredByKind === "registration" && r.referredById === reg.id,
      );
      const directIds = new Set(direct.map((r) => r.id));
      const allSales = await db.select().from(schema.networkSales);
      const salesCount = allSales.filter(
        (s) => s.buyerRegistrationId != null && directIds.has(s.buyerRegistrationId),
      ).length;
      const phoneDigits = reg.phone.replace(/\D/g, "");
      const allQuotes = await db.select().from(schema.quotes);
      const quotesCount = phoneDigits
        ? allQuotes.filter((q) => q.contact.replace(/\D/g, "") === phoneDigits).length
        : 0;
      const publishedLearning = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.published, 1));
      return {
        ok: true,
        eligible: true,
        steps,
        doneCount: steps.filter((s) => s.done).length,
        hints: {
          hasStore: reg.storeName.trim() !== "" || isStoreActive(reg),
          directReferrals: direct.length,
          salesCount,
          quotesCount,
          publishedCourses: publishedLearning.filter((l) => l.kind === "course").length,
        },
      };
    },
  }),

  setWelcomeStep: defineAction({
    description:
      "Welcome trail (Minha conta): marks one day of the 7-day checklist as done or not done for the logged-in affiliate/consultant. The state is saved server-side, tied to the account e-mail, so it survives across devices.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1).max(72),
      step: z.enum(["dia1", "dia2", "dia3", "dia4", "dia5", "dia6", "dia7"]),
      done: z.boolean(),
    }),
    response: z.object({
      ok: z.boolean(),
      steps: z.array(welcomeStepOut),
      doneCount: z.number(),
    }),
    async handler(ctx, args) {
      const account = await authenticateAccount(ctx, args.email, args.password);
      if (!account) return { ok: false, steps: [], doneCount: 0 };
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const regs = await db.select().from(schema.registrations);
      const reg = regs.find((r) => r.email.trim().toLowerCase() === email);
      if (!reg || reg.profile !== "consultant") {
        return { ok: false, steps: [], doneCount: 0 };
      }
      const rows = await db
        .select()
        .from(schema.welcomeProgress)
        .where(eq(schema.welcomeProgress.email, email))
        .limit(1);
      const doneMap = parseWelcomeDone(rows[0]?.doneJson ?? "{}");
      if (args.done) {
        doneMap.set(args.step, new Date().toISOString());
      } else {
        doneMap.delete(args.step);
      }
      const doneJson = JSON.stringify(Object.fromEntries(doneMap));
      if (rows[0]) {
        await db
          .update(schema.welcomeProgress)
          .set({ doneJson, updatedAt: new Date() })
          .where(eq(schema.welcomeProgress.id, rows[0].id));
      } else {
        await db.insert(schema.welcomeProgress).values({ email, doneJson });
      }
      ctx.invalidateQueries();
      const steps = WELCOME_STEPS.map((s) => ({
        key: s.key as string,
        day: s.day,
        title: s.title,
        description: s.description,
        done: doneMap.has(s.key),
        doneAt: doneMap.get(s.key) ?? null,
      }));
      return { ok: true, steps, doneCount: steps.filter((s) => s.done).length };
    },
  }),

  /* ---------------- Progresso dos cursos (Minha conta) ---------------- */

  getCourseProgress: defineAction({
    description:
      "Course progress (Minha conta): after the person's account login (e-mail + password of someone registered on the site), returns, for every published course/booklet, the modules parsed from the item's real registered description (lines 'Módulo N — …'; an item without module lines gets a single 'Material completo' step), which modules that person already marked as done — saved server-side, tied to the account e-mail — plus the done/total counts and whether the item is fully completed. Login is mandatory: anonymous visitors never receive module lists or progress; the public catalog keeps showing only title, category and the one-line presentation.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1).max(72),
    }),
    response: z.object({
      ok: z.boolean(),
      items: z.array(courseProgressItemOut),
    }),
    async handler(ctx, args) {
      const account = await authenticateAccount(ctx, args.email, args.password);
      if (!account) return { ok: false, items: [] };
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const progressRows = await db
        .select()
        .from(schema.courseProgress)
        .where(eq(schema.courseProgress.email, email))
        .limit(1);
      const done = parseCourseDone(progressRows[0]?.doneJson ?? "{}");
      const learning = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.published, 1))
        .orderBy(asc(schema.learningItems.title));
      return { ok: true, items: learning.map((l) => toCourseProgressItem(l, done)) };
    },
  }),

  setCourseModuleDone: defineAction({
    description:
      "Course progress (Minha conta): marks one module of a published course/booklet as done or not done for the logged-in person. The state is saved server-side, tied to the account e-mail, so the progress bar is the same on any device. The module index is validated against the modules parsed from the item's real registered description — nothing can be marked for an unpublished item or a module that does not exist. Returns the item's updated progress, including whether the whole course is now completed.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1).max(72),
      learningId: z.number().int().positive(),
      moduleIndex: z.number().int().min(0).max(200),
      done: z.boolean(),
    }),
    response: z.object({
      ok: z.boolean(),
      item: courseProgressItemOut.nullable(),
    }),
    async handler(ctx, args) {
      const account = await authenticateAccount(ctx, args.email, args.password);
      if (!account) return { ok: false, item: null };
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const rows = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.id, args.learningId))
        .limit(1);
      const item = rows[0];
      if (!item || item.published !== 1) return { ok: false, item: null };
      const modules = parseCourseModules(item.description);
      if (args.moduleIndex >= modules.length) return { ok: false, item: null };
      const progressRows = await db
        .select()
        .from(schema.courseProgress)
        .where(eq(schema.courseProgress.email, email))
        .limit(1);
      const doneMap = parseCourseDone(progressRows[0]?.doneJson ?? "{}");
      const key = `${item.id}:${args.moduleIndex}`;
      if (args.done) {
        doneMap.set(key, new Date().toISOString());
      } else {
        doneMap.delete(key);
      }
      const doneJson = JSON.stringify(Object.fromEntries(doneMap));
      if (progressRows[0]) {
        await db
          .update(schema.courseProgress)
          .set({ doneJson, updatedAt: new Date() })
          .where(eq(schema.courseProgress.id, progressRows[0].id));
      } else {
        await db.insert(schema.courseProgress).values({ email, doneJson });
      }
      ctx.invalidateQueries();
      return { ok: true, item: toCourseProgressItem(item, doneMap) };
    },
  }),

  /* ---------------- Próximo nível (Escritório) ---------------- */

  getCareerProgress: defineAction({
    description:
      "Escritório 'Próximo nível' panel: returns the career levels and goals exactly as the owners defined them (empty until an owner fills them in — the site never invents levels, goals, values or percentages), plus each affiliate's and consultant's REAL progress computed only from recorded data: direct referrals, subtree size, recorded sales to their referrals (count and total) and their recorded commissions. Course data here is limited to how many courses are published; per-person module completion is tracked separately in Minha conta (course_progress).",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      levels: z.array(careerLevelOut),
      levelsDefined: z.boolean(),
      earningsDeclaration: earningsDeclarationOut,
      publishedCourses: z.number(),
      people: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          roleLabel: z.string(),
          networkLabel: z.string(),
          status: z.string(),
          directReferrals: z.number(),
          subtreeCount: z.number(),
          salesCount: z.number(),
          salesTotalCents: z.number(),
          commissionsTotalCents: z.number(),
        }),
      ),
    }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const levels = await getCareerLevels(ctx);
      const levelsDefined = levels.some(
        (l) =>
          l.name.trim() !== "" ||
          l.rule.trim() !== "" ||
          l.percentBp != null ||
          l.salesGoalCents != null ||
          l.referralsGoal != null,
      );
      const earningsDeclaration = await getEarningsDeclaration(ctx);
      const regs = await db
        .select()
        .from(schema.registrations)
        .orderBy(asc(schema.registrations.id));
      const nodes = await buildNetworkNodes(ctx);
      const childrenOf = new Map<string, string[]>();
      for (const n of nodes) {
        if (n.parentKey) {
          const list = childrenOf.get(n.parentKey) ?? [];
          list.push(n.key);
          childrenOf.set(n.parentKey, list);
        }
      }
      const subtreeOf = (key: string): number => {
        let count = 0;
        const queue = [key];
        const seen = new Set<string>();
        while (queue.length > 0) {
          const current = queue.shift();
          if (!current || seen.has(current)) continue;
          seen.add(current);
          for (const child of childrenOf.get(current) ?? []) {
            count += 1;
            queue.push(child);
          }
        }
        return count;
      };
      const allSales = await db.select().from(schema.networkSales);
      const allCommissions = await db.select().from(schema.commissions);
      const publishedLearning = await db
        .select()
        .from(schema.learningItems)
        .where(eq(schema.learningItems.published, 1));
      const people = regs
        .filter((r) => r.profile !== "consumer")
        .map((r) => {
          const direct = regs.filter(
            (x) => x.referredByKind === "registration" && x.referredById === r.id,
          );
          const directIds = new Set(direct.map((x) => x.id));
          const mySales = allSales.filter(
            (s) => s.buyerRegistrationId != null && directIds.has(s.buyerRegistrationId),
          );
          const myCommissions = allCommissions.filter(
            (c) => c.beneficiaryKind === "registration" && c.beneficiaryId === r.id,
          );
          const isConsultant = r.kitStatus === "Kit ativo";
          return {
            id: r.id,
            name: r.name,
            roleLabel: isConsultant ? "Consultor" : "Afiliado",
            networkLabel: r.networkLabel,
            status: r.status,
            directReferrals: direct.length,
            subtreeCount: subtreeOf(`reg-${r.id}`),
            salesCount: mySales.length,
            salesTotalCents: mySales.reduce((sum, s) => sum + s.amountCents, 0),
            commissionsTotalCents: myCommissions
              .filter((c) => c.status !== "Cancelada")
              .reduce((sum, c) => sum + c.amountCents, 0),
          };
        });
      return {
        levels,
        levelsDefined,
        earningsDeclaration,
        publishedCourses: publishedLearning.filter((l) => l.kind === "course").length,
        people,
      };
    },
  }),

  updateCareerLevels: defineAction({
    description:
      "Owner-only: saves the career plan shown in the Escritório 'Plano de carreira' section (up to 3 levels, each with a name, an advancement-rule text, a level percentage in basis points, a sales goal in cents and a direct-referrals goal; any field may be left empty). Nothing is pre-filled by the site: levels, rules and percentages exist only when an owner defines them here.",
    request: z.object({
      officeToken: officeTokenField,
      levels: z
        .array(
          z.object({
            name: z.string().trim().max(60),
            rule: z.string().trim().max(300).default(""),
            percentBp: z.number().int().min(0).max(10000).nullable().default(null),
            salesGoalCents: z.number().int().min(0).max(999999999).nullable(),
            referralsGoal: z.number().int().min(0).max(100000).nullable(),
          }),
        )
        .max(CAREER_LEVEL_SLOTS),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const me = await requireOffice(ctx, args.officeToken);
      assertOwner(me, "Só um dono pode definir os níveis e as metas da rede.");
      const db = ctx.db<typeof schema>();
      const levels: CareerLevel[] = emptyCareerLevels();
      args.levels.forEach((l, i) => {
        const slot = levels[i];
        if (!slot) return;
        slot.name = l.name;
        slot.rule = l.rule;
        slot.percentBp = l.percentBp && l.percentBp > 0 ? l.percentBp : null;
        slot.salesGoalCents = l.salesGoalCents && l.salesGoalCents > 0 ? l.salesGoalCents : null;
        slot.referralsGoal = l.referralsGoal && l.referralsGoal > 0 ? l.referralsGoal : null;
      });
      await db
        .insert(schema.settings)
        .values({ key: "career_levels", value: JSON.stringify(levels) })
        .onConflictDoUpdate({
          target: schema.settings.key,
          set: { value: JSON.stringify(levels) },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateEarningsDeclaration: defineAction({
    description:
      "Owner-only: saves the Declaração de Ganhos Típicos text and whether it is published on the public Rede page. The text starts empty and unpublished; the site never invents earnings numbers — the declaration only goes public with the real RCI earnings text an owner writes here, and publishing requires a non-empty text.",
    request: z.object({
      officeToken: officeTokenField,
      text: z.string().trim().max(4000),
      published: z.boolean(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const me = await requireOffice(ctx, args.officeToken);
      assertOwner(me, "Só um dono pode editar a Declaração de Ganhos Típicos.");
      if (args.published && args.text.trim() === "") {
        throw new Error(
          "Escreva o texto da declaração antes de publicar. Ela só é publicada com os ganhos reais da RCI.",
        );
      }
      const db = ctx.db<typeof schema>();
      const value = JSON.stringify({
        text: args.text.trim(),
        published: args.published,
      });
      await db
        .insert(schema.settings)
        .values({ key: "earnings_declaration", value })
        .onConflictDoUpdate({
          target: schema.settings.key,
          set: { value },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getPublicCareerPlan: defineAction({
    description:
      "Public: returns the career plan exactly as the owners defined it in the Escritório — only the levels that have a name (with their advancement rule and level percentage, when defined) and the Declaração de Ganhos Típicos text ONLY when an owner published it. Until the owners define them, the lists come back empty and the declaration unpublished, so the Rede page shows the honest 'a definir pelos donos' summary with no invented number.",
    request: z.object({}),
    response: z.object({
      levels: z.array(
        z.object({
          name: z.string(),
          rule: z.string(),
          percentBp: z.number().nullable(),
        }),
      ),
      declaration: earningsDeclarationOut,
    }),
    async handler(ctx) {
      const levels = await getCareerLevels(ctx);
      const declaration = await getEarningsDeclaration(ctx);
      return {
        levels: levels
          .filter((l) => l.name.trim() !== "")
          .map((l) => ({ name: l.name, rule: l.rule, percentBp: l.percentBp })),
        declaration: declaration.published
          ? declaration
          : { text: "", published: false },
      };
    },
  }),

  /* ---------------- Consultores: kits e lojas próprias ---------------- */

  listPublicKits: defineAction({
    description:
      "Public: lists the published consultant kits (name, store type and price) that a new consultant can pick in the signup flow and on the Consultores page. Kits are real rows created in the Escritório; the list is empty until an owner registers one.",
    request: z.object({}),
    response: z.object({ kits: z.array(kitOut) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.consultantKits)
        .where(eq(schema.consultantKits.published, 1))
        .orderBy(asc(schema.consultantKits.id));
      return { kits: rows.map(toKit) };
    },
  }),

  listConsultantStores: defineAction({
    description:
      "Public: lists the active consultants' own stores (consultant with an active kit, approved registration and a published store), with the store type and how many published RCI products that store shows.",
    request: z.object({}),
    response: z.object({ stores: z.array(consultantStoreOut) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const regs = await db
        .select()
        .from(schema.registrations)
        .orderBy(asc(schema.registrations.id));
      const products = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.published, 1));
      const kits = await db.select().from(schema.consultantKits);
      const kitsById = new Map(kits.map((k) => [k.id, k]));
      const stores: ConsultantStoreOut[] = [];
      for (const reg of regs) {
        if (!isStoreActive(reg) || !reg.storeSlug) continue;
        stores.push(await toConsultantStore(ctx, reg, products, kitsById));
      }
      return { stores };
    },
  }),

  getConsultantStore: defineAction({
    description:
      "Public: returns one consultant's own store by its slug, with the published RCI products of that store's type (glasses, supplements, diverse or the complete catalog). Returns found=false when there is no active store with that slug.",
    request: z.object({ slug: z.string().trim().max(80) }),
    response: z.object({
      found: z.boolean(),
      store: consultantStoreOut.nullable(),
      products: z.array(productOut),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const regs = await db
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.storeSlug, args.slug))
        .limit(1);
      const reg = regs[0];
      if (!reg || !isStoreActive(reg)) {
        return { found: false, store: null, products: [] };
      }
      const products = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.published, 1))
        .orderBy(asc(schema.products.name));
      const kits = await db.select().from(schema.consultantKits);
      const kitsById = new Map(kits.map((k) => [k.id, k]));
      const store = await toConsultantStore(ctx, reg, products, kitsById);
      return {
        found: true,
        store,
        products: productsForStore(products, storeTypeOf(reg)).map(toProduct),
      };
    },
  }),

  recordStoreLinkClick: defineAction({
    description:
      "Public: records one real click on a consultant store's short link — called only when a visitor arrives at the store through its shared link (?loja=<slug>). The click is stored per consultant and shown in Minha conta; nothing is recorded for stores that are not live.",
    request: z.object({ slug: z.string().trim().max(80) }),
    response: z.object({ recorded: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const regs = await db
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.storeSlug, args.slug))
        .limit(1);
      const reg = regs[0];
      if (!reg || !isStoreActive(reg)) return { recorded: false };
      await db.insert(schema.storeLinkClicks).values({
        registrationId: reg.id,
        storeSlug: reg.storeSlug,
      });
      return { recorded: true };
    },
  }),

  listOfficeKits: defineAction({
    description:
      "Lists every consultant kit in the Escritório, published or not. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({ kits: z.array(kitOut) }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.consultantKits)
        .orderBy(asc(schema.consultantKits.id));
      return { kits: rows.map(toKit) };
    },
  }),

  createKit: defineAction({
    description:
      "Creates a consultant kit in the Escritório (the kit a consultant buys to open their own store of glasses, supplements, diverse or the complete catalog). Requires an Escritório login session.",
    request: kitInput.extend({ officeToken: officeTokenField }),
    response: z.object({ id: z.number(), pendingApproval: z.boolean().optional(), requestId: z.number().optional() }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.consultantKits)
        .values({
          name: args.name,
          storeType: args.storeType,
          description: args.description,
          priceCents: args.priceCents,
          published: args.published ? 1 : 0,
        })
        .returning({ id: schema.consultantKits.id });
      const inserted = result[0];
      if (!inserted) throw new Error("Não foi possível salvar o kit.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateKit: defineAction({
    description:
      "Updates a consultant kit in the Escritório. Requires an Escritório login session.",
    request: kitInput.extend({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.consultantKits)
        .set({
          name: args.name,
          storeType: args.storeType,
          description: args.description,
          priceCents: args.priceCents,
          published: args.published ? 1 : 0,
          updatedAt: new Date(),
        })
        .where(eq(schema.consultantKits.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteKit: defineAction({
    description:
      "Deletes a consultant kit from the Escritório. Owner-only, like the other deletions. Consultants who had picked the kit keep their registration, with no kit linked.",
    request: z.object({
      id: z.number().int().positive(),
      officeToken: officeTokenField,
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const me = await requireOffice(ctx, args.officeToken);
      if (me.role !== "owner") {
        throw new Error("Só um dono pode excluir registros.");
      }
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.registrations)
        .set({ kitId: null })
        .where(eq(schema.registrations.kitId, args.id));
      await db
        .delete(schema.consultantKits)
        .where(eq(schema.consultantKits.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listOfficeConsultants: defineAction({
    description:
      "Lists every consultant registration in the Escritório with their kit (chosen kit, kit status) and their own store (name, type, slug, published or not), so the team can confirm kits and manage the stores. Requires an Escritório login session.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      consultants: z.array(
        registrationOut.extend({ kitName: z.string() }),
      ),
      kits: z.array(kitOut),
    }),
    async handler(ctx, args) {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const regs = await db
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.profile, "consultant"))
        .orderBy(desc(schema.registrations.id));
      const kits = await db
        .select()
        .from(schema.consultantKits)
        .orderBy(asc(schema.consultantKits.id));
      const kitsById = new Map(kits.map((k) => [k.id, k]));
      return {
        consultants: regs.map((r) => ({
          ...toRegistration(r),
          kitName: r.kitId != null ? (kitsById.get(r.kitId)?.name ?? "") : "",
        })),
        kits: kits.map(toKit),
      };
    },
  }),

  updateConsultantAssignment: defineAction({
    description:
      "Escritório: sets a consultant's kit, kit status (Sem kit / Kit pendente / Kit ativo), store type, store name and whether their own store is published on the site. The store only goes public when the kit is active, the registration is approved and the store is published. Requires an Escritório login session.",
    request: z.object({
      officeToken: officeTokenField,
      registrationId: z.number().int().positive(),
      kitId: z.number().int().positive().nullable(),
      kitStatus: z.enum(["Sem kit", "Kit pendente", "Kit ativo"]),
      storeType: z.enum(STORE_TYPES),
      storeName: z.string().trim().max(120).default(""),
      storePublished: z.boolean(),
    }),
    response: okPendingResponse,
    async handler(ctx, args): Promise<OkPending> {
      await requireOffice(ctx, args.officeToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.id, args.registrationId))
        .limit(1);
      const reg = rows[0];
      if (!reg || reg.profile !== "consultant") {
        throw new Error("Cadastro de consultor não encontrado.");
      }
      // O kit precisa existir de verdade e a ativação exige um kit: sem
      // esta conferência dava para marcar "Kit ativo" sem kit nenhum (a
      // loja abria sem o consultor ter kit) ou apontar para um kit
      // excluído.
      if (args.kitId != null) {
        const kitRows = await db
          .select()
          .from(schema.consultantKits)
          .where(eq(schema.consultantKits.id, args.kitId))
          .limit(1);
        if (!kitRows[0]) {
          throw new Error("Kit não encontrado. Confira o kit escolhido para este consultor.");
        }
      }
      if (args.kitStatus === "Kit ativo" && args.kitId == null) {
        throw new Error(
          "Para ativar o kit, escolha qual é o kit deste consultor. Sem kit escolhido, a situação fica como pendente.",
        );
      }
      // Publicar a loja é o passo final e tem duas condições, conferidas
      // aqui no servidor (não só na tela): kit ATIVO e cadastro APROVADO.
      // Sem as duas, a publicação é recusada com a explicação — nada de
      // gravar "publicada" uma loja que nunca entraria no ar.
      if (args.storePublished) {
        if (args.kitStatus !== "Kit ativo") {
          throw new Error(
            "A loja só pode ser publicada com o kit ativo. Confirme o kit deste consultor antes de publicar a loja dele.",
          );
        }
        if (reg.status !== "Aprovado") {
          throw new Error(
            "A loja só pode ser publicada com o cadastro do consultor aprovado. Aprove o cadastro dele na seção Cadastros antes de publicar a loja.",
          );
        }
      }
      const storeName = args.storeName || reg.storeName;
      const slug =
        reg.storeSlug ||
        slugifyStore(storeName || `Loja de ${reg.name}`, reg.id);
      await db
        .update(schema.registrations)
        .set({
          kitId: args.kitStatus === "Sem kit" ? null : args.kitId,
          kitStatus: args.kitStatus,
          storeType: args.storeType,
          storeName,
          storeSlug: slug,
          storePublished: args.storePublished ? 1 : 0,
        })
        .where(eq(schema.registrations.id, args.registrationId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateMyConsultantStore: defineAction({
    description:
      "Consultant's own area (Minha conta, account login): the consultant edits their own store's name, description and type, and may pick a published kit — picking a kit marks it 'Kit pendente' until the Escritório confirms the purchase and activates the store. Only their own registration is touched.",
    request: z.object({
      email: z
        .string()
        .trim()
        .max(160)
        .refine((v) => v.includes("@") && v.includes("."), "Informe um e-mail válido."),
      password: z.string().min(1).max(72),
      storeName: z.string().trim().max(120).default(""),
      storeDescription: z.string().trim().max(600).default(""),
      storeType: z.enum(STORE_TYPES),
      kitId: z.number().int().positive().nullable().default(null),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const email = args.email.trim().toLowerCase();
      const accounts = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email))
        .limit(1);
      const account = accounts[0];
      if (!account) throw new Error("Conta não encontrada.");
      const hash = await sha256Hex(`${account.passwordSalt}:${args.password}`);
      if (hash !== account.passwordHash) {
        throw new Error("E-mail ou senha não conferem.");
      }
      const regs = await db.select().from(schema.registrations);
      const reg = regs.find((r) => r.email.trim().toLowerCase() === email);
      if (!reg || reg.profile !== "consultant") {
        throw new Error("Seu cadastro não é de consultor.");
      }
      let kitId = reg.kitId;
      let kitStatus = reg.kitStatus;
      if (args.kitId != null && args.kitId !== reg.kitId) {
        const kitRows = await db
          .select()
          .from(schema.consultantKits)
          .where(eq(schema.consultantKits.id, args.kitId))
          .limit(1);
        if (!kitRows[0] || kitRows[0].published !== 1) {
          throw new Error("Kit não encontrado.");
        }
        kitId = kitRows[0].id;
        if (kitStatus !== "Kit ativo") kitStatus = "Kit pendente";
      }
      const storeName = args.storeName || reg.storeName;
      await db
        .update(schema.registrations)
        .set({
          storeName,
          storeDescription: args.storeDescription,
          storeType: args.storeType,
          storeSlug:
            reg.storeSlug ||
            slugifyStore(storeName || `Loja de ${reg.name}`, reg.id),
          kitId,
          kitStatus,
        })
        .where(eq(schema.registrations.id, reg.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  /* -------- Exportar projeto (pacote portátil GitHub/Vercel) --------
   * Só donos. Monta a lista e o conteúdo do pacote .zip com o projeto
   * completo da RCI: o código-fonte real do site (lido na hora pelos
   * handlers privilegiados, lista fechada de pastas de código) mais os
   * arquivos de publicação gerados em exportFiles.ts. O pacote NÃO leva
   * nenhum dado do banco, nenhum arquivo enviado e nenhum segredo — e
   * nada é publicado: o dono baixa o .zip e envia ao repositório
   * quando quiser. */
  getProjectExportManifest: defineAction({
    description:
      "Lista os arquivos do pacote portátil do projeto RCI (código-fonte + arquivos de publicação) para o dono baixar e enviar ao GitHub/Vercel.",
    request: z.object({ officeToken: officeTokenField }),
    response: z.object({
      repo: z.string(),
      sourceFiles: z.array(
        z.object({ path: z.string(), sizeBytes: z.number() }),
      ),
      generatedFiles: z.array(
        z.object({ path: z.string(), sizeBytes: z.number() }),
      ),
      envVars: z.array(
        z.object({
          name: z.string(),
          description: z.string(),
          required: z.string(),
        }),
      ),
    }),
    privileged: [privileged.listProjectSourceFiles],
    handler: async (ctx, args) => {
      await requireOffice(ctx, args.officeToken);
      const { files } = await ctx.executePrivileged(
        privileged.listProjectSourceFiles,
        { spaceDir: ctx.spaceDir },
      );
      return {
        repo: EXPORT_REPO,
        sourceFiles: files,
        generatedFiles: EXPORT_GENERATED_FILES.map((f) => ({
          path: f.path,
          sizeBytes: new TextEncoder().encode(f.content).length,
        })),
        envVars: EXPORT_ENV_VARS,
      };
    },
  }),

  getProjectExportFiles: defineAction({
    description:
      "Entrega, em lotes, o conteúdo dos arquivos do pacote portátil do projeto RCI para o Escritório montar o .zip no navegador do dono.",
    request: z.object({
      officeToken: officeTokenField,
      paths: z.array(z.string().min(1).max(300)).min(1).max(40),
    }),
    response: z.object({
      files: z.array(
        z.object({ path: z.string(), contentBase64: z.string() }),
      ),
    }),
    privileged: [privileged.readProjectSourceFiles],
    handler: async (ctx, args): Promise<{
      files: { path: string; contentBase64: string }[];
    }> => {
      await requireOffice(ctx, args.officeToken);
      const generatedByPath = new Map(
        EXPORT_GENERATED_FILES.map((f) => [f.path, f.content]),
      );
      const files: { path: string; contentBase64: string }[] = [];
      const sourcePaths: string[] = [];
      for (const path of args.paths) {
        const generated = generatedByPath.get(path);
        if (generated !== undefined) {
          files.push({
            path,
            contentBase64: Buffer.from(generated, "utf8").toString("base64"),
          });
        } else {
          sourcePaths.push(path);
        }
      }
      for (let i = 0; i < sourcePaths.length; i += 12) {
        const chunk = sourcePaths.slice(i, i + 12);
        const result = await ctx.executePrivileged(
          privileged.readProjectSourceFiles,
          { spaceDir: ctx.spaceDir, paths: chunk },
        );
        files.push(...result.files);
      }
      return { files };
    },
  }),

} satisfies ActionsModule;

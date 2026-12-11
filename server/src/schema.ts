import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  points: integer("points").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  published: integer("published").notNull().default(0),
  photoBlobKey: text("photo_blob_key"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const learningItems = sqliteTable("learning_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["course", "booklet"] }).notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  courseCategory: text("course_category"),
  courseUrl: text("course_url"),
  hours: integer("hours"),
  coverUrl: text("cover_url"),
  certificateFeeCents: integer("certificate_fee_cents"),
  link: text("link"),
  fileBlobKey: text("file_blob_key"),
  published: integer("published").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const quotes = sqliteTable("quotes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  customer: text("customer").notNull(),
  contact: text("contact").notNull(),
  need: text("need").notNull().default(""),
  fulfillment: text("fulfillment").notNull().default(""),
  postalCode: text("postal_code").notNull().default(""),
  itemsJson: text("items_json").notNull().default("[]"),
  totalCents: integer("total_cents").notNull().default(0),
  status: text("status", {
    enum: ["Novo", "Em análise", "Concluído", "Cancelado"],
  })
    .notNull()
    .default("Novo"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const quoteStatusHistory = sqliteTable("quote_status_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  quoteId: integer("quote_id").notNull(),
  status: text("status").notNull(),
  changedByName: text("changed_by_name").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const registrations = sqliteTable("registrations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  profile: text("profile", { enum: ["consumer", "affiliate", "consultant"] }).notNull(),
  name: text("name").notNull(),
  email: text("email").notNull().default(""),
  phone: text("phone").notNull().default(""),
  cpf: text("cpf").notNull().default(""),
  birthDate: text("birth_date").notNull().default(""),
  sponsor: text("sponsor").notNull().default(""),
  cep: text("cep").notNull().default(""),
  street: text("street").notNull().default(""),
  number: text("number").notNull().default(""),
  complement: text("complement").notNull().default(""),
  district: text("district").notNull().default(""),
  city: text("city").notNull().default(""),
  state: text("state").notNull().default(""),
  contractAccepted: integer("contract_accepted").notNull().default(0),
  referredByCode: text("referred_by_code").notNull().default(""),
  referredByName: text("referred_by_name").notNull().default(""),
  referredByKind: text("referred_by_kind").notNull().default(""),
  referredById: integer("referred_by_id"),
  referralCode: text("referral_code"),
  networkSeq: integer("network_seq"),
  networkLabel: text("network_label").notNull().default(""),
  storeType: text("store_type", {
    enum: ["", "glasses", "supplements", "diverse", "complete"],
  })
    .notNull()
    .default(""),
  storeName: text("store_name").notNull().default(""),
  storeDescription: text("store_description").notNull().default(""),
  storeSlug: text("store_slug").notNull().default(""),
  kitId: integer("kit_id"),
  kitStatus: text("kit_status", {
    enum: ["Sem kit", "Kit pendente", "Kit ativo"],
  })
    .notNull()
    .default("Sem kit"),
  storePublished: integer("store_published").notNull().default(0),
  status: text("status", { enum: ["Pendente", "Aprovado", "Recusado"] })
    .notNull()
    .default("Pendente"),
  emailStatus: text("email_status", {
    enum: ["Não enviado", "Enviando", "Enviado", "Falhou"],
  })
    .notNull()
    .default("Não enviado"),
  emailNote: text("email_note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const consultantKits = sqliteTable("consultant_kits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  storeType: text("store_type", {
    enum: ["glasses", "supplements", "diverse", "complete"],
  })
    .notNull()
    .default("complete"),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull().default(0),
  published: integer("published").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const boletos = sqliteTable("boletos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  payerName: text("payer_name").notNull(),
  payerEmail: text("payer_email").notNull(),
  payerCpf: text("payer_cpf").notNull().default(""),
  description: text("description").notNull().default(""),
  amountCents: integer("amount_cents").notNull(),
  dueDate: text("due_date").notNull().default(""),
  digitableLine: text("digitable_line").notNull().default(""),
  paymentLink: text("payment_link").notNull().default(""),
  paymentMethod: text("payment_method", { enum: ["pix", "cartao"] })
    .notNull()
    .default("pix"),
  pixKey: text("pix_key").notNull().default(""),
  pixPayload: text("pix_payload").notNull().default(""),
  installmentNumber: integer("installment_number"),
  installmentCount: integer("installment_count"),
  seriesId: text("series_id").notNull().default(""),
  status: text("status", {
    enum: ["Pendente", "Enviado", "Pago", "Cancelado"],
  })
    .notNull()
    .default("Pendente"),
  emailStatus: text("email_status", {
    enum: ["Não enviado", "Enviando", "Enviado", "Falhou"],
  })
    .notNull()
    .default("Não enviado"),
  emailNote: text("email_note").notNull().default(""),
  sentAt: integer("sent_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  passwordSalt: text("password_salt").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const officeUsers = sqliteTable("office_users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  role: text("role", { enum: ["owner"] }).notNull(),
  referralCode: text("referral_code"),
  sponsorId: integer("sponsor_id"),
  networkSeq: integer("network_seq"),
  passwordHash: text("password_hash").notNull(),
  passwordSalt: text("password_salt").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const officeSessions = sqliteTable("office_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  officeUserId: integer("office_user_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const officeInvites = sqliteTable("office_invites", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  invitedById: integer("invited_by_id"),
  tokenHash: text("token_hash").notNull(),
  status: text("status", { enum: ["Pendente", "Enviado", "Usado", "Expirado", "Revogado", "Falhou"] })
    .notNull()
    .default("Pendente"),
  emailNote: text("email_note").notNull().default(""),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  usedAt: integer("used_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const accessCodes = sqliteTable("access_codes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  purpose: text("purpose", { enum: ["owner_setup"] }).notNull(),
  codeHash: text("code_hash").notNull(),
  status: text("status", { enum: ["Pendente", "Enviado", "Usado", "Expirado", "Falhou"] })
    .notNull()
    .default("Pendente"),
  emailNote: text("email_note").notNull().default(""),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  usedAt: integer("used_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const storeLinkClicks = sqliteTable("store_link_clicks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  registrationId: integer("registration_id").notNull(),
  storeSlug: text("store_slug").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const networkSales = sqliteTable("network_sales", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  buyerRegistrationId: integer("buyer_registration_id"),
  businessReferralId: integer("business_referral_id"),
  buyerName: text("buyer_name").notNull().default(""),
  kind: text("kind", { enum: ["kit", "produto"] }).notNull().default("kit"),
  itemName: text("item_name").notNull().default(""),
  saleDate: text("sale_date").notNull().default(""),
  amountCents: integer("amount_cents").notNull().default(0),
  note: text("note").notNull().default(""),
  createdByName: text("created_by_name").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const commissions = sqliteTable("commissions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  saleId: integer("sale_id"),
  beneficiaryKind: text("beneficiary_kind").notNull().default(""),
  beneficiaryId: integer("beneficiary_id").notNull().default(0),
  beneficiaryName: text("beneficiary_name").notNull().default(""),
  beneficiaryRole: text("beneficiary_role").notNull().default(""),
  sourceName: text("source_name").notNull().default(""),
  reason: text("reason").notNull().default(""),
  saleAmountCents: integer("sale_amount_cents").notNull().default(0),
  percentBp: integer("percent_bp").notNull().default(0),
  amountCents: integer("amount_cents").notNull().default(0),
  status: text("status", { enum: ["A receber", "Recebida", "Cancelada"] })
    .notNull()
    .default("A receber"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const officeChangeRequests = sqliteTable("office_change_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requesterId: integer("requester_id").notNull(),
  requesterName: text("requester_name").notNull().default(""),
  requesterEmail: text("requester_email").notNull().default(""),
  actionType: text("action_type").notNull(),
  title: text("title").notNull().default(""),
  details: text("details").notNull().default(""),
  payloadJson: text("payload_json").notNull().default("{}"),
  status: text("status", {
    enum: ["Pendente", "Aprovado", "Recusado", "Erro ao aplicar"],
  })
    .notNull()
    .default("Pendente"),
  decidedById: integer("decided_by_id"),
  decidedByName: text("decided_by_name").notNull().default(""),
  errorNote: text("error_note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  decidedAt: integer("decided_at", { mode: "timestamp_ms" }),
});

export const welcomeProgress = sqliteTable("welcome_progress", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  doneJson: text("done_json").notNull().default("{}"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const courseProgress = sqliteTable("course_progress", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  doneJson: text("done_json").notNull().default("{}"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const businessReferrals = sqliteTable("business_referrals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  businessName: text("business_name").notNull(),
  contact: text("contact").notNull().default(""),
  businessType: text("business_type", {
    enum: ["maquininha", "plataforma", "seguro", "telecom"],
  })
    .notNull()
    .default("maquininha"),
  referredByCode: text("referred_by_code").notNull().default(""),
  referredByName: text("referred_by_name").notNull().default(""),
  referredByRole: text("referred_by_role").notNull().default(""),
  referredByKind: text("referred_by_kind").notNull().default(""),
  referredById: integer("referred_by_id"),
  status: text("status", {
    enum: ["Novo", "Em contato", "Em negociação", "Contrato fechado", "Não fechou"],
  })
    .notNull()
    .default("Novo"),
  officeNote: text("office_note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const supportTickets = sqliteTable("support_tickets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status", {
    enum: ["Novo", "Em atendimento", "Resolvido"],
  })
    .notNull()
    .default("Novo"),
  officeNote: text("office_note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const supportTrackingCodes = sqliteTable("support_tracking_codes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  codeHash: text("code_hash").notNull(),
  status: text("status", {
    enum: ["Pendente", "Enviado", "Usado", "Expirado", "Falhou"],
  })
    .notNull()
    .default("Pendente"),
  emailNote: text("email_note").notNull().default(""),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  usedAt: integer("used_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const followupEvents = sqliteTable("followup_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  entity: text("entity", { enum: ["ticket", "referral"] }).notNull(),
  entityId: integer("entity_id").notNull(),
  kind: text("kind", { enum: ["status", "email"] }).notNull(),
  fromStatus: text("from_status").notNull().default(""),
  toStatus: text("to_status").notNull().default(""),
  detail: text("detail").notNull().default(""),
  recipient: text("recipient").notNull().default(""),
  actorName: text("actor_name").notNull().default(""),
  emailStatus: text("email_status", {
    enum: ["", "Enviando", "Enviado", "Falhou"],
  })
    .notNull()
    .default(""),
  emailNote: text("email_note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const passwordResetRequests = sqliteTable("password_reset_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  codeHash: text("code_hash").notNull(),
  status: text("status", {
    enum: ["Pendente", "Enviado", "Usado", "Expirado", "Falhou"],
  })
    .notNull()
    .default("Pendente"),
  emailNote: text("email_note").notNull().default(""),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  usedAt: integer("used_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

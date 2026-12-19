export const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Parses "299,90" or "299.90" or "R$ 1.299,90" into integer cents; null when invalid. */
export function parseBrlToCents(value: string): number | null {
  const cleaned = value.replace(/[^\d.,]/g, "").trim();
  if (!cleaned) return null;
  let normalized: string;
  if (cleaned.includes(",")) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else {
    normalized = cleaned;
  }
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return cents >= 1 ? cents : null;
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

/**
 * Downscales a picked photo to a JPEG (max 900px on the long edge) and
 * returns it as base64, mirroring the original RCI office photo pipeline.
 */
export async function fileToPhoto(
  file: File,
): Promise<{ dataBase64: string; mimeType: string }> {
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("Escolha uma foto de até 20 MB.");
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Não foi possível abrir a foto. Tente uma imagem JPG ou PNG.");
  });
  try {
    const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível preparar a foto.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.7, 0.55, 0.4]) {
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      const base64 = dataUrl.split(",")[1] ?? "";
      if (base64.length <= 2_500_000) {
        return { dataBase64: base64, mimeType: "image/jpeg" };
      }
    }
    throw new Error("A foto ficou grande demais. Escolha outra imagem.");
  } finally {
    bitmap.close();
  }
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Normalização ÚNICA de todas as buscas do site (Loja, Cursos e
 * apostilas, Consultores, Rede, Escritório e Minha conta): minúsculas e
 * sem acentos — "comissao" acha "comissão", "oculos" acha "Óculos". Ela
 * é aplicada DOS DOIS LADOS de cada comparação: no termo que a pessoa
 * digita e no conteúdo pesquisado, sempre por esta mesma função, para
 * nenhuma busca do site se comportar diferente de outra.
 * Como funciona: `normalize("NFD")` decompõe cada letra acentuada na
 * letra simples + a marca do acento ("ã" vira "a" + "˜", "ç" vira
 * "c" + "̧") e o `replace` apaga essas marcas, que ficam no intervalo
 * Unicode U+0300–U+036F — escrito com os códigos \u0300-\u036f, e não
 * com os caracteres combinantes literais, para a regra ficar visível na
 * leitura do código e não se perder se o arquivo for re-salvo.
 */
export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Palavras da busca já normalizadas, na ordem em que foram digitadas. */
export function searchWords(raw: string): string[] {
  return normalizeSearchText(raw).split(/\s+/).filter(Boolean);
}

/**
 * Verdadeiro quando TODAS as palavras da busca aparecem no texto — os
 * dois lados passam pela MESMA normalização (`normalizeSearchText`).
 * Busca vazia não filtra nada.
 */
export function matchesSearchWords(haystack: string, words: string[]): boolean {
  if (words.length === 0) return true;
  const hay = normalizeSearchText(haystack);
  return words.every((w) => hay.includes(w));
}

/** Atalho: confere o texto contra a busca digitada, sem preparar antes. */
export function matchesSearch(haystack: string, rawQuery: string): boolean {
  return matchesSearchWords(haystack, searchWords(rawQuery));
}

/** E-mail com formato válido (algo@algo.dominio). */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** Formata CPF enquanto a pessoa digita: 000.000.000-00. */
export function formatCpfInput(value: string): string {
  const d = digitsOnly(value).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** Confere os dígitos verificadores de um CPF (validação real, não só tamanho). */
export function isValidCpf(value: string): boolean {
  const d = digitsOnly(value);
  if (d.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(d)) return false;
  const check = (upto: number): number => {
    let sum = 0;
    for (let i = 0; i < upto; i++) {
      sum += Number(d[i]) * (upto + 1 - i);
    }
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return check(9) === Number(d[9]) && check(10) === Number(d[10]);
}

/** Formata telefone/WhatsApp enquanto digita: (00) 00000-0000. */
export function formatPhoneInput(value: string): string {
  const d = digitsOnly(value).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Formata CEP enquanto digita: 00000-000. */
export function formatCepInput(value: string): string {
  const d = digitsOnly(value).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/**
 * Confere os dígitos verificadores de um CNPJ (validação real, não só
 * tamanho): 14 dígitos, sem sequência repetida e com os dois dígitos
 * verificadores certos. É a mesma conta que o servidor faz ao salvar a
 * chave Pix — a chave Pix da RCI é o CNPJ da empresa.
 */
export function isValidCnpj(value: string): boolean {
  const d = digitsOnly(value);
  if (d.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(d)) return false;
  const check = (upto: number): number => {
    let sum = 0;
    let weight = upto - 7;
    for (let i = 0; i < upto; i++) {
      sum += Number(d[i]) * weight;
      weight = weight === 2 ? 9 : weight - 1;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(12) === Number(d[12]) && check(13) === Number(d[13]);
}

/** Formata CNPJ enquanto digita: 00.000.000/0001-00. */
export function formatCnpjInput(value: string): string {
  const d = digitsOnly(value).slice(0, 14);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length <= 12)
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

const OFFICE_TOKEN_KEY = "rci-office-token";

/** Session token of the Escritório login (an owner). */
export function officeToken(): string {
  try {
    return localStorage.getItem(OFFICE_TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setOfficeToken(token: string): void {
  try {
    localStorage.setItem(OFFICE_TOKEN_KEY, token);
  } catch {
    // armazenamento indisponível: a sessão vale só nesta tela
  }
}

export function clearOfficeToken(): void {
  try {
    localStorage.removeItem(OFFICE_TOKEN_KEY);
  } catch {
    // nada a fazer
  }
}

/* ---- Estado do aplicativo (sobrevive a atualizações e reaberturas) ---- */

export function loadAppState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveAppState(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // armazenamento indisponível: o app continua só nesta sessão
  }
}

export const STORE_TYPES = [
  "glasses",
  "supplements",
  "diverse",
  "complete",
] as const;
export type StoreType = (typeof STORE_TYPES)[number];

export const STORE_TYPE_LABELS: Record<StoreType, string> = {
  glasses: "Óculos",
  supplements: "Suplementos",
  diverse: "Diversos",
  complete: "Loja completa",
};

export const BUSINESS_TYPES = [
  "maquininha",
  "plataforma",
  "seguro",
  "telecom",
] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  maquininha: "Maquininha de pagamento",
  plataforma: "Plataforma digital",
  seguro: "Seguro",
  telecom: "Telecomunicações",
};

export const BUSINESS_REFERRAL_STATUSES = [
  "Novo",
  "Em contato",
  "Em negociação",
  "Contrato fechado",
  "Não fechou",
] as const;
export type BusinessReferralStatus =
  (typeof BUSINESS_REFERRAL_STATUSES)[number];

export const SUPPORT_TICKET_STATUSES = [
  "Novo",
  "Em atendimento",
  "Resolvido",
] as const;
export type SupportTicketStatus = (typeof SUPPORT_TICKET_STATUSES)[number];

export const APP_VIEW_KEY = "rci-app-view-v1";
export const APP_CART_KEY = "rci-app-cart-v1";
export const APP_INSTALL_KEY = "rci-app-install-dismissed-v1";

/**
 * Endereço curto da loja de um consultor, pelo nome da loja (o slug):
 * "loja/<slug>". Abrir o site com ?loja=<slug> cai direto nessa loja —
 * é o mesmo formato dos links de indicação (?ref=) que o site já usa.
 */
export function storeShortLink(slug: string): string {
  return `loja/${slug}`;
}

/**
 * Endereço público do site da RCI — é o link que qualquer pessoa abre,
 * inclusive quem recebe o convite pelo WhatsApp. Fixo de propósito: o
 * link de indicação precisa valer fora daqui também, então ele nunca é
 * montado a partir do endereço da tela atual.
 */
export const PUBLIC_SITE_URL = "https://rcia.vercel.app";

/**
 * Link de indicação da pessoa: quem abre cai direto no Cadastro com o
 * código dela já preenchido (?ref=) e entra na rede dela ao se cadastrar.
 */
export function referralLink(code: string): string {
  return `${PUBLIC_SITE_URL}/?ref=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function whatsappLink(digits: string, text: string): string {
  const d = digitsOnly(digits);
  const full = d.length >= 12 ? d : `55${d}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

/* Classes de estilo compartilhadas que se repetiam como texto em muitas
 * telas (títulos de seção, caixas de alerta, cartões, estados vazios).
 * Uma definição só em lib.ts: o valor é exatamente o mesmo de antes em
 * cada uso — só o pacote JS fica menor, o visual não muda. */
export const secTitleCls =
  "flex items-center gap-2 font-display text-lg font-bold text-[var(--text)]";
export const linkCls =
  "font-bold text-[var(--text)] underline underline-offset-2";
export const statNumCls =
  "block font-display text-2xl font-extrabold text-[var(--text)]";
export const subTitleCls =
  "block font-display text-lg font-extrabold text-[var(--text)]";
export const alertDangerCls =
  "border border-[var(--danger)] px-3 py-2 text-sm text-[var(--danger)]";
export const alertDangerBoldCls =
  "border border-[var(--danger)] px-3 py-2 text-sm font-semibold text-[var(--danger)]";
export const alertDangerMtCls =
  "mt-3 border border-[var(--danger)] px-3 py-2 text-sm text-[var(--danger)]";
export const alertBoxCls =
  "border border-[var(--danger)] px-3 py-2 text-sm text-[var(--text)]";
export const alertBoxMtCls =
  "mt-3 border border-[var(--danger)] px-3 py-2 text-sm text-[var(--text)]";
export const cardBoxCls =
  "rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4";
export const outlineBtnCls =
  "border border-[var(--border)] px-5 py-2.5 font-semibold text-[var(--text)]";
export const emptyBoxCls =
  "mt-4 rounded-[10px] border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-10 text-center";
export const chipStrongCls =
  "border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]";
export const chipPlainCls =
  "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-semibold text-[var(--text)]";
export const heroBtnCls =
  "border-2 border-white/70 px-5 py-3 font-display font-bold text-white";
export const kickerCls =
  "text-xs font-extrabold uppercase tracking-wide text-[var(--gold)]";
export const leadCls =
  "mt-2 max-w-3xl text-[15px] leading-relaxed text-[var(--dim)]";
export const boldTitleCls =
  "font-display font-bold text-[var(--text)]";
export const lgTitleCls =
  "font-display text-lg font-bold text-[var(--text)]";
export const xl2TitleCls =
  "font-display text-2xl font-bold text-[var(--text)]";
export const dimTextCls =
  "mt-2 text-sm leading-relaxed text-[var(--dim)]";
export const hintCls =
  "mt-1 block text-xs font-normal text-[var(--dim)]";
export const centerDimCls =
  "mx-auto mt-2 max-w-md text-sm text-[var(--dim)]";
export const xlTitleCls =
  "font-display text-xl font-bold text-[var(--text)]";
export const dimText3Cls =
  "mt-3 text-sm leading-relaxed text-[var(--dim)]";
export const xlExtraCls =
  "font-display text-xl font-extrabold text-[var(--text)]";
export const bigCardCls =
  "rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm";
export const goldBoxCls =
  "mt-3 border border-[var(--border)] bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]";
export const iconTitleCls =
  "flex items-center gap-2 font-display text-xl font-extrabold text-[var(--text)]";

/* Classes repetidas em dezenas de telas: uma definição só, para o
 * pacote do site ficar menor e abrir rápido no telefone. */
export const dimMt1Cls = "mt-1 text-sm text-[var(--dim)]";
export const dimMt2Cls = "mt-2 text-sm text-[var(--dim)]";
export const dimMt3Cls = "mt-3 text-sm text-[var(--dim)]";
export const dimMt4Cls = "mt-4 text-sm text-[var(--dim)]";
export const semiboldCls = "font-semibold text-[var(--text)]";
export const dimXsCls = "text-xs font-semibold text-[var(--dim)]";
export const chipBtnCls = "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]";
export const boldSmCls = "text-sm font-bold text-[var(--text)]";
export const inputSharedCls = "mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text)]";
export const goldBadgeCls = "bg-[var(--gold-strong)] text-[#231a00]";
export const dangerBoldCls = "font-bold text-[var(--danger)]";
export const dimSmCls = "text-sm text-[var(--dim)]";

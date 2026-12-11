import { useEffect, useState } from "react";
import { BookOpen, Check, Copy, Link2, Share2 } from "lucide-react";
import { brl, storeShortLink } from "./lib";

/**
 * Compartilhamento da loja do consultor: endereço curto (loja/<slug>),
 * botão Copiar link e Compartilhar no WhatsApp — usado na página da loja
 * (aba Consultores) e na Minha conta do consultor. O catálogo digital é
 * montado só com os produtos e preços reais que a loja já mostra.
 */

export type CatalogProduct = {
  name: string;
  category: string;
  priceCents: number;
};

export function storeShareText(storeName: string, slug: string, referralCode: string): string {
  return (
    `Conheça a minha loja na RCI — Rede de Consumo Inteligente: ${storeName}.\n` +
    `Endereço da loja: ${storeShortLink(slug)} — abra o site da RCI com ?loja=${slug} ou toque em Consultores e abra a minha loja.\n` +
    `Meu código de indicação: ${referralCode} — informe esse código no seu cadastro para entrar na minha rede.`
  );
}

export function catalogShareText(
  storeName: string,
  storeTypeLabel: string,
  consultantName: string,
  slug: string,
  referralCode: string,
  products: CatalogProduct[],
): string {
  const shown = products.slice(0, 30);
  const lines = shown.map(
    (p) => `• ${p.name} — ${brl.format(p.priceCents / 100)}`,
  );
  const extra =
    products.length > shown.length
      ? `\n• …e mais ${products.length - shown.length} produtos na loja`
      : "";
  return (
    `Catálogo digital — ${storeName} (loja de ${storeTypeLabel.toLowerCase()} da RCI, atendida por ${consultantName})\n\n` +
    `${lines.join("\n")}${extra}\n\n` +
    `Endereço da loja: ${storeShortLink(slug)} — abra o site da RCI com ?loja=${slug} ou toque em Consultores e abra a minha loja.\n` +
    `Para comprar, adicione os produtos ao carrinho na loja ou peça um orçamento. Meu código de indicação: ${referralCode}.`
  );
}

const waBtn =
  "flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text)]";
const waBtnOnDark =
  "flex items-center gap-1.5 border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white";

export function StoreShareButtons({
  slug,
  storeName,
  referralCode,
  catalogText,
  onDark = false,
}: {
  slug: string;
  storeName: string;
  referralCode: string;
  catalogText?: string;
  onDark?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [copyNote, setCopyNote] = useState("");
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const link = storeShortLink(slug);
  const btnCls = onDark ? waBtnOnDark : waBtn;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setCopyNote("");
    } catch {
      setCopied(false);
      setCopyNote(`Copie o link manualmente: ${link}`);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={
            onDark
              ? "flex items-center gap-1.5 bg-white px-3 py-2 font-display text-sm font-extrabold tracking-wide text-[var(--accent-deep)]"
              : "flex items-center gap-1.5 bg-[var(--accent-deep)] px-3 py-2 font-display text-sm font-extrabold tracking-wide text-white"
          }
        >
          <Link2 size={15} aria-hidden="true" /> {link}
        </span>
        <button
          type="button"
          onClick={() => void copyLink()}
          className={btnCls}
          aria-label={`Copiar o link da loja ${storeName}`}
        >
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied ? "Link copiado!" : "Copiar link"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(storeShareText(storeName, slug, referralCode))}`}
          target="_blank"
          rel="noreferrer"
          className={btnCls}
          aria-label={`Compartilhar a loja ${storeName} no WhatsApp`}
        >
          <Share2 size={15} aria-hidden="true" /> Compartilhar no WhatsApp
        </a>
        {catalogText && (
          <a
            href={`https://wa.me/?text=${encodeURIComponent(catalogText)}`}
            target="_blank"
            rel="noreferrer"
            className={btnCls}
            aria-label={`Compartilhar o catálogo digital da loja ${storeName} no WhatsApp`}
          >
            <BookOpen size={15} aria-hidden="true" /> Compartilhar catálogo
          </a>
        )}
      </div>
      {copyNote && (
        <p role="status" className={`mt-2 text-sm ${onDark ? "text-white/85" : "text-[var(--dim)]"}`}>
          {copyNote}
        </p>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Check, Copy, Megaphone, Share2 } from "lucide-react";
import { brl, storeShortLink, boldTitleCls } from "./lib";
import { catalogShareText, storeShareText } from "./StoreShare";

/**
 * Materiais de venda prontos do consultor/afiliado/dono: textos completos
 * para WhatsApp e redes sociais, montados só com dados reais — o código
 * de indicação da própria pessoa, o link da loja dela (quando a loja está
 * no ar) e produtos com nome e preço reais da vitrine. Nenhum texto fala
 * em valores de ganho, percentuais ou promessas de renda: os materiais
 * apresentam a loja, os produtos e os cursos gratuitos da RCI.
 */

export type MaterialProduct = {
  name: string;
  category: string;
  priceCents: number;
};

function categoryLabel(category: string): string {
  return category === "Natural" ? "Suplemento natural" : category;
}

export function inviteText(referralCode: string): string {
  return (
    `Olá! Quero te apresentar a RCI — Rede de Consumo Inteligente: uma loja de óculos, suplementos naturais e itens diversos, com cursos gratuitos para quem se cadastra.\n\n` +
    `Para fazer seu cadastro, abra o site da RCI, toque em Cadastro e informe o meu código de indicação: ${referralCode}. Assim você entra na minha rede.`
  );
}

export function productHighlightText(
  product: MaterialProduct,
  referralCode: string,
  storeSlug?: string,
): string {
  const where = storeSlug
    ? `Você encontra na minha loja: ${storeShortLink(storeSlug)} — abra o site da RCI com ?loja=${storeSlug} ou toque em Consultores e abra a minha loja.`
    : `Você encontra na loja do site da RCI — é só adicionar ao carrinho ou pedir um orçamento por lá.`;
  return (
    `Olha este produto da RCI — Rede de Consumo Inteligente:\n\n` +
    `${product.name} (${categoryLabel(product.category)}) — ${brl.format(product.priceCents / 100)}\n\n` +
    `${where}\n` +
    `Meu código de indicação: ${referralCode} — informe esse código no seu cadastro para entrar na minha rede.`
  );
}

export function coursesText(referralCode: string): string {
  return (
    `Você sabia? Na RCI — Rede de Consumo Inteligente, os cursos são gratuitos: você estuda sem pagar nada pelo curso, e quem concluir paga só a emissão do diploma.\n\n` +
    `Os cursos e apostilas aparecem na loja do site da RCI, e o conteúdo completo fica liberado dentro da Minha conta depois do cadastro.\n` +
    `Para se cadastrar, informe o meu código de indicação: ${referralCode}.`
  );
}

export function shortStatusText(referralCode: string, storeSlug?: string): string {
  if (storeSlug) {
    return (
      `Minha loja na RCI — Rede de Consumo Inteligente está no ar: ${storeShortLink(storeSlug)}. ` +
      `Meu código de indicação: ${referralCode}.`
    );
  }
  return (
    `Conheça a RCI — Rede de Consumo Inteligente: óculos, suplementos naturais, itens diversos e cursos gratuitos. ` +
    `Meu código de indicação: ${referralCode}.`
  );
}

type Material = { id: string; title: string; hint: string; text: string };

export function MateriaisDeVenda({
  referralCode,
  storeSlug,
  storeName,
  storeTypeLabel,
  consultantName,
  products,
}: {
  referralCode: string;
  storeSlug?: string;
  storeName?: string;
  storeTypeLabel?: string;
  consultantName?: string;
  products: MaterialProduct[];
}) {
  const [productIdx, setProductIdx] = useState(0);
  const [copiedId, setCopiedId] = useState("");
  const [copyNote, setCopyNote] = useState("");
  useEffect(() => {
    if (!copiedId) return;
    const t = window.setTimeout(() => setCopiedId(""), 3000);
    return () => window.clearTimeout(t);
  }, [copiedId]);

  const chosen = products[Math.min(productIdx, Math.max(0, products.length - 1))];

  const materials: Material[] = [
    {
      id: "convite",
      title: "Convite para se cadastrar",
      hint: "Para mandar a um contato novo: apresenta a RCI e leva o seu código de indicação.",
      text: inviteText(referralCode),
    },
    ...(storeSlug && storeName
      ? [
          {
            id: "loja",
            title: "Apresentação da minha loja",
            hint: "Leva o link curto da sua loja e o seu código de indicação.",
            text: storeShareText(storeName, storeSlug, referralCode),
          },
        ]
      : []),
    ...(storeSlug && storeName && storeTypeLabel && consultantName && products.length > 0
      ? [
          {
            id: "catalogo",
            title: "Catálogo da minha loja",
            hint: "Os produtos e preços reais da sua loja, prontos para enviar.",
            text: catalogShareText(
              storeName,
              storeTypeLabel,
              consultantName,
              storeSlug,
              referralCode,
              products,
            ),
          },
        ]
      : []),
    ...(chosen
      ? [
          {
            id: "produto",
            title: "Produto em destaque",
            hint: "Escolha um produto real da loja e envie o anúncio dele.",
            text: productHighlightText(chosen, referralCode, storeSlug),
          },
        ]
      : []),
    {
      id: "cursos",
      title: "Cursos gratuitos da RCI",
      hint: "Divulga a formação gratuita da RCI, sem prometer valores.",
      text: coursesText(referralCode),
    },
    {
      id: "status",
      title: "Texto curto para status e stories",
      hint: "Versão curta, para o status do WhatsApp e os stories.",
      text: shortStatusText(referralCode, storeSlug),
    },
  ];

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setCopyNote("");
    } catch {
      setCopiedId("");
      setCopyNote("Não foi possível copiar automaticamente — selecione o texto do material e copie manualmente.");
    }
  }

  return (
    <div>
      <h4 className="flex items-center gap-2 font-display font-bold text-[var(--text)]">
        <Megaphone size={18} aria-hidden="true" className="text-[var(--gold)]" />
        Materiais de venda prontos
      </h4>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Textos prontos para WhatsApp e redes sociais, já com o seu código de
        indicação{storeSlug ? " e o link da sua loja" : ""} e os produtos e
        preços reais da loja. É só copiar ou enviar — nenhum texto promete
        ganhos ou valores que a RCI não tenha definido.
      </p>
      {copyNote && (
        <p role="status" className="mt-2 text-sm text-[var(--dim)]">
          {copyNote}
        </p>
      )}
      {products.length > 1 && (
        <label className="mt-3 block max-w-md text-sm font-medium text-[var(--text)]">
          Produto do material “Produto em destaque”
          <select
            value={Math.min(productIdx, products.length - 1)}
            onChange={(e) => setProductIdx(Number(e.target.value))}
            className="mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text)]"
            aria-label="Escolher o produto do material de destaque"
          >
            {products.map((p, i) => (
              <option key={`${p.name}-${i}`} value={i}>
                {p.name} — {brl.format(p.priceCents / 100)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="mt-4 space-y-3">
        {materials.map((m) => (
          <article key={m.id} className="border border-[var(--border)] px-4 py-4">
            <h5 className={boldTitleCls}>{m.title}</h5>
            <p className="mt-0.5 text-sm text-[var(--dim)]">{m.hint}</p>
            <p className="mt-3 whitespace-pre-line bg-[var(--gold-soft)] px-3 py-3 text-sm leading-relaxed text-[var(--text)]">
              {m.text}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copyText(m.id, m.text)}
                className="flex items-center gap-1.5 border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
                aria-label={`Copiar o texto do material ${m.title}`}
              >
                {copiedId === m.id ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Copy size={15} aria-hidden="true" />
                )}
                {copiedId === m.id ? "Texto copiado!" : "Copiar texto"}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(m.text)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
                aria-label={`Enviar o material ${m.title} no WhatsApp`}
              >
                <Share2 size={15} aria-hidden="true" /> Enviar no WhatsApp
              </a>
            </div>
          </article>
        ))}
      </div>
      {products.length === 0 && (
        <p className="mt-3 text-sm text-[var(--dim)]">
          Os materiais de produto e de catálogo aparecem quando houver
          produtos reais publicados na loja.
        </p>
      )}
    </div>
  );
}

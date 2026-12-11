import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, Coins, Eye, Glasses, LayoutGrid, Leaf, LifeBuoy, Lock, Mail, MessageCircle, Minus, Network, Package, Plus, Search, Send, Share2, UserPlus, X } from "lucide-react";
import { api, type ApiResponse } from "./api";
import { brl, matchesSearchWords, searchWords, whatsappLink, kickerCls, lgTitleCls, dimTextCls, centerDimCls, xlExtraCls, iconTitleCls } from "./lib";
import { QuizRecomendador } from "./Quiz";

export type Product = ApiResponse<
  typeof api,
  "listPublicProducts"
>["products"][number];
export type LearningItem = ApiResponse<
  typeof api,
  "listPublicLearning"
>["items"][number];

const GLASSES = ["Grau", "Sol", "Infantil", "Descanso"];

const COURSE_CATEGORY_LABELS: Record<string, string> = {
  professional: "Profissionalizante",
  theological: "Teológico",
  honorary: "Honorífico",
};

export function ProductPhoto({
  productId,
  name,
  className,
}: {
  productId: number;
  name: string;
  className?: string;
}) {
  const photo = useQuery({
    queryKey: ["product-photo", productId],
    queryFn: () => api.getProductPhoto({ productId }),
  });
  if (!photo.data?.url) return null;
  return <img src={photo.data.url} alt={name} className={className} loading="lazy" />;
}

type Section = "all" | "glasses" | "natural" | "diverse";

const SECTIONS: { id: Section; label: string; Icon: typeof LayoutGrid }[] = [
  { id: "all", label: "Todos", Icon: LayoutGrid },
  { id: "glasses", label: "Óculos", Icon: Glasses },
  { id: "natural", label: "Naturais", Icon: Leaf },
  { id: "diverse", label: "Diversos", Icon: Package },
];

/** Preço em dinheiro + pontos (quando o dono cadastrou os pontos do
 * produto no Escritório). Sem pontos cadastrados, só o preço aparece —
 * nenhum ponto é inventado. */
export function PricePoints({ product: p, className }: { product: Product; className?: string }) {
  return (
    <span className={className}>
      {brl.format(p.priceCents / 100)}
      {p.points > 0 && (
        <span className="ml-2 align-middle text-sm font-extrabold text-[var(--gold)]">
          • {p.points.toLocaleString("pt-BR")} {p.points === 1 ? "ponto" : "pontos"}
        </span>
      )}
    </span>
  );
}

function LockedContent({
  onGoRegister,
  onGoAccount,
}: {
  onGoRegister: () => void;
  onGoAccount: () => void;
}) {
  return (
    <div className="mt-3">
      <p className="flex items-start gap-2 border border-[var(--border)] bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]">
        <Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        <span>
          Conteúdo protegido: o conteúdo completo, os módulos e o PDF só
          abrem dentro da Minha conta, depois do cadastro e do login. Na
          vitrine aparecem só o título, a categoria e a apresentação.
        </span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onGoRegister}
          className="bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
        >
          Fazer cadastro
        </button>
        <button
          type="button"
          onClick={onGoAccount}
          className="border-2 border-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--text)]"
        >
          Entrar na Minha conta
        </button>
      </div>
    </div>
  );
}

// A busca da Loja (produtos e cursos/apostilas) usa a normalização
// ÚNICA do site, de lib.ts: `searchWords` prepara as palavras digitadas
// e `matchesSearchWords` confere o conteúdo — os dois lados sem acentos
// e sem maiúsculas, igual a todas as outras buscas do site.

/** Grupo da vitrine de cada produto: óculos (qualquer tipo), suplementos
 * naturais, diversos ou a própria categoria cadastrada no Escritório. */
function groupOf(p: Product): { id: string; label: string } {
  if (GLASSES.includes(p.category)) return { id: "glasses", label: "Óculos" };
  if (p.category === "Natural") return { id: "natural", label: "Suplementos naturais" };
  if (p.category === "Diversos") return { id: "diverse", label: "Diversos" };
  return { id: `cat-${p.category}`, label: p.category };
}

function ProductCard({
  product: p,
  onAdd,
  onOpenDetail,
}: {
  product: Product;
  onAdd: (product: Product) => void;
  onOpenDetail: (product: Product) => void;
}) {
  return (
    <article className="flex flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
      {p.hasPhoto && (
        <button
          type="button"
          onClick={() => onOpenDetail(p)}
          aria-label={`Ver detalhes de ${p.name}`}
          className="relative block w-full rounded-none p-0"
        >
          <ProductPhoto productId={p.id} name={p.name} className="aspect-[4/3] w-full object-cover" />
          {p.stock <= 0 && (
            <span className="absolute left-2 top-2 bg-[var(--danger)] px-2.5 py-1 font-display text-xs font-extrabold uppercase tracking-wide text-white">
              Esgotado
            </span>
          )}
        </button>
      )}
      <div className="flex flex-1 flex-col px-3 py-3 sm:px-4 sm:py-4">
        <p className="flex flex-wrap gap-1.5">
          <span className="inline-block bg-[var(--gold-soft)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--gold)]">
            {p.category === "Natural" ? "Suplemento natural" : p.category}
          </span>
          {p.stock > 0 ? (
            <span className="inline-block bg-[var(--accent)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-text)]">
              Em estoque
            </span>
          ) : (
            <span className="inline-block bg-[var(--danger)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
              Esgotado
            </span>
          )}
        </p>
        <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-[var(--text)] sm:text-lg">
          <button
            type="button"
            onClick={() => onOpenDetail(p)}
            aria-label={`Ver detalhes de ${p.name}`}
            className="rounded-none p-0 text-left font-display font-bold text-[var(--text)]"
          >
            {p.name}
          </button>
        </h3>
        {p.description && (
          <p className="mt-1 line-clamp-2 text-sm text-[var(--dim)]">{p.description}</p>
        )}
        <p className="mt-auto pt-3 font-display text-lg font-extrabold text-[var(--text)] sm:text-xl">
          <PricePoints product={p} />
        </p>
        <p className="text-xs font-semibold text-[var(--dim)]">
          {p.stock > 5
            ? `${p.stock} em estoque`
            : p.stock > 0
              ? <span className="font-extrabold text-[var(--gold)]">Últimas unidades: só {p.stock} em estoque</span>
              : "Esgotado no momento"}
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => onAdd(p)}
            disabled={p.stock <= 0}
            aria-label={p.stock <= 0 ? `${p.name} está esgotado` : `Adicionar ${p.name} ao carrinho`}
            className="flex flex-1 items-center justify-center gap-1.5 bg-[var(--accent)] px-3 py-2.5 font-display font-bold text-[var(--on-accent)] disabled:bg-[var(--surface-alt)] disabled:text-[var(--dim)]"
          >
            {p.stock <= 0 ? "Esgotado" : <><Plus size={18} aria-hidden="true" /> Adicionar</>}
          </button>
          <button
            type="button"
            onClick={() => onOpenDetail(p)}
            aria-label={`Ver detalhes de ${p.name}`}
            className="flex items-center justify-center gap-1.5 border border-[var(--border)] px-3 py-2.5 font-display font-bold text-[var(--text)]"
          >
            <Eye size={18} aria-hidden="true" /> Detalhes
          </button>
        </div>
      </div>
    </article>
  );
}

function CourseCard({
  course: c,
  onGoRegister,
  onGoAccount,
}: {
  course: LearningItem;
  onGoRegister: () => void;
  onGoAccount: () => void;
}) {
  return (
    <article className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
      {c.coverUrl && (
        <img src={c.coverUrl} alt="" className="aspect-[16/7] w-full object-cover" loading="lazy" />
      )}
      <div className="px-4 py-4">
        <p className={kickerCls}>
          Curso {c.courseCategory ? `· ${COURSE_CATEGORY_LABELS[c.courseCategory] ?? c.courseCategory}` : ""}
        </p>
        <h4 className="mt-1 font-display text-lg font-bold text-[var(--text)]">{c.title}</h4>
        {c.description && <p className="mt-1 text-sm text-[var(--dim)]">{c.description}</p>}
        <div className="mt-3 space-y-1.5">
          <p>
            <span className="inline-block bg-[var(--accent)] px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-[var(--accent-text)]">
              Curso gratuito
            </span>
            <span className="ml-1.5 inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--gold-soft)] px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-[var(--text)]">
              <Lock size={12} aria-hidden="true" /> Conteúdo protegido
            </span>
            {c.hours ? (
              <span className="ml-2 text-sm font-semibold text-[var(--dim)]">{c.hours} horas</span>
            ) : null}
          </p>
          <p className="text-sm text-[var(--dim)]">
            {c.certificateFeeCents
              ? <>Ao concluir, você só paga a emissão do diploma: <strong className="text-[var(--text)]">{brl.format(c.certificateFeeCents / 100)}</strong>. O curso em si não tem custo.</>
              : <>Ao concluir, você só paga a emissão do diploma. O curso em si não tem custo — o valor da emissão aparece aqui somente quando a RCI o cadastra no Escritório.</>}
          </p>
        </div>
        <LockedContent onGoRegister={onGoRegister} onGoAccount={onGoAccount} />
      </div>
    </article>
  );
}

function BookletCard({
  booklet: b,
  onGoRegister,
  onGoAccount,
}: {
  booklet: LearningItem;
  onGoRegister: () => void;
  onGoAccount: () => void;
}) {
  return (
    <article className="border border-[var(--border)] bg-[var(--surface)] px-4 py-4">
      <p className="flex flex-wrap items-center gap-2">
        <span className={kickerCls}>Apostila</span>
        <span className="inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--gold-soft)] px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-[var(--text)]">
          <Lock size={12} aria-hidden="true" /> Conteúdo protegido
        </span>
      </p>
      <h4 className="mt-1 font-display text-lg font-bold text-[var(--text)]">{b.title}</h4>
      {b.description && <p className="mt-1 text-sm text-[var(--dim)]">{b.description}</p>}
      <LockedContent onGoRegister={onGoRegister} onGoAccount={onGoAccount} />
    </article>
  );
}

export function Loja({
  onAdd,
  onBuyNow,
  onQuote,
  onGoRegister,
  onGoAccount,
  onGoSejaConsultor,
  onGoNetwork,
  onGoHelp,
  whatsapp,
  officialEmail,
  supportHours,
}: {
  onAdd: (product: Product, qty?: number) => void;
  onBuyNow: (product: Product, qty?: number) => void;
  onQuote: (product: Product, qty?: number) => void;
  onGoRegister: () => void;
  onGoAccount: () => void;
  onGoSejaConsultor: () => void;
  onGoNetwork: () => void;
  // Abre a Central de Ajuda: com a busca já preenchida (query) e/ou já
  // rolada até o formulário de contato (focusForm).
  onGoHelp: (options?: { query?: string; focusForm?: boolean }) => void;
  whatsapp: string;
  officialEmail: string;
  // Horário de atendimento cadastrado por um dono nos Ajustes da loja.
  // Vazio = o cartão não mostra horário nenhum (nunca inventa um).
  supportHours: string;
}) {
  const productsQuery = useQuery({
    queryKey: ["public-products"],
    queryFn: () => api.listPublicProducts({}),
  });
  const learningQuery = useQuery({
    queryKey: ["public-learning"],
    queryFn: () => api.listPublicLearning({}),
  });
  const [section, setSection] = useState<Section>("all");
  const [search, setSearch] = useState("");
  const [glassesFilter, setGlassesFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [priceRange, setPriceRange] = useState<string>("any");
  const [stockFilter, setStockFilter] = useState<"all" | "in" | "out">("all");
  const [sort, setSort] = useState<"loja" | "menor" | "maior" | "nome" | "nomeZA">("loja");
  const [detail, setDetail] = useState<Product | null>(null);
  const [learningFilter, setLearningFilter] = useState<"all" | "course" | "booklet">("all");
  const [learningSearch, setLearningSearch] = useState("");
  const [helpSearch, setHelpSearch] = useState("");

  const products = productsQuery.data?.products ?? [];

  // Tipos reais do catálogo: cada categoria cadastrada no Escritório vira
  // uma opção do filtro por tipo, com o nome de vitrine dela.
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      if (!map.has(p.category)) {
        map.set(p.category, p.category === "Natural" ? "Suplemento natural" : p.category);
      }
    }
    return [...map.entries()]
      .map(([raw, label]) => ({ raw, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
  }, [products]);

  // Faixas de preço calculadas dos preços reais do catálogo (do menor ao
  // maior, em 4 faixas) — nenhuma faixa é inventada: se todos os produtos
  // têm o mesmo preço, o filtro nem aparece.
  type PriceRange = { id: string; from: number; to: number; label: string };
  const priceRanges = useMemo<PriceRange[]>(() => {
    if (products.length < 2) return [];
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const p of products) {
      if (p.priceCents < min) min = p.priceCents;
      if (p.priceCents > max) max = p.priceCents;
    }
    if (!Number.isFinite(min) || min === max) return [];
    const step = Math.ceil((max - min + 1) / 4);
    const ranges: PriceRange[] = [];
    for (let i = 0; i < 4; i++) {
      const from = min + step * i;
      if (from > max) break;
      const to = i === 3 ? Number.POSITIVE_INFINITY : Math.min(min + step * (i + 1) - 1, max);
      const label =
        i === 0
          ? `Até ${brl.format(to / 100)}`
          : to === Number.POSITIVE_INFINITY
            ? `Acima de ${brl.format(from / 100)}`
            : `${brl.format(from / 100)} a ${brl.format(to / 100)}`;
      ranges.push({ id: String(i), from, to, label });
    }
    return ranges;
  }, [products]);

  const visible = useMemo(() => {
    const tokens = searchWords(search);
    const activeRange = priceRanges.find((r) => r.id === priceRange);
    const filtered = products.filter((p) => {
      if (section === "glasses" && !GLASSES.includes(p.category)) return false;
      if (section === "natural" && p.category !== "Natural") return false;
      if (section === "diverse" && p.category !== "Diversos") return false;
      if (glassesFilter && p.category !== glassesFilter) return false;
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (activeRange && (p.priceCents < activeRange.from || p.priceCents > activeRange.to)) return false;
      if (stockFilter === "in" && p.stock <= 0) return false;
      if (stockFilter === "out" && p.stock > 0) return false;
      if (!matchesSearchWords(`${p.name} ${p.category} ${p.description}`, tokens)) return false;
      return true;
    });
    if (sort === "menor") return [...filtered].sort((a, b) => a.priceCents - b.priceCents);
    if (sort === "maior") return [...filtered].sort((a, b) => b.priceCents - a.priceCents);
    if (sort === "nome") return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (sort === "nomeZA") return [...filtered].sort((a, b) => b.name.localeCompare(a.name, "pt-BR"));
    // Ordem padrão da loja: quem tem estoque vem primeiro (destaque para o
    // que está pronto para vender); dentro de cada grupo vale a ordem que
    // veio do servidor (categoria e nome). A ordenação é estável.
    return [...filtered].sort(
      (a, b) => (b.stock > 0 ? 1 : 0) - (a.stock > 0 ? 1 : 0),
    );
  }, [products, section, search, glassesFilter, categoryFilter, priceRange, priceRanges, stockFilter, sort]);

  const hasActiveFilters =
    section !== "all" ||
    search.trim() !== "" ||
    glassesFilter !== "" ||
    categoryFilter !== "" ||
    priceRange !== "any" ||
    stockFilter !== "all" ||
    sort !== "loja";

  // Vitrine organizada por tipo: sem filtro nem busca, os produtos aparecem
  // agrupados (Óculos, Suplementos naturais, Diversos e demais categorias
  // cadastradas), cada grupo com seu título — como a prateleira de uma
  // grande loja. Com busca, filtro ou ordenação por preço/nome, a lista
  // volta a ser única, na ordem que a pessoa pediu.
  const grouped = useMemo(() => {
    if (section !== "all" || glassesFilter !== "" || search.trim() !== "" || sort !== "loja") return null;
    const order = ["glasses", "natural", "diverse"];
    const map = new Map<string, { id: string; label: string; items: Product[] }>();
    for (const p of visible) {
      const g = groupOf(p);
      const entry = map.get(g.id) ?? { ...g, items: [] as Product[] };
      entry.items.push(p);
      map.set(g.id, entry);
    }
    return [...map.values()].sort((a, b) => {
      const ia = order.indexOf(a.id);
      const ib = order.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.label.localeCompare(b.label, "pt-BR");
    });
  }, [visible, section, glassesFilter, search, sort]);

  const sectionCount = (id: Section) =>
    id === "all" ? products.length : products.filter((p) => groupOf(p).id === id).length;

  function clearFilters() {
    setSection("all");
    setSearch("");
    setGlassesFilter("");
    setCategoryFilter("");
    setPriceRange("any");
    setStockFilter("all");
    setSort("loja");
  }

  function openDetail(p: Product) {
    setDetail(p);
  }

  const allLearning = learningQuery.data?.items ?? [];
  const totalCourses = allLearning.filter((i) => i.kind === "course").length;
  const totalBooklets = allLearning.filter((i) => i.kind === "booklet").length;
  // Busca de cursos e apostilas também sem acento, sobre o título, a
  // apresentação e a categoria do item.
  const learningTokens = searchWords(learningSearch);
  const learningSearching = learningTokens.length > 0;
  const matchesLearning = (i: LearningItem) =>
    matchesSearchWords(
      `${i.title} ${i.description} ${i.courseCategory ? (COURSE_CATEGORY_LABELS[i.courseCategory] ?? i.courseCategory) : ""}`,
      learningTokens,
    );
  const courses = allLearning.filter(
    (i) =>
      i.kind === "course" &&
      (learningFilter === "all" || learningFilter === "course") &&
      matchesLearning(i),
  );
  const booklets = allLearning.filter(
    (i) =>
      i.kind === "booklet" &&
      (learningFilter === "all" || learningFilter === "booklet") &&
      matchesLearning(i),
  );
  const learningVisibleCount = courses.length + booklets.length;
  const learningFiltering = learningFilter !== "all" || learningSearching;

  // Cursos agrupados pela categoria cadastrada no Escritório
  // (Profissionalizante, Teológico, Honorífico); curso sem categoria cai
  // no grupo "Cursos". A ordem segue as categorias conhecidas e, depois,
  // a ordem alfabética das demais.
  const courseGroups = useMemo(() => {
    const order = ["professional", "theological", "honorary"];
    const map = new Map<string, { id: string; label: string; items: LearningItem[] }>();
    for (const c of courses) {
      const cat = c.courseCategory ?? "";
      const label = cat ? (COURSE_CATEGORY_LABELS[cat] ?? cat) : "Cursos";
      const entry = map.get(cat) ?? { id: cat || "geral", label, items: [] as LearningItem[] };
      entry.items.push(c);
      map.set(cat, entry);
    }
    return [...map.values()].sort((a, b) => {
      const ia = order.indexOf(a.id);
      const ib = order.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.label.localeCompare(b.label, "pt-BR");
    });
  }, [courses]);

  const segBtn = (active: boolean) =>
    active
      ? "flex flex-1 flex-col items-center gap-1 bg-[var(--accent)] px-2 py-2.5 text-sm font-bold text-[var(--on-accent)] sm:flex-row sm:justify-center sm:px-3"
      : "flex flex-1 flex-col items-center gap-1 bg-[var(--surface)] px-2 py-2.5 text-sm font-semibold text-[var(--text)] sm:flex-row sm:justify-center sm:px-3";

  return (
    <div>
      {/* Destaque do topo da loja: um produto real da vitrine, com foto,
          preço em dinheiro + pontos e o botão de comprar — só aparece
          quando há produto publicado com estoque. */}
      {(() => {
        const featured = products.find((x) => x.stock > 0 && x.hasPhoto) ?? products.find((x) => x.stock > 0);
        if (!featured) return null;
        return (
          <section aria-label="Destaque da loja" className="mx-auto max-w-6xl px-4 pt-5">
            <div className="grid overflow-hidden border-2 border-[var(--gold-strong)] bg-[var(--surface)] sm:grid-cols-2">
              {featured.hasPhoto && (
                <button type="button" onClick={() => openDetail(featured)} aria-label={`Ver detalhes de ${featured.name}`} className="block rounded-none p-0">
                  <ProductPhoto productId={featured.id} name={featured.name} className="aspect-[4/3] w-full object-cover sm:h-full" />
                </button>
              )}
              <div className="flex flex-col px-5 py-5">
                <p className={kickerCls}>Destaque da loja</p>
                <h2 className="mt-1 font-display text-2xl font-extrabold leading-snug text-[var(--text)]">{featured.name}</h2>
                {featured.description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--dim)]">{featured.description}</p>}
                <p className="mt-3 font-display text-3xl font-extrabold text-[var(--text)]">
                  <PricePoints product={featured} />
                </p>
                <p className="text-sm font-semibold text-[var(--dim)]">{featured.stock} em estoque · Pix ou cartão</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => onAdd(featured)} aria-label={`Adicionar ${featured.name} ao carrinho`} className="flex items-center gap-1.5 bg-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--on-accent)]">
                    <Plus size={18} aria-hidden="true" /> Adicionar ao carrinho
                  </button>
                  <button type="button" onClick={() => openDetail(featured)} aria-label={`Ver detalhes de ${featured.name}`} className="flex items-center gap-1.5 border border-[var(--border)] px-5 py-3 font-display font-bold text-[var(--text)]">
                    <Eye size={18} aria-hidden="true" /> Detalhes
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Destaques no topo da loja: os três caminhos que uma grande empresa
          coloca na cara do visitante — entrar para a rede, entender como
          funciona e achar ajuda. */}
      <section aria-label="Destaques da RCI" className="mx-auto max-w-6xl px-4 pt-5">
        <div className="grid gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={onGoSejaConsultor}
            className="flex items-start gap-3 bg-[var(--accent-deep)] px-4 py-4 text-left text-white"
          >
            <UserPlus size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--gold-strong)]" />
            <span>
              <span className="block font-display text-base font-extrabold">Seja Consultor</span>
              <span className="mt-0.5 block text-sm leading-snug text-white/75">
                Compre o kit e tenha a sua própria loja de óculos, suplementos ou diversos.
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={onGoNetwork}
            className="flex items-start gap-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-4 text-left"
          >
            <Network size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <span>
              <span className="block font-display text-base font-extrabold text-[var(--text)]">Como funciona</span>
              <span className="mt-0.5 block text-sm leading-snug text-[var(--dim)]">
                Entenda a rede, os papéis de afiliado, consultor e dono, e como as comissões acontecem.
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => onGoHelp()}
            className="flex items-start gap-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-4 text-left"
          >
            <LifeBuoy size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <span>
              <span className="block font-display text-base font-extrabold text-[var(--text)]">Central de Ajuda</span>
              <span className="mt-0.5 block text-sm leading-snug text-[var(--dim)]">
                Procure sua dúvida por palavra e ache a resposta na hora, sobre compras, cursos e cadastro.
              </span>
            </span>
          </button>
        </div>
      </section>

      {/* Quiz recomendador: 5 perguntas e a recomendação sai só dos
          produtos reais já publicados na loja. */}
      <section id="quiz" aria-labelledby="quiz-title" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-7">
        <div className="border-b-2 border-[var(--accent)] pb-3">
          <h2 id="quiz-title" className="font-display text-3xl font-extrabold text-[var(--text)]">
            Não sabe por onde começar?
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
            Responda 5 perguntas rápidas sobre o que você procura e o quiz
            indica os produtos da loja que combinam com o seu objetivo — só
            produtos reais, com o preço e o estoque da vitrine.
          </p>
        </div>
        {productsQuery.isPending ? (
          <p className="mt-4 text-sm text-[var(--dim)]">Carregando o quiz…</p>
        ) : (
          <QuizRecomendador
            products={products}
            onAdd={onAdd}
            onOpenDetail={openDetail}
          />
        )}
      </section>

      {/* Catálogo */}
      <section aria-labelledby="catalog-title" className="mx-auto max-w-6xl px-4 pt-7">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-[var(--accent)] pb-3">
          <h2 id="catalog-title" className="font-display text-3xl font-extrabold text-[var(--text)]">
            Produtos
          </h2>
          <p className="text-sm font-semibold text-[var(--dim)]" aria-live="polite">
            {productsQuery.isPending
              ? "Carregando produtos…"
              : products.length === 0
                ? ""
                : `${visible.length} de ${products.length} produtos`}
          </p>
        </div>

        {/* Filtros fixos no telefone, como num aplicativo de compras */}
        <div className="sticky top-[148px] z-30 -mx-4 bg-[var(--bg)]/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
          <div className="flex divide-x divide-[var(--border)] border border-[var(--border)]" role="group" aria-label="Seções do catálogo">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`${segBtn(section === s.id)} rounded-none first:rounded-l-[9px] last:rounded-r-[9px]`}
                aria-pressed={section === s.id}
                onClick={() => {
                  setSection(s.id);
                  if (s.id !== "glasses") setGlassesFilter("");
                }}
              >
                <s.Icon size={20} aria-hidden="true" />
                <span>{s.label}{products.length > 0 ? ` (${sectionCount(s.id)})` : ""}</span>
              </button>
            ))}
          </div>

          {section === "glasses" && (
            <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto" role="group" aria-label="Filtrar por tipo de óculos">
              <button type="button" className={glassesFilter === "" ? "shrink-0 bg-[var(--accent-deep)] px-3 py-1.5 text-sm font-bold text-white" : "shrink-0 border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"} aria-pressed={glassesFilter === ""} onClick={() => setGlassesFilter("")}>
                Todos os óculos
              </button>
              {GLASSES.map((c) => (
                <button key={c} type="button" className={glassesFilter === c ? "shrink-0 bg-[var(--accent-deep)] px-3 py-1.5 text-sm font-bold text-white" : "shrink-0 border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"} aria-pressed={glassesFilter === c} onClick={() => setGlassesFilter(c)}>
                  {c}
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex w-full max-w-md items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-3">
              <Search size={18} aria-hidden="true" className="shrink-0 text-[var(--dim)]" />
              <span className="sr-only">Buscar produto</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar pelo nome — pode escrever sem acento"
                aria-label="Buscar produto"
                className="w-full border-0 bg-transparent py-2.5 text-[var(--text)]"
              />
              {search.trim() !== "" && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Limpar a busca de produtos"
                  className="shrink-0 px-1 py-1 text-[var(--dim)]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </label>
            {categories.length > 1 && (
              <label className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                Tipo
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 text-sm text-[var(--text)]"
                  aria-label="Filtrar por tipo de produto"
                >
                  <option value="">Todos os tipos</option>
                  {categories.map((c) => (
                    <option key={c.raw} value={c.raw}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {priceRanges.length > 0 && (
              <label className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                Preço
                <select
                  value={priceRanges.some((r) => r.id === priceRange) ? priceRange : "any"}
                  onChange={(e) => setPriceRange(e.target.value)}
                  className="border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 text-sm text-[var(--text)]"
                  aria-label="Filtrar por faixa de preço"
                >
                  <option value="any">Qualquer preço</option>
                  {priceRanges.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
              Estoque
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
                className="border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 text-sm text-[var(--text)]"
                aria-label="Filtrar por estoque"
              >
                <option value="all">Todos</option>
                <option value="in">Com estoque</option>
                <option value="out">Esgotados</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
              Ordenar
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 text-sm text-[var(--text)]"
                aria-label="Ordenar produtos"
              >
                <option value="loja">Em estoque primeiro</option>
                <option value="menor">Menor preço</option>
                <option value="maior">Maior preço</option>
                <option value="nome">Nome (A–Z)</option>
                <option value="nomeZA">Nome (Z–A)</option>
              </select>
            </label>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm font-semibold text-[var(--text)]"
              >
                <X size={16} aria-hidden="true" /> Limpar busca e filtros
              </button>
            )}
          </div>
        </div>

        {productsQuery.isError && (
          <p className="mt-6 text-[var(--danger)]">
            Não foi possível carregar os produtos.{" "}
            <button type="button" className="underline" onClick={() => void productsQuery.refetch()}>
              Tentar de novo
            </button>
          </p>
        )}

        {productsQuery.isPending && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="animate-pulse border border-[var(--border)] bg-[var(--surface)] px-3 py-3 sm:px-4 sm:py-4">
                <div className="aspect-[4/3] w-full bg-[var(--surface-alt)]" />
                <div className="mt-3 h-4 w-2/3 bg-[var(--surface-alt)]" />
                <div className="mt-2 h-4 w-1/2 bg-[var(--surface-alt)]" />
                <div className="mt-4 h-6 w-1/3 bg-[var(--surface-alt)]" />
                <div className="mt-3 h-10 w-full bg-[var(--surface-alt)]" />
              </div>
            ))}
          </div>
        )}

        {!productsQuery.isPending && !productsQuery.isError && products.length === 0 && (
          <div className="mt-6 border-2 border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-10 text-center">
            <p className="font-display text-lg font-extrabold text-[var(--text)]">
              A loja está vazia por enquanto
            </p>
            <p className={centerDimCls}>
              Nenhum produto foi publicado ainda — e o site não mostra produto
              de demonstração. A vitrine mostra somente os produtos reais
              cadastrados no Escritório da RCI: assim que o primeiro produto
              for publicado, ele aparece aqui. Enquanto isso, você já pode
              fazer seu cadastro ou tirar dúvidas no atendimento.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={onGoRegister}
                className="bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-text)]"
              >
                Fazer meu cadastro
              </button>
              <button
                type="button"
                onClick={() => onGoHelp()}
                className="border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
              >
                Central de Ajuda
              </button>
              {whatsapp && (
                <a
                  href={whatsappLink(whatsapp, "Olá! Vim pela loja do site da RCI e preciso de atendimento.")}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
                >
                  Falar no WhatsApp
                </a>
              )}
            </div>
          </div>
        )}

        {products.length > 0 && visible.length === 0 && (
          <div className="mt-6 border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-8 text-center">
            <p className={lgTitleCls}>
              Nenhum produto encontrado nesta busca
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-[var(--dim)]">
              Tente outra palavra ou limpe a busca e os filtros para ver o catálogo inteiro.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 bg-[var(--accent)] px-4 py-2 font-display text-sm font-bold text-[var(--accent-text)]"
            >
              Limpar busca e filtros
            </button>
          </div>
        )}

        {grouped ? (
          grouped.map((g) => (
            <div key={g.id} className="mt-8 first:mt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className={xlExtraCls}>{g.label}</h3>
                <p className="text-sm font-semibold text-[var(--dim)]">
                  {g.items.length} {g.items.length === 1 ? "produto" : "produtos"}
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {g.items.map((p) => (
                  <ProductCard key={p.id} product={p} onAdd={onAdd} onOpenDetail={openDetail} />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} onAdd={onAdd} onOpenDetail={openDetail} />
            ))}
          </div>
        )}
      </section>

      {/* Moedas e pontos: o preço de cada produto pode vir acompanhado
          dos pontos dele na rede, cadastrados no Escritório. Aqui ficam
          só os produtos que já têm pontos — sem conversão inventada. */}
      <section id="moedas" aria-labelledby="moedas-title" className="mx-auto max-w-6xl scroll-mt-40 px-4 pt-12">
        <div className="border-b-2 border-[var(--accent)] pb-3">
          <h2 id="moedas-title" className="flex items-center gap-2 font-display text-3xl font-extrabold text-[var(--text)]">
            <Coins size={28} aria-hidden="true" className="text-[var(--gold)]" /> Moedas e pontos RCI
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
            Na RCI, o preço aparece em <strong className="text-[var(--text)]">dinheiro + pontos</strong>:
            quando um produto tem pontos cadastrados no Escritório, eles
            aparecem junto do preço, no cartão do produto. Os pontos fazem
            parte da rede — como eles contam para cada pessoa está no{" "}
            <button type="button" onClick={onGoNetwork} className="font-bold text-[var(--text)] underline underline-offset-2">
              plano de carreira
            </button>
            , visível para todo mundo, antes mesmo do cadastro.
          </p>
        </div>
        {products.some((x) => x.points > 0) ? (
          <ul className="mt-4 divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)]">
            {products.filter((x) => x.points > 0).slice(0, 8).map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-display font-bold text-[var(--text)]">{x.name}</span>
                  <span className="block text-sm font-semibold text-[var(--dim)]">
                    {x.stock > 0 ? `${x.stock} em estoque` : "Esgotado no momento"}
                  </span>
                </span>
                <span className="font-display text-lg font-extrabold text-[var(--text)]">
                  <PricePoints product={x} />
                </span>
                <button
                  type="button"
                  onClick={() => onAdd(x)}
                  disabled={x.stock <= 0}
                  aria-label={x.stock <= 0 ? `${x.name} está esgotado` : `Adicionar ${x.name} ao carrinho`}
                  className="bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--on-accent)] disabled:bg-[var(--surface-alt)] disabled:text-[var(--dim)]"
                >
                  {x.stock <= 0 ? "Esgotado" : "Adicionar"}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 max-w-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-4 text-sm text-[var(--dim)]">
            Nenhum produto com pontos cadastrados ainda. Assim que os donos
            cadastrarem os pontos de cada produto no Escritório, eles
            aparecem aqui e junto do preço de cada produto — o site não
            inventa ponto nenhum.
          </p>
        )}
      </section>

      {/* Formação: vitrine organizada por categoria, com busca por título.
          Na vitrine aparecem só título, categoria e a linha de apresentação
          de cada item — o conteúdo completo, os módulos e o PDF só abrem na
          Minha conta, depois do cadastro e do login. */}
      <section id="formacao" aria-labelledby="learning-title" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-12">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-[var(--accent)] pb-3">
          <h2 id="learning-title" className="font-display text-3xl font-extrabold text-[var(--text)]">
            Cursos e apostilas
          </h2>
          {!learningQuery.isPending && allLearning.length > 0 && (
            <p className="text-sm font-semibold text-[var(--dim)]" aria-live="polite">
              {learningFiltering
                ? `${learningVisibleCount} de ${allLearning.length} ${allLearning.length === 1 ? "item" : "itens"}`
                : `${totalCourses} ${totalCourses === 1 ? "curso" : "cursos"} · ${totalBooklets} ${
                    totalBooklets === 1 ? "apostila" : "apostilas"
                  }`}
            </p>
          )}
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
          Todos os cursos da RCI são <strong className="text-[var(--text)]">gratuitos</strong> — você
          estuda sem pagar nada pelo curso. Quem concluir e quiser o diploma
          paga <strong className="text-[var(--text)]">só a emissão do diploma</strong>, nada mais —
          e o valor da emissão aparece no cartão do curso somente quando a RCI
          o cadastra no Escritório.
        </p>
        <div className="mt-4 border border-[var(--border)] bg-[var(--gold-soft)] px-4 py-3">
          <p className="flex items-start gap-2 text-sm leading-relaxed text-[var(--text)]">
            <Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>
              <strong>Como funciona:</strong> aqui na vitrine você vê o título,
              a categoria e uma linha de apresentação de cada curso e apostila.
              O <strong>conteúdo completo</strong> — os módulos, as aulas e o
              PDF — é <strong>conteúdo protegido</strong>: só abre dentro da{" "}
              <strong>Minha conta</strong>, depois que você faz o cadastro e
              entra com o seu login.
            </span>
          </p>
        </div>
        {!learningQuery.isPending && allLearning.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5" role="group" aria-label="Filtrar cursos e apostilas">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "course", label: "Só cursos" },
                  { id: "booklet", label: "Só apostilas" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={learningFilter === f.id}
                  onClick={() => setLearningFilter(f.id)}
                  className={
                    learningFilter === f.id
                      ? "bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--accent-text)]"
                      : "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>
            <label className="flex w-full max-w-md items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-3 sm:w-auto sm:flex-1">
              <Search size={18} aria-hidden="true" className="shrink-0 text-[var(--dim)]" />
              <span className="sr-only">Buscar curso ou apostila pelo título</span>
              <input
                type="search"
                value={learningSearch}
                onChange={(e) => setLearningSearch(e.target.value)}
                placeholder="Buscar pelo título — pode escrever sem acento"
                aria-label="Buscar curso ou apostila pelo título"
                className="w-full border-0 bg-transparent py-2.5 text-[var(--text)]"
              />
              {learningSearch.trim() !== "" && (
                <button
                  type="button"
                  onClick={() => setLearningSearch("")}
                  aria-label="Limpar a busca de cursos e apostilas"
                  className="shrink-0 px-1 py-1 text-[var(--dim)]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </label>
            {learningFiltering && (
              <button
                type="button"
                onClick={() => {
                  setLearningSearch("");
                  setLearningFilter("all");
                }}
                className="flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm font-semibold text-[var(--text)]"
              >
                <X size={16} aria-hidden="true" /> Limpar busca e filtro
              </button>
            )}
          </div>
        )}
        {learningQuery.isPending ? (
          <p className="mt-3 text-sm text-[var(--dim)]">Carregando…</p>
        ) : allLearning.length === 0 ? (
          <p className="mt-3 max-w-xl text-sm text-[var(--dim)]">
            Nenhum curso ou apostila publicado ainda. Os materiais reais cadastrados
            no Escritório aparecem aqui quando forem publicados.
          </p>
        ) : courses.length === 0 && booklets.length === 0 ? (
          <div className="mt-5 border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-8 text-center">
            <p className={lgTitleCls}>
              {learningSearching
                ? "Nenhum curso ou apostila com esse título"
                : "Nada neste filtro"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-[var(--dim)]">
              {learningSearching
                ? "Tente outra palavra do título ou limpe a busca para ver todos os cursos e apostilas."
                : "Toque em “Todos” para ver cursos e apostilas juntos."}
            </p>
            {learningFiltering && (
              <button
                type="button"
                onClick={() => {
                  setLearningSearch("");
                  setLearningFilter("all");
                }}
                className="mt-3 bg-[var(--accent)] px-4 py-2 font-display text-sm font-bold text-[var(--accent-text)]"
              >
                Limpar busca e filtro
              </button>
            )}
          </div>
        ) : (
          <div>
            {courseGroups.map((g) => (
              <div key={g.id} className="mt-8 first:mt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className={xlExtraCls}>
                    {g.label === "Cursos" ? "Cursos" : `Cursos · ${g.label}`}
                  </h3>
                  <p className="text-sm font-semibold text-[var(--dim)]">
                    {g.items.length} {g.items.length === 1 ? "curso" : "cursos"}
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {g.items.map((c) => (
                    <CourseCard
                      key={c.id}
                      course={c}
                      onGoRegister={onGoRegister}
                      onGoAccount={onGoAccount}
                    />
                  ))}
                </div>
              </div>
            ))}
            {booklets.length > 0 && (
              <div className="mt-8 first:mt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className={xlExtraCls}>Apostilas</h3>
                  <p className="text-sm font-semibold text-[var(--dim)]">
                    {booklets.length} {booklets.length === 1 ? "apostila" : "apostilas"}
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {booklets.map((b) => (
                    <BookletCard
                      key={b.id}
                      booklet={b}
                      onGoRegister={onGoRegister}
                      onGoAccount={onGoAccount}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Sobre a loja: quem é a RCI e como a compra funciona aqui. */}
      <section id="sobre-a-loja" aria-labelledby="sobre-loja-title" className="mx-auto max-w-6xl scroll-mt-40 px-4 pt-12">
        <div className="border border-[var(--border)] bg-[var(--surface)] px-6 py-6">
          <h2 id="sobre-loja-title" className="font-display text-2xl font-extrabold text-[var(--text)]">
            Sobre a loja
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--dim)]">
            A RCI — Rede de Consumo Inteligente — vende óculos, suplementos
            naturais e produtos diversos, e oferece cursos profissionais
            gratuitos. A compra é feita <strong className="text-[var(--text)]">aqui no site</strong>:
            você coloca no carrinho, compra direto com <strong className="text-[var(--text)]">Pix ou
            cartão</strong> (a RCI não trabalha com boleto) ou pede um orçamento, e a
            cobrança chega no seu e-mail e fica na Minha conta. Produto sem
            estoque aparece com o selo <strong className="text-[var(--text)]">Esgotado</strong> e não
            pode ser comprado até voltar.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href="#catalogo" className="bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--on-accent)]">
              Ver produtos
            </a>
            <button type="button" onClick={onGoNetwork} className="border-2 border-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--text)]">
              Ver plano de carreira
            </button>
          </div>
        </div>
      </section>

      {/* Cadastro + atendimento */}
      <section id="participe" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="bg-[var(--accent-deep)] px-6 py-6 text-white">
            <h2 className="font-display text-xl font-extrabold">Faça parte da RCI</h2>
            <p className="mt-2 text-sm text-white/80">
              Cadastre-se como Consumidor Inteligente, como Afiliado ou como
              Consultor — o afiliado indica e ganha comissão sem loja, e o
              consultor compra o kit e ganha a própria loja de óculos,
              suplementos ou diversos aqui no site.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={onGoRegister} className="bg-[var(--gold-strong)] px-5 py-2.5 font-display font-bold text-[#231a00]">
                Fazer meu cadastro
              </button>
              <button type="button" onClick={onGoSejaConsultor} className="border-2 border-white/70 px-5 py-2.5 font-display font-bold text-white">
                Como funciona ser consultor
              </button>
            </div>
          </div>
          <div className="border border-[var(--border)] bg-[var(--surface)] px-6 py-6">
            <h2 className={iconTitleCls}>
              <LifeBuoy size={22} aria-hidden="true" className="shrink-0 text-[var(--gold)]" />
              Atendimento
            </h2>
            <p className={dimTextCls}>
              Fale com a RCI sobre produtos, cursos, cobranças ou seu
              cadastro. Comece pela Central de Ajuda: procure a sua dúvida por
              palavra e ache a resposta na hora.
            </p>

            {/* Busca da Central de Ajuda, já daqui do cartão: a palavra
                digitada abre a Central com a busca preenchida. */}
            <form
              className="mt-4"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                onGoHelp({ query: helpSearch.trim() });
              }}
            >
              <label htmlFor="loja-busca-ajuda" className="text-sm font-semibold text-[var(--text)]">
                Busque na Central de Ajuda
              </label>
              <div className="relative mt-1">
                <Search
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dim)]"
                />
                <input
                  id="loja-busca-ajuda"
                  type="search"
                  value={helpSearch}
                  onChange={(e) => setHelpSearch(e.target.value)}
                  placeholder="Ex.: pix, kit, diploma, troca…"
                  className="w-full border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-3 text-[var(--text)]"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-text)]"
                >
                  <Search size={16} aria-hidden="true" /> Buscar na Central de Ajuda
                </button>
                <button
                  type="button"
                  onClick={() => onGoHelp()}
                  className="border border-[var(--border)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
                >
                  Ver todas as perguntas
                </button>
              </div>
            </form>

            {/* Formulário de contato: a explicação diz para onde a mensagem
                vai — a seção Atendimento do Escritório — e o botão abre a
                Central já rolada até o formulário. */}
            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <p className="text-sm leading-relaxed text-[var(--dim)]">
                Não achou a resposta? Escreva pelo{" "}
                <strong className="text-[var(--text)]">formulário de contato</strong>:
                a sua mensagem cai no atendimento do Escritório da RCI, com a
                situação Novo, a equipe acompanha até resolver e responde no
                e-mail que você informar.
              </p>
              <button
                type="button"
                onClick={() => onGoHelp({ focusForm: true })}
                className="mt-3 flex items-center gap-2 border border-[var(--border)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
              >
                <Send size={16} aria-hidden="true" /> Escrever pelo formulário
              </button>
            </div>

            {/* Canais diretos: o e-mail oficial aparece escrito (não fica
                escondido atrás de um botão), o WhatsApp só aparece com
                número cadastrado nos Ajustes e o horário só aparece com
                horário cadastrado — o site não inventa nenhum dos dois. */}
            <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4">
              {officialEmail && (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--dim)]">
                  <Mail size={16} aria-hidden="true" className="shrink-0 text-[var(--gold)]" />
                  <span>E-mail oficial:</span>
                  <a
                    href={`mailto:${officialEmail}`}
                    className="break-all font-bold text-[var(--text)] underline"
                  >
                    {officialEmail}
                  </a>
                </p>
              )}
              {supportHours && (
                <p className="flex items-center gap-2 text-sm text-[var(--dim)]">
                  <Clock size={16} aria-hidden="true" className="shrink-0 text-[var(--gold)]" />
                  <span>
                    Horário de atendimento:{" "}
                    <strong className="text-[var(--text)]">{supportHours}</strong>
                  </span>
                </p>
              )}
              {whatsapp && (
                <a
                  href={whatsappLink(whatsapp, "Olá! Vim pela loja do site da RCI e preciso de atendimento.")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-fit items-center gap-2 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
                >
                  <MessageCircle size={16} aria-hidden="true" /> Falar no WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {detail && (
        <ProductDetailDialog
          key={detail.id}
          product={detail}
          related={products
            .filter((p) => p.id !== detail.id && groupOf(p).id === groupOf(detail).id)
            .slice(0, 4)}
          onClose={() => setDetail(null)}
          onAdd={(qty) => {
            onAdd(detail, qty);
            setDetail(null);
          }}
          onBuyNow={(qty) => {
            onBuyNow(detail, qty);
            setDetail(null);
          }}
          onQuote={(qty) => {
            onQuote(detail, qty);
            setDetail(null);
          }}
          onOpenRelated={(p) => setDetail(p)}
        />
      )}
    </div>
  );
}

/** Selo de estoque usado na ficha e nos relacionados: em estoque, últimas
 * unidades (5 ou menos) ou sob encomenda — sempre a partir do estoque real
 * cadastrado no Escritório. */
function StockBadge({ stock }: { stock: number }) {
  if (stock > 5) {
    return (
      <span className="inline-block bg-[var(--accent)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-text)]">
        Em estoque
      </span>
    );
  }
  if (stock > 0) {
    return (
      <span className="inline-block bg-[var(--gold-strong)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#231a00]">
        Últimas unidades
      </span>
    );
  }
  return (
    <span className="inline-block bg-[var(--danger)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
      Esgotado
    </span>
  );
}

/**
 * Ficha completa do produto: foto grande, descrição inteira (sem corte),
 * preço, estoque com selo, quantidade com o total, as duas saídas da
 * compra (Comprar agora e Pedir orçamento, além de adicionar ao
 * carrinho), compartilhamento no WhatsApp e os produtos relacionados do
 * mesmo tipo — só produtos reais já publicados na vitrine. Fecha no X,
 * tocando fora ou na tecla Esc.
 */
function ProductDetailDialog({
  product,
  related,
  onClose,
  onAdd,
  onBuyNow,
  onQuote,
  onOpenRelated,
}: {
  product: Product;
  related: Product[];
  onClose: () => void;
  onAdd: (qty: number) => void;
  onBuyNow: (qty: number) => void;
  onQuote: (qty: number) => void;
  onOpenRelated: (product: Product) => void;
}) {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const shareText = encodeURIComponent(
    `Olha este produto da RCI — Rede de Consumo Inteligente: ${product.name} por ${brl.format(product.priceCents / 100)}.`,
  );
  const total = brl.format((product.priceCents * qty) / 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto bg-[var(--surface)] px-5 py-5 shadow-xl sm:rounded-[14px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-[var(--accent)] pb-3">
          <div>
            <p className="flex flex-wrap gap-1.5">
              <span className="inline-block bg-[var(--gold-soft)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--gold)]">
                {product.category === "Natural" ? "Suplemento natural" : product.category}
              </span>
              <StockBadge stock={product.stock} />
            </p>
            <h3 id="product-detail-title" className="mt-1.5 font-display text-2xl font-extrabold leading-snug text-[var(--text)]">
              {product.name}
            </h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar detalhes do produto" className="px-3 py-2 text-lg text-[var(--text)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {product.hasPhoto && (
          <ProductPhoto productId={product.id} name={product.name} className="mt-4 aspect-[4/3] w-full object-cover" />
        )}

        {product.description ? (
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-[var(--text)]">
            {product.description}
          </p>
        ) : (
          <p className="mt-4 text-sm text-[var(--dim)]">
            Este produto ainda não tem descrição detalhada cadastrada. Fale com
            a RCI pelo atendimento da loja para saber mais sobre ele.
          </p>
        )}

        <p className="mt-4 font-display text-3xl font-extrabold text-[var(--text)]">
          <PricePoints product={product} />
        </p>
        <p className="text-sm font-semibold text-[var(--dim)]">
          {product.stock > 5
            ? `${product.stock} em estoque`
            : product.stock > 0
              ? <span className="font-extrabold text-[var(--gold)]">Últimas unidades: só {product.stock} em estoque</span>
              : "Esgotado no momento — peça um orçamento que a RCI avisa quando voltar"}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold text-[var(--text)]">Quantidade</span>
          <div className="flex items-center gap-1" role="group" aria-label="Quantidade">
            <button
              type="button"
              aria-label="Diminuir quantidade"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="border border-[var(--border)] px-3 py-2 font-bold text-[var(--text)]"
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <span className="min-w-10 text-center font-display text-lg font-bold text-[var(--text)]" aria-label={`Quantidade: ${qty}`}>
              {qty}
            </span>
            <button
              type="button"
              aria-label="Aumentar quantidade"
              onClick={() => setQty((q) => Math.min(99, q + 1))}
              className="border border-[var(--border)] px-3 py-2 font-bold text-[var(--text)]"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="ml-auto text-right">
            <span className="block text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
              Total
            </span>
            <span className={xlExtraCls}>{total}</span>
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onBuyNow(qty)}
            disabled={product.stock <= 0}
            aria-label={product.stock <= 0 ? `${product.name} está esgotado` : `Comprar agora ${product.name}, total ${total}`}
            className="bg-[var(--accent)] px-4 py-3 font-display font-bold text-[var(--on-accent)] disabled:bg-[var(--surface-alt)] disabled:text-[var(--dim)]"
          >
            {product.stock <= 0 ? "Esgotado" : `Comprar agora · ${total}`}
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => onQuote(qty)}
              aria-label={`Pedir orçamento de ${product.name}`}
              className="flex-1 border-2 border-[var(--accent)] px-4 py-3 font-display font-bold text-[var(--text)]"
            >
              Pedir orçamento
            </button>
            <button
              type="button"
              onClick={() => onAdd(qty)}
              disabled={product.stock <= 0}
              aria-label={product.stock <= 0 ? `${product.name} está esgotado` : `Adicionar ${product.name} ao carrinho`}
              className="flex flex-1 items-center justify-center gap-1.5 border border-[var(--border)] px-4 py-3 font-display font-bold text-[var(--text)] disabled:opacity-50"
            >
              <Plus size={18} aria-hidden="true" />
              Adicionar ao carrinho
            </button>
          </div>
        </div>

        <a
          href={`https://wa.me/?text=${shareText}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-center justify-center gap-2 border border-[var(--border)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
        >
          <Share2 size={16} aria-hidden="true" /> Compartilhar este produto no WhatsApp
        </a>

        {related.length > 0 && (
          <section aria-labelledby="related-title" className="mt-6 border-t border-[var(--border)] pt-4">
            <h4 id="related-title" className="font-display text-lg font-extrabold text-[var(--text)]">
              Produtos relacionados
            </h4>
            <p className="mt-0.5 text-sm text-[var(--dim)]">
              Do mesmo tipo deste produto, na vitrine da RCI.
            </p>
            <ul className="mt-3 space-y-2">
              {related.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => onOpenRelated(r)}
                    aria-label={`Ver detalhes de ${r.name}`}
                    className="flex w-full items-center gap-3 border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-left"
                  >
                    {r.hasPhoto && (
                      <span className="block h-14 w-16 shrink-0 overflow-hidden">
                        <ProductPhoto productId={r.id} name={r.name} className="h-full w-full object-cover" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-sm font-bold text-[var(--text)]">
                        {r.name}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5">
                        <StockBadge stock={r.stock} />
                        <span className="text-xs font-semibold text-[var(--dim)]">
                          {r.stock > 0 ? `${r.stock} em estoque` : "Esgotado"}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 font-display text-base font-extrabold text-[var(--text)]">
                      <PricePoints product={r} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

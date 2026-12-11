import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Check, Copy, MapPin, Package, Plus, Search, Store, X } from "lucide-react";
import { api, type ApiResponse } from "./api";
import { brl, normalizeSearchText, storeShortLink, STORE_TYPE_LABELS, type StoreType, chipStrongCls, kickerCls, leadCls, boldTitleCls, dimTextCls, centerDimCls, xlExtraCls, iconTitleCls } from "./lib";
import { PricePoints, ProductPhoto, type Product } from "./Loja";
import { catalogShareText, StoreShareButtons } from "./StoreShare";

type StoreItem = ApiResponse<typeof api, "listConsultantStores">["stores"][number];

const card =
  "rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm";
const eyebrow =
  "text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold)]";

// O que cada tipo de loja mostra de verdade: são as categorias reais da
// vitrine da RCI que o servidor filtra para a loja do consultor
// (STORE_TYPE_CATEGORIES no servidor). Nada aqui é vitrine inventada —
// a loja só mostra produto que a RCI publicou naquelas categorias.
const STORE_TYPE_INFO: { type: StoreType; shows: string }[] = [
  {
    type: "glasses",
    shows:
      "Mostra os óculos publicados na vitrine da RCI: de grau, de sol, infantis e de descanso.",
  },
  {
    type: "supplements",
    shows:
      "Mostra os suplementos naturais publicados na vitrine da RCI.",
  },
  {
    type: "diverse",
    shows:
      "Mostra os itens variados da categoria Diversos publicados na vitrine da RCI.",
  },
  {
    type: "complete",
    shows:
      "Mostra todos os produtos publicados na vitrine da RCI, de todas as categorias.",
  },
];

// As buscas desta página (lojas e produtos da loja do consultor) usam a
// normalização ÚNICA do site, `normalizeSearchText` de lib.ts: minúsculas
// e sem acentos dos dois lados — "oculos" acha "Óculos" e "manaus" acha
// "Manaus", do jeito que a pessoa digita no celular.

export function Consultores({
  onAdd,
  onGoRegister,
  initialSlug = null,
}: {
  onAdd: (product: Product) => void;
  onGoRegister: () => void;
  initialSlug?: string | null;
}) {
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug);
  const [storeSearch, setStoreSearch] = useState("");
  const [storeTypeFilter, setStoreTypeFilter] = useState<string>("");
  const [storeSort, setStoreSort] = useState<"padrao" | "nome" | "consultor" | "cidade">("padrao");
  const storesQuery = useQuery({
    queryKey: ["consultant-stores"],
    queryFn: () => api.listConsultantStores({}),
  });
  const kitsQuery = useQuery({
    queryKey: ["public-kits"],
    queryFn: () => api.listPublicKits({}),
  });
  const stores = storesQuery.data?.stores ?? [];
  const kits = kitsQuery.data?.kits ?? [];
  const visibleStores = useMemo(() => {
    // Cada palavra digitada precisa aparecer em algum campo da loja: nome
    // da loja, nome do consultor, cidade, estado, tipo de loja ou kit —
    // sem acento e sem maiúsculas, dos dois lados da comparação.
    const words = normalizeSearchText(storeSearch).split(/\s+/).filter(Boolean);
    const filtered = stores.filter((s) => {
      if (storeTypeFilter && s.storeTypeLabel !== storeTypeFilter) return false;
      if (words.length === 0) return true;
      const haystack = normalizeSearchText(
        `${s.storeName} ${s.consultantName} ${s.city} ${s.state} ${s.storeTypeLabel} ${s.kitName} ${s.slug}`,
      );
      return words.every((w) => haystack.includes(w));
    });
    if (storeSort === "nome")
      return [...filtered].sort((a, b) => a.storeName.localeCompare(b.storeName, "pt-BR"));
    if (storeSort === "consultor")
      return [...filtered].sort((a, b) =>
        a.consultantName.localeCompare(b.consultantName, "pt-BR"),
      );
    if (storeSort === "cidade")
      return [...filtered].sort((a, b) =>
        `${a.city} ${a.storeName}`.localeCompare(`${b.city} ${b.storeName}`, "pt-BR"),
      );
    return filtered;
  }, [stores, storeSearch, storeTypeFilter, storeSort]);
  const storeTypeOptions = useMemo(
    () => [...new Set(stores.map((s) => s.storeTypeLabel))],
    [stores],
  );
  const storeTypeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stores) counts.set(s.storeTypeLabel, (counts.get(s.storeTypeLabel) ?? 0) + 1);
    return counts;
  }, [stores]);
  const storeCityCount = useMemo(
    () => new Set(stores.map((s) => s.city.trim().toLowerCase()).filter(Boolean)).size,
    [stores],
  );
  // Contagem real de lojas no ar por tipo (chave do tipo, não o rótulo),
  // usada nos cartões da seção Tipos de loja.
  const storeCountsByType = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stores) counts.set(s.storeType, (counts.get(s.storeType) ?? 0) + 1);
    return counts;
  }, [stores]);
  const viewStoresOfType = (label: string) => {
    setStoreTypeFilter(label);
    document.getElementById("lojas")?.scrollIntoView({ behavior: "smooth" });
  };
  const clearStoreFilters = () => {
    setStoreSearch("");
    setStoreTypeFilter("");
  };

  if (selectedSlug) {
    return (
      <StoreDetail
        slug={selectedSlug}
        viaLink={selectedSlug === initialSlug}
        onBack={() => setSelectedSlug(null)}
        onAdd={onAdd}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className={eyebrow}>Consultores RCI</p>
      <h1 className="font-display text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
        Quem compra o kit ganha a própria loja
      </h1>
      <p className={leadCls}>
        O consultor é um dos papéis da RCI, ao lado de donos e
        afiliados. Ele compra um kit da RCI e, com o kit ativo, abre a loja
        dele aqui no site — de óculos, de suplementos, de diversos ou a loja
        completa — vendendo os produtos da RCI com o atendimento dele.
      </p>

      {/* Menu da página: fixo sob o cabeçalho e na mesma ordem das seções. */}
      <div className="sticky top-[60px] z-30 -mx-4 mt-4 bg-[var(--bg)]/95 px-4 py-2 backdrop-blur">
        <nav aria-label="Nesta página" className="flex flex-wrap gap-1.5">
          {[
            { href: "#como-virar", label: "Como virar consultor" },
            { href: "#tipos-de-loja", label: "Tipos de loja" },
            { href: "#kits", label: "Kits do consultor" },
            { href: "#lojas", label: "Lojas dos consultores" },
            { href: "#duvidas-consultores", label: "Perguntas frequentes" },
          ].map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={chipStrongCls}
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>

      {/* Como virar consultor — os 5 passos do fluxo real: cadastro,
          escolha do kit, pagamento por Pix ou cartão, kit pendente até a
          ativação por um dono no Escritório e, só então, a loja publicada. */}
      <ol id="como-virar" className="mt-5 grid scroll-mt-40 gap-2 text-sm text-[var(--text)] sm:grid-cols-2 lg:grid-cols-3">
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>1. Cadastre-se como Consultor</strong>
          <span className="block text-[var(--dim)]">
            O cadastro é gratuito. Escolha o perfil Consultor — pelo link de
            quem te indicou ou direto no cadastro — e você já entra na rede
            com o seu próprio código de indicação.
          </span>
        </li>
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>2. Escolha o kit e o tipo de loja</strong>
          <span className="block text-[var(--dim)]">
            No próprio cadastro, escolha um dos kits publicados abaixo e o
            tipo da sua loja: óculos, suplementos, diversos ou a loja
            completa. O tipo do kit define o tipo da loja.
          </span>
        </li>
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>3. Pague o kit por Pix ou cartão</strong>
          <span className="block text-[var(--dim)]">
            A equipe da RCI confirma a compra com você e a cobrança do kit é
            por Pix ou cartão — a RCI não trabalha com boleto. Nada é cobrado
            antes dessa confirmação.
          </span>
        </li>
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>4. Kit pendente até a ativação</strong>
          <span className="block text-[var(--dim)]">
            O kit entra no seu cadastro como{" "}
            <strong className="text-[var(--text)]">“Kit pendente”</strong> e
            fica assim até um dono confirmar a compra e ativar o seu kit no
            Escritório. Enquanto o kit não é ativado, você aparece na rede
            como afiliado — já pode indicar e vender, mas ainda sem loja.
          </span>
        </li>
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>5. Loja publicada</strong>
          <span className="block text-[var(--dim)]">
            Com o kit ativo, a sua loja é publicada nesta página, com os
            produtos da RCI do tipo que você escolheu, e você cuida do nome e
            da apresentação dela em Minha conta.
          </span>
        </li>
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>Sem promessa de renda</strong>
          <span className="block text-[var(--dim)]">
            Ser consultor não é emprego nem garantia de ganho: as comissões
            nascem só de vendas reais de kits e produtos, registradas no
            Escritório. Sem venda, não há comissão.
          </span>
        </li>
      </ol>
      <button
        type="button"
        onClick={onGoRegister}
        className="mt-4 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
      >
        Quero ser consultor
      </button>

      {/* Tipos de loja — os quatro tipos reais do site. O tipo é definido
          pelo kit escolhido no cadastro e decide quais produtos da vitrine
          da RCI aparecem na loja do consultor. */}
      <section id="tipos-de-loja" aria-labelledby="tipos-de-loja-title" className="mt-10 scroll-mt-40">
        <h2 id="tipos-de-loja-title" className={iconTitleCls}>
          <Store size={20} aria-hidden="true" className="text-[var(--gold)]" /> Tipos de loja
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--dim)]">
          Ao se cadastrar como consultor, você escolhe um kit — e é o kit que
          define o tipo da sua loja. A loja não tem catálogo próprio: ela
          mostra os produtos que a RCI publicou na vitrine, filtrados pelo
          tipo dela. Os produtos e os preços são os da RCI; o atendimento é
          seu.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STORE_TYPE_INFO.map((info) => {
            const label = STORE_TYPE_LABELS[info.type];
            const live = storeCountsByType.get(info.type) ?? 0;
            return (
              <article key={info.type} className={card}>
                <p className={kickerCls}>
                  Loja de {label}
                </p>
                <p className={dimTextCls}>{info.shows}</p>
                <p className="mt-3 text-sm font-semibold text-[var(--dim)]">
                  {storesQuery.isPending
                    ? "Conferindo as lojas no ar…"
                    : live > 0
                      ? `${live} ${live === 1 ? "loja deste tipo no ar" : "lojas deste tipo no ar"}`
                      : "Nenhuma loja deste tipo no ar ainda"}
                </p>
                {live > 0 && (
                  <button
                    type="button"
                    onClick={() => viewStoresOfType(label)}
                    className="mt-3 border-2 border-[var(--accent)] px-4 py-2 font-display text-sm font-bold text-[var(--text)]"
                  >
                    Ver as lojas de {label.toLowerCase()}
                  </button>
                )}
              </article>
            );
          })}
        </div>
        <p className="mt-3 max-w-3xl text-sm text-[var(--dim)]">
          Depois que a loja entra no ar, você cuida do nome, da apresentação
          e do tipo dela em <strong className="text-[var(--text)]">Minha conta</strong>.
        </p>
      </section>

      {/* Kits */}
      <section id="kits" aria-labelledby="kits-title" className="mt-10 scroll-mt-40">
        <h2 id="kits-title" className={iconTitleCls}>
          <Package size={20} aria-hidden="true" className="text-[var(--gold)]" /> Kits do consultor
        </h2>
        {kitsQuery.isPending ? (
          <p className="mt-3 text-sm text-[var(--dim)]">Carregando kits…</p>
        ) : kitsQuery.isError ? (
          <p className="mt-3 text-sm text-[var(--danger)]">
            Não foi possível carregar os kits.{" "}
            <button type="button" className="underline" onClick={() => void kitsQuery.refetch()}>
              Tentar de novo
            </button>
          </p>
        ) : kits.length === 0 ? (
          <p className="mt-3 max-w-xl text-sm text-[var(--dim)]">
            Nenhum kit publicado ainda. Os kits reais da RCI são cadastrados no
            Escritório e aparecem aqui quando forem publicados — aí você
            escolhe o seu direto no cadastro de consultor.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kits.map((k) => (
              <article key={k.id} className={card}>
                <p className={kickerCls}>
                  Loja de {STORE_TYPE_LABELS[k.storeType as StoreType] ?? k.storeType}
                </p>
                <h4 className="mt-1 font-display text-lg font-bold text-[var(--text)]">{k.name}</h4>
                {k.description && (
                  <p className="mt-1 text-sm text-[var(--dim)]">{k.description}</p>
                )}
                <p className="mt-3 font-display text-xl font-extrabold text-[var(--text)]">
                  {k.priceCents > 0 ? brl.format(k.priceCents / 100) : "Consulte a RCI"}
                </p>
                <button
                  type="button"
                  onClick={onGoRegister}
                  className="mt-3 border-2 border-[var(--accent)] px-4 py-2 font-display text-sm font-bold text-[var(--text)]"
                >
                  Escolher este kit no cadastro
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Lojas dos consultores */}
      <section id="lojas" aria-labelledby="lojas-consultores-title" className="mt-10 scroll-mt-40">
        <h2 id="lojas-consultores-title" className={iconTitleCls}>
          <Store size={20} aria-hidden="true" className="text-[var(--gold)]" /> Lojas dos consultores
        </h2>
        {!storesQuery.isPending && !storesQuery.isError && stores.length > 0 && (
          <p className="mt-1 text-sm text-[var(--dim)]">
            {stores.length} {stores.length === 1 ? "loja no ar" : "lojas no ar"}
            {storeCityCount > 0 && (
              <> em {storeCityCount} {storeCityCount === 1 ? "cidade" : "cidades"}</>
            )}
            . Busque por nome da loja, do consultor, cidade ou tipo de loja.
          </p>
        )}
        {storesQuery.isPending ? (
          <p className="mt-3 text-sm text-[var(--dim)]">Carregando lojas…</p>
        ) : storesQuery.isError ? (
          <p className="mt-3 text-sm text-[var(--danger)]">
            Não foi possível carregar as lojas.{" "}
            <button type="button" className="underline" onClick={() => void storesQuery.refetch()}>
              Tentar de novo
            </button>
          </p>
        ) : stores.length === 0 ? (
          <div className="mt-4 border-2 border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-8 text-center">
            <p className="font-display text-lg font-extrabold text-[var(--text)]">
              Nenhuma loja de consultor no ar ainda
            </p>
            <p className={centerDimCls}>
              Quando um consultor tiver o kit ativo e a loja publicada pela
              equipe da RCI, a loja dele aparece aqui.
            </p>
            <button
              type="button"
              onClick={onGoRegister}
              className="mt-4 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
            >
              Quero ser consultor e abrir minha loja
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <label className="flex w-full max-w-sm items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-3">
                <Search size={18} aria-hidden="true" className="shrink-0 text-[var(--dim)]" />
                <span className="sr-only">Buscar loja de consultor</span>
                <input
                  type="search"
                  value={storeSearch}
                  onChange={(e) => setStoreSearch(e.target.value)}
                  placeholder="Buscar por loja, consultor, cidade ou tipo"
                  aria-label="Buscar loja de consultor"
                  className="w-full border-0 bg-transparent py-2.5 text-[var(--text)]"
                />
                {storeSearch && (
                  <button
                    type="button"
                    onClick={() => setStoreSearch("")}
                    aria-label="Limpar a busca de lojas"
                    className="flex shrink-0 items-center px-1 text-[var(--dim)]"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </label>
              {storeTypeOptions.length > 1 && (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar lojas por tipo">
                  <button
                    type="button"
                    aria-pressed={storeTypeFilter === ""}
                    onClick={() => setStoreTypeFilter("")}
                    className={storeTypeFilter === "" ? "bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--accent-text)]" : "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"}
                  >
                    Todas ({stores.length})
                  </button>
                  {storeTypeOptions.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={storeTypeFilter === t}
                      onClick={() => setStoreTypeFilter(t)}
                      className={storeTypeFilter === t ? "bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--accent-text)]" : "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"}
                    >
                      {t} ({storeTypeCounts.get(t) ?? 0})
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="text-sm font-semibold text-[var(--dim)]">
                {visibleStores.length} de {stores.length} lojas
              </p>
              {stores.length > 1 && (
                <label className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                  Ordenar
                  <select
                    value={storeSort}
                    onChange={(e) => setStoreSort(e.target.value as typeof storeSort)}
                    className="border border-[var(--border)] bg-[var(--surface)] px-2 py-2 text-sm text-[var(--text)]"
                    aria-label="Ordenar lojas dos consultores"
                  >
                    <option value="padrao">Ordem da página</option>
                    <option value="nome">Nome da loja (A–Z)</option>
                    <option value="consultor">Nome do consultor (A–Z)</option>
                    <option value="cidade">Cidade (A–Z)</option>
                  </select>
                </label>
              )}
            </div>
            {visibleStores.length === 0 ? (
              <div className="mt-3 border-2 border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-6 text-center">
                <p className={boldTitleCls}>
                  Nenhuma loja encontrada nesta busca
                </p>
                <p className="mx-auto mt-1 max-w-md text-sm text-[var(--dim)]">
                  Nenhuma loja no ar bate com o que você buscou. Confira a
                  escrita ou veja todas as lojas de novo.
                </p>
                <button
                  type="button"
                  onClick={clearStoreFilters}
                  className="mt-3 border-2 border-[var(--accent)] px-4 py-2 font-display text-sm font-bold text-[var(--text)]"
                >
                  Limpar busca e filtros
                </button>
              </div>
            ) : (
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleStores.map((s) => (
                  <StoreCard key={s.slug} store={s} onOpen={() => setSelectedSlug(s.slug)} />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Perguntas frequentes do consultor */}
      <section id="duvidas-consultores" aria-labelledby="duvidas-consultores-title" className="mt-10 scroll-mt-40">
        <p className={eyebrow}>Tire suas dúvidas</p>
        <h2 id="duvidas-consultores-title" className={xlExtraCls}>
          Perguntas frequentes
        </h2>
        <div className="mt-4 space-y-2">
          {[
            {
              q: "Escolhi o kit no cadastro. E agora?",
              a: "O kit entra no seu cadastro como “Kit pendente”. A equipe da RCI confirma a compra com você, o pagamento é por Pix ou cartão (a RCI não trabalha com boleto) e um dono ativa o seu kit no Escritório. Só com o kit ativo a sua loja é publicada nesta página.",
            },
            {
              q: "Posso me cadastrar como consultor sem comprar kit?",
              a: "Pode: o cadastro é gratuito. Sem kit ativo, você participa da rede como afiliado — indica, vende e recebe as comissões de indicação direta e de vendas — mas a loja própria só entra no ar depois que um kit é ativado.",
            },
            {
              q: "Quem ativa o meu kit e publica a minha loja?",
              a: "Os donos da RCI, dentro do Escritório. Eles confirmam a compra do kit, mudam o status para “Kit ativo” e publicam a loja. Você acompanha o seu cadastro e cuida do nome e da apresentação da loja em Minha conta.",
            },
            {
              q: "Quanto custa o kit de consultor?",
              a: "Os kits reais são cadastrados pelos donos no Escritório e aparecem, cada um com o seu preço, na seção Kits do consultor desta página. Enquanto nenhum kit estiver publicado, nenhum preço é anunciado — o valor que vale é o do kit publicado, escolhido por você no cadastro.",
            },
            {
              q: "Ter uma loja é uma promessa de renda?",
              a: "Não. A loja é uma ferramenta de venda, não uma garantia de ganho. As comissões nascem só de vendas reais de kits e produtos feitas pela rede e registradas no Escritório: sem venda, não há comissão.",
            },
            {
              q: "Quais produtos aparecem na minha loja? Eu defino os preços?",
              a: "A loja mostra os produtos que a RCI publicou na vitrine, filtrados pelo tipo da sua loja: óculos de grau, de sol, infantis e de descanso na loja de Óculos; suplementos naturais na de Suplementos; itens da categoria Diversos na de Diversos; e a vitrine inteira na Loja completa. Produtos e preços são os da RCI — o consultor não cadastra produto nem preço próprio; o que muda na vitrine da RCI muda na sua loja.",
            },
            {
              q: "Como consultor, também posso indicar outras pessoas?",
              a: "Pode. Você tem o seu próprio código e link de indicação: quem se cadastra por ele entra na sua rede com número sequencial — “Meu Afiliado 1, 2, 3…” e, se virar consultor com kit ativo, “Meu Consultor 1, 2, 3…”. Sobre as vendas reais da sua rede valem as mesmas comissões de indicação direta do afiliado, registradas no Escritório.",
            },
            {
              q: "Onde acompanho minhas vendas e comissões?",
              a: "Em Minha conta: lá ficam a sua rede, as suas indicações, as comissões geradas pelas vendas registradas e a situação de cada uma. Os percentuais de comissão são definidos pelos donos no Escritório e, enquanto estiverem em 0%, aparecem como “a definir” — nenhum valor é prometido antes dessa definição.",
            },
          ].map((item) => (
            <details key={item.q} className="border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
              <summary className="cursor-pointer font-display font-bold text-[var(--text)]">
                {item.q}
              </summary>
              <p className={dimTextCls}>{item.a}</p>
            </details>
          ))}
        </div>
        <button
          type="button"
          onClick={onGoRegister}
          className="mt-5 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
        >
          Fazer meu cadastro de consultor
        </button>
      </section>
    </div>
  );
}

function StoreCard({ store, onOpen }: { store: StoreItem; onOpen: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyNote, setCopyNote] = useState("");
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(t);
  }, [copied]);

  async function copyStoreLink() {
    try {
      await navigator.clipboard.writeText(storeShortLink(store.slug));
      setCopied(true);
      setCopyNote("");
    } catch {
      setCopied(false);
      setCopyNote("Não deu para copiar sozinho — copie o link mostrado no cartão.");
    }
  }

  return (
    <article className={card}>
      <div className="flex flex-wrap items-center gap-2">
        <p className={kickerCls}>
          Loja de {store.storeTypeLabel}
          {store.kitName && <> · Kit {store.kitName}</>}
        </p>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ok)]">
          <span className="h-2 w-2 rounded-full bg-[var(--ok)]" aria-hidden="true" />
          Loja no ar
        </span>
      </div>
      <h4 className="mt-1 font-display text-lg font-bold text-[var(--text)]">{store.storeName}</h4>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Consultor(a): <strong className="text-[var(--text)]">{store.consultantName}</strong>
      </p>
      {store.city && (
        <p className="mt-0.5 flex items-center gap-1 text-sm text-[var(--dim)]">
          <MapPin size={14} aria-hidden="true" className="shrink-0" />
          {store.city}{store.state ? `/${store.state}` : ""}
        </p>
      )}
      {store.storeDescription && (
        <p className="mt-1 line-clamp-2 text-sm text-[var(--dim)]">{store.storeDescription}</p>
      )}
      <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
        {store.productCount > 0
          ? `${store.productCount} ${store.productCount === 1 ? "produto" : "produtos"} na loja`
          : "Nenhum produto publicado nesta loja ainda"}
      </p>
      <p className="mt-1 text-xs font-semibold text-[var(--dim)]">
        Link da loja: <span className="font-display font-extrabold text-[var(--text)]">{storeShortLink(store.slug)}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onOpen}
          className="bg-[var(--accent)] px-4 py-2 font-display text-sm font-bold text-[var(--accent-text)]"
          aria-label={`Abrir a loja ${store.storeName}`}
        >
          Abrir a loja
        </button>
        <button
          type="button"
          onClick={() => void copyStoreLink()}
          className="flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
          aria-label={`Copiar o link da loja ${store.storeName}`}
        >
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied ? "Link copiado!" : "Copiar link"}
        </button>
      </div>
      {copyNote && (
        <p role="status" className="mt-2 text-xs text-[var(--dim)]">{copyNote}</p>
      )}
    </article>
  );
}

function StoreDetail({
  slug,
  viaLink = false,
  onBack,
  onAdd,
}: {
  slug: string;
  viaLink?: boolean;
  onBack: () => void;
  onAdd: (product: Product) => void;
}) {
  const query = useQuery({
    queryKey: ["consultant-store", slug],
    queryFn: () => api.getConsultantStore({ slug }),
  });
  const d = query.data;
  const [productSearch, setProductSearch] = useState("");
  const [catalogOpen, setCatalogOpen] = useState(false);

  // Chegou pelo link curto da loja (?loja=<slug>): registra o clique real
  // do consultor, uma vez por sessão do aparelho — é esse registro que
  // aparece no painel da Minha conta dele. Abrir a loja pela lista da
  // aba Consultores NÃO conta como clique no link.
  useEffect(() => {
    if (!viaLink) return;
    const key = `rci-store-click-${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // sem sessionStorage, registra mesmo assim
    }
    void api.recordStoreLinkClick({ slug }).catch(() => undefined);
  }, [viaLink, slug]);
  // Busca da loja do consultor também sem acento e por todas as palavras,
  // igual à busca da Loja principal.
  const productTokens = normalizeSearchText(productSearch).split(/\s+/).filter(Boolean);
  const visibleProducts = (d?.products ?? []).filter((p) => {
    if (productTokens.length === 0) return true;
    const hay = normalizeSearchText(`${p.name} ${p.category} ${p.description}`);
    return productTokens.every((t) => hay.includes(t));
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Todas as lojas de consultores
      </button>
      {query.isPending && <p className="mt-4 text-[var(--dim)]">Carregando a loja…</p>}
      {query.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar a loja.{" "}
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {d && !d.found && (
        <p className="mt-4 text-[var(--dim)]">
          Esta loja não está no ar no momento.
        </p>
      )}
      {d?.found && d.store && (
        <>
          <div className="mt-4 bg-[var(--accent-deep)] px-5 py-5 text-white">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold-strong)]">
              Loja de {d.store.storeTypeLabel} · Consultor RCI
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold">{d.store.storeName}</h1>
            <p className="mt-1 text-sm text-white/80">
              Atendida por <strong className="text-white">{d.store.consultantName}</strong>
              {d.store.city && (
                <> · {d.store.city}{d.store.state ? `/${d.store.state}` : ""}</>
              )}
              {d.store.kitName && <> · Kit {d.store.kitName}</>}
            </p>
            {d.store.storeDescription && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85">
                {d.store.storeDescription}
              </p>
            )}
            <p className="mt-2 text-xs text-white/65">
              Código de indicação deste consultor: {d.store.referralCode} — informe
              esse código no seu cadastro para entrar na rede dele.
            </p>
            <div className="mt-4 border-t border-white/20 pt-4">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold-strong)]">
                Link desta loja
              </p>
              <div className="mt-2">
                <StoreShareButtons
                  slug={d.store.slug}
                  storeName={d.store.storeName}
                  referralCode={d.store.referralCode}
                  onDark
                  catalogText={
                    d.products.length > 0
                      ? catalogShareText(
                          d.store.storeName,
                          d.store.storeTypeLabel,
                          d.store.consultantName,
                          d.store.slug,
                          d.store.referralCode,
                          d.products,
                        )
                      : undefined
                  }
                />
              </div>
              <p className="mt-2 text-xs text-white/65">
                Quem abrir o site da RCI com ?loja={d.store.slug} cai direto
                nesta loja.
              </p>
            </div>
          </div>

          {d.products.length > 0 && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setCatalogOpen((v) => !v)}
                aria-expanded={catalogOpen}
                className="flex items-center gap-2 border-2 border-[var(--accent)] px-4 py-2.5 font-display font-bold text-[var(--text)]"
              >
                <BookOpen size={18} aria-hidden="true" />
                {catalogOpen ? "Fechar o catálogo digital" : "Ver o catálogo digital da loja"}
              </button>
              {catalogOpen && (
                <section
                  aria-label={`Catálogo digital da loja ${d.store.storeName}`}
                  className="mt-4 border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm"
                >
                  <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold)]">
                    Catálogo digital · RCI — Rede de Consumo Inteligente
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-extrabold text-[var(--text)]">
                    {d.store.storeName}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--dim)]">
                    Loja de {d.store.storeTypeLabel} · atendida por {d.store.consultantName}
                    {d.store.city && (
                      <> · {d.store.city}{d.store.state ? `/${d.store.state}` : ""}</>
                    )}
                  </p>
                  <ul className="mt-4 divide-y divide-[var(--border)]">
                    {d.products.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 py-3">
                        {p.hasPhoto && (
                          <ProductPhoto
                            productId={p.id}
                            name={p.name}
                            className="h-16 w-16 shrink-0 object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-display font-bold leading-snug text-[var(--text)]">{p.name}</p>
                          {p.description && (
                            <p className="line-clamp-2 text-sm text-[var(--dim)]">{p.description}</p>
                          )}
                          <p className="text-xs font-semibold text-[var(--dim)]">
                            {p.stock > 0 ? `${p.stock} em estoque` : "Esgotado"}
                          </p>
                        </div>
                        <p className="shrink-0 font-display text-lg font-extrabold text-[var(--text)]">
                          <PricePoints product={p} />
                        </p>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 border-t border-[var(--border)] pt-4">
                    <StoreShareButtons
                      slug={d.store.slug}
                      storeName={d.store.storeName}
                      referralCode={d.store.referralCode}
                      catalogText={catalogShareText(
                        d.store.storeName,
                        d.store.storeTypeLabel,
                        d.store.consultantName,
                        d.store.slug,
                        d.store.referralCode,
                        d.products,
                      )}
                    />
                    <p className="mt-2 text-xs text-[var(--dim)]">
                      Preços e produtos reais da vitrine da RCI — o catálogo
                      acompanha a loja: o que mudar na vitrine muda aqui.
                    </p>
                  </div>
                </section>
              )}
            </div>
          )}

          {d.products.length === 0 ? (
            <p className="mt-6 max-w-xl text-sm text-[var(--dim)]">
              Esta loja ainda não tem produtos publicados do tipo dela na
              vitrine da RCI. Quando a RCI publicar produtos de{" "}
              {d.store.storeTypeLabel.toLowerCase()}, eles aparecem aqui.
            </p>
          ) : (
            <>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <label className="flex w-full max-w-md items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-3">
                <Search size={18} aria-hidden="true" className="shrink-0 text-[var(--dim)]" />
                <span className="sr-only">Buscar produto nesta loja</span>
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Buscar produto — pode escrever sem acento"
                  aria-label="Buscar produto nesta loja"
                  className="w-full border-0 bg-transparent py-2.5 text-[var(--text)]"
                />
                {productSearch.trim() !== "" && (
                  <button
                    type="button"
                    onClick={() => setProductSearch("")}
                    aria-label="Limpar a busca desta loja"
                    className="shrink-0 px-1 py-1 text-[var(--dim)]"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </label>
              <p className="text-sm font-semibold text-[var(--dim)]" aria-live="polite">
                {visibleProducts.length} de {d.products.length}{" "}
                {d.products.length === 1 ? "produto" : "produtos"}
              </p>
            </div>
            {visibleProducts.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--dim)]">
                Nenhum produto desta loja bate com a busca.{" "}
                <button type="button" className="font-bold underline" onClick={() => setProductSearch("")}>
                  Limpar a busca
                </button>
              </p>
            ) : (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {visibleProducts.map((p) => (
                <article key={p.id} className="flex flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
                  {p.hasPhoto && (
                    <ProductPhoto productId={p.id} name={p.name} className="aspect-[4/3] w-full object-cover" />
                  )}
                  <div className="flex flex-1 flex-col px-3 py-3 sm:px-4 sm:py-4">
                    <p>
                      <span className="inline-block bg-[var(--gold-soft)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--gold)]">
                        {p.category === "Natural" ? "Suplemento natural" : p.category}
                      </span>
                    </p>
                    <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-[var(--text)] sm:text-lg">{p.name}</h3>
                    {p.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-[var(--dim)]">{p.description}</p>
                    )}
                    <p className="mt-auto pt-3 font-display text-lg font-extrabold text-[var(--text)] sm:text-xl">
                      <PricePoints product={p} />
                    </p>
                    <p className="text-xs font-semibold text-[var(--dim)]">
                      {p.stock > 0 ? `${p.stock} em estoque` : "Esgotado"}
                    </p>
                    <button
                      type="button"
                      onClick={() => onAdd(p)}
                      disabled={p.stock <= 0}
                      aria-label={p.stock <= 0 ? `${p.name} está esgotado` : `Adicionar ${p.name} ao carrinho`}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 bg-[var(--accent)] px-3 py-2.5 font-display font-bold text-[var(--on-accent)] disabled:bg-[var(--surface-alt)] disabled:text-[var(--dim)]"
                    >
                      {p.stock <= 0 ? "Esgotado" : <><Plus size={18} aria-hidden="true" /> Adicionar</>}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            )}
            </>
          )}
          <div className="mt-8 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
            >
              <ArrowLeft size={16} aria-hidden="true" /> Todas as lojas de consultores
            </button>
          </div>
        </>
      )}
    </div>
  );
}

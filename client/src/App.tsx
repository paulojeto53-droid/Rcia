import { lazy, Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
ArrowRight,
Briefcase,
Download,
Mail,
MessageCircle,
ShoppingCart,
Store,
Trash2,
UserPlus,
X,
} from "lucide-react";
import { api } from "./api";
import type { Actions } from "../../server/src/actions";
import { APP_CART_KEY, APP_INSTALL_KEY, APP_VIEW_KEY, brl, formatCpfInput, formatPhoneInput, loadAppState, saveAppState, whatsappLink, alertDangerCls, outlineBtnCls, heroBtnCls, lgTitleCls, dimTextCls, dimText3Cls, xlExtraCls, dimMt1Cls, dimMt2Cls, dimMt3Cls, boldSmCls, inputSharedCls, dimSmCls } from "./lib";
import { Loja, type Product } from "./Loja";

// O pagamento Pix (que desenha o QR Code) só carrega quando uma compra
// Pix é concluída — não pesa na abertura do site.
const PixPayment = lazy(() =>
  import("./PixQr").then((m) => ({ default: m.PixPayment })),
);
import type { CompanyInfo, InstitutionalPageId } from "./Institucional";
import logoUrl from "./assets/rci-logo.webp";

// Só a Loja (a primeira tela) é EXECUTADA na abertura. As outras telas
// entram como import() dinâmico: a plataforma exige um pacote JS único
// (a divisão em arquivos separados é rejeitada na publicação), mas o
// empacotador transforma cada import() numa fábrica adiada — o código das
// outras telas só executa na primeira abertura de cada uma, e não na
// abertura do site. ATENÇÃO: fábrica adiada NÃO tira o código do
// download — tudo que é importado pesa em toda abertura. O leitor de PDF
// (pdf.js, 1,44 MB) foi REMOVIDO do pacote por isso (a apostila abre
// pelo link do arquivo, na Minha conta) e o build recusa pacotes acima
// de 900 KB: não importar bibliotecas pesadas no cliente.
const loadAjuda = () => import("./Ajuda");
const loadCadastro = () => import("./Cadastro");
const loadSejaConsultor = () => import("./SejaConsultor");
const loadRede = () => import("./Rede");
const loadConsultores = () => import("./Consultores");
const loadConta = () => import("./Conta");
const loadEscritorio = () => import("./Escritorio");
const loadInstitucional = () => import("./Institucional");

const Ajuda = lazy(() => loadAjuda().then((m) => ({ default: m.Ajuda })));
const Cadastro = lazy(() => loadCadastro().then((m) => ({ default: m.Cadastro })));
const SejaConsultor = lazy(() => loadSejaConsultor().then((m) => ({ default: m.SejaConsultor })));
const Rede = lazy(() => loadRede().then((m) => ({ default: m.Rede })));
const Consultores = lazy(() => loadConsultores().then((m) => ({ default: m.Consultores })));
const Conta = lazy(() => loadConta().then((m) => ({ default: m.Conta })));
const Escritorio = lazy(() => loadEscritorio().then((m) => ({ default: m.Escritorio })));
const SobrePage = lazy(() => loadInstitucional().then((m) => ({ default: m.SobrePage })));
const QuemSomosPage = lazy(() => loadInstitucional().then((m) => ({ default: m.QuemSomosPage })));
const TermosPage = lazy(() => loadInstitucional().then((m) => ({ default: m.TermosPage })));
const PrivacidadePage = lazy(() => loadInstitucional().then((m) => ({ default: m.PrivacidadePage })));
const TrocasPage = lazy(() => loadInstitucional().then((m) => ({ default: m.TrocasPage })));
const PagamentosPage = lazy(() => loadInstitucional().then((m) => ({ default: m.PagamentosPage })));
const EticaPage = lazy(() => loadInstitucional().then((m) => ({ default: m.EticaPage })));

const VIEW_LOADERS: Partial<Record<View, () => Promise<unknown>>> = {
  ajuda: loadAjuda,
  cadastro: loadCadastro,
  "seja-consultor": loadSejaConsultor,
  rede: loadRede,
  consultores: loadConsultores,
  conta: loadConta,
  escritorio: loadEscritorio,
  sobre: loadInstitucional,
  "quem-somos": loadInstitucional,
  termos: loadInstitucional,
  privacidade: loadInstitucional,
  trocas: loadInstitucional,
  pagamentos: loadInstitucional,
  etica: loadInstitucional,
};

function prefetchView(next: View) {
  const loader = VIEW_LOADERS[next];
  if (loader) void loader().catch(() => undefined);
}

function ViewLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center" role="status">
      <p className={lgTitleCls}>Carregando…</p>
      <p className={dimMt1Cls}>Só um instante, a tela já abre.</p>
    </div>
  );
}

const FIELDS = actionFields<typeof Actions>();

type View =
  | "loja"
  | "ajuda"
  | "cadastro"
  | "seja-consultor"
  | "rede"
  | "consultores"
  | "escritorio"
  | "conta"
  | InstitutionalPageId;

type CartItem = { id: number; name: string; priceCents: number; qty: number };

const VIEWS: View[] = [
  "loja",
  "ajuda",
  "cadastro",
  "seja-consultor",
  "rede",
  "consultores",
  "conta",
  "escritorio",
  "sobre",
  "quem-somos",
  "termos",
  "privacidade",
  "trocas",
  "pagamentos",
  "etica",
];

const INSTITUTIONAL_LINKS: { id: InstitutionalPageId; label: string }[] = [
  { id: "sobre", label: "Sobre a RCI" },
  { id: "quem-somos", label: "Quem somos" },
  { id: "termos", label: "Termos de Uso" },
  { id: "privacidade", label: "Política de Privacidade" },
  { id: "trocas", label: "Trocas e devoluções" },
  { id: "pagamentos", label: "Pagamentos e entregas" },
  { id: "etica", label: "Código de Ética" },
];

const NEEDS = [
  "Armação e lentes",
  "Somente armação",
  "Ajuda para escolher",
  "Suplementos naturais",
  "Outros produtos",
];

const inputCls =
  inputSharedCls;
const labelCls = "block text-sm font-semibold text-[var(--text)]";

/* Organização em dois lados, sempre visível no topo (base Atomy):
   LOJA é comprar; MEU ESCRITÓRIO é trabalhar na rede. Cada lado tem o
   seu menu próprio logo abaixo das abas — nada de um lado misturado no
   outro, e cada botão faz uma coisa só, com o nome escrito. */
const OFFICE_VIEWS: View[] = ["conta", "escritorio", "rede", "seja-consultor", "cadastro"];

type NavLink = { label: string; view?: View; anchor?: string };

const LOJA_LINKS: NavLink[] = [
  { label: "Produtos", anchor: "catalogo" },
  { label: "Cursos e apostilas", anchor: "formacao" },
  { label: "Lojas dos consultores", view: "consultores" },
  { label: "Plano de carreira", view: "rede" },
];

const OFFICE_LINKS: NavLink[] = [
  { label: "Minha conta", view: "conta" },
  { label: "Rede e plano de carreira", view: "rede" },
  { label: "Seja consultor", view: "seja-consultor" },
  { label: "Escritório dos donos", view: "escritorio" },
];

/**
 * Link curto da loja do consultor: abrir o site com ?loja=<slug> cai
 * direto na loja daquele consultor (mesmo formato do ?ref= do cadastro).
 */
function deepLinkStoreSlug(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get("loja") ?? "").trim().slice(0, 80);
  } catch {
    return "";
  }
}

function initialView(): View {
  if (deepLinkStoreSlug()) return "consultores";
  // Link de indicação (?ref=CÓDIGO): quem abre cai direto no Cadastro,
  // com o código de quem indicou já preenchido — é para isso que o link
  // de indicação de cada pessoa existe.
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref") ?? params.get("indicador") ?? params.get("codigo");
    if (ref && ref.trim()) return "cadastro";
  } catch {
    // Sem endereço legível, segue o caminho normal abaixo.
  }
  // Endereço direto das páginas oficiais no site público — é o link que
  // vai na ficha da Google Play Store (Política de Privacidade) e o que
  // qualquer pessoa pode abrir e compartilhar:
  //   https://rcia.vercel.app/privacidade
  //   https://rcia.vercel.app/?pagina=privacidade
  try {
    const path = window.location.pathname.replace(/\/+$/, "").toLowerCase();
    const pageParam = (new URLSearchParams(window.location.search).get("pagina") ?? "")
      .trim()
      .toLowerCase();
    const direct = path === "/privacidade" || path === "/politica-de-privacidade"
      ? "privacidade"
      : pageParam;
    if (VIEWS.includes(direct as View)) return direct as View;
  } catch {
    // Sem endereço legível, abre na Loja como sempre.
  }
  const saved = loadAppState<string>(APP_VIEW_KEY, "loja");
  return VIEWS.includes(saved as View) ? (saved as View) : "loja";
}

function initialCart(): CartItem[] {
  const saved = loadAppState<CartItem[]>(APP_CART_KEY, []);
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (i) =>
      i && typeof i.id === "number" && typeof i.name === "string" &&
      typeof i.priceCents === "number" && typeof i.qty === "number",
  );
}

export function App() {
  const [storeDeepLink] = useState<string>(() => deepLinkStoreSlug());
  const [view, setView] = useState<View>(initialView);
  const [cart, setCart] = useState<CartItem[]>(initialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState("");
  const [installDismissed, setInstallDismissed] = useState<boolean>(
    () => loadAppState<boolean>(APP_INSTALL_KEY, false),
  );
  // Como a Central de Ajuda abre quando a pessoa chega pelo cartão de
  // atendimento da Loja: com a busca já preenchida (se ela digitou uma
  // palavra no cartão) e/ou já rolada até o formulário de contato. O
  // nonce força a Ajuda a remontar a cada abertura vinda do cartão, para
  // a busca e a rolagem valerem de novo.
  const [ajudaInit, setAjudaInit] = useState<{ query: string; focusForm: boolean; nonce: number }>({
    query: "",
    focusForm: false,
    nonce: 0,
  });

  useEffect(() => {
    saveAppState(APP_VIEW_KEY, view);
  }, [view]);

  useEffect(() => {
    saveAppState(APP_CART_KEY, cart);
  }, [cart]);

  // O aviso "adicionado ao carrinho" some sozinho depois de alguns segundos.
  useEffect(() => {
    if (!cartNotice) return;
    const t = window.setTimeout(() => setCartNotice(""), 9000);
    return () => window.clearTimeout(t);
  }, [cartNotice]);

  // Tecla Esc fecha o diálogo que estiver aberto (carrinho, compra, orçamento).
  useEffect(() => {
    if (!cartOpen && !checkoutOpen && !quoteOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setCartOpen(false);
      setCheckoutOpen(false);
      setQuoteOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cartOpen, checkoutOpen, quoteOpen]);

  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    function onScroll() {
      setShowTop(window.scrollY > 700);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Nada de pré-carregar as outras telas em segundo plano: cada tela baixa
  // o seu pedaço só quando a pessoa se aproxima dela (prefetchView, no
  // passar do dedo/mouse e no foco das abas e dos links). Baixar tudo de
  // uma vez logo após abrir pesava em telefones mais simples e concorria
  // com a abertura da Loja.

  const settingsQuery = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings({}),
  });
  const whatsapp = settingsQuery.data?.whatsapp ?? "";
  const announcement = settingsQuery.data?.announcement ?? "";
  const officialEmail = settingsQuery.data?.officialEmail ?? "";
  // WhatsApp da loja formatado para leitura no rodapé: o cadastro guarda só
  // os dígitos (com DDI 55 quando vem completo); na tela mostra (DD) 9XXXX-XXXX.
  const whatsappDigits = whatsapp.replace(/\D/g, "");
  const whatsappDisplay = whatsappDigits
    ? formatPhoneInput(
        whatsappDigits.length > 11 && whatsappDigits.startsWith("55")
          ? whatsappDigits.slice(2)
          : whatsappDigits,
      )
    : "";
  const company: CompanyInfo = {
    legalName: settingsQuery.data?.companyLegalName ?? "",
    cnpj: settingsQuery.data?.companyCnpj ?? "",
    address: settingsQuery.data?.companyAddress ?? "",
    officialEmail,
    whatsapp,
    supportHours: settingsQuery.data?.supportHours ?? "",
  };

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const cartTotal = cart.reduce((sum, i) => sum + i.priceCents * i.qty, 0);

  function go(next: View) {
    setView(next);
    window.scrollTo({ top: 0 });
  }

  const officeMode = OFFICE_VIEWS.includes(view);

  function goAnchor(id: string) {
    if (view !== "loja") setView("loja");
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  }

  // Abre a Central de Ajuda a partir do cartão de atendimento da Loja:
  // com a palavra buscada no cartão já digitada na busca da Central e,
  // quando o pedido é pelo formulário, já rolada até ele.
  function openHelp(options?: { query?: string; focusForm?: boolean }) {
    setAjudaInit({
      query: options?.query ?? "",
      focusForm: options?.focusForm ?? false,
      nonce: Date.now(),
    });
    go("ajuda");
  }

  function dismissInstall() {
    setInstallDismissed(true);
    saveAppState(APP_INSTALL_KEY, true);
  }

  /** Junta o produto ao carrinho (sem apagar o que já estava lá) e
   * devolve a quantidade aplicada. */
  function mergeIntoCart(product: Product, qty = 1): number {
    const amount = Math.max(1, Math.min(99, Math.floor(qty) || 1));
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, qty: Math.min(i.qty + amount, 99) } : i,
        );
      }
      return [
        ...prev,
        { id: product.id, name: product.name, priceCents: product.priceCents, qty: amount },
      ];
    });
    return amount;
  }

  function addToCart(product: Product, qty = 1) {
    const amount = mergeIntoCart(product, qty);
    setCartNotice(
      amount > 1
        ? `${amount}× ${product.name} adicionados ao carrinho.`
        : `${product.name} adicionado ao carrinho.`,
    );
  }

  /** Comprar agora a partir da ficha do produto: o produto entra no
   * carrinho (sem apagar os itens que já estavam) e a compra direta abre
   * na hora, nos mesmos 4 passos do carrinho. */
  function buyNow(product: Product, qty = 1) {
    mergeIntoCart(product, qty);
    setCheckoutOpen(true);
  }

  /** Pedir orçamento a partir da ficha do produto: o produto entra no
   * carrinho e o formulário de orçamento abre na hora. */
  function quoteNow(product: Product, qty = 1) {
    mergeIntoCart(product, qty);
    setQuoteOpen(true);
  }

  const modeBtn = (active: boolean) =>
    active
      ? "flex flex-1 items-center justify-center gap-2 rounded-none bg-[var(--gold-strong)] px-3 py-3 font-display text-sm font-extrabold uppercase tracking-wide text-[#231a00] sm:text-base"
      : "flex flex-1 items-center justify-center gap-2 rounded-none px-3 py-3 font-display text-sm font-bold uppercase tracking-wide text-white/75 hover:text-white sm:text-base";
  const subBtn = (active: boolean) =>
    active
      ? "whitespace-nowrap border-b-[3px] border-[var(--gold-strong)] px-3 py-2 text-center font-display text-sm font-extrabold text-white sm:text-left"
      : "whitespace-nowrap border-b-[3px] border-transparent px-3 py-2 text-center font-display text-sm font-semibold text-white/75 hover:text-white sm:text-left";

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-[var(--gold-strong)] focus:px-4 focus:py-2 focus:font-bold focus:text-[#231a00]"
      >
        Pular para o conteúdo
      </a>
      {/* Barra do aplicativo — verde escura, fixa no topo */}
      <header className="sticky top-0 z-40 bg-[var(--accent-deep)] pt-safe shadow-md">
        <div className="mx-auto flex max-w-6xl items-stretch gap-2 px-4">
          <button
            type="button"
            onClick={() => go("loja")}
            className="flex items-center gap-3 py-2 text-left"
            aria-label="RCI, ir para a loja"
          >
            <img src={logoUrl} alt="" width={44} height={44} className="h-11 w-11 rounded-full bg-white p-0.5" />
            <span>
              <span className="block font-display text-xl font-extrabold leading-tight text-white">
                RCI
              </span>
              <span className="block text-[11px] font-semibold leading-tight text-white/70">
                Rede de Consumo Inteligente
              </span>
            </span>
          </button>
          <nav aria-label="Acesso e carrinho" className="ml-auto flex items-center gap-1 sm:gap-2">
            <button type="button" onClick={() => go("conta")} onPointerEnter={() => prefetchView("conta")} onFocus={() => prefetchView("conta")} className="hidden px-3 py-2 font-display text-sm font-bold text-white hover:text-[var(--gold-strong)] sm:block">
              Entrar
            </button>
            <button type="button" onClick={() => go("cadastro")} onPointerEnter={() => prefetchView("cadastro")} onFocus={() => prefetchView("cadastro")} className="whitespace-nowrap px-2 py-2 font-display text-[13px] font-bold text-white hover:text-[var(--gold-strong)] sm:px-3 sm:text-sm">
              Cadastrar-se
            </button>
            <button type="button" onClick={() => go("ajuda")} onPointerEnter={() => prefetchView("ajuda")} onFocus={() => prefetchView("ajuda")} className="hidden px-3 py-2 font-display text-sm font-bold text-white hover:text-[var(--gold-strong)] sm:block">
              Ajuda
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Abrir carrinho, ${cartCount} itens${cartCount > 0 ? `, total ${brl.format(cartTotal / 100)}` : ""}`}
              className="flex items-center gap-2 bg-[var(--gold-strong)] px-3 py-2 font-display text-sm font-bold text-[#231a00] sm:px-4"
            >
              <ShoppingCart size={18} aria-hidden="true" />
              <span className="hidden sm:inline">Carrinho</span>
              <span className="bg-[#231a00] px-2 py-0.5 text-xs font-bold text-white">
                {cartCount}
              </span>
              {cartCount > 0 && (
                <span aria-hidden="true" className="hidden sm:inline">{brl.format(cartTotal / 100)}</span>
              )}
            </button>
          </nav>
        </div>
        {/* As duas abas do site: comprar de um lado, trabalhar do outro. */}
        <div className="mx-auto flex max-w-6xl px-4" role="group" aria-label="Loja ou Meu Escritório">
          <button type="button" className={modeBtn(!officeMode)} onClick={() => go("loja")} aria-current={!officeMode ? "page" : undefined}>
            <Store size={19} aria-hidden="true" /> Loja
          </button>
          <button type="button" className={modeBtn(officeMode)} onClick={() => go("conta")} onPointerEnter={() => prefetchView("conta")} onFocus={() => prefetchView("conta")} aria-current={officeMode ? "page" : undefined}>
            <Briefcase size={19} aria-hidden="true" /> Meu Escritório
          </button>
        </div>
        {/* Menu do lado em que a pessoa está: só as coisas daquele lado. */}
        <nav aria-label={officeMode ? "Menu do Meu Escritório" : "Menu da Loja"} className="mx-auto max-w-6xl px-4">
          <div className="grid grid-cols-2 sm:flex">
            {(officeMode ? OFFICE_LINKS : LOJA_LINKS).map((l) => (
              <button
                key={l.label}
                type="button"
                className={subBtn(l.view === view)}
                aria-current={l.view === view ? "page" : undefined}
                onClick={() => (l.anchor ? goAnchor(l.anchor) : l.view && go(l.view))}
                onPointerEnter={() => l.view && prefetchView(l.view)}
                onFocus={() => l.view && prefetchView(l.view)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </nav>
        {announcement && (
          <p className="bg-[var(--gold-strong)] px-4 py-1.5 text-center text-sm font-bold text-[#231a00]">
            {announcement}
          </p>
        )}
      </header>

      {/* Convite para usar como aplicativo no telefone */}
      {!installDismissed && (
        <div className="mx-auto max-w-6xl px-4 pt-3 sm:hidden">
          <div className="flex items-start gap-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--accent)] text-[var(--accent-text)]">
              <Download size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className={boldSmCls}>Use a RCI como aplicativo</p>
              <p className={dimSmCls}>
                No menu do navegador, toque em “Adicionar à tela inicial”. A RCI
                abre direto da tela do seu telefone, na aba onde você parou, com
                seu carrinho guardado.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissInstall}
              aria-label="Fechar aviso do aplicativo"
              className="px-2 py-1 text-[var(--dim)]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main
        id="conteudo"
        className={cartCount > 0 ? "pb-44 sm:pb-0" : "pb-28 sm:pb-0"}
      >
        {view === "loja" && (
          <>
            {/* Destaque do topo da loja: uma frase e três ações, uma por
                botão — comprar, cadastrar ou ver o plano de carreira. */}
            <section aria-labelledby="hero-title" className="bg-[var(--accent-deep)]">
              <div className="mx-auto max-w-6xl px-4 py-7 sm:py-10">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold-strong)]">
                  Loja · Cursos · Rede
                </p>
                <h1 id="hero-title" className="mt-2 max-w-2xl font-display text-4xl font-extrabold leading-[1.05] text-white sm:text-5xl">
                  Comprar bem é uma decisão inteligente.
                </h1>
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/80">
                  Óculos, suplementos naturais, cursos e diversos da Rede de
                  Consumo Inteligente. Compre direto pelo site, com Pix ou
                  cartão, ou peça um orçamento.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <a href="#catalogo" className="flex items-center gap-2 bg-[var(--gold-strong)] px-5 py-3 font-display font-bold text-[#231a00]">
                    Ver produtos <ArrowRight size={18} aria-hidden="true" />
                  </a>
                  <button type="button" onClick={() => go("cadastro")} className={heroBtnCls}>
                    Fazer cadastro
                  </button>
                  <button type="button" onClick={() => go("rede")} className={heroBtnCls}>
                    Ver plano de carreira
                  </button>
                </div>
              </div>
            </section>
            <p role="status" className="sr-only">{cartNotice}</p>
            <div id="catalogo">
              <Loja onAdd={addToCart} onBuyNow={buyNow} onQuote={quoteNow} onGoRegister={() => go("cadastro")} onGoAccount={() => go("conta")} onGoSejaConsultor={() => go("seja-consultor")} onGoNetwork={() => go("rede")} onGoHelp={openHelp} whatsapp={whatsapp} officialEmail={officialEmail} supportHours={company.supportHours} />
            </div>
          </>
        )}
        <Suspense fallback={<ViewLoading />}>
          {view === "ajuda" && (
            <Ajuda
              key={ajudaInit.nonce}
              company={company}
              initialQuery={ajudaInit.query}
              focusForm={ajudaInit.focusForm}
              onBack={() => go("loja")}
              onNavigate={(target) => go(target)}
            />
          )}
          {view === "cadastro" && (
            <Cadastro whatsapp={whatsapp} onBack={() => go("loja")} onGoAccount={() => go("conta")} />
          )}
          {view === "seja-consultor" && (
            <SejaConsultor
              onGoRegister={() => go("cadastro")}
              onGoNetwork={() => go("rede")}
              onGoStores={() => go("consultores")}
            />
          )}
          {view === "rede" && <Rede onGoRegister={() => go("cadastro")} />}
          {view === "consultores" && (
            <Consultores
              onAdd={addToCart}
              onGoRegister={() => go("cadastro")}
              initialSlug={storeDeepLink || null}
            />
          )}
          {view === "conta" && <Conta officialEmail={officialEmail} onGoRegister={() => go("cadastro")} onGoStore={() => go("loja")} />}
          {view === "escritorio" && <Escritorio onGoStore={() => go("loja")} />}
          {view === "sobre" && (
            <SobrePage company={company} onBack={() => go("loja")} onGoRegister={() => go("cadastro")} nav={{ onGoPage: (p) => go(p), onGoSejaConsultor: () => go("seja-consultor"), onGoNetwork: () => go("rede"), onGoHelp: () => go("ajuda") }} />
          )}
          {view === "quem-somos" && (
            <QuemSomosPage
              company={company}
              onBack={() => go("loja")}
              onGoRegister={() => go("cadastro")}
              onGoEthics={() => go("etica")}
              nav={{ onGoPage: (p) => go(p), onGoSejaConsultor: () => go("seja-consultor"), onGoNetwork: () => go("rede"), onGoHelp: () => go("ajuda") }}
            />
          )}
          {view === "termos" && <TermosPage company={company} onBack={() => go("loja")} nav={{ onGoPage: (p) => go(p), onGoSejaConsultor: () => go("seja-consultor"), onGoNetwork: () => go("rede"), onGoHelp: () => go("ajuda") }} />}
          {view === "privacidade" && <PrivacidadePage company={company} onBack={() => go("loja")} nav={{ onGoPage: (p) => go(p), onGoSejaConsultor: () => go("seja-consultor"), onGoNetwork: () => go("rede"), onGoHelp: () => go("ajuda") }} />}
          {view === "trocas" && <TrocasPage company={company} onBack={() => go("loja")} nav={{ onGoPage: (p) => go(p), onGoSejaConsultor: () => go("seja-consultor"), onGoNetwork: () => go("rede"), onGoHelp: () => go("ajuda") }} />}
          {view === "pagamentos" && <PagamentosPage company={company} onBack={() => go("loja")} nav={{ onGoPage: (p) => go(p), onGoSejaConsultor: () => go("seja-consultor"), onGoNetwork: () => go("rede"), onGoHelp: () => go("ajuda") }} />}
          {view === "etica" && <EticaPage company={company} onBack={() => go("loja")} nav={{ onGoPage: (p) => go(p), onGoSejaConsultor: () => go("seja-consultor"), onGoNetwork: () => go("rede"), onGoHelp: () => go("ajuda") }} />}
        </Suspense>
      </main>

      <footer className="border-t-4 border-[var(--accent-deep)] bg-[var(--surface)] pb-24 sm:pb-0">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="flex items-center gap-2">
              <img src={logoUrl} alt="" width={36} height={36} className="h-9 w-9 rounded-full" />
              <span className="font-display text-lg font-extrabold text-[var(--text)]">
                RCI
              </span>
            </p>
            <p className="mt-2 text-sm font-semibold text-[var(--text)]">
              Rede de Consumo Inteligente
            </p>
            <p className={dimTextCls}>
              Loja de óculos, suplementos naturais e produtos diversos, cursos
              profissionais gratuitos e uma rede de consumidores, afiliados e
              consultores. Compras protegidas pelo Código de Defesa do
              Consumidor.
            </p>
            <p className={dimMt3Cls}>
              Pagamentos por <strong className="text-[var(--text)]">Pix</strong> e{" "}
              <strong className="text-[var(--text)]">cartão</strong> — a RCI não
              trabalha com boleto.
            </p>
          </div>
          <nav aria-label="Institucional">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-[var(--text)]">
              Institucional
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {INSTITUTIONAL_LINKS.map(({ id, label }) => (
                <li key={id}>
                  <button
                    type="button"
                    className="font-semibold text-[var(--dim)] underline-offset-2 hover:text-[var(--text)] hover:underline"
                    onClick={() => go(id)}
                    onPointerEnter={() => prefetchView(id)}
                    onFocus={() => prefetchView(id)}
                    aria-current={view === id ? "page" : undefined}
                  >
                    {label}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="font-semibold text-[var(--dim)] underline-offset-2 hover:text-[var(--text)] hover:underline"
                  onClick={() => go("ajuda")}
                  onPointerEnter={() => prefetchView("ajuda")}
                  onFocus={() => prefetchView("ajuda")}
                  aria-current={view === "ajuda" ? "page" : undefined}
                >
                  Central de Ajuda
                </button>
              </li>
            </ul>
          </nav>
          <div>
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-[var(--text)]">
              Atendimento
            </h2>
            <p className={dimText3Cls}>
              Fale com a RCI pelos canais oficiais — a resposta chega no
              e-mail que você informar.
            </p>
            <ul className="mt-3 space-y-3 text-sm text-[var(--dim)]">
              <li>
                <a
                  href={`mailto:${officialEmail || "rededeconsumointeligenterci@gmail.com"}`}
                  className="flex items-start gap-2 font-semibold text-[var(--text)] underline-offset-2 hover:underline"
                >
                  <Mail size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>
                    E-mail oficial
                    <span className="block break-all font-normal text-[var(--dim)]">
                      {officialEmail || "rededeconsumointeligenterci@gmail.com"}
                    </span>
                  </span>
                </a>
              </li>
              {whatsapp && (
                <li>
                  <a
                    href={whatsappLink(whatsapp, "Olá! Vim pelo site da RCI e preciso de atendimento.")}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start gap-2 font-semibold text-[var(--text)] underline-offset-2 hover:underline"
                  >
                    <MessageCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>
                      WhatsApp da loja
                      {whatsappDisplay && (
                        <span className="block font-normal text-[var(--dim)]">
                          {whatsappDisplay}
                        </span>
                      )}
                    </span>
                  </a>
                </li>
              )}
              <li>
                <button
                  type="button"
                  className="font-semibold text-[var(--text)] underline-offset-2 hover:underline"
                  onClick={() => go("ajuda")}
                  onPointerEnter={() => prefetchView("ajuda")}
                  onFocus={() => prefetchView("ajuda")}
                  aria-current={view === "ajuda" ? "page" : undefined}
                >
                  Central de Ajuda
                </button>{" "}
                — perguntas frequentes e formulário de contato: a mensagem cai
                direto no atendimento da RCI.
              </li>
              <li>
                Trocas e devoluções em até 7 dias nas compras pelo site (art.
                49 do CDC) —{" "}
                <button
                  type="button"
                  className="font-semibold text-[var(--text)] underline-offset-2 hover:underline"
                  onClick={() => go("trocas")}
                  onPointerEnter={() => prefetchView("trocas")}
                  onFocus={() => prefetchView("trocas")}
                >
                  veja como pedir
                </button>
                .
              </li>
              <li>
                Seus dados são tratados conforme a LGPD (Lei nº 13.709/2018) —{" "}
                <button
                  type="button"
                  className="font-semibold text-[var(--text)] underline-offset-2 hover:underline"
                  onClick={() => go("privacidade")}
                  onPointerEnter={() => prefetchView("privacidade")}
                  onFocus={() => prefetchView("privacidade")}
                >
                  Política de Privacidade
                </button>
                .
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-4 text-center text-xs leading-relaxed text-[var(--dim)]">
            <p>
              © {new Date().getFullYear()}{" "}
              {company.legalName || "RCI — Rede de Consumo Inteligente"}
              {company.cnpj ? ` · CNPJ ${company.cnpj}` : ""}
              {company.address ? ` · ${company.address}` : ""} — Todos os
              direitos reservados.
            </p>
            <p className="mt-1">
              Preços, trocas e direitos do consumidor conforme a Lei nº
              8.078/1990 (Código de Defesa do Consumidor) · Privacidade
              conforme a Lei nº 13.709/2018 (LGPD).
            </p>
          </div>
        </div>
      </footer>

      {/* Rodapé fixo do telefone: com itens no carrinho, uma faixa com o
          total fica sempre visível logo acima da barra do aplicativo —
          a pessoa não precisa abrir o carrinho para saber quanto vai pagar. */}
      <div className="fixed inset-x-0 bottom-0 z-40 sm:hidden">
        {cartCount > 0 && !cartOpen && !checkoutOpen && !quoteOpen && (
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Ver carrinho: ${cartCount} ${cartCount === 1 ? "item" : "itens"}, total ${brl.format(cartTotal / 100)}`}
            className="flex w-full items-center justify-between gap-3 rounded-none bg-[var(--accent)] px-4 py-3 font-display font-bold text-[var(--accent-text)] shadow-[0_-4px_16px_rgba(12,46,26,0.35)]"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart size={18} aria-hidden="true" />
              {cartCount} {cartCount === 1 ? "item" : "itens"}
            </span>
            <span>
              Total {brl.format(cartTotal / 100)} · Ver carrinho
            </span>
          </button>
        )}
      {/* Barra do telefone: quatro botões grandes e legíveis — Loja,
          Meu Escritório, Cadastro e Carrinho. O resto fica no menu de
          cada lado, no topo. */}
      <nav
        aria-label="Aplicativo RCI"
        className="bg-[var(--accent-deep)] pb-safe shadow-[0_-4px_16px_rgba(12,46,26,0.35)]"
      >
        <div className="grid grid-cols-4">
          {(
            [
              { id: "loja" as View, label: "Loja", Icon: Store, active: !officeMode },
              { id: "conta" as View, label: "Meu Escritório", Icon: Briefcase, active: officeMode && view !== "cadastro" },
              { id: "cadastro" as View, label: "Cadastro", Icon: UserPlus, active: view === "cadastro" },
            ]
          ).map(({ id, label, Icon, active }) => (
            <button
              key={id}
              type="button"
              onClick={() => go(id)}
              onPointerDown={() => prefetchView(id)}
              onFocus={() => prefetchView(id)}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "relative flex flex-col items-center gap-0.5 whitespace-nowrap rounded-none py-2.5 text-[11px] font-extrabold text-white"
                  : "relative flex flex-col items-center gap-0.5 whitespace-nowrap rounded-none py-2.5 text-[11px] font-semibold text-white/60"
              }
            >
              {active && (
                <span aria-hidden="true" className="absolute inset-x-5 top-0 h-[3px] bg-[var(--gold-strong)]" />
              )}
              <Icon size={23} aria-hidden="true" />
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Abrir carrinho, ${cartCount} itens`}
            className="relative flex flex-col items-center gap-0.5 whitespace-nowrap rounded-none py-2.5 text-[11px] font-semibold text-white/60"
          >
            <span className="relative">
              <ShoppingCart size={23} aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -right-3 -top-1.5 bg-[var(--gold-strong)] px-1.5 text-[10px] font-extrabold text-[#231a00]">
                  {cartCount}
                </span>
              )}
            </span>
            Carrinho
          </button>
        </div>
      </nav>
      </div>

      {cartOpen && (
        <CartDialog
          items={cart}
          total={cartTotal}
          onClear={() => setCart([])}
          onClose={() => setCartOpen(false)}
          onQty={(id, qty) =>
            setCart((prev) =>
              qty <= 0
                ? prev.filter((i) => i.id !== id)
                : prev.map((i) => (i.id === id ? { ...i, qty } : i)),
            )
          }
          onQuote={() => {
            setCartOpen(false);
            setQuoteOpen(true);
          }}
          onCheckout={() => {
            setCartOpen(false);
            setCheckoutOpen(true);
          }}
        />
      )}
      {checkoutOpen && (
        <CheckoutDialog
          items={cart}
          total={cartTotal}
          onClose={() => setCheckoutOpen(false)}
          onDone={() => {
            setCart([]);
            setCheckoutOpen(false);
            setCartNotice("Compra registrada. Sua cobrança está na Minha conta e foi enviada para o seu e-mail.");
          }}
        />
      )}
      {quoteOpen && (
        <QuoteDialog
          items={cart}
          total={cartTotal}
          onClose={() => setQuoteOpen(false)}
          onDone={() => {
            setCart([]);
            setQuoteOpen(false);
            setCartNotice("Orçamento enviado. A RCI vai te responder pelo telefone informado.");
          }}
        />
      )}
      {cartNotice && (
        <p className={`fixed ${cartCount > 0 ? "bottom-40" : "bottom-24"} left-1/2 z-50 w-max max-w-[92vw] -translate-x-1/2 bg-[var(--accent-deep)] px-5 py-3 text-center text-sm font-semibold text-white shadow-lg sm:bottom-4`} role="status">
          {cartNotice}{" "}
          <button type="button" className="ml-2 font-bold text-[var(--gold-strong)] underline" onClick={() => { setCartNotice(""); setCartOpen(true); }}>
            Ver carrinho
          </button>{" "}
          <button type="button" className="underline" aria-label="Fechar aviso" onClick={() => setCartNotice("")}>
            Fechar
          </button>
        </p>
      )}
      {showTop && !cartOpen && !checkoutOpen && !quoteOpen && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Voltar ao topo da página"
          className={`fixed ${cartCount > 0 ? "bottom-44" : "bottom-24"} right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-deep)] font-display text-lg font-extrabold text-white shadow-lg sm:bottom-6`}
        >
          ↑
        </button>
      )}
    </div>
  );
}

const CHECKOUT_STEP_LABELS = [
  "Carrinho",
  "Seus dados",
  "Pagamento",
  "Confirmação",
] as const;

/**
 * Os 4 passos da compra direta, sempre visíveis no topo do carrinho e da
 * compra: a pessoa sabe onde está e o que falta. `current` é o passo atual
 * (1 a 4); os anteriores aparecem como concluídos.
 */
function CheckoutSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <ol
      aria-label="Passos da compra"
      className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1"
    >
      {CHECKOUT_STEP_LABELS.map((label, idx) => {
        const step = idx + 1;
        const state =
          step < current ? "done" : step === current ? "current" : "todo";
        return (
          <li key={label} className="flex items-center gap-1.5">
            {idx > 0 && (
              <span aria-hidden="true" className="text-[var(--dim)]">
                →
              </span>
            )}
            <span
              aria-current={state === "current" ? "step" : undefined}
              className={
                state === "current"
                  ? "inline-flex items-center gap-1.5 bg-[var(--accent)] px-2.5 py-1 text-xs font-extrabold text-[var(--accent-text)]"
                  : state === "done"
                    ? "inline-flex items-center gap-1.5 bg-[var(--surface-alt)] px-2.5 py-1 text-xs font-bold text-[var(--text)]"
                    : "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[var(--dim)]"
              }
            >
              <span aria-hidden="true">{state === "done" ? "✓" : step}</span>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function CartDialog({
  items,
  total,
  onClose,
  onClear,
  onQty,
  onQuote,
  onCheckout,
}: {
  items: CartItem[];
  total: number;
  onClose: () => void;
  onClear: () => void;
  onQty: (id: number, qty: number) => void;
  onQuote: () => void;
  onCheckout: () => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const count = items.reduce((sum, i) => sum + i.qty, 0);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="cart-title" onClick={onClose}>
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col bg-[var(--surface)] shadow-xl sm:rounded-[14px]" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pt-5">
          <div className="flex items-center justify-between border-b-2 border-[var(--accent)] pb-3">
            <h2 id="cart-title" className={xlExtraCls}>
              Carrinho{count > 0 ? ` (${count} ${count === 1 ? "item" : "itens"})` : ""}
            </h2>
            <button type="button" onClick={onClose} aria-label="Fechar carrinho" className="px-3 py-2 text-lg text-[var(--text)]">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <CheckoutSteps current={1} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5">
          {items.length === 0 ? (
            <p className="mt-4 pb-5 text-[var(--dim)]">
              Seu carrinho está vazio. Adicione produtos da vitrine para comprar direto ou montar seu orçamento.
            </p>
          ) : (
            <>
              <ul className="mt-1 divide-y divide-[var(--border)]">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-3">
                    <div className="flex-1">
                      <p className="font-bold text-[var(--text)]">{i.name}</p>
                      <p className={dimSmCls}>{brl.format(i.priceCents / 100)} cada</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" aria-label={`Diminuir quantidade de ${i.name}`} onClick={() => onQty(i.id, i.qty - 1)} className="border border-[var(--border)] px-3 py-1 font-bold text-[var(--text)]">
                        −
                      </button>
                      <span className="min-w-8 text-center font-bold text-[var(--text)]" aria-label={`Quantidade de ${i.name}: ${i.qty}`}>
                        {i.qty}
                      </span>
                      <button type="button" aria-label={`Aumentar quantidade de ${i.name}`} onClick={() => onQty(i.id, Math.min(i.qty + 1, 99))} className="border border-[var(--border)] px-3 py-1 font-bold text-[var(--text)]">
                        +
                      </button>
                    </div>
                    <p className="min-w-20 text-right font-bold text-[var(--text)]">
                      {brl.format((i.priceCents * i.qty) / 100)}
                    </p>
                    <button
                      type="button"
                      aria-label={`Remover ${i.name} do carrinho`}
                      onClick={() => onQty(i.id, 0)}
                      className="px-2 py-2 text-[var(--dim)]"
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="pb-4 text-sm text-[var(--dim)]">
                Em <strong className="text-[var(--text)]">Comprar agora</strong> você
                fecha a compra aqui mesmo, em 4 passos: carrinho, seus dados,
                Pix ou cartão e confirmação — a cobrança é gerada na hora e
                também é enviada para o seu e-mail. Em{" "}
                <strong className="text-[var(--text)]">Pedir orçamento</strong>{" "}
                o pedido vai para o Escritório e a RCI confirma tudo com você
                antes de cobrar.
              </p>
            </>
          )}
        </div>
        {/* Rodapé fixo do carrinho: o total e as duas saídas da compra ficam
            sempre visíveis, mesmo com a lista de itens rolando. */}
        <div className="border-t-2 border-[var(--accent)] px-5 py-4">
          {items.length > 0 && (
            <p className="mb-3 flex items-baseline justify-between gap-3">
              <span className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">
                Total do carrinho
              </span>
              <span className="font-display text-2xl font-extrabold text-[var(--text)]">
                {brl.format(total / 100)}
              </span>
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onCheckout}
              disabled={items.length === 0}
              className="flex-1 bg-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--accent-text)] disabled:opacity-60"
            >
              Comprar agora{items.length > 0 ? ` · ${brl.format(total / 100)}` : ""}
            </button>
            <button
              type="button"
              onClick={onQuote}
              className="flex-1 border-2 border-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--text)]"
            >
              Pedir orçamento
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={onClose} className={outlineBtnCls}>
              Continuar na vitrine
            </button>
            {items.length > 0 &&
              (confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={onClear}
                    className="border border-[var(--danger)] px-5 py-2.5 font-semibold text-[var(--danger)]"
                  >
                    Confirmar: esvaziar o carrinho
                  </button>
                  <button type="button" onClick={() => setConfirmClear(false)} className={outlineBtnCls}>
                    Cancelar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className={outlineBtnCls}
                >
                  Limpar carrinho
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

type PurchaseResult = {
  chargeId: number;
  amountCents: number;
  paymentMethod: "pix" | "cartao";
  pixPayload: string;
  emailQueued: boolean;
};

/**
 * Acompanha a entrega real do e-mail da cobrança da compra direta: enquanto
 * o envio não confirma, a tela diz que está em andamento; se falhar, diz que
 * falhou — nunca afirma "enviado" sem o envio ter confirmado.
 */
function ChargeEmailStatusLine({
  chargeId,
  emailQueued,
}: {
  chargeId: number;
  emailQueued: boolean;
}) {
  const statusQuery = useQuery({
    queryKey: ["charge-email-status", chargeId],
    queryFn: async () => await api.getChargeEmailStatus({ chargeId }),
    enabled: emailQueued,
    refetchInterval: (query) => {
      const d = query.state.data;
      return !d || d.delivery === "pending" ? 8000 : false;
    },
  });
  const delivery = !emailQueued
    ? "failed"
    : (statusQuery.data?.delivery ?? "pending");
  if (delivery === "sent") {
    return (
      <p role="status" className="mt-3 border border-[var(--ok)] px-4 py-3 text-sm text-[var(--text)]">
        A cobrança também foi enviada para o seu e-mail, do e-mail oficial
        da RCI.
      </p>
    );
  }
  if (delivery === "failed") {
    return (
      <p role="alert" className="mt-3 border border-[var(--danger)] px-4 py-3 text-sm text-[var(--text)]">
        O envio do e-mail da cobrança não se completou. Sua compra está
        registrada mesmo assim: a cobrança aparece na <strong>Minha conta</strong>,
        entrando com o e-mail da compra, e a RCI pode reenviar o e-mail pelo
        Escritório.
      </p>
    );
  }
  return (
    <p role="status" className="mt-3 border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)]">
      O envio do e-mail da cobrança está em andamento — esta tela avisa aqui
      mesmo quando ele confirmar. A cobrança também fica registrada na{" "}
      <strong>Minha conta</strong>.
    </p>
  );
}

function CheckoutDialog({
  items,
  total,
  onClose,
  onDone,
}: {
  items: CartItem[];
  total: number;
  onClose: () => void;
  onDone: () => void;
}) {
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerCpf, setBuyerCpf] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "cartao">("pix");
  // A compra anda em passos: primeiro os dados de quem compra, depois a
  // forma de pagamento; a confirmação é a tela do resultado.
  const [phase, setPhase] = useState<"dados" | "pagamento">("dados");
  const [error, setError] = useState("");
  const [result, setResult] = useState<PurchaseResult | null>(null);

  const buy = useMutation({
    mutationFn: async () =>
      await api.createDirectPurchase({
        buyerName,
        buyerEmail,
        buyerCpf,
        paymentMethod,
        items: items.map((i) => ({ productId: i.id, qty: i.qty })),
      }),
    onSuccess: (data) => setResult(data),
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível concluir a compra."),
  });

  function validateBuyer(): boolean {
    if (!buyerName.trim()) {
      setError("Informe seu nome.");
      return false;
    }
    if (!buyerEmail.trim() || !buyerEmail.includes("@") || !buyerEmail.includes("."))
      {
        setError("Informe um e-mail válido: é para ele que a cobrança é enviada.");
        return false;
      }
    if (items.length === 0) {
      setError("Seu carrinho está vazio.");
      return false;
    }
    return true;
  }

  function handleDadosSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!validateBuyer()) return;
    setPhase("pagamento");
  }

  function handleBuySubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!validateBuyer()) return;
    buy.mutate();
  }

  const close = result ? onDone : onClose;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="checkout-title" onClick={close}>
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto bg-[var(--surface)] px-5 py-5 shadow-xl sm:rounded-[14px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b-2 border-[var(--accent)] pb-3">
          <h2 id="checkout-title" className={xlExtraCls}>
            {result ? "Compra registrada" : "Comprar agora"}
          </h2>
          <button type="button" onClick={close} aria-label="Fechar compra" className="px-3 py-2 text-lg text-[var(--text)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <CheckoutSteps current={result ? 4 : phase === "dados" ? 2 : 3} />

        {result ? (
          <div className="mt-4">
            <p className="text-[var(--text)]">
              Obrigado, <strong>{buyerName.trim().split(" ")[0] || "cliente"}</strong>!
              Sua compra de{" "}
              <strong>{brl.format(result.amountCents / 100)}</strong> foi
              registrada e a cobrança{" "}
              {result.emailQueued
                ? "está sendo enviada para o seu e-mail"
                : "ficou registrada no site"}
              . Você também encontra esta cobrança na{" "}
              <strong>Minha conta</strong>, entrando com o e-mail da compra.
            </p>
            {result.paymentMethod === "pix" && result.pixPayload ? (
              <Suspense fallback={<p className={dimMt3Cls}>Carregando o pagamento Pix…</p>}>
                <PixPayment payload={result.pixPayload} payerName={buyerName} amountCents={result.amountCents} />
              </Suspense>
            ) : result.paymentMethod === "pix" ? (
              <p className="mt-3 border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--text)]">
                O pagamento é por Pix: confira a cobrança no seu e-mail e na
                Minha conta. Se o código Pix ainda não estiver lá, a RCI
                conclui o pagamento com você pelo atendimento, sem custo extra.
              </p>
            ) : (
              <p className="mt-3 border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--text)]">
                O pagamento é por cartão: a cobrança foi gerada e é enviada
                para o seu e-mail — é por ele que você conclui o pagamento
                no cartão com a RCI. Nenhum dado do seu cartão foi pedido
                neste site. A situação real desse envio aparece logo abaixo.
              </p>
            )}
            <ChargeEmailStatusLine chargeId={result.chargeId} emailQueued={result.emailQueued} />
            <p className={dimMt3Cls}>
              A RCI confirma o recebimento e combina a entrega ou a retirada
              com você. Seus direitos de troca e arrependimento em até 7 dias
              estão na página Trocas e devoluções.
            </p>
            <div className="mt-4">
              <button type="button" onClick={onDone} className="bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--accent-text)]">
                Concluir
              </button>
            </div>
          </div>
        ) : (
          <>
            <ul className="mt-3 divide-y divide-[var(--border)]">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2">
                  <p className="flex-1 text-sm font-semibold text-[var(--text)]">
                    {i.qty}× {i.name}
                  </p>
                  <p className={boldSmCls}>
                    {brl.format((i.priceCents * i.qty) / 100)}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex items-baseline justify-between gap-3 border-b border-[var(--border)] pb-3">
              <span className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">
                Total da compra
              </span>
              <span className="font-display text-2xl font-extrabold text-[var(--text)]">
                {brl.format(total / 100)}
              </span>
            </p>
            {phase === "dados" ? (
              <form onSubmit={handleDadosSubmit} className="mt-4 space-y-4" noValidate>
                <h3 className="font-display text-base font-bold text-[var(--text)]">
                  Passo 2 — Seus dados
                </h3>
                <label className={labelCls}>
                  Seu nome
                  <input {...FIELDS.createDirectPurchase.buyerName} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} autoComplete="name" className={inputCls} />
                </label>
                <label className={labelCls}>
                  Seu e-mail (a cobrança é enviada para ele)
                  <input {...FIELDS.createDirectPurchase.buyerEmail} type="email" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} autoComplete="email" placeholder="voce@exemplo.com" className={inputCls} />
                </label>
                <label className={labelCls}>
                  CPF (opcional, ajuda a identificar o pagamento)
                  <input {...FIELDS.createDirectPurchase.buyerCpf} value={buyerCpf} onChange={(e) => setBuyerCpf(formatCpfInput(e.target.value))} autoComplete="off" inputMode="numeric" placeholder="000.000.000-00" className={inputCls} />
                </label>
                {error && (
                  <p role="alert" className={alertDangerCls}>
                    {error}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={onClose} className={outlineBtnCls}>
                    Voltar ao carrinho
                  </button>
                  <button type="submit" className="bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--accent-text)]">
                    Continuar para o pagamento
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleBuySubmit} className="mt-4 space-y-4" noValidate>
                <h3 className="font-display text-base font-bold text-[var(--text)]">
                  Passo 3 — Pagamento
                </h3>
                <p className={dimSmCls}>
                  Compra de <strong className="text-[var(--text)]">{brl.format(total / 100)}</strong>{" "}
                  para <strong className="text-[var(--text)]">{buyerName.trim()}</strong> (
                  {buyerEmail.trim()}).{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setPhase("dados");
                    }}
                    className="font-bold text-[var(--text)] underline"
                  >
                    Corrigir os dados
                  </button>
                </p>
                <fieldset>
                  <legend className="text-sm font-semibold text-[var(--text)]">
                    Como você quer pagar?
                  </legend>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className={paymentMethod === "pix" ? "border-2 border-[var(--accent)] bg-[var(--surface-alt)] px-4 py-3 font-bold text-[var(--text)]" : "border border-[var(--border)] px-4 py-3 font-semibold text-[var(--text)]"}>
                      <input type="radio" name="checkout-payment" value="pix" checked={paymentMethod === "pix"} onChange={() => setPaymentMethod("pix")} className="mr-2" />
                      Pix
                      <span className="block text-xs font-normal text-[var(--dim)]">
                        QR Code e copia e cola na hora, nesta tela
                      </span>
                    </label>
                    <label className={paymentMethod === "cartao" ? "border-2 border-[var(--accent)] bg-[var(--surface-alt)] px-4 py-3 font-bold text-[var(--text)]" : "border border-[var(--border)] px-4 py-3 font-semibold text-[var(--text)]"}>
                      <input type="radio" name="checkout-payment" value="cartao" checked={paymentMethod === "cartao"} onChange={() => setPaymentMethod("cartao")} className="mr-2" />
                      Cartão
                      <span className="block text-xs font-normal text-[var(--dim)]">
                        A cobrança vai para o seu e-mail
                      </span>
                    </label>
                  </div>
                </fieldset>
                {paymentMethod === "pix" ? (
                  <p className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--text)]">
                    <strong>Como funciona o Pix:</strong> ao confirmar, o QR
                    Code e o código copia e cola aparecem na próxima tela,
                    aqui mesmo, e a cobrança também é enviada para o seu
                    e-mail. No aplicativo do banco, confira o recebedor (RCI)
                    e o valor ({brl.format(total / 100)}) antes de confirmar
                    o pagamento.
                  </p>
                ) : (
                  <p className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--text)]">
                    <strong>Como funciona o cartão:</strong> ao confirmar, a
                    RCI gera a cobrança de {brl.format(total / 100)} e envia
                    para o seu e-mail ({buyerEmail.trim()}). É por esse
                    e-mail que você conclui o pagamento no cartão, direto
                    com a RCI. Nenhum dado do seu cartão é pedido neste site,
                    e a compra só é cobrada depois desse passo.
                  </p>
                )}
                {error && (
                  <p role="alert" className={alertDangerCls}>
                    {error}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setPhase("dados");
                    }}
                    className={outlineBtnCls}
                  >
                    Voltar
                  </button>
                  <button type="submit" disabled={buy.isPending} className="bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--accent-text)] disabled:opacity-60">
                    {buy.isPending ? "Registrando…" : `Confirmar compra de ${brl.format(total / 100)}`}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function QuoteDialog({
  items,
  total,
  onClose,
  onDone,
}: {
  items: CartItem[];
  total: number;
  onClose: () => void;
  onDone: () => void;
}) {
  const [customer, setCustomer] = useState("");
  const [contact, setContact] = useState("");
  const [need, setNeed] = useState("");
  const [fulfillment, setFulfillment] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{
    totalCents: number;
    items: { name: string; qty: number; priceCents: number }[];
  } | null>(null);

  const submit = useMutation({
    mutationFn: async () =>
      await api.submitQuote({
        customer,
        contact,
        need,
        fulfillment,
        postalCode: fulfillment === "delivery" ? postalCode : "",
        items: items.map((i) => ({
          productId: i.id,
          name: i.name,
          priceCents: i.priceCents,
          qty: i.qty,
        })),
      }),
    // A confirmação mostra os itens e o total EXATAMENTE como o servidor
    // gravou (preços conferidos na loja na hora do envio) — não o que o
    // carrinho mostrava.
    onSuccess: (data) => setSent({ totalCents: data.totalCents, items: data.items }),
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível enviar o orçamento."),
  });

  const summary = useMemo(
    () =>
      items.length === 0
        ? "Orçamento geral (sem itens do carrinho)"
        : items.map((i) => `${i.qty}× ${i.name}`).join(", "),
    [items],
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!customer.trim()) return setError("Informe seu nome.");
    if (!contact.trim()) return setError("Informe seu telefone ou WhatsApp.");
    if (!need) return setError("Selecione qual é a sua necessidade.");
    submit.mutate();
  }

  const closeQuote = sent ? onDone : onClose;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="quote-title" onClick={closeQuote}>
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto bg-[var(--surface)] px-5 py-5 shadow-xl sm:rounded-[14px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b-2 border-[var(--accent)] pb-3">
          <h2 id="quote-title" className={xlExtraCls}>
            {sent ? "Orçamento enviado" : "Solicitar orçamento"}
          </h2>
          <button type="button" onClick={closeQuote} aria-label="Fechar orçamento" className="px-3 py-2 text-lg text-[var(--text)]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {sent ? (
          <div className="mt-4">
            <p className="text-[var(--text)]">
              Obrigado, <strong>{customer.trim().split(" ")[0] || "cliente"}</strong>!
              Seu orçamento foi <strong>enviado ao Escritório da RCI</strong> —
              ele já está na lista de orçamentos recebidos, e a RCI vai
              responder pelo telefone <strong>{contact}</strong>.
            </p>
            <h3 className="mt-4 font-display text-base font-bold text-[var(--text)]">
              O que foi enviado
            </h3>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-bold text-[var(--text)]">Nome:</dt>
                <dd className="text-[var(--dim)]">{customer.trim()}</dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-bold text-[var(--text)]">Telefone/WhatsApp:</dt>
                <dd className="text-[var(--dim)]">{contact}</dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-bold text-[var(--text)]">Necessidade:</dt>
                <dd className="text-[var(--dim)]">{need}</dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-bold text-[var(--text)]">Recebimento:</dt>
                <dd className="text-[var(--dim)]">
                  {fulfillment === "delivery"
                    ? `Consultar entrega${postalCode ? ` (CEP ${postalCode})` : ""}`
                    : fulfillment === "pickup"
                      ? "Consultar retirada"
                      : "Combinar com a RCI"}
                </dd>
              </div>
            </dl>
            {sent.items.length > 0 ? (
              <>
                <ul className="mt-3 divide-y divide-[var(--border)]">
                  {sent.items.map((i) => (
                    <li key={i.name} className="flex items-center gap-3 py-2">
                      <p className="flex-1 text-sm font-semibold text-[var(--text)]">
                        {i.qty}× {i.name}
                      </p>
                      <p className={boldSmCls}>
                        {brl.format((i.priceCents * i.qty) / 100)}
                      </p>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-right font-display text-lg font-extrabold text-[var(--text)]">
                  Total estimado: {brl.format(sent.totalCents / 100)}
                </p>
                <p className={dimMt1Cls}>
                  Os preços foram conferidos na loja no momento do envio. O
                  orçamento em si não é uma cobrança: nenhuma cobrança foi
                  gerada agora — a RCI confirma os valores e as condições
                  com você antes de qualquer pagamento, e só então gera a
                  cobrança por Pix ou cartão.
                </p>
              </>
            ) : (
              <p className={dimMt3Cls}>
                Este é um orçamento geral, sem produtos do carrinho: a RCI
                monta a proposta a partir da sua necessidade e responde pelo
                telefone informado. Nenhuma cobrança foi gerada agora.
              </p>
            )}
            <div className="mt-4">
              <button type="button" onClick={onDone} className="bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--accent-text)]">
                Concluir
              </button>
            </div>
          </div>
        ) : (
          <>
        <p className={dimMt2Cls}>
          Ao enviar, este pedido vai direto para o Escritório da RCI, que
          responde pelo seu telefone ou WhatsApp. Pedir orçamento não gera
          nenhuma cobrança. Não envie receitas ou informações de saúde neste
          formulário.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <label className={labelCls}>
            Produtos do pedido
            <input value={summary} readOnly className={inputCls} aria-label="Produtos do pedido" />
          </label>
          {items.length > 0 && (
            <p className={boldSmCls}>
              Total estimado: {brl.format(total / 100)}
            </p>
          )}
          <label className={labelCls}>
            Nome
            <input {...FIELDS.submitQuote.customer} value={customer} onChange={(e) => setCustomer(e.target.value)} autoComplete="name" className={inputCls} />
          </label>
          <label className={labelCls}>
            Telefone ou WhatsApp
            <input {...FIELDS.submitQuote.contact} type="tel" value={contact} onChange={(e) => setContact(formatPhoneInput(e.target.value))} autoComplete="tel" placeholder="(00) 00000-0000" className={inputCls} />
          </label>
          <label className={labelCls}>
            Qual é a sua necessidade?
            <select value={need} onChange={(e) => setNeed(e.target.value)} className={inputCls} aria-label="Qual é a sua necessidade?">
              <option value="">Selecione</option>
              {NEEDS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Como prefere receber?
            <select value={fulfillment} onChange={(e) => setFulfillment(e.target.value)} className={inputCls} aria-label="Como prefere receber?">
              <option value="">Combinar com a RCI</option>
              <option value="pickup">Consultar retirada</option>
              <option value="delivery">Consultar entrega</option>
            </select>
          </label>
          {fulfillment === "delivery" && (
            <label className={labelCls}>
              CEP para cotar a entrega
              <input {...FIELDS.submitQuote.postalCode} value={postalCode} onChange={(e) => setPostalCode(e.target.value)} autoComplete="postal-code" inputMode="numeric" placeholder="00000-000" className={inputCls} />
            </label>
          )}
          {error && (
            <p role="alert" className={alertDangerCls}>
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onClose} className={outlineBtnCls}>
              Voltar
            </button>
            <button type="submit" disabled={submit.isPending} className="bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--accent-text)] disabled:opacity-60">
              {submit.isPending ? "Enviando…" : "Enviar orçamento"}
            </button>
          </div>
        </form>
          </>
        )}
      </div>
    </div>
  );
}

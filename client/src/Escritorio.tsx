import { useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { brl, centsToInput, clearOfficeToken, fileToPhoto, formatDateTime, matchesSearch, officeToken, parseBrlToCents, setOfficeToken, statNumCls, cardBoxCls, emptyBoxCls, alertDangerBoldCls, alertDangerMtCls, boldTitleCls, lgTitleCls, xl2TitleCls, hintCls, centerDimCls, xlTitleCls } from "./lib";
import { ProductPhoto } from "./Loja";
import { EscritorioGestao } from "./EscritorioGestao";
import { BoletosSection, ResetRequestsSection, type BoletoPrefill } from "./EscritorioBoletos";
import { OfficeAccess, TeamSection } from "./EscritorioAcesso";
import { RedeSection } from "./EscritorioRede";
import { ConsultoresSection } from "./EscritorioConsultores";
import { NegociosSection } from "./EscritorioNegocios";
import { AtendimentoSection } from "./EscritorioAtendimento";
import { ExportSection } from "./EscritorioExportar";

const FIELDS = actionFields<typeof Actions>();

export type OfficeProduct = ApiResponse<
  typeof api,
  "listOfficeProducts"
>["products"][number];

export const CATEGORIES = [
  "Grau",
  "Sol",
  "Infantil",
  "Descanso",
  "Natural",
  "Diversos",
] as const;

export type OfficeSection =
  | "overview"
  | "products"
  | "learning"
  | "quotes"
  | "registrations"
  | "boletos"
  | "atendimento"
  | "rede"
  | "negocios"
  | "consultores"
  | "acessos"
  | "equipe"
  | "settings"
  | "exportar";

export const inputCls =
  "mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text)]";
export const labelCls = "block text-sm font-semibold text-[var(--text)]";
export const primaryBtn =
  "bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)] disabled:opacity-60";
export const ghostBtn =
  "border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text)] disabled:opacity-60";

/** Cartão padrão das seções do Escritório — uma definição só, usada por
 * todas as seções (antes cada arquivo repetia a mesma classe). */
export const cardCls =
  "rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4";

/** Botões de filtro rápido (chips) das seções do Escritório: ativo e
 * inativo, uma definição só para todas as seções. */
export const chipBtnActive =
  "bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--accent-text)]";
export const chipBtn =
  "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]";

/** Número de resumo das seções do Escritório (total, novos, em
 * andamento…): bloco dourado com o valor grande e o rótulo embaixo —
 * um componente só para Atendimento, Negócios B2B e demais seções. */
export function StatTile({ value, label }: { value: ReactNode; label: string }) {
  return (
    <p className="bg-[var(--gold-soft)] px-3 py-3 text-center">
      <span className={statNumCls}>
        {value}
      </span>
      <span className="text-xs font-semibold text-[var(--dim)]">{label}</span>
    </p>
  );
}

/** Limpeza rápida das seções do Escritório: botão único ao lado da
 * contagem de resultados, visível só quando há busca ou filtro ativo —
 * um toque zera a busca e todos os filtros da seção de uma vez. O
 * `label` nomeia a seção para leitores de tela. */
export function ClearFiltersButton({
  label,
  onClear,
}: {
  label: string;
  onClear: () => void;
}) {
  return (
    <button type="button" className={ghostBtn} aria-label={label} onClick={onClear}>
      Limpar busca e filtros
    </button>
  );
}

/** Linha de contagem real dos resultados de uma seção do Escritório:
 * "X de Y itens" e, quando há busca ou filtro ativo (`onClear`
 * informado), o botão de limpeza rápida ao lado. Um componente só para
 * todas as seções mostrarem a contagem do mesmo jeito. */
export function SearchCountRow({
  children,
  clearLabel,
  onClear,
  className = "mt-2",
}: {
  children: ReactNode;
  clearLabel?: string;
  onClear?: () => void;
  className?: string;
}) {
  return (
    <div className={`${className} flex flex-wrap items-center gap-3`}>
      <p role="status" className="text-sm text-[var(--dim)]">
        {children}
      </p>
      {onClear && clearLabel && (
        <ClearFiltersButton label={clearLabel} onClear={onClear} />
      )}
    </div>
  );
}

// Menu do Escritório organizado em grupos, como nos grandes painéis de
// gestão: cada grupo junta as seções do mesmo assunto, na ordem em que o
// trabalho acontece — resumo, loja, vendas, rede e acesso.
const NAV_GROUPS = ["Início", "Loja", "Vendas", "Rede", "Acesso"] as const;

const NAV: { id: OfficeSection; label: string; hint: string; group: (typeof NAV_GROUPS)[number]; ownerOnly?: boolean }[] = [
  { id: "overview", label: "Visão geral", hint: "Resumo da loja e da rede", group: "Início" },
  { id: "products", label: "Produtos", hint: "Óculos, suplementos e diversos", group: "Loja" },
  { id: "learning", label: "Cursos e apostilas", hint: "Materiais da formação", group: "Loja", ownerOnly: true },
  { id: "quotes", label: "Orçamentos", hint: "Pedidos recebidos da loja", group: "Vendas" },
  { id: "boletos", label: "Cobranças", hint: "Pix e cartão, enviados por e-mail", group: "Vendas" },
  { id: "atendimento", label: "Atendimento", hint: "Mensagens da Central de Ajuda", group: "Vendas" },
  { id: "registrations", label: "Cadastros", hint: "Consumidores e consultores", group: "Rede" },
  { id: "consultores", label: "Consultores e kits", hint: "Kits e a loja própria de cada consultor", group: "Rede" },
  { id: "rede", label: "Rede e comissões", hint: "Árvore, indicações, números e ganhos", group: "Rede" },
  { id: "negocios", label: "Negócios B2B", hint: "Indicações de negócios para acompanhar", group: "Rede" },
  { id: "acessos", label: "Acessos", hint: "Códigos e recuperação de senha", group: "Acesso" },
  { id: "equipe", label: "Equipe e convites", hint: "Os donos: cadastro, código e remoção", group: "Acesso" },
  { id: "settings", label: "Ajustes da loja", hint: "Empresa, Pix, WhatsApp e e-mail", group: "Acesso", ownerOnly: true },
  { id: "exportar", label: "Exportar projeto", hint: "Código portátil para GitHub e Vercel", group: "Acesso", ownerOnly: true },
];

// Atalhos para as seções mais usadas no dia a dia do Escritório: ficam
// sempre visíveis no topo do menu (no celular e no computador), com o
// mesmo selo de pendências do item correspondente no menu completo.
const SHORTCUTS: { id: OfficeSection; label: string }[] = [
  { id: "products", label: "Produtos" },
  { id: "quotes", label: "Orçamentos" },
  { id: "boletos", label: "Cobranças" },
  { id: "registrations", label: "Cadastros" },
  { id: "rede", label: "Rede e comissões" },
];

export function Escritorio({ onGoStore }: { onGoStore?: () => void }) {
  const [section, setSection] = useState<OfficeSection>("overview");
  // Pedido de cobrança vindo do cartão de um orçamento: guarda os dados
  // REAIS do orçamento (nome, descrição e total) para a seção Cobranças
  // abrir o formulário já preenchido. Nenhum valor é inventado — o total é
  // o total gravado do orçamento, e o e-mail (que o orçamento não tem) fica
  // para o dono completar no formulário.
  const [chargePrefill, setChargePrefill] = useState<BoletoPrefill | null>(null);

  function chargeFromQuote(q: {
    customer: string;
    need: string;
    items: { qty: number; name: string }[];
    totalCents: number;
  }) {
    const itemsText = q.items.map((i) => `${i.qty}x ${i.name}`).join(", ");
    const description = q.need
      ? `Orçamento RCI — ${q.need}`
      : itemsText
        ? `Orçamento RCI — ${itemsText}`.slice(0, 300)
        : "Orçamento RCI";
    setChargePrefill({
      payerName: q.customer,
      description,
      amountCents: q.totalCents,
    });
    setSection("boletos");
  }
  const [token, setToken] = useState<string>(() => officeToken());
  const sessionQuery = useQuery({
    queryKey: ["office-session", token],
    queryFn: () => api.getOfficeSession({ officeToken: token }),
    enabled: token !== "",
  });
  // Contadores reais da visão geral, usados também para os selos de
  // pendência do menu lateral: o dono enxerga, sem abrir cada seção,
  // quantos itens aguardam ação em cada uma. Mesma consulta (e mesmo
  // cache) da Visão geral — nenhum número é inventado.
  const badgeQuery = useQuery({
    queryKey: ["office-overview"],
    queryFn: () => api.getOfficeOverview({ officeToken: token }),
    enabled: token !== "",
  });
  // Selo de TODA seção que tem pendência real aguardando o dono — cada
  // número é uma contagem de linhas reais devolvida por getOfficeOverview
  // (a mesma consulta da Visão geral): orçamentos novos, cadastros
  // pendentes, cobranças aguardando pagamento, atendimentos novos,
  // indicações B2B novas, kits pendentes, produtos publicados sem estoque,
  // cursos/apostilas ainda não publicados, comissões a receber, códigos de
  // recuperação aguardando uso e convites de dono aguardando aceite. A
  // Visão geral mostra a SOMA de tudo, para o dono saber de uma vez
  // quantas pendências existem sem abrir seção nenhuma.
  const sectionBadges: Partial<Record<OfficeSection, number>> = badgeQuery.data
    ? {
        products: badgeQuery.data.outOfStockPublished,
        learning:
          badgeQuery.data.totalLearning - badgeQuery.data.publishedLearning,
        quotes: badgeQuery.data.newQuotes,
        registrations: badgeQuery.data.pendingRegistrations,
        boletos: badgeQuery.data.pendingBoletos,
        atendimento: badgeQuery.data.newSupportTickets,
        negocios: badgeQuery.data.newBusinessReferrals,
        consultores: badgeQuery.data.pendingKits,
        rede: badgeQuery.data.commissionsPendingCount,
        acessos: badgeQuery.data.activeResetRequests,
        equipe: badgeQuery.data.pendingInvites,
      }
    : {};
  const totalPendencias = Object.values(sectionBadges).reduce(
    (sum, n) => sum + (n ?? 0),
    0,
  );
  const navBadges: Partial<Record<OfficeSection, number>> = {
    ...sectionBadges,
    overview: totalPendencias,
  };
  // Total de pendências de cada grupo do menu (soma dos selos das seções
  // do grupo), para o título do grupo já mostrar se há algo aguardando
  // ali dentro — calculado dos mesmos contadores reais, sem número novo.
  const groupBadges: Partial<Record<(typeof NAV_GROUPS)[number], number>> = {};
  for (const item of NAV) {
    const n = sectionBadges[item.id];
    if (n) groupBadges[item.group] = (groupBadges[item.group] ?? 0) + n;
  }

  if (token === "" || sessionQuery.data?.ok === false) {
    return (
      <OfficeAccess
        onGoStore={onGoStore}
        onLoggedIn={(t) => {
          setOfficeToken(t);
          setToken(t);
        }}
      />
    );
  }
  if (sessionQuery.isError) {
    // A verificação da sessão falhou (conexão): sem esta saída, a tela
    // ficava presa para sempre em "Verificando seu acesso…".
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-5 py-6 shadow-sm">
          <h1 className={xlTitleCls}>
            Não foi possível verificar seu acesso
          </h1>
          <p className="mt-2 text-sm text-[var(--dim)]">
            A conferência da sua sessão do Escritório falhou — provavelmente
            a conexão caiu por um instante. Sua sessão continua guardada
            neste aparelho: tente verificar de novo ou volte para a tela de
            entrada.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className={primaryBtn}
              onClick={() => void sessionQuery.refetch()}
            >
              Verificar de novo
            </button>
            <button
              type="button"
              className={ghostBtn}
              onClick={() => {
                clearOfficeToken();
                setToken("");
              }}
            >
              Voltar para a tela de entrada
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (sessionQuery.isPending || !sessionQuery.data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <p className="text-[var(--dim)]">Verificando seu acesso ao Escritório…</p>
      </div>
    );
  }

  const session = sessionQuery.data;

  async function logout() {
    const t = officeToken();
    clearOfficeToken();
    setToken("");
    try {
      await api.officeLogout({ officeToken: t });
    } catch {
      // sessão local já encerrada
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:grid lg:grid-cols-[240px_1fr] lg:gap-8">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="bg-[var(--accent-deep)] px-4 py-4 text-white">
          <h1 className="font-display text-xl font-extrabold">Escritório RCI</h1>
          <p className="mt-1 text-sm text-white/75">
            Tudo o que aparece na loja é cadastrado aqui por você. Nada é publicado
            sem o seu cadastro.
          </p>
          <p className="mt-3 border-t border-white/20 pt-3 text-sm text-white/80">
            Você entrou como <strong className="text-white">{session.name || session.email}</strong>{" "}
            (dono){session.name ? ` · ${session.email}` : ""}{" "}
            <button type="button" className="font-bold text-[var(--gold-strong)] underline underline-offset-2" onClick={() => void logout()}>
              Sair
            </button>
          </p>
        </div>
        <div className="mt-4">
          <p className="flex items-baseline gap-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--dim)]">
            Atalhos rápidos
            {totalPendencias > 0 && (
              <span className="normal-case tracking-normal">
                · {totalPendencias}{" "}
                {totalPendencias === 1 ? "pendência" : "pendências"} no total
              </span>
            )}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {SHORTCUTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                aria-current={section === s.id ? "page" : undefined}
                className={
                  section === s.id
                    ? "border border-[var(--accent)] bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--accent-text)]"
                    : "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
                }
              >
                <span className="flex items-center gap-1.5">
                  {s.label}
                  {navBadges[s.id] ? (
                    <span
                      aria-label={`${navBadges[s.id]} pendências nesta seção`}
                      className="shrink-0 rounded-full bg-[var(--gold-strong)] px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-[#231a00]"
                    >
                      {navBadges[s.id]}
                    </span>
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        </div>
        <nav aria-label="Seções do escritório" className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:flex-nowrap lg:overflow-visible lg:px-0">
          {NAV_GROUPS.map((group, gi) => {
            const items = NAV.filter(
              (item) =>
                item.group === group &&
                (session.role === "owner" || !item.ownerOnly),
            );
            if (items.length === 0) return null;
            return (
              <div key={group} className="contents lg:block">
                <span
                  aria-hidden="true"
                  className="shrink-0 self-center border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--dim)] lg:hidden"
                >
                  {group}
                  {groupBadges[group] ? ` · ${groupBadges[group]}` : ""}
                </span>
                <p
                  aria-hidden="true"
                  className={`hidden items-center gap-2 px-4 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--dim)] lg:flex ${gi === 0 ? "pt-1" : "pt-4"}`}
                >
                  {group}
                  {groupBadges[group] ? (
                    <span className="rounded-full bg-[var(--gold-strong)] px-2 py-0.5 text-[11px] font-extrabold normal-case tracking-normal text-[#231a00]">
                      {groupBadges[group]}{" "}
                      {groupBadges[group] === 1 ? "pendência" : "pendências"}
                    </span>
                  ) : null}
                </p>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    aria-current={section === item.id ? "page" : undefined}
                    className={
                      section === item.id
                        ? "shrink-0 border-l-4 border-[var(--gold-strong)] bg-[var(--accent)] px-4 py-3 text-left text-[var(--accent-text)] lg:mb-1.5 lg:w-full lg:shrink"
                        : "shrink-0 border-l-4 border-transparent bg-[var(--surface)] px-4 py-3 text-left text-[var(--text)] ring-1 ring-[var(--border)] lg:mb-1.5 lg:w-full lg:shrink"
                    }
                  >
                    <span className="flex items-center gap-2">
                      <span className="block whitespace-nowrap font-display font-bold lg:whitespace-normal">
                        {item.label}
                      </span>
                      {navBadges[item.id] ? (
                        <span
                          aria-label={`${navBadges[item.id]} pendências nesta seção`}
                          className="shrink-0 rounded-full bg-[var(--gold-strong)] px-2 py-0.5 text-xs font-extrabold text-[#231a00]"
                        >
                          {navBadges[item.id]}
                        </span>
                      ) : null}
                    </span>
                    <span className={`hidden text-xs lg:block ${section === item.id ? "opacity-80" : "text-[var(--dim)]"}`}>
                      {item.hint}
                    </span>
                  </button>
                ))}
              </div>
            );
          })}
        </nav>
      </aside>
      <div className="mt-6 lg:mt-0">
        {section === "overview" && <Overview onGo={setSection} myRole={session.role} />}
        {section === "products" && <ProductsSection myRole={session.role} />}
        {section === "boletos" && (
          <BoletosSection
            myRole={session.role}
            initialPrefill={chargePrefill}
            onPrefillConsumed={() => setChargePrefill(null)}
          />
        )}
        {section === "atendimento" && <AtendimentoSection />}
        {section === "rede" && <RedeSection myRole={session.role} />}
        {section === "negocios" && <NegociosSection />}
        {section === "consultores" && <ConsultoresSection myRole={session.role} />}
        {section === "acessos" && <ResetRequestsSection />}
        {section === "equipe" && <TeamSection myRole={session.role} />}
        {section === "exportar" && <ExportSection />}
        {section !== "overview" &&
          section !== "products" &&
          section !== "boletos" &&
          section !== "atendimento" &&
          section !== "rede" &&
          section !== "negocios" &&
          section !== "consultores" &&
          section !== "acessos" &&
          section !== "equipe" &&
          section !== "exportar" && (
            <EscritorioGestao
              section={section}
              myRole={session.role}
              onChargeQuote={chargeFromQuote}
            />
          )}
      </div>
    </div>
  );
}

function Overview({ onGo, myRole }: { onGo: (s: OfficeSection) => void; myRole: string }) {
  const overview = useQuery({
    queryKey: ["office-overview"],
    queryFn: () => api.getOfficeOverview({ officeToken: officeToken() }),
  });
  const quotes = useQuery({
    queryKey: ["office-quotes"],
    queryFn: () => api.listOfficeQuotes({ officeToken: officeToken() }),
  });
  const registrations = useQuery({
    queryKey: ["office-registrations"],
    queryFn: () => api.listOfficeRegistrations({ officeToken: officeToken() }),
  });
  const boletos = useQuery({
    queryKey: ["office-boletos"],
    queryFn: () => api.listOfficeBoletos({ officeToken: officeToken() }),
  });
  const productsQ = useQuery({
    queryKey: ["office-products"],
    queryFn: () => api.listOfficeProducts({ officeToken: officeToken() }),
  });
  const settingsQuery = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings({}),
  });
  const businessQuery = useQuery({
    queryKey: ["office-business-referrals"],
    queryFn: () => api.listOfficeBusinessReferrals({ officeToken: officeToken() }),
  });
  const ticketsQuery = useQuery({
    queryKey: ["office-support-tickets"],
    queryFn: () => api.listOfficeSupportTickets({ officeToken: officeToken() }),
  });
  const d = overview.data;

  // Resumo financeiro das cobranças, calculado das cobranças reais:
  // quanto falta receber, quanto está vencido e quanto já foi recebido.
  const charges = boletos.data?.boletos ?? [];
  const nowDate = new Date();
  const todayIso = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, "0")}-${String(nowDate.getDate()).padStart(2, "0")}`;
  const openCharges = charges.filter((b) => b.status === "Pendente" || b.status === "Enviado");
  const openTotal = openCharges.reduce((sum, b) => sum + b.amountCents, 0);
  const overdueCharges = openCharges.filter((b) => b.dueDate && b.dueDate < todayIso);
  const overdueTotal = overdueCharges.reduce((sum, b) => sum + b.amountCents, 0);
  const paidTotal = charges
    .filter((b) => b.status === "Pago")
    .reduce((sum, b) => sum + b.amountCents, 0);
  const newQuotes = (quotes.data?.quotes ?? []).filter((q) => q.status === "Novo").slice(0, 5);
  const pendingRegs = (registrations.data?.registrations ?? [])
    .filter((r) => r.status === "Pendente")
    .slice(0, 5);
  // Listas de pendências da visão geral — sempre linhas reais das tabelas,
  // nunca exemplos: atendimentos novos da Central de Ajuda, cobranças
  // vencidas (da mais antiga para a mais recente) e as que vencem nos
  // próximos 7 dias, e produtos publicados sem estoque.
  const newTickets = (ticketsQuery.data?.tickets ?? [])
    .filter((t) => t.status === "Novo")
    .slice(0, 5);
  const overdueList = [...overdueCharges]
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0))
    .slice(0, 5);
  const in7Date = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() + 7);
  const in7Iso = `${in7Date.getFullYear()}-${String(in7Date.getMonth() + 1).padStart(2, "0")}-${String(in7Date.getDate()).padStart(2, "0")}`;
  const dueSoonCharges = openCharges.filter(
    (b) => b.dueDate && b.dueDate >= todayIso && b.dueDate <= in7Iso,
  );
  const dueSoonTotal = dueSoonCharges.reduce((sum, b) => sum + b.amountCents, 0);
  const outOfStockList = (productsQ.data?.products ?? [])
    .filter((p) => p.published && p.stock <= 0)
    .slice(0, 6);
  const fmtDue = (iso: string) => {
    const [yy = "", mm = "", dd = ""] = iso.split("-");
    return dd && mm && yy ? `${dd}/${mm}/${yy}` : iso;
  };
  const daysOverdue = (iso: string) =>
    Math.max(
      1,
      Math.round(
        (Date.parse(`${todayIso}T12:00:00`) - Date.parse(`${iso}T12:00:00`)) / 86400000,
      ),
    );

  const stat = "rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4 text-left w-full";

  // Os números da visão geral agrupados por assunto — loja, vendas e
  // comissões, pedidos e cobranças, rede e cadastros, cursos — cada cartão
  // leva direto à sua seção. Todos os valores vêm das tabelas reais.
  type StatDef = { value: number; label: string; go: OfficeSection; tone?: "gold" | "danger"; money?: boolean };
  const statGroups: { title: string; stats: StatDef[] }[] = d
    ? [
        {
          title: "A loja",
          stats: [
            { value: d.publishedProducts, label: "produtos publicados na loja", go: "products" },
            { value: d.draftProducts, label: "produtos ocultos (rascunho)", go: "products" },
            { value: d.outOfStockPublished, label: "publicados sem estoque", go: "products", tone: d.outOfStockPublished > 0 ? "danger" : undefined },
          ],
        },
        {
          title: "Vendas e comissões da rede",
          stats: [
            { value: d.salesCount, label: "vendas registradas na rede", go: "rede" },
            { value: d.salesTotalCents, label: "total em vendas registradas", go: "rede", money: true },
            { value: d.commissionsPendingCents, label: "comissões a receber pela rede", go: "rede", money: true, tone: d.commissionsPendingCents > 0 ? "gold" : undefined },
            { value: d.commissionsReceivedCents, label: "comissões já recebidas", go: "rede", money: true },
          ],
        },
        {
          title: "Pedidos e cobranças",
          stats: [
            { value: d.newQuotes, label: "orçamentos novos aguardando", go: "quotes", tone: d.newQuotes > 0 ? "gold" : undefined },
            { value: d.pendingBoletos, label: "cobranças aguardando pagamento", go: "boletos", tone: d.pendingBoletos > 0 ? "gold" : undefined },
            { value: d.newSupportTickets, label: `atendimentos novos da Central de Ajuda (de ${d.totalSupportTickets} recebidos)`, go: "atendimento", tone: d.newSupportTickets > 0 ? "gold" : undefined },
          ],
        },
        {
          title: "Rede e cadastros",
          stats: [
            { value: d.pendingRegistrations, label: "cadastros pendentes de aprovação", go: "registrations", tone: d.pendingRegistrations > 0 ? "gold" : undefined },
            { value: d.totalAffiliates, label: "afiliados cadastrados na rede", go: "rede" },
            { value: d.activeConsultantStores, label: `lojas de consultores no ar (de ${d.totalConsultants} consultores)`, go: "consultores" },
            { value: d.pendingKits, label: "kits de consultor aguardando confirmação", go: "consultores", tone: d.pendingKits > 0 ? "gold" : undefined },
            { value: d.newBusinessReferrals, label: `indicações de negócios novas (de ${d.totalBusinessReferrals} recebidas)`, go: "negocios", tone: d.newBusinessReferrals > 0 ? "gold" : undefined },
            { value: d.activeResetRequests, label: "códigos de acesso aguardando uso", go: "acessos" },
          ],
        },
        ...(myRole === "owner"
          ? [
              {
                title: "Cursos e formação",
                stats: [
                  { value: d.publishedCourses, label: "cursos publicados", go: "learning" as OfficeSection },
                  { value: d.publishedBooklets, label: "apostilas publicadas", go: "learning" as OfficeSection },
                  { value: d.courseStudents, label: "alunos com progresso registrado nos cursos", go: "learning" as OfficeSection },
                ],
              },
            ]
          : []),
      ]
    : [];
  const failedEmailCharges = charges.filter((b) => b.emailStatus === "Falhou");
  const attention: { label: string; go: OfficeSection }[] = [];
  if (d) {
    if (d.newQuotes > 0) attention.push({ label: `${d.newQuotes} orçamento(s) novo(s) sem resposta`, go: "quotes" });
    if (d.pendingRegistrations > 0) attention.push({ label: `${d.pendingRegistrations} cadastro(s) pendente(s) de aprovação`, go: "registrations" });
    if (d.pendingKits > 0) attention.push({ label: `${d.pendingKits} kit(s) de consultor aguardando confirmação`, go: "consultores" });
    if (d.newBusinessReferrals > 0) attention.push({ label: `${d.newBusinessReferrals} indicação(ões) de negócio nova(s) aguardando contato`, go: "negocios" });
    if (d.outOfStockPublished > 0) attention.push({ label: `${d.outOfStockPublished} produto(s) publicado(s) sem estoque`, go: "products" });
    const officeProducts = productsQ.data?.products ?? [];
    const lowStockCount = officeProducts.filter(
      (p) => p.published && p.stock >= 1 && p.stock <= LOW_STOCK_MAX,
    ).length;
    if (lowStockCount > 0)
      attention.push({ label: `${lowStockCount} produto(s) com estoque baixo (até ${LOW_STOCK_MAX} un.)`, go: "products" });
    const noPhotoCount = officeProducts.filter((p) => !p.hasPhoto).length;
    if (noPhotoCount > 0)
      attention.push({ label: `${noPhotoCount} produto(s) sem foto`, go: "products" });
    if (d.newSupportTickets > 0) attention.push({ label: `${d.newSupportTickets} atendimento(s) novo(s) da Central de Ajuda aguardando resposta`, go: "atendimento" });
    if (d.pendingBoletos > 0) attention.push({ label: `${d.pendingBoletos} cobrança(s) aguardando pagamento`, go: "boletos" });
    if (overdueCharges.length > 0)
      attention.push({
        label: `${overdueCharges.length} cobrança(s) vencida(s) — ${brl.format(overdueTotal / 100)} em atraso`,
        go: "boletos",
      });
    if (dueSoonCharges.length > 0)
      attention.push({
        label: `${dueSoonCharges.length} cobrança(s) vencem nos próximos 7 dias — ${brl.format(dueSoonTotal / 100)}`,
        go: "boletos",
      });
    if (failedEmailCharges.length > 0)
      attention.push({
        label: `${failedEmailCharges.length} e-mail(s) de cobrança falharam — reenvie em Cobranças`,
        go: "boletos",
      });
  }

  // Configuração que ainda falta para a loja funcionar por completo. Os
  // avisos leem os Ajustes reais: nada é inventado — enquanto o campo
  // estiver vazio nos Ajustes, o aviso aparece aqui; quando o dono
  // cadastrar, some sozinho. Só dono vê (Ajustes é seção de dono).
  const s = settingsQuery.data;
  const configIssues: string[] = [];
  if (myRole === "owner" && s) {
    if (!s.pixKey)
      configIssues.push(
        "Chave Pix não cadastrada: as cobranças por Pix saem sem o QR Code automático e a compra direta não mostra o Pix na tela.",
      );
    else if (!s.pixReceiverName || !s.pixReceiverCity)
      configIssues.push(
        "Nome ou cidade do recebedor Pix não cadastrados: o QR Code sai com o nome genérico “RCI” — cadastre o nome que deve aparecer no banco de quem paga.",
      );
    if (!s.whatsapp)
      configIssues.push(
        "WhatsApp da loja não cadastrado: os botões de atendimento por WhatsApp não aparecem no site.",
      );
    const missingCompany = [
      !s.companyLegalName && "razão social",
      !s.companyCnpj && "CNPJ",
      !s.companyAddress && "endereço",
    ].filter(Boolean);
    if (missingCompany.length > 0)
      configIssues.push(
        `Dados da empresa incompletos (falta: ${missingCompany.join(", ")}): o rodapé e as páginas oficiais mostram só o nome RCI enquanto não forem cadastrados.`,
      );
  }
  return (
    <section aria-labelledby="overview-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="overview-title" className={xl2TitleCls}>
          Visão geral
        </h3>
        <button
          type="button"
          className={ghostBtn}
          onClick={() => {
            void overview.refetch();
            void quotes.refetch();
            void registrations.refetch();
            void boletos.refetch();
            void productsQ.refetch();
            void settingsQuery.refetch();
            void businessQuery.refetch();
            void ticketsQuery.refetch();
          }}
        >
          Atualizar dados
        </button>
      </div>
      {d && attention.length > 0 && (
        <div className="mt-4 border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3" role="status">
          <p className={boldTitleCls}>Precisa da sua atenção</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {attention.map((a) => (
              <li key={a.label}>
                <button
                  type="button"
                  onClick={() => onGo(a.go)}
                  className="border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
                >
                  {a.label} →
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {configIssues.length > 0 && (
        <div className="mt-4 border border-[var(--danger)] bg-[var(--surface)] px-4 py-3" role="alert">
          <p className={boldTitleCls}>
            Configuração pendente da loja
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text)]">
            {configIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => onGo("settings")}
            className="mt-3 border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
          >
            Abrir Ajustes da loja →
          </button>
        </div>
      )}
      {(() => {
        const newBiz = (businessQuery.data?.referrals ?? []).filter(
          (r) => r.status === "Novo",
        );
        if (newBiz.length === 0) return null;
        return (
          <div className="mt-4 border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3" role="status">
            <p className={boldTitleCls}>
              Negócios B2B novos para acompanhar
            </p>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {newBiz.length} indicação(ões) de negócio aguardando o primeiro
              contato — maquininha, plataforma, seguro ou telecom indicada
              pela rede.
            </p>
            <ul className="mt-2 divide-y divide-[var(--border)]">
              {newBiz.slice(0, 5).map((r) => (
                <li key={r.id} className="py-2 text-sm">
                  <span className="font-semibold text-[var(--text)]">{r.businessName}</span>{" "}
                  <span className="text-[var(--dim)]">
                    · {r.businessTypeLabel}
                    {r.referredByName ? ` · indicado por ${r.referredByName}` : ""} ·{" "}
                    {formatDateTime(r.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className={`${ghostBtn} mt-3`}
              onClick={() => onGo("negocios")}
            >
              Abrir Negócios B2B →
            </button>
          </div>
        );
      })()}
      {overview.isPending && <p className="mt-3 text-[var(--dim)]">Carregando…</p>}
      {overview.isError && (
        <p className="mt-3 text-[var(--danger)]">
          Não foi possível carregar o resumo.{" "}
          <button type="button" className="underline" onClick={() => void overview.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {d && (
        <>
          {statGroups.map((group) => (
            <div key={group.title} className="mt-5">
              <h4 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--dim)]">
                {group.title}
              </h4>
              <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-3">
                {group.stats.map((s) => (
                  <button key={s.label} type="button" className={stat} onClick={() => onGo(s.go)}>
                    <span
                      className={`font-display text-3xl font-bold ${
                        s.tone === "danger"
                          ? "text-[var(--danger)]"
                          : s.tone === "gold"
                            ? "text-[var(--gold)]"
                            : "text-[var(--text)]"
                      }`}
                    >
                      {s.money ? brl.format(s.value / 100) : s.value}
                    </span>
                    <span className="block text-sm text-[var(--dim)]">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}

          {boletos.data && charges.length > 0 && (
            <div className="mt-6">
              <h4 className={lgTitleCls}>
                Resumo das cobranças
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button type="button" className={stat} onClick={() => onGo("boletos")}>
                  <span className={xl2TitleCls}>{brl.format(openTotal / 100)}</span>
                  <span className="block text-sm text-[var(--dim)]">
                    a receber · {openCharges.length} cobrança(s) em aberto
                  </span>
                </button>
                <button type="button" className={stat} onClick={() => onGo("boletos")}>
                  <span className={`font-display text-2xl font-bold ${overdueCharges.length > 0 ? "text-[var(--danger)]" : "text-[var(--text)]"}`}>{brl.format(overdueTotal / 100)}</span>
                  <span className="block text-sm text-[var(--dim)]">
                    vencidas · {overdueCharges.length} cobrança(s) atrasada(s)
                  </span>
                </button>
                <button type="button" className={stat} onClick={() => onGo("boletos")}>
                  <span className="font-display text-2xl font-bold text-[var(--ok)]">{brl.format(paidTotal / 100)}</span>
                  <span className="block text-sm text-[var(--dim)]">
                    já recebido · cobranças marcadas como pagas
                  </span>
                </button>
              </div>
            </div>
          )}

          <h4 className="mt-8 font-display text-lg font-bold text-[var(--text)]">
            Pendências — o que está esperando por você
          </h4>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className={cardBoxCls}>
              <h4 className={boldTitleCls}>Orçamentos novos</h4>
              {newQuotes.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--dim)]">Nenhum orçamento novo no momento.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {newQuotes.map((q) => (
                    <li key={q.id} className="py-2 text-sm">
                      <span className="font-semibold text-[var(--text)]">{q.customer}</span>{" "}
                      <span className="text-[var(--dim)]">
                        · {q.items.length} {q.items.length === 1 ? "item" : "itens"} · {brl.format(q.totalCents / 100)} · {formatDateTime(q.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className={`${ghostBtn} mt-3`} onClick={() => onGo("quotes")}>
                Abrir orçamentos
              </button>
            </div>
            <div className={cardBoxCls}>
              <h4 className={boldTitleCls}>Cadastros pendentes</h4>
              {pendingRegs.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--dim)]">Nenhum cadastro aguardando aprovação.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {pendingRegs.map((r) => (
                    <li key={r.id} className="py-2 text-sm">
                      <span className="font-semibold text-[var(--text)]">{r.name}</span>{" "}
                      <span className="text-[var(--dim)]">
                        · {r.profile === "consultant" ? "Consultor" : r.profile === "affiliate" ? "Afiliado" : "Consumidor"} · {formatDateTime(r.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className={`${ghostBtn} mt-3`} onClick={() => onGo("registrations")}>
                Abrir cadastros
              </button>
            </div>
            <div className={cardBoxCls}>
              <h4 className={boldTitleCls}>Atendimentos novos</h4>
              {ticketsQuery.isPending ? (
                <p className="mt-2 text-sm text-[var(--dim)]">Carregando…</p>
              ) : newTickets.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--dim)]">Nenhum atendimento novo no momento.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {newTickets.map((t) => (
                    <li key={t.id} className="py-2 text-sm">
                      <span className="font-semibold text-[var(--text)]">{t.name}</span>{" "}
                      <span className="text-[var(--dim)]">
                        · {t.subject} · {formatDateTime(t.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className={`${ghostBtn} mt-3`} onClick={() => onGo("atendimento")}>
                Abrir Atendimento
              </button>
            </div>
            <div className={cardBoxCls}>
              <h4 className={boldTitleCls}>Cobranças vencidas</h4>
              {overdueList.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--dim)]">Nenhuma cobrança vencida no momento.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {overdueList.map((b) => (
                    <li key={b.id} className="py-2 text-sm">
                      <span className="font-semibold text-[var(--text)]">{b.payerName}</span>{" "}
                      <span className="text-[var(--dim)]">
                        · {brl.format(b.amountCents / 100)} · venceu em {fmtDue(b.dueDate)} ·{" "}
                      </span>
                      <span className="font-bold text-[var(--danger)]">
                        {daysOverdue(b.dueDate)} {daysOverdue(b.dueDate) === 1 ? "dia" : "dias"} de atraso
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {dueSoonCharges.length > 0 && (
                <p className="mt-2 text-sm text-[var(--dim)]">
                  E {dueSoonCharges.length} cobrança(s) vencem nos próximos 7 dias, somando{" "}
                  {brl.format(dueSoonTotal / 100)}.
                </p>
              )}
              <button type="button" className={`${ghostBtn} mt-3`} onClick={() => onGo("boletos")}>
                Abrir Cobranças
              </button>
            </div>
            <div className={cardBoxCls}>
              <h4 className={boldTitleCls}>Produtos sem estoque</h4>
              {productsQ.isPending ? (
                <p className="mt-2 text-sm text-[var(--dim)]">Carregando…</p>
              ) : outOfStockList.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--dim)]">Nenhum produto publicado sem estoque.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {outOfStockList.map((p) => (
                    <li key={p.id} className="py-2 text-sm">
                      <span className="font-semibold text-[var(--text)]">{p.name}</span>{" "}
                      <span className="text-[var(--dim)]">
                        · {p.category === "Natural" ? "Suplemento natural" : p.category} ·{" "}
                        {brl.format(p.priceCents / 100)} ·{" "}
                      </span>
                      <span className="font-bold text-[var(--danger)]">publicado e esgotado na loja</span>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className={`${ghostBtn} mt-3`} onClick={() => onGo("products")}>
                Abrir Produtos
              </button>
            </div>
          </div>

          <div className="mt-6 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4">
            <h4 className={lgTitleCls}>
              Reconhecimento — conquistas da rede
            </h4>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Só entram aqui conquistas reais já registradas no Escritório:
              afiliados e consultores com cadastro aprovado, vendas
              registradas na rede e contratos B2B fechados.
            </p>
            {d.achievements.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--dim)]">
                Ainda não há conquistas registradas. Quando um novo afiliado
                ou consultor entrar na rede, uma venda for registrada ou um
                negócio B2B fechar contrato, a conquista aparece aqui
                automaticamente.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--border)]">
                {d.achievements.map((a, i) => (
                  <li key={`${a.kind}-${a.title}-${a.at}-${i}`} className="flex flex-wrap items-baseline gap-x-2 py-2.5 text-sm">
                    <span
                      className={`shrink-0 px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide ${
                        a.kind === "venda"
                          ? "bg-[var(--accent)] text-[var(--accent-text)]"
                          : a.kind === "b2b"
                            ? "bg-[var(--gold-strong)] text-[#231a00]"
                            : "bg-[var(--surface-alt)] text-[var(--text)]"
                      }`}
                    >
                      {a.kind === "afiliado"
                        ? "Novo afiliado"
                        : a.kind === "consultor"
                          ? "Novo consultor"
                          : a.kind === "venda"
                            ? "Venda"
                            : "Contrato B2B"}
                    </span>
                    <span className="font-semibold text-[var(--text)]">{a.title}</span>
                    <span className="text-[var(--dim)]">
                      {a.detail}
                      {a.amountCents != null ? ` · ${brl.format(a.amountCents / 100)}` : ""} ·{" "}
                      {formatDateTime(a.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className={`${ghostBtn} mt-3`} onClick={() => onGo("rede")}>
              Abrir Rede e comissões
            </button>
          </div>
        </>
      )}
    </section>
  );
}

// Estoque baixo = produto publicado com 1 a 5 unidades: ainda vende, mas
// está acabando e precisa de reposição. É só um critério de exibição do
// Escritório (aviso visual), calculado do estoque real de cada produto.
const LOW_STOCK_MAX = 5;

function ProductsSection({ myRole }: { myRole: string }) {
  const isOwner = myRole === "owner";
  const queryClient = useQueryClient();
  const productsQuery = useQuery({
    queryKey: ["office-products"],
    queryFn: () => api.listOfficeProducts({ officeToken: officeToken() }),
  });
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [situationFilter, setSituationFilter] = useState("");
  const [productSort, setProductSort] = useState<"recentes" | "nome" | "menor" | "maior" | "estoque">("recentes");
  const [editing, setEditing] = useState<OfficeProduct | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-products"] });
    void queryClient.invalidateQueries({ queryKey: ["public-products"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
  };

  const togglePublished = useMutation({
    mutationFn: async (p: OfficeProduct) =>
      await api.setProductPublished({ id: p.id, published: !p.published, officeToken: officeToken() }),
    onSuccess: (_data, p) => {
      if (p.published) {
        setNotice(`Produto ocultado: “${p.name}” não aparece mais na loja.`);
      } else {
        const warnings: string[] = [];
        if (!p.hasPhoto) warnings.push("ele está sem foto e aparece na loja sem imagem");
        if (p.stock <= 0) warnings.push("ele está sem estoque e aparece esgotado");
        setNotice(
          warnings.length > 0
            ? `Produto publicado: “${p.name}” — atenção: ${warnings.join("; ")}. Corrija pelo botão Editar.`
            : `Produto publicado: “${p.name}”.`,
        );
      }
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível atualizar o produto."),
  });

  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteProduct({ id, officeToken: officeToken() }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setNotice("Produto excluído.");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível excluir o produto."),
  });

  const products = productsQuery.data?.products ?? [];
  const visible = useMemo(() => {
    const filtered = products.filter((p) => {
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (situationFilter === "publicados" && !p.published) return false;
      if (situationFilter === "ocultos" && p.published) return false;
      if (situationFilter === "sem-estoque" && !(p.published && p.stock <= 0)) return false;
      if (situationFilter === "estoque-baixo" && !(p.published && p.stock >= 1 && p.stock <= LOW_STOCK_MAX)) return false;
      if (situationFilter === "sem-foto" && p.hasPhoto) return false;
      // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e
      // sem maiúsculas dos dois lados, por todas as palavras.
      if (!matchesSearch(`${p.name} ${p.category} ${p.description}`, search)) return false;
      return true;
    });
    if (productSort === "nome") return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (productSort === "menor") return [...filtered].sort((a, b) => a.priceCents - b.priceCents);
    if (productSort === "maior") return [...filtered].sort((a, b) => b.priceCents - a.priceCents);
    if (productSort === "estoque") return [...filtered].sort((a, b) => a.stock - b.stock);
    return filtered;
  }, [products, search, categoryFilter, situationFilter, productSort]);

  // Baixa a lista de produtos exibida (com os filtros atuais) em CSV, para
  // conferir o catálogo e o estoque fora do site — mesmos dados da tela.
  function exportProductsCsv() {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      ["Nome", "Categoria", "Preço (R$)", "Estoque", "Situação", "Foto"].map(esc).join(";"),
      ...visible.map((p) =>
        [
          p.name,
          p.category === "Natural" ? "Suplemento natural" : p.category,
          (p.priceCents / 100).toFixed(2).replace(".", ","),
          p.stock,
          p.published ? "Publicado" : "Oculto",
          p.hasPhoto ? "Com foto" : "Sem foto",
        ]
          .map(esc)
          .join(";"),
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "produtos-rci.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function startNew(category: string) {
    setEditing(null);
    setShowForm(true);
    setNotice("");
    setPresetCategory(category);
  }
  const [presetCategory, setPresetCategory] = useState<string>("Grau");

  return (
    <section aria-labelledby="products-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="products-title" className={xl2TitleCls}>
          Produtos
        </h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primaryBtn} onClick={() => startNew("Grau")}>
            Adicionar óculos
          </button>
          <button type="button" className={ghostBtn} onClick={() => startNew("Natural")}>
            Adicionar suplemento
          </button>
          <button type="button" className={ghostBtn} onClick={() => startNew("Diversos")}>
            Adicionar diverso
          </button>
        </div>
      </div>

      {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}

      {products.length > 0 &&
        (() => {
          const outCount = products.filter((p) => p.published && p.stock <= 0).length;
          const lowCount = products.filter(
            (p) => p.published && p.stock >= 1 && p.stock <= LOW_STOCK_MAX,
          ).length;
          const noPhotoCount = products.filter((p) => !p.hasPhoto).length;
          if (outCount === 0 && lowCount === 0 && noPhotoCount === 0) return null;
          return (
            <div
              className="mt-4 border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3"
              role="status"
              aria-label="Produtos que precisam de atenção"
            >
              <p className={boldTitleCls}>
                Produtos que precisam de atenção
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {outCount > 0 && (
                  <button
                    type="button"
                    className="bg-[var(--danger)] px-3 py-1.5 text-sm font-bold text-white"
                    onClick={() => setSituationFilter("sem-estoque")}
                    aria-label={`Ver os ${outCount} produtos publicados sem estoque`}
                  >
                    {outCount} publicado(s) sem estoque — ver
                  </button>
                )}
                {lowCount > 0 && (
                  <button
                    type="button"
                    className="bg-[var(--gold-strong)] px-3 py-1.5 text-sm font-bold text-[#231a00]"
                    onClick={() => setSituationFilter("estoque-baixo")}
                    aria-label={`Ver os ${lowCount} produtos com estoque baixo`}
                  >
                    {lowCount} com estoque baixo (até {LOW_STOCK_MAX} un.) — ver
                  </button>
                )}
                {noPhotoCount > 0 && (
                  <button
                    type="button"
                    className="border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
                    onClick={() => setSituationFilter("sem-foto")}
                    aria-label={`Ver os ${noPhotoCount} produtos sem foto`}
                  >
                    {noPhotoCount} sem foto — ver
                  </button>
                )}
              </div>
              <p className="mt-2 text-sm text-[var(--dim)]">
                Produto sem foto aparece na loja sem imagem, e produto com
                estoque baixo acaba rápido: toque em um aviso para filtrar a
                lista e corrigir pelo botão Editar de cada produto.
              </p>
            </div>
          );
        })()}

      {showForm && (
        <ProductForm
          key={editing ? `edit-${editing.id}` : `new-${presetCategory}`}
          product={editing}
          presetCategory={presetCategory}
          onClose={() => setShowForm(false)}
          onSaved={(msg) => {
            setShowForm(false);
            setEditing(null);
            setNotice(msg);
            invalidate();
          }}
        />
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className={`${labelCls} min-w-52 flex-1`}>
          Buscar produto
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nome, categoria ou descrição — pode escrever sem acento" className={inputCls} />
        </label>
        <label className={labelCls}>
          Categoria
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={inputCls} aria-label="Filtrar por categoria">
            <option value="">Todas</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === "Natural" ? "Suplementos naturais" : c}</option>
            ))}
          </select>
        </label>
        <label className={labelCls}>
          Situação
          <select value={situationFilter} onChange={(e) => setSituationFilter(e.target.value)} className={inputCls} aria-label="Filtrar por situação do produto">
            <option value="">Todas</option>
            <option value="publicados">Publicados</option>
            <option value="ocultos">Ocultos</option>
            <option value="sem-estoque">Publicados sem estoque</option>
            <option value="estoque-baixo">Estoque baixo (publicados)</option>
            <option value="sem-foto">Sem foto</option>
          </select>
        </label>
        <label className={labelCls}>
          Ordenar
          <select value={productSort} onChange={(e) => setProductSort(e.target.value as typeof productSort)} className={inputCls} aria-label="Ordenar produtos do escritório">
            <option value="recentes">Mais recentes</option>
            <option value="nome">Nome (A–Z)</option>
            <option value="menor">Menor preço</option>
            <option value="maior">Maior preço</option>
            <option value="estoque">Menor estoque</option>
          </select>
        </label>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <p className="text-sm text-[var(--dim)]">
          {productsQuery.isPending ? "Carregando…" : `${visible.length} de ${products.length} produtos`}
        </p>
        {visible.length > 0 && (
          <button type="button" className={ghostBtn} onClick={exportProductsCsv}>
            Baixar CSV dos produtos exibidos
          </button>
        )}
        {(search.trim() !== "" || categoryFilter !== "" || situationFilter !== "" || productSort !== "recentes") && (
          <ClearFiltersButton
            label="Limpar busca e filtros de produtos"
            onClear={() => {
              setSearch("");
              setCategoryFilter("");
              setSituationFilter("");
              setProductSort("recentes");
            }}
          />
        )}
      </div>

      {productsQuery.isPending && <p className="mt-4 text-[var(--dim)]">Carregando produtos…</p>}
      {productsQuery.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar os produtos.{" "}
          <button type="button" className="underline" onClick={() => void productsQuery.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {!productsQuery.isPending && products.length === 0 && (
        <div className={emptyBoxCls}>
          <p className={lgTitleCls}>Nenhum produto cadastrado</p>
          <p className={centerDimCls}>
            Use “Adicionar óculos”, “Adicionar suplemento” ou “Adicionar diverso”
            para cadastrar o primeiro produto real da loja, com foto, preço e estoque.
          </p>
        </div>
      )}
      {products.length > 0 && visible.length === 0 && (
        <p className="mt-4 text-[var(--dim)]">Nenhum produto encontrado neste filtro.</p>
      )}

      <ul className="mt-4 divide-y divide-[var(--border)] overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        {visible.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            {p.hasPhoto ? (
              <ProductPhoto productId={p.id} name={p.name} className="h-14 w-14 shrink-0 object-cover" />
            ) : (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center bg-[var(--surface-alt)] text-xs text-[var(--dim)]">
                sem foto
              </span>
            )}
            <div className="min-w-44 flex-1">
              <p className="font-semibold text-[var(--text)]">{p.name}</p>
              <p className="text-sm text-[var(--dim)]">
                {p.category === "Natural" ? "Suplemento natural" : p.category} · {brl.format(p.priceCents / 100)} ·{" "}
                {p.stock} em estoque ·{" "}
                <span className={p.published ? "text-[var(--ok)]" : "text-[var(--gold)]"}>
                  {p.published ? "Publicado" : "Oculto"}
                </span>
                {p.published && p.stock <= 0 && <span className="font-bold text-[var(--danger)]"> · sem estoque</span>}
                {p.published && p.stock >= 1 && p.stock <= LOW_STOCK_MAX && (
                  <span className="font-bold text-[var(--gold)]">
                    {" "}· estoque baixo: restam {p.stock}
                  </span>
                )}
                {!p.hasPhoto && <span className="font-bold text-[var(--danger)]"> · sem foto</span>}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={ghostBtn}
                aria-label={`${p.published ? "Ocultar" : "Publicar"} ${p.name}`}
                onClick={() => togglePublished.mutate(p)}
              >
                {p.published ? "Ocultar" : "Publicar"}
              </button>
              <button
                type="button"
                className={ghostBtn}
                aria-label={`Editar ${p.name}`}
                onClick={() => {
                  setEditing(p);
                  setShowForm(true);
                  setNotice("");
                }}
              >
                Editar
              </button>
              {isOwner &&
                (confirmDeleteId === p.id ? (
                  <>
                    <button
                      type="button"
                      className={alertDangerBoldCls}
                      aria-label={`Confirmar exclusão de ${p.name}`}
                      onClick={() => remove.mutate(p.id)}
                    >
                      Confirmar exclusão
                    </button>
                    <button type="button" className={ghostBtn} onClick={() => setConfirmDeleteId(null)}>
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={ghostBtn}
                    aria-label={`Excluir ${p.name}`}
                    onClick={() => setConfirmDeleteId(p.id)}
                  >
                    Excluir
                  </button>
                ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductForm({
  product,
  presetCategory,
  onClose,
  onSaved,
}: {
  product: OfficeProduct | null;
  presetCategory: string;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState<string>(product?.category ?? presetCategory);
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? centsToInput(product.priceCents) : "");
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [points, setPoints] = useState(String(product?.points ?? 0));
  const [published, setPublished] = useState(product?.published ?? false);
  const [photo, setPhoto] = useState<{ dataBase64: string; mimeType: string } | null>(null);
  const [photoName, setPhotoName] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: async (input: {
      priceCents: number;
      stock: number;
    }): Promise<{ id: number } | { ok: true }> => {
      const base = {
        name,
        category: category as (typeof CATEGORIES)[number],
        description,
        priceCents: input.priceCents,
        points: Math.max(0, Math.floor(Number(points)) || 0),
        stock: input.stock,
        published,
        photo,
        removePhoto,
        officeToken: officeToken(),
      };
      return product
        ? await api.updateProduct({ ...base, id: product.id })
        : await api.createProduct(base);
    },
    onSuccess: () =>
      onSaved(product ? "Produto atualizado." : "Produto cadastrado."),
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível salvar o produto."),
  });

  async function handlePhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const prepared = await fileToPhoto(file);
      setPhoto(prepared);
      setPhotoName(file.name);
      setRemovePhoto(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível preparar a foto.");
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Informe o nome do produto.");
    const priceCents = parseBrlToCents(price);
    if (priceCents == null) return setError("Digite um preço como 299,90.");
    if (stock.trim() === "")
      return setError("Informe a quantidade em estoque (0 se ainda não há unidades).");
    const stockNum = Number(stock);
    if (!Number.isInteger(stockNum) || stockNum < 0 || stockNum > 999999)
      return setError("Informe a quantidade em estoque (0 a 999999).");
    save.mutate({ priceCents, stock: stockNum });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-[10px] border border-[var(--gold)] bg-[var(--surface)] shadow-sm px-4 py-4" aria-label={product ? "Editar produto" : "Adicionar produto"}>
      <div className="flex items-center justify-between gap-3">
        <h4 className={lgTitleCls}>
          {product ? `Editar: ${product.name}` : "Novo produto"}
        </h4>
        <button type="button" onClick={onClose} aria-label="Fechar formulário de produto" className={ghostBtn}>
          Fechar
        </button>
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm font-bold text-[var(--text)]">Identificação e estoque</legend>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Nome
            <input {...FIELDS.createProduct.name} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </label>
          <label className={labelCls}>
            Categoria
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} aria-label="Categoria do produto">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c === "Natural" ? "Suplemento natural" : c}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Preço em reais
            <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="299,90" maxLength={12} className={inputCls} aria-label="Preço em reais" />
          </label>
          <label className={labelCls}>
            Quantidade em estoque
            <input {...FIELDS.createProduct.stock} type="number" value={stock} onChange={(e) => setStock(e.target.value)} className={inputCls} />
          </label>
          <label className={labelCls}>
            Pontos do produto (0 = sem pontos)
            <input {...FIELDS.createProduct.points} type="number" value={points} onChange={(e) => setPoints(e.target.value)} className={inputCls} aria-label="Pontos do produto" />
            <span className={hintCls}>
              Aparece na loja junto do preço, em dinheiro + pontos. Deixe 0
              enquanto os pontos não forem definidos.
            </span>
          </label>
          <label className={`${labelCls} sm:col-span-2`}>
            Descrição
            <textarea {...FIELDS.createProduct.description} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={inputCls} />
          </label>
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="text-sm font-bold text-[var(--text)]">Foto e publicação</legend>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Foto do produto
            <input type="file" accept="image/*" onChange={(e) => void handlePhoto(e)} className={inputCls} aria-label="Foto do produto" />
          </label>
          <label className={labelCls}>
            Na vitrine
            <select value={published ? "public" : "draft"} onChange={(e) => setPublished(e.target.value === "public")} className={inputCls} aria-label="Visibilidade na vitrine">
              <option value="draft">Oculto</option>
              <option value="public">Publicado</option>
            </select>
          </label>
        </div>
        {photoName && <p className="mt-2 text-sm text-[var(--dim)]">Nova foto pronta para salvar: {photoName}</p>}
        {!photoName && product?.hasPhoto && !removePhoto && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <ProductPhoto productId={product.id} name={product.name} className="h-16 w-16 object-cover" />
            <span className="text-sm text-[var(--dim)]">A foto atual será mantida se você não escolher outra.</span>
            <button type="button" className={ghostBtn} onClick={() => setRemovePhoto(true)}>
              Remover foto
            </button>
          </div>
        )}
        {removePhoto && <p className="mt-2 text-sm text-[var(--danger)]">A foto atual será removida ao salvar.</p>}
      </fieldset>

      {(() => {
        const hasPhotoNow = photo != null || Boolean(product?.hasPhoto && !removePhoto);
        const pricePreview = parseBrlToCents(price);
        const stockPreview = stock.trim() === "" ? Number.NaN : Number(stock);
        const stockValid =
          Number.isInteger(stockPreview) && stockPreview >= 0 && stockPreview <= 999999;
        const checks: { ok: boolean; text: string }[] = [
          {
            ok: hasPhotoNow,
            text: hasPhotoNow
              ? "Foto: o produto aparece na loja com imagem."
              : "Foto: falta a foto — sem foto, o produto aparece na loja sem imagem.",
          },
          {
            ok: pricePreview != null,
            text:
              pricePreview != null
                ? `Preço: ${brl.format(pricePreview / 100)} — é esse valor que o cliente vê na loja.`
                : "Preço: falta um preço válido (ex.: 299,90) — sem preço o produto não pode ser salvo.",
          },
          {
            ok: stockValid && stockPreview > 0,
            text: !stockValid
              ? "Estoque: informe um número inteiro de 0 a 999999."
              : stockPreview === 0
                ? published
                  ? "Estoque: zerado — publicado assim, o produto aparece esgotado na loja e ninguém consegue comprar."
                  : "Estoque: zerado — o produto entra sem unidades; informe a quantidade quando ele estiver disponível."
                : `Estoque: ${stockPreview} unidade(s) disponível(is).`,
          },
        ];
        const missing = checks.filter((c) => !c.ok).length;
        return (
          <div
            className="mt-4 border border-[var(--border)] bg-[var(--gold-soft)] px-3 py-3"
            role="status"
            aria-label="Conferência do produto"
          >
            <p className="text-sm font-bold text-[var(--text)]">
              Conferência do produto
              {missing > 0 ? ` — ${missing} ponto(s) pedem atenção` : " — tudo certo"}
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {checks.map((c) => (
                <li key={c.text} className={c.ok ? "text-[var(--dim)]" : "font-semibold text-[var(--text)]"}>
                  {c.ok ? "✓ " : "Atenção — "}
                  {c.text}
                </li>
              ))}
            </ul>
            {published && missing > 0 && (
              <p className="mt-2 text-sm text-[var(--text)]">
                Dá para salvar mesmo assim, mas o ideal é corrigir os pontos
                acima antes de deixar o produto publicado na loja.
              </p>
            )}
          </div>
        );
      })()}

      {error && (
        <p role="alert" className={alertDangerMtCls}>
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={save.isPending} className={primaryBtn}>
          {save.isPending ? "Salvando…" : "Salvar produto"}
        </button>
        <button type="button" onClick={onClose} className={ghostBtn}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

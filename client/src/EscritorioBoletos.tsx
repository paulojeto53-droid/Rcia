import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { brl, centsToInput, formatCpfInput, formatDateTime, matchesSearch, officeToken, parseBrlToCents, cardBoxCls, emptyBoxCls, alertDangerBoldCls, alertDangerMtCls, boldTitleCls, lgTitleCls, xl2TitleCls, centerDimCls } from "./lib";
import { SearchCountRow, chipBtn, chipBtnActive, ghostBtn, inputCls, labelCls, primaryBtn } from "./Escritorio";
import { PixPayment } from "./PixQr";
import { EmailFailureHelp } from "./EmailAvisos";

const FIELDS = actionFields<typeof Actions>();

type Boleto = ApiResponse<typeof api, "listOfficeBoletos">["boletos"][number];

export type BoletoPrefill = {
  payerName?: string;
  payerEmail?: string;
  payerCpf?: string;
  description?: string;
  amountCents?: number;
};

function todayIso(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${mm}-${dd}`;
}

function daysUntil(isoDate: string): number {
  const [y1 = 1970, m1 = 1, d1 = 1] = isoDate.split("-").map(Number);
  const [y2 = 1970, m2 = 1, d2 = 1] = todayIso().split("-").map(Number);
  const target = Date.UTC(y1, m1 - 1, d1);
  const today = Date.UTC(y2, m2 - 1, d2);
  return Math.round((target - today) / 86400000);
}

export function dueBadge(b: Boleto): { text: string; cls: string } | null {
  if (!b.dueDate || b.status === "Pago" || b.status === "Cancelado") return null;
  const days = daysUntil(b.dueDate);
  if (days < 0)
    return {
      text: `Vencida há ${-days} ${-days === 1 ? "dia" : "dias"}`,
      cls: "bg-[var(--danger)] text-white",
    };
  if (days === 0)
    return { text: "Vence hoje", cls: "bg-[var(--danger)] text-white" };
  if (days <= 7)
    return {
      text: `Vence em ${days} ${days === 1 ? "dia" : "dias"}`,
      cls: "bg-[var(--gold-strong)] text-[#231a00]",
    };
  return null;
}

/** Minutos desde que o envio desta cobrança entrou em "Enviando". */
export function sendingMinutes(b: Boleto): number {
  return Math.max(0, Math.floor((Date.now() - new Date(b.updatedAt).getTime()) / 60000));
}

export function EmailInfoBox() {
  const statusQuery = useQuery({
    queryKey: ["email-service-status"],
    queryFn: () => api.getEmailServiceStatus({}),
    staleTime: 60_000,
  });
  const data = statusQuery.data;
  const official = data?.officialEmail ?? "rededeconsumointeligenterci@gmail.com";
  const connectUrl = data?.gmailConnectUrl ?? "";
  return (
    <div className="border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-4">
      <h4 className={boldTitleCls}>
        Envio automático pelo e-mail oficial
      </h4>
      <p className="mt-1 text-sm text-[var(--text)]">
        As cobranças e os códigos (de dono e de recuperação de senha) são
        enviados <strong>automaticamente</strong> pelo site, do e-mail
        oficial <strong>{official}</strong> — você não precisa enviar nada
        na mão. Para o envio sair dessa conta, ela precisa estar conectada
        ao Gmail do Muse e com o envio de e-mails permitido; se um envio
        aparecer como “Falhou”, o motivo real fica registrado ao lado da
        cobrança e nas telas de código.
      </p>
      {data?.state === "problem" && (
        <div role="alert" className="mt-3 border border-[var(--danger)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]">
          <p className="font-display font-bold">
            {data.reason === "not_connected"
              ? "Aviso: a conta oficial ainda não está conectada para envio"
              : data.reason === "permission"
                ? "Aviso: a permissão de envio de e-mails ainda não foi liberada"
                : data.reason === "stuck"
                  ? "Aviso: um envio automático travou"
                  : "Aviso: o último envio automático falhou"}
          </p>
          <p className="mt-1">
            Último envio registrado
            {data.lastResultAt && <> ({formatDateTime(data.lastResultAt)})</>}
            : <strong>não saiu</strong>. Resolva o motivo abaixo e gere a
            cobrança de novo (ou use Reenviar).
          </p>
          <EmailFailureHelp reason={data.reason} note={data.note} officialEmail={official} />
        </div>
      )}
      {data?.state === "ok" && data.lastResultAt && (
        <p role="status" className="mt-2 text-sm text-[var(--text)]">
          Situação do envio: o último e-mail registrado, em{" "}
          {formatDateTime(data.lastResultAt)}, saiu normalmente de {official}.
        </p>
      )}
      {connectUrl && (
        <a
          href={connectUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-block bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)]"
        >
          Conectar a conta oficial no Gmail
        </a>
      )}
    </div>
  );
}

/* ---------------- Cobranças (Pix e cartão) ---------------- */

export function BoletosSection({
  myRole,
  initialPrefill,
  onPrefillConsumed,
}: {
  myRole: string;
  // Pré-preenchimento vindo de outra seção (hoje: o botão "Gerar cobrança"
  // do cartão de um orçamento). Quando chega, o formulário abre já com os
  // dados daquela origem — o pai limpa o pedido em onPrefillConsumed para
  // ele não reabrir numa visita seguinte à seção.
  initialPrefill?: BoletoPrefill | null;
  onPrefillConsumed?: () => void;
}) {
  const isOwner = myRole === "owner";
  const queryClient = useQueryClient();
  const boletosQuery = useQuery({
    queryKey: ["office-boletos"],
    queryFn: () => api.listOfficeBoletos({ officeToken: officeToken() }),
    // Enquanto algum e-mail de cobrança está "Enviando", a lista se atualiza
    // sozinha até o envio confirmar ou falhar.
    refetchInterval: (query) => {
      const d = query.state.data;
      if (!d) return false;
      return d.boletos.some((b) => b.emailStatus === "Enviando") ? 8000 : false;
    },
  });
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Boleto | null>(null);
  const [prefill, setPrefill] = useState<BoletoPrefill | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [quickFilter, setQuickFilter] = useState<"" | "vencidas" | "semana" | "email-falhou">("");
  const [chargeSort, setChargeSort] = useState<"recentes" | "vencimento" | "maior" | "menor">("recentes");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const settingsQuery = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings({}),
  });
  const pendingQuery = useQuery({
    queryKey: ["office-pending-charges"],
    queryFn: () => api.listPendingCharges({ officeToken: officeToken() }),
  });
  const pixConfigured = Boolean(settingsQuery.data?.pixKey);

  // Aplica o pré-preenchimento externo uma única vez, ao montar a seção
  // com um pedido pendente: abre o formulário com os dados do orçamento.
  useEffect(() => {
    if (!initialPrefill) return;
    setEditing(null);
    setPrefill(initialPrefill);
    setShowForm(true);
    setNotice(
      "Cobrança aberta com os dados do orçamento. Confira, complete o e-mail de quem vai pagar e o vencimento, e gere a cobrança.",
    );
    onPrefillConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-boletos"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
  };

  const setStatus = useMutation({
    mutationFn: async (args: { id: number; status: "Pendente" | "Pago" | "Cancelado" }) =>
      await api.setBoletoStatus({ ...args, officeToken: officeToken() }),
    onSuccess: () => {
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível atualizar a cobrança."),
  });
  const resend = useMutation({
    mutationFn: async (id: number) => await api.resendBoletoEmail({ id, officeToken: officeToken() }),
    onSuccess: (data) => {
      setNotice(
        data.note ||
          (data.queued
            ? "Reenvio automático iniciado. O status do e-mail atualiza aqui sozinho até confirmar."
            : "Não foi possível iniciar o reenvio automático. Tente de novo."),
      );
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível reenviar."),
  });
  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteBoleto({ id, officeToken: officeToken() }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setNotice("Cobrança excluída.");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível excluir."),
  });

  const boletos = boletosQuery.data?.boletos ?? [];
  // Situação do envio de e-mail de todas as cobranças, num relance: quantas
  // já saíram, quantas estão saindo, quantas falharam e quantas ainda não
  // foram enviadas — contadas das cobranças reais da lista.
  const emailCounts = {
    enviado: boletos.filter((b) => b.emailStatus === "Enviado").length,
    enviando: boletos.filter((b) => b.emailStatus === "Enviando").length,
    falhou: boletos.filter((b) => b.emailStatus === "Falhou").length,
    naoEnviado: boletos.filter((b) => b.emailStatus === "Não enviado").length,
  };
  const openBoletos = boletos.filter(
    (b) => b.status === "Pendente" || b.status === "Enviado",
  );
  const overdue = openBoletos.filter(
    (b) => b.dueDate && daysUntil(b.dueDate) < 0,
  );
  const dueSoon = openBoletos.filter((b) => {
    if (!b.dueDate) return false;
    const d = daysUntil(b.dueDate);
    return d >= 0 && d <= 7;
  });
  const openTotal = openBoletos.reduce((sum, b) => sum + b.amountCents, 0);
  const overdueTotal = overdue.reduce((sum, b) => sum + b.amountCents, 0);
  const dueSoonTotal = dueSoon.reduce((sum, b) => sum + b.amountCents, 0);
  const unpaidQuotes = pendingQuery.data?.quotes ?? [];
  const visible = useMemo(() => {
    const filtered = boletos.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      if (methodFilter && b.paymentMethod !== methodFilter) return false;
      if (emailFilter && b.emailStatus !== emailFilter) return false;
      if (quickFilter === "vencidas") {
        if (!(b.status === "Pendente" || b.status === "Enviado") || !b.dueDate || daysUntil(b.dueDate) >= 0) return false;
      }
      if (quickFilter === "semana") {
        if (!(b.status === "Pendente" || b.status === "Enviado") || !b.dueDate) return false;
        const d = daysUntil(b.dueDate);
        if (d < 0 || d > 7) return false;
      }
      if (quickFilter === "email-falhou" && b.emailStatus !== "Falhou") return false;
      // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e
      // sem maiúsculas dos dois lados, por todas as palavras.
      if (!matchesSearch(`${b.payerName} ${b.payerEmail} ${b.payerCpf} ${b.description}`, search))
        return false;
      return true;
    });
    if (chargeSort === "vencimento")
      return [...filtered].sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"));
    if (chargeSort === "maior") return [...filtered].sort((a, b) => b.amountCents - a.amountCents);
    if (chargeSort === "menor") return [...filtered].sort((a, b) => a.amountCents - b.amountCents);
    return filtered;
  }, [boletos, statusFilter, methodFilter, emailFilter, quickFilter, chargeSort, search]);

  return (
    <section aria-labelledby="boletos-office-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="boletos-office-title" className={xl2TitleCls}>
          Cobranças — Pix e cartão
        </h3>
        {isOwner && (
          <button
            type="button"
            className={primaryBtn}
            onClick={() => {
              setEditing(null);
              setPrefill(null);
              setShowForm(true);
              setNotice("");
            }}
          >
            Gerar cobrança automática
          </button>
        )}
      </div>
      <p className="mt-1 text-sm text-[var(--dim)]">
        A RCI não trabalha com boleto: as cobranças são só por{" "}
        <strong>Pix</strong> ou <strong>cartão</strong>. Informe a pessoa, a
        forma de pagamento, o valor e o vencimento: nas cobranças por Pix o
        site gera o QR Code na hora, e toda cobrança é enviada por e-mail,
        automaticamente, do e-mail oficial da RCI. Dá para dividir em
        parcelas mensais — cada parcela ganha o próprio vencimento e o
        próprio e-mail.
      </p>
      {!pixConfigured && (
        <p role="alert" className="mt-3 border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3 text-sm text-[var(--text)]">
          Para o site gerar o QR Code e o copia e cola Pix sozinho, cadastre
          a <strong>chave Pix CNPJ da RCI</strong> em Ajustes da loja: é só
          dela que o código sai. Sem ela, as cobranças por Pix saem sem o QR
          Code automático (as de cartão não são afetadas).
        </p>
      )}
      {(openBoletos.length > 0 || unpaidQuotes.length > 0) && (
        <div className="mt-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-sm" aria-label="Resumo do que falta receber">
          <h4 className={boldTitleCls}>
            O que falta receber
          </h4>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            <span className="border border-[var(--border)] px-3 py-1.5 font-semibold text-[var(--text)]">
              {openBoletos.length} cobrança(s) em aberto · {brl.format(openTotal / 100)}
            </span>
            {overdue.length > 0 && (
              <button
                type="button"
                className="bg-[var(--danger)] px-3 py-1.5 font-bold text-white"
                onClick={() => setQuickFilter("vencidas")}
                aria-label={`Ver as ${overdue.length} cobranças vencidas, total ${brl.format(overdueTotal / 100)}`}
              >
                {overdue.length} vencida(s) · {brl.format(overdueTotal / 100)} — ver
              </button>
            )}
            {dueSoon.length > 0 && (
              <button
                type="button"
                className="bg-[var(--gold-strong)] px-3 py-1.5 font-bold text-[#231a00]"
                onClick={() => setQuickFilter("semana")}
                aria-label={`Ver as ${dueSoon.length} cobranças que vencem em até 7 dias, total ${brl.format(dueSoonTotal / 100)}`}
              >
                {dueSoon.length} vence(m) em até 7 dias · {brl.format(dueSoonTotal / 100)} — ver
              </button>
            )}
            {unpaidQuotes.length > 0 && (
              <span className="border border-[var(--border)] px-3 py-1.5 font-semibold text-[var(--text)]">
                {unpaidQuotes.length} orçamento(s) sem cobrança
              </span>
            )}
          </div>
          {unpaidQuotes.length > 0 && (
            <ul className="mt-3 divide-y divide-[var(--border)]">
              {unpaidQuotes.map((q) => (
                <li key={q.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--text)]">
                      {q.customer}{" "}
                      <span className="text-sm font-normal text-[var(--dim)]">
                        · Orçamento {q.status.toLowerCase()}
                        {q.need ? ` · ${q.need}` : ""}
                      </span>
                    </p>
                    <p className="text-sm text-[var(--dim)]">
                      Total do orçamento: {brl.format(q.totalCents / 100)} ·
                      contato {q.contact}. Falta o e-mail da pessoa para a
                      cobrança sair automática.
                    </p>
                  </div>
                  {isOwner && (
                    <button
                      type="button"
                      className={primaryBtn}
                      aria-label={`Gerar cobrança do orçamento de ${q.customer}`}
                      onClick={() => {
                        setEditing(null);
                        setPrefill({
                          payerName: q.customer,
                          description: q.need
                            ? `Orçamento RCI — ${q.need}`
                            : "Orçamento RCI",
                          amountCents: q.totalCents,
                        });
                        setShowForm(true);
                        setNotice("");
                      }}
                    >
                      Gerar cobrança
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {boletos.length > 0 && (
        <div
          className="mt-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm"
          aria-label="Resumo do envio de e-mails das cobranças"
        >
          <p className="text-sm text-[var(--text)]">
            <span className="font-display font-bold">Envio de e-mails:</span>{" "}
            <span className="text-[var(--ok)] font-semibold">{emailCounts.enviado} enviado(s)</span>
            {" · "}
            {emailCounts.enviando} enviando
            {" · "}
            {emailCounts.naoEnviado} não enviado(s)
            {emailCounts.falhou > 0 && (
              <>
                {" · "}
                <button
                  type="button"
                  className="font-bold text-[var(--danger)] underline underline-offset-2"
                  onClick={() => setQuickFilter("email-falhou")}
                  aria-label={`Ver as ${emailCounts.falhou} cobranças com e-mail falhado`}
                >
                  {emailCounts.falhou} falhou(aram) — ver e reenviar
                </button>
              </>
            )}
          </p>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Cada cobrança abaixo mostra a situação do e-mail dela e o código
            da cobrança (RCI + número), que é o mesmo código que vai no Pix e
            no e-mail da pessoa.
          </p>
          {isOwner && emailCounts.falhou > 0 && (
            <button
              type="button"
              className={`${primaryBtn} mt-3`}
              disabled={resend.isPending}
              onClick={() => {
                boletos
                  .filter((b) => b.emailStatus === "Falhou")
                  .forEach((b) => resend.mutate(b.id));
              }}
              aria-label={`Reenviar todos os ${emailCounts.falhou} e-mails de cobrança que falharam`}
            >
              {resend.isPending
                ? "Reenviando…"
                : `Reenviar todos os e-mails falhados (${emailCounts.falhou})`}
            </button>
          )}
        </div>
      )}
      <div className="mt-4">
        <EmailInfoBox />
      </div>
      {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}

      {showForm && (
        <BoletoForm
          key={
            editing
              ? `edit-${editing.id}`
              : `new-${prefill ? `${prefill.payerName ?? ""}-${prefill.amountCents ?? 0}` : "blank"}`
          }
          boleto={editing}
          prefill={prefill}
          pixConfigured={pixConfigured}
          onClose={() => setShowForm(false)}
          onSaved={(msg) => {
            setShowForm(false);
            setEditing(null);
            setPrefill(null);
            setNotice(msg);
            invalidate();
            void queryClient.invalidateQueries({ queryKey: ["office-pending-charges"] });
          }}
        />
      )}

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filtros rápidos de cobranças">
        {(
          [
            { id: "", label: "Todas" },
            { id: "vencidas", label: "Vencidas" },
            { id: "semana", label: "Vencem em até 7 dias" },
            { id: "email-falhou", label: "E-mail falhou" },
          ] as const
        ).map((f) => (
          <button
            key={f.label}
            type="button"
            aria-pressed={quickFilter === f.id}
            onClick={() => setQuickFilter(f.id)}
            className={
              quickFilter === f.id
                ? chipBtnActive
                : chipBtn
            }
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className={labelCls}>
          Situação
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputCls} aria-label="Filtrar cobranças por situação">
            <option value="">Todas</option>
            <option value="Pendente">Pendente</option>
            <option value="Enviado">Enviado</option>
            <option value="Pago">Pago</option>
            <option value="Cancelado">Cancelado</option>
          </select>
        </label>
        <label className={labelCls}>
          Forma de pagamento
          <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className={inputCls} aria-label="Filtrar cobranças por forma de pagamento">
            <option value="">Todas</option>
            <option value="pix">Pix</option>
            <option value="cartao">Cartão</option>
          </select>
        </label>
        <label className={labelCls}>
          Situação do e-mail
          <select value={emailFilter} onChange={(e) => setEmailFilter(e.target.value)} className={inputCls} aria-label="Filtrar cobranças por situação do e-mail">
            <option value="">Todas</option>
            <option value="Enviado">Enviado</option>
            <option value="Enviando">Enviando</option>
            <option value="Falhou">Falhou</option>
            <option value="Não enviado">Não enviado</option>
          </select>
        </label>
        <label className={`${labelCls} min-w-52 flex-1`}>
          Buscar cobrança
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nome, e-mail, CPF ou descrição — pode escrever sem acento" className={inputCls} />
        </label>
        <label className={labelCls}>
          Ordenar
          <select value={chargeSort} onChange={(e) => setChargeSort(e.target.value as typeof chargeSort)} className={inputCls} aria-label="Ordenar cobranças">
            <option value="recentes">Mais recentes</option>
            <option value="vencimento">Vencimento mais próximo</option>
            <option value="maior">Maior valor</option>
            <option value="menor">Menor valor</option>
          </select>
        </label>
      </div>
      <SearchCountRow
        clearLabel="Limpar busca e filtros de cobranças"
        onClear={
          search.trim() !== "" || statusFilter !== "" || methodFilter !== "" || emailFilter !== "" || quickFilter !== "" || chargeSort !== "recentes"
            ? () => {
                setSearch("");
                setStatusFilter("");
                setMethodFilter("");
                setEmailFilter("");
                setQuickFilter("");
                setChargeSort("recentes");
              }
            : undefined
        }
      >
        {boletosQuery.isPending ? "Carregando…" : `${visible.length} de ${boletos.length} cobranças · Soma das exibidas: ${brl.format(visible.reduce((sum, b) => sum + b.amountCents, 0) / 100)}`}
      </SearchCountRow>
      {boletos.length > 0 && visible.length === 0 && (
        <p className="mt-3 text-sm text-[var(--dim)]">Nenhuma cobrança neste filtro. Toque em “Todas” para ver a lista completa.</p>
      )}

      {boletosQuery.isPending && <p className="mt-4 text-[var(--dim)]">Carregando cobranças…</p>}
      {boletosQuery.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar as cobranças.{" "}
          <button type="button" className="underline" onClick={() => void boletosQuery.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {!boletosQuery.isPending && !boletosQuery.isError && boletos.length === 0 && (
        <div className={emptyBoxCls}>
          <p className={lgTitleCls}>Nenhuma cobrança gerada</p>
          <p className={centerDimCls}>
            {isOwner
              ? "Use “Gerar cobrança automática” para criar a primeira cobrança: escolha a pessoa (os dados vêm do cadastro dela), a forma de pagamento (Pix ou cartão), o valor e o vencimento — ou divida em parcelas — e o site envia o e-mail sozinho."
              : "Quando um dono gerar a primeira cobrança, ela aparece aqui para você acompanhar."}
          </p>
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {visible.map((b) => (
          <li key={b.id} className={cardBoxCls}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className={boldTitleCls}>
                  {b.payerName}{" "}
                  {(() => {
                    const badge = dueBadge(b);
                    return badge ? (
                      <span className={`ml-1 px-2 py-0.5 align-middle text-xs font-bold ${badge.cls}`}>
                        {badge.text}
                      </span>
                    ) : null;
                  })()}
                </p>
                <p className="text-sm text-[var(--dim)]">
                  <span className="font-semibold text-[var(--text)]">
                    Código da cobrança: RCI{b.id}
                  </span>
                  {" · "}
                  {b.payerEmail}
                  {b.payerCpf && <> · CPF {b.payerCpf}</>}
                  {" · "}
                  {formatDateTime(b.createdAt)}
                  {b.dueDate && <> · Vence em {b.dueDate}</>}
                  {b.installmentNumber && b.installmentCount && (
                    <> · Parcela {b.installmentNumber} de {b.installmentCount}</>
                  )}
                </p>
              </div>
              <p className={lgTitleCls}>
                {brl.format(b.amountCents / 100)}
              </p>
            </div>
            {b.description && <p className="mt-1 text-sm text-[var(--text)]">{b.description}</p>}
            <p className="mt-1 text-sm text-[var(--text)]">
              <span className="font-semibold">Pagamento:</span>{" "}
              {b.paymentMethod === "cartao" ? "Cartão" : "Pix"}
            </p>
            {b.paymentMethod === "cartao" ? (
              <p className="mt-1 text-sm text-[var(--dim)]">
                Cobrança no cartão: a pessoa é orientada no e-mail a concluir
                o pagamento no cartão com a RCI.
              </p>
            ) : b.pixPayload ? (
              <PixPayment payload={b.pixPayload} payerName={b.payerName} />
            ) : b.pixKey ? (
              <p className="mt-2 break-all text-sm text-[var(--text)]">
                <span className="font-semibold">Chave Pix:</span> {b.pixKey}
              </p>
            ) : (
              <p className="mt-2 text-sm text-[var(--dim)]">
                Sem QR Code nesta cobrança: ela está sem o código Pix porque a
                chave Pix CNPJ não estava cadastrada quando ela foi gerada.
                Com a chave cadastrada em Ajustes da loja, use “Cobrar por
                e-mail” abaixo e o site gera o QR Code e o copia e cola dela.
              </p>
            )}
            <p className="mt-2 text-sm">
              <span className="font-semibold text-[var(--text)]">Situação:</span>{" "}
              <span className="text-[var(--dim)]">{b.status}</span>
              {" · "}
              <span className="font-semibold text-[var(--text)]">E-mail:</span>{" "}
              <span className={b.emailStatus === "Falhou" ? "text-[var(--danger)]" : b.emailStatus === "Enviado" ? "text-[var(--ok)]" : "text-[var(--dim)]"}>
                {b.emailStatus}
              </span>
              {b.sentAt && <span className="text-[var(--dim)]"> em {formatDateTime(b.sentAt)}</span>}
            </p>
            {b.emailNote && (
              <p className="mt-1 text-sm text-[var(--dim)]">{b.emailNote}</p>
            )}
            {b.emailStatus === "Enviando" && sendingMinutes(b) >= 3 && (
              <p className="mt-1 text-sm text-[var(--danger)]">
                O envio está travado há {sendingMinutes(b)} minutos, sem
                confirmação. Use “Reenviar e-mail” abaixo para tentar de novo.
              </p>
            )}
            {isOwner && (
            <div className="mt-3 flex flex-wrap gap-2">
              {b.emailStatus === "Falhou" && (
                <button
                  type="button"
                  className={primaryBtn}
                  aria-label={`Reenviar cobrança de ${b.payerName} por e-mail`}
                  onClick={() => resend.mutate(b.id)}
                  disabled={resend.isPending}
                >
                  Reenviar e-mail
                </button>
              )}
              {b.emailStatus === "Enviando" && sendingMinutes(b) >= 3 && (
                <button
                  type="button"
                  className={primaryBtn}
                  aria-label={`Reenviar cobrança de ${b.payerName} por e-mail (envio travado)`}
                  onClick={() => resend.mutate(b.id)}
                  disabled={resend.isPending}
                >
                  Reenviar e-mail
                </button>
              )}
              {b.emailStatus !== "Falhou" &&
                b.emailStatus !== "Enviando" &&
                (b.status === "Pendente" || b.status === "Enviado") && (
                  <button
                    type="button"
                    className={ghostBtn}
                    aria-label={`Cobrar ${b.payerName} de novo por e-mail`}
                    onClick={() => resend.mutate(b.id)}
                    disabled={resend.isPending}
                  >
                    Cobrar por e-mail
                  </button>
                )}
              {b.status !== "Pago" && (
                <button type="button" className={ghostBtn} aria-label={`Marcar cobrança de ${b.payerName} como paga`} onClick={() => setStatus.mutate({ id: b.id, status: "Pago" })}>
                  Marcar como pago
                </button>
              )}
              {b.status !== "Cancelado" && b.status !== "Pago" && (
                <button type="button" className={ghostBtn} aria-label={`Cancelar cobrança de ${b.payerName}`} onClick={() => setStatus.mutate({ id: b.id, status: "Cancelado" })}>
                  Cancelar
                </button>
              )}
              {b.status === "Cancelado" && (
                <button type="button" className={ghostBtn} aria-label={`Reabrir cobrança de ${b.payerName}`} onClick={() => setStatus.mutate({ id: b.id, status: "Pendente" })}>
                  Reabrir
                </button>
              )}
              <button
                type="button"
                className={ghostBtn}
                aria-label={`Editar cobrança de ${b.payerName}`}
                onClick={() => {
                  setEditing(b);
                  setShowForm(true);
                  setNotice("");
                }}
              >
                Editar
              </button>
              {confirmDeleteId === b.id ? (
                <>
                  <button
                    type="button"
                    className={alertDangerBoldCls}
                    aria-label={`Confirmar exclusão da cobrança de ${b.payerName}`}
                    onClick={() => remove.mutate(b.id)}
                  >
                    Confirmar exclusão
                  </button>
                  <button type="button" className={ghostBtn} onClick={() => setConfirmDeleteId(null)}>
                    Voltar
                  </button>
                </>
              ) : (
                <button type="button" className={ghostBtn} aria-label={`Excluir cobrança de ${b.payerName}`} onClick={() => setConfirmDeleteId(b.id)}>
                  Excluir
                </button>
              )}
            </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function BoletoForm({
  boleto,
  prefill,
  pixConfigured,
  onClose,
  onSaved,
}: {
  boleto: Boleto | null;
  prefill: BoletoPrefill | null;
  pixConfigured: boolean;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const peopleQuery = useQuery({
    queryKey: ["office-pending-charges"],
    queryFn: () => api.listPendingCharges({ officeToken: officeToken() }),
    enabled: !boleto,
  });
  const people = peopleQuery.data?.people ?? [];
  const [personId, setPersonId] = useState("");
  const [payerName, setPayerName] = useState(boleto?.payerName ?? prefill?.payerName ?? "");
  const [payerEmail, setPayerEmail] = useState(boleto?.payerEmail ?? prefill?.payerEmail ?? "");
  const [payerCpf, setPayerCpf] = useState(boleto?.payerCpf ?? prefill?.payerCpf ?? "");
  const [description, setDescription] = useState(boleto?.description ?? prefill?.description ?? "");
  const [amount, setAmount] = useState(
    boleto
      ? centsToInput(boleto.amountCents)
      : prefill?.amountCents != null
        ? centsToInput(prefill.amountCents)
        : "",
  );
  const [dueDate, setDueDate] = useState(boleto?.dueDate ?? "");
  const [installments, setInstallments] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "cartao">(
    boleto?.paymentMethod === "cartao" ? "cartao" : "pix",
  );
  const [error, setError] = useState("");

  function pickPerson(id: string) {
    setPersonId(id);
    const person = people.find((p) => String(p.id) === id);
    if (person) {
      setPayerName(person.name);
      setPayerEmail(person.email);
      if (person.cpf) setPayerCpf(person.cpf);
    }
  }

  const save = useMutation({
    mutationFn: async (amountCents: number): Promise<{ ids: number[]; emailQueued: boolean } | { ok: true }> => {
      const base = {
        payerName,
        payerEmail,
        payerCpf,
        description,
        amountCents,
        dueDate,
        paymentMethod,
        officeToken: officeToken(),
      };
      return boleto
        ? await api.updateBoleto({ ...base, id: boleto.id })
        : await api.createBoleto({ ...base, installments });
    },
    onSuccess: (data) =>
      onSaved(
        boleto
          ? "Cobrança atualizada. (Editar não reenvia o e-mail; use “Cobrar por e-mail” se precisar.)"
          : "emailQueued" in data && !data.emailQueued
            ? installments > 1
              ? `${installments} parcelas geradas, mas o envio de pelo menos um e-mail não começou: na lista, esse e-mail aparece como “Falhou” — use “Reenviar e-mail” nele.`
              : "Cobrança gerada, mas o envio do e-mail não começou: na lista, o e-mail dela aparece como “Falhou” — use “Reenviar e-mail” nela."
            : installments > 1
              ? `${installments} parcelas geradas, cada uma com seu vencimento, e o envio dos e-mails começou. A situação de cada e-mail aparece na lista e se atualiza sozinha — só considere enviado quando a lista mostrar “Enviado”.`
              : paymentMethod === "pix"
                ? "Cobrança gerada com QR Code Pix e o envio do e-mail começou. A situação do e-mail aparece na lista e se atualiza sozinha — só considere enviado quando a lista mostrar “Enviado”."
                : "Cobrança no cartão gerada e o envio do e-mail começou. A situação do e-mail aparece na lista e se atualiza sozinha — só considere enviado quando a lista mostrar “Enviado”.",
      ),
    onError: (e) => setError(e instanceof Error ? e.message : "Não foi possível salvar a cobrança."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!payerName.trim()) return setError("Informe o nome de quem vai pagar.");
    if (!payerEmail.includes("@")) return setError("Informe o e-mail de quem vai pagar.");
    const amountCents = parseBrlToCents(amount);
    if (amountCents == null) return setError("Digite o valor como 150,00.");
    if (!boleto && !dueDate)
      return setError(
        installments > 1
          ? "Informe a data de vencimento da primeira parcela."
          : "Informe a data de vencimento da cobrança.",
      );
    if (paymentMethod === "pix" && !pixConfigured)
      return setError(
        "Cadastre a chave Pix CNPJ da RCI em Ajustes da loja: o QR Code e o copia e cola só são gerados a partir da chave cadastrada lá — não existe chave Pix por cobrança.",
      );
    save.mutate(amountCents);
  }

  const totalCents = parseBrlToCents(amount);
  const perInstallment =
    !boleto && installments > 1 && totalCents != null
      ? Math.floor(totalCents / installments)
      : null;

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-[10px] border border-[var(--gold)] bg-[var(--surface)] shadow-sm px-4 py-4" aria-label={boleto ? "Editar cobrança" : "Gerar cobrança automática"}>
      <div className="flex items-center justify-between gap-3">
        <h4 className={lgTitleCls}>
          {boleto ? `Editar cobrança de ${boleto.payerName}` : "Nova cobrança automática"}
        </h4>
        <button type="button" onClick={onClose} aria-label="Fechar formulário de cobrança" className={ghostBtn}>
          Fechar
        </button>
      </div>
      {!boleto && (
        <p className="mt-2 text-sm text-[var(--dim)]">
          Escolha a pessoa cadastrada para o site puxar nome, e-mail e CPF
          dela, ou preencha na mão. A forma de pagamento é só Pix ou cartão —
          a RCI não emite boleto. Ao gerar, o site envia o e-mail sozinho;
          nas cobranças por Pix, ele cria o QR Code da cobrança na hora.
        </p>
      )}
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {!boleto && people.length > 0 && (
          <label className={`${labelCls} sm:col-span-2`}>
            Pessoa cadastrada (preenche os dados sozinho)
            <select value={personId} onChange={(e) => pickPerson(e.target.value)} className={inputCls} aria-label="Escolher pessoa cadastrada para preencher os dados">
              <option value="">Preencher na mão…</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.email}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={labelCls}>
          Nome de quem vai pagar
          <input {...FIELDS.createBoleto.payerName} value={payerName} onChange={(e) => setPayerName(e.target.value)} autoComplete="name" className={inputCls} />
        </label>
        <label className={labelCls}>
          E-mail de quem vai pagar
          <input {...FIELDS.createBoleto.payerEmail} type="email" value={payerEmail} onChange={(e) => setPayerEmail(e.target.value)} autoComplete="email" className={inputCls} />
        </label>
        <label className={labelCls}>
          CPF de quem vai pagar (opcional)
          <input {...FIELDS.createBoleto.payerCpf} value={payerCpf} onChange={(e) => setPayerCpf(formatCpfInput(e.target.value))} autoComplete="off" inputMode="numeric" placeholder="000.000.000-00" className={inputCls} />
        </label>
        <label className={labelCls}>
          Referente a (descrição)
          <input {...FIELDS.createBoleto.description} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Kit consultor, mensalidade, produto…" className={inputCls} />
        </label>
        <label className={labelCls}>
          {boleto || installments <= 1 ? "Valor em reais" : "Valor total em reais"}
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="150,00" maxLength={12} className={inputCls} aria-label="Valor da cobrança em reais" />
        </label>
        {!boleto && (
          <label className={labelCls}>
            Número de parcelas
            <select value={installments} onChange={(e) => setInstallments(Number(e.target.value))} className={inputCls} aria-label="Número de parcelas">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                <option key={n} value={n}>
                  {n === 1 ? "À vista (1 cobrança)" : `${n} parcelas mensais`}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={labelCls}>
          {!boleto && installments > 1 ? "Vencimento da primeira parcela" : "Data de vencimento"}
          <input {...FIELDS.createBoleto.dueDate} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} />
        </label>
        {perInstallment != null && (
          <p className="text-sm text-[var(--dim)] sm:col-span-2">
            Serão {installments} cobranças mensais de{" "}
            {brl.format(perInstallment / 100)} (a primeira parcela recebe o
            ajuste de centavos do total), cada uma com vencimento no mesmo dia
            do mês e e-mail de cobrança próprio
            {paymentMethod === "pix" ? ", com o próprio QR Code Pix" : ""}.
          </p>
        )}
        <label className={labelCls}>
          Forma de pagamento
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as "pix" | "cartao")} className={inputCls} aria-label="Forma de pagamento da cobrança">
            <option value="pix">Pix</option>
            <option value="cartao">Cartão</option>
          </select>
        </label>
        {paymentMethod === "pix" ? (
          <p className="text-sm text-[var(--dim)] sm:self-end sm:pb-2">
            {pixConfigured
              ? "O QR Code e o código copia e cola desta cobrança são gerados na hora, a partir da chave Pix CNPJ cadastrada em Ajustes da loja — é sempre ela, em toda cobrança."
              : "A chave Pix CNPJ ainda não está cadastrada em Ajustes da loja: sem ela, o site não gera QR Code nem copia e cola, e esta cobrança por Pix não pode ser gerada."}
          </p>
        ) : (
          <p className="text-sm text-[var(--dim)] sm:self-end sm:pb-2">
            No cartão, a pessoa recebe o e-mail da cobrança e conclui o
            pagamento no cartão com a RCI. A RCI não emite boleto.
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className={alertDangerMtCls}>
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={save.isPending} className={primaryBtn}>
          {save.isPending ? "Gerando…" : boleto ? "Salvar cobrança" : "Gerar e enviar por e-mail"}
        </button>
        <button type="button" onClick={onClose} className={ghostBtn}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

/* ---------------- Pedidos de código / recuperação ---------------- */

export function ResetRequestsSection() {
  const requestsQuery = useQuery({
    queryKey: ["office-reset-requests"],
    queryFn: () => api.listOfficeResetRequests({ officeToken: officeToken() }),
    // Enquanto algum envio de código está "Pendente", a lista se atualiza
    // sozinha até o envio confirmar ou falhar.
    refetchInterval: (query) => {
      const d = query.state.data;
      if (!d) return false;
      return d.requests.some((r) => r.status === "Pendente") ? 8000 : false;
    },
  });
  const [resetFilter, setResetFilter] = useState("");
  const [resetSearch, setResetSearch] = useState("");
  const allRequests = requestsQuery.data?.requests ?? [];
  const requests = allRequests.filter((r) => {
    if (resetFilter && r.status !== resetFilter) return false;
    // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e sem
    // maiúsculas dos dois lados, por todas as palavras.
    if (!matchesSearch(`${r.name} ${r.email}`, resetSearch)) return false;
    return true;
  });
  return (
    <section aria-labelledby="resets-office-title">
      <h3 id="resets-office-title" className={xl2TitleCls}>
        Códigos de acesso e recuperação
      </h3>
      <p className="mt-1 max-w-xl text-sm text-[var(--dim)]">
        Quando alguém pede recuperação de senha ou o primeiro acesso em
        “Minha conta”, o site gera um código de 6 números e envia
        automaticamente do e-mail oficial da RCI. Aqui você acompanha se o
        e-mail saiu e se o código foi usado. O código em si nunca aparece aqui.
      </p>
      <div className="mt-4">
        <EmailInfoBox />
      </div>
      {allRequests.length > 0 && (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className={labelCls}>
            Situação do envio
            <select value={resetFilter} onChange={(e) => setResetFilter(e.target.value)} className={inputCls} aria-label="Filtrar pedidos de código por situação">
              <option value="">Todas</option>
              <option value="Pendente">Pendente</option>
              <option value="Enviado">Enviado</option>
              <option value="Usado">Usado</option>
              <option value="Expirado">Expirado</option>
              <option value="Falhou">Falhou</option>
            </select>
          </label>
          <label className={`${labelCls} min-w-52 flex-1`}>
            Buscar pedido
            <input type="search" value={resetSearch} onChange={(e) => setResetSearch(e.target.value)} placeholder="Nome ou e-mail — pode escrever sem acento" className={inputCls} />
          </label>
        </div>
      )}
      {allRequests.length > 0 && (
        <SearchCountRow
          clearLabel="Limpar busca e filtros de pedidos de código"
          onClear={
            resetSearch.trim() !== "" || resetFilter !== ""
              ? () => {
                  setResetSearch("");
                  setResetFilter("");
                }
              : undefined
          }
        >
          {requests.length} de {allRequests.length} pedidos
          {allRequests.some((r) => r.status === "Falhou") &&
            ` · ${allRequests.filter((r) => r.status === "Falhou").length} envio(s) falharam — a pessoa pode pedir um código novo na Minha conta, sem esperar.`}
        </SearchCountRow>
      )}
      {requestsQuery.isPending && <p className="mt-4 text-[var(--dim)]">Carregando pedidos…</p>}
      {requestsQuery.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar os pedidos de código.{" "}
          <button type="button" className="underline" onClick={() => void requestsQuery.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {!requestsQuery.isPending && !requestsQuery.isError && allRequests.length === 0 && (
        <div className={emptyBoxCls}>
          <p className={lgTitleCls}>Nenhum pedido de código</p>
          <p className={centerDimCls}>
            Os pedidos feitos na página “Minha conta” aparecem aqui.
          </p>
        </div>
      )}
      {allRequests.length > 0 && requests.length === 0 && (
        <p className="mt-4 text-sm text-[var(--dim)]">Nenhum pedido neste filtro ou busca.</p>
      )}
      <ul className="mt-4 space-y-3">
        {requests.map((r) => (
          <li key={r.id} className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-3">
            <p className="font-semibold text-[var(--text)]">
              {r.name || r.email}{" "}
              <span className="text-sm font-normal text-[var(--dim)]">· {r.email}</span>
            </p>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Situação: {r.status} · Pedido em {formatDateTime(r.createdAt)} · Vale até {formatDateTime(r.expiresAt)}
            </p>
            {r.emailNote && <p className="mt-1 text-sm text-[var(--dim)]">{r.emailNote}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

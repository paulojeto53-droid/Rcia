import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { brl, BUSINESS_REFERRAL_STATUSES, formatDateTime, matchesSearch, officeToken, parseBrlToCents, type BusinessReferralStatus, emptyBoxCls, boldTitleCls, lgTitleCls, xl2TitleCls, centerDimCls } from "./lib";
import { cardCls as card, SearchCountRow, StatTile, ghostBtn, inputCls, labelCls, primaryBtn } from "./Escritorio";
import { FollowupHistory } from "./Historico";

type Referral = ApiResponse<
  typeof api,
  "listOfficeBusinessReferrals"
>["referrals"][number];

const FIELDS = actionFields<typeof Actions>();


function statusBadgeCls(status: string): string {
  if (status === "Contrato fechado") return "bg-[var(--ok)] text-white";
  if (status === "Não fechou") return "bg-[var(--surface-alt)] text-[var(--dim)]";
  if (status === "Novo") return "bg-[var(--gold-strong)] text-[#231a00]";
  return "bg-[var(--accent)] text-[var(--accent-text)]";
}

/* Indicações de negócios (B2B) recebidas pelo formulário da página Rede:
 * cada indicação chega aqui com status "Novo" e a equipe acompanha
 * mudando o status — Em contato, Em negociação, Contrato fechado ou Não
 * fechou — e anotando uma observação interna. Cada mudança de status
 * fica no histórico da indicação, com a data e quem mudou; quem indicou
 * vê esse histórico (só situações e datas, sem a observação interna) em
 * Minha conta. O dono responde por e-mail direto do cartão — para o
 * contato comercial quando ele é um e-mail, senão para quem indicou — e
 * o envio, com o estado real da entrega, também entra no histórico.
 * Quando o contrato fecha, o dono registra a venda do contrato (valor e
 * data) no próprio cartão da indicação: a venda entra nas vendas da rede
 * e gera as comissões pelas regras reais para quem indicou, usando só
 * os percentuais definidos pelos donos (hoje 0% — a definir —, então
 * nenhuma comissão é gerada enquanto eles não forem definidos). */

type Draft = { status: string; note: string; amount: string; saleDate: string };

function todayInput(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatSaleDate(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function NegociosSection() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const query = useQuery({
    queryKey: ["office-business-referrals"],
    queryFn: () => api.listOfficeBusinessReferrals({ officeToken: officeToken() }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-business-referrals"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
    void queryClient.invalidateQueries({ queryKey: ["office-network"] });
  };

  const draftOf = (r: Referral): Draft =>
    drafts[r.id] ?? {
      status: r.status,
      note: r.officeNote,
      amount: "",
      saleDate: todayInput(),
    };

  const save = useMutation({
    mutationFn: async (r: Referral) => {
      const draft = draftOf(r);
      // Valor do contrato só entra quando o dono preencheu o campo, a
      // situação é "Contrato fechado" e a venda ainda não foi registrada.
      let contractAmountCents: number | null = null;
      if (
        draft.status === "Contrato fechado" &&
        r.contractSaleId == null &&
        draft.amount.trim() !== ""
      ) {
        const cents = parseBrlToCents(draft.amount);
        if (cents == null) {
          throw new Error(
            `O valor do contrato de “${r.businessName}” não é um valor válido. Escreva o valor em reais, por exemplo 1.500,00 — ou apague o campo para só atualizar o acompanhamento.`,
          );
        }
        contractAmountCents = cents;
        if (draft.saleDate && draft.saleDate > todayInput()) {
          throw new Error("A data da venda do contrato não pode ser no futuro.");
        }
      }
      const saleDateOk =
        contractAmountCents != null && /^\d{4}-\d{2}-\d{2}$/.test(draft.saleDate)
          ? draft.saleDate
          : null;
      return await api.setBusinessReferralStatus({
        officeToken: officeToken(),
        id: r.id,
        status: draft.status as BusinessReferralStatus,
        officeNote: draft.note,
        contractAmountCents,
        ...(saleDateOk ? { contractSaleDate: saleDateOk } : {}),
      });
    },
    onSuccess: (data, r) => {
      if (data.saleAlreadyRegistered) {
        setNotice(
          `A venda do contrato de “${r.businessName}” já estava registrada — nada foi duplicado.`,
        );
      } else if (data.saleRegistered) {
        setNotice(
          data.commissionsCreated > 0
            ? `Venda do contrato de “${r.businessName}” registrada: ${data.commissionsCreated} ${data.commissionsCreated === 1 ? "comissão gerada" : "comissões geradas"} (${brl.format(data.totalCommissionCents / 100)}) para quem indicou e para a rede, pelas regras da árvore.`
            : `Venda do contrato de “${r.businessName}” registrada. Nenhuma comissão foi gerada porque os percentuais definidos pelos donos estão em 0% (a definir) — defina os percentuais em Rede e comissões para as próximas vendas gerarem comissão.`,
        );
      } else {
        setNotice(`Indicação de “${r.businessName}” atualizada.`);
      }
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[r.id];
        return next;
      });
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Não foi possível atualizar a indicação."),
  });

  const reply = useMutation({
    mutationFn: async (r: Referral) =>
      await api.replyToBusinessReferral({
        officeToken: officeToken(),
        referralId: r.id,
        message: (replyDrafts[r.id] ?? "").trim(),
      }),
    onSuccess: (data, r) => {
      setNotice(
        data.emailQueued
          ? `Resposta sobre “${r.businessName}” enviada para a fila do e-mail oficial da RCI, para ${data.recipientLabel} (${data.recipientEmail}). O estado real da entrega — enviando, enviado ou falhou, com o motivo — aparece no histórico da indicação.`
          : `A resposta sobre “${r.businessName}” foi registrada, mas o envio automático não começou. O motivo aparece no histórico da indicação; tente de novo.`,
      );
      setReplyDrafts((prev) => {
        const next = { ...prev };
        delete next[r.id];
        return next;
      });
      invalidate();
    },
    onError: (e) =>
      setNotice(
        e instanceof Error ? e.message : "Não foi possível enviar a resposta por e-mail.",
      ),
  });

  const d = query.data;
  const referrals = d?.referrals ?? [];
  // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e sem
  // maiúsculas dos dois lados, por todas as palavras.
  const visible = referrals.filter((r) => {
    if (filter && r.status !== filter) return false;
    if (
      !matchesSearch(
        `${r.businessName} ${r.contact} ${r.businessTypeLabel} ${r.referredByName} ${r.referredByCode}`,
        search,
      )
    )
      return false;
    return true;
  });

  return (
    <section aria-labelledby="negocios-office-title">
      <h3 id="negocios-office-title" className={xl2TitleCls}>
        Indicações de negócios (B2B)
      </h3>
      <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">
        Os negócios indicados pelo formulário da página Rede — maquininha,
        plataforma digital, seguro ou telecom — chegam aqui com a situação{" "}
        <strong className="text-[var(--text)]">Novo</strong>. Acompanhe cada
        um mudando a situação conforme o andamento: Em contato, Em
        negociação, Contrato fechado ou Não fechou. Cada mudança fica no{" "}
        <strong className="text-[var(--text)]">histórico</strong> da
        indicação, com a data — e quem indicou vê esse histórico (só as
        situações e as datas) em Minha conta, em “Minhas indicações de
        negócios”. Dá para <strong className="text-[var(--text)]">responder por e-mail direto daqui</strong>:
        para o contato comercial, quando ele é um e-mail, ou para quem
        indicou, pelo e-mail cadastrado — o envio sai do e-mail oficial da
        RCI e o estado da entrega fica no histórico. A observação é
        interna, só do Escritório — ela nunca aparece para quem indicou.
        Quando o
        contrato fechar, registre a <strong className="text-[var(--text)]">venda do contrato</strong>{" "}
        no próprio cartão da indicação — valor e data — e o site gera as
        comissões de quem indicou pelas regras da rede, com os percentuais
        definidos pelos donos.
      </p>

      {notice && (
        <p role="status" className="mt-3 text-sm text-[var(--dim)]">
          {notice}
        </p>
      )}
      {query.isPending && <p className="mt-4 text-[var(--dim)]">Carregando as indicações…</p>}
      {query.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar as indicações de negócios.{" "}
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}

      {d && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile value={d.total} label="indicações recebidas" />
            <StatTile value={d.newCount} label="novas, aguardando contato" />
            <StatTile value={d.inProgressCount} label="em contato ou negociação" />
            <StatTile value={d.closedCount} label="contratos fechados" />
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className={`${labelCls} min-w-52 flex-1`}>
              Buscar indicação
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Negócio, contato, tipo ou quem indicou — pode escrever sem acento"
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              Situação
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className={inputCls}
                aria-label="Filtrar indicações por situação"
              >
                <option value="">Todas</option>
                {BUSINESS_REFERRAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {referrals.length > 0 && (
            <SearchCountRow
              className="mt-3"
              clearLabel="Limpar busca e filtros de indicações de negócios"
              onClear={
                search.trim() !== "" || filter !== ""
                  ? () => {
                      setSearch("");
                      setFilter("");
                    }
                  : undefined
              }
            >
              {visible.length} de {referrals.length}{" "}
              {referrals.length === 1 ? "indicação" : "indicações"}
              {(search.trim() !== "" || filter !== "") && " nesta busca"}
            </SearchCountRow>
          )}

          {referrals.length === 0 ? (
            <div className={emptyBoxCls}>
              <p className={lgTitleCls}>
                Nenhuma indicação de negócio ainda
              </p>
              <p className={centerDimCls}>
                Quando alguém indicar um negócio pelo formulário da página
                Rede — nome do negócio, contato comercial, tipo e o código de
                quem indicou —, a indicação aparece aqui para acompanhamento.
                Nenhum negócio é inventado: só entra o que foi indicado de
                verdade.
              </p>
            </div>
          ) : visible.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--dim)]">Nenhuma indicação neste filtro.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {visible.map((r) => {
                const draft = draftOf(r);
                const dirty =
                  draft.status !== r.status ||
                  draft.note !== r.officeNote ||
                  (draft.status === "Contrato fechado" &&
                    r.contractSaleId == null &&
                    draft.amount.trim() !== "");
                const whatsappDigits = r.contact.replace(/\D/g, "");
                return (
                  <li key={r.id} className={card}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-52 flex-1">
                        <p className={boldTitleCls}>{r.businessName}</p>
                        <p className="mt-0.5 text-sm text-[var(--dim)]">
                          {r.businessTypeLabel} · contato comercial: {r.contact}
                        </p>
                        <p className="mt-0.5 text-sm text-[var(--dim)]">
                          Indicado por{" "}
                          <strong className="text-[var(--text)]">
                            {r.referredByName}
                            {r.referredByRoleLabel ? ` (${r.referredByRoleLabel})` : ""}
                          </strong>{" "}
                          · código {r.referredByCode} · em {formatDateTime(r.createdAt)}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 text-xs font-extrabold ${statusBadgeCls(r.status)}`}>
                        {r.status}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className={labelCls}>
                        Situação do acompanhamento
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [r.id]: { ...draft, status: e.target.value },
                            }))
                          }
                          className={inputCls}
                          aria-label={`Situação da indicação de ${r.businessName}`}
                        >
                          {BUSINESS_REFERRAL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className={labelCls}>
                        Observação interna (só do Escritório)
                        <input
                          value={draft.note}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [r.id]: { ...draft, note: e.target.value },
                            }))
                          }
                          maxLength={500}
                          placeholder="Ex.: falei com o dono, retorno na sexta"
                          className={inputCls}
                          aria-label={`Observação interna da indicação de ${r.businessName}`}
                        />
                      </label>
                    </div>
                    {r.contractSaleId != null ? (
                      <div className="mt-3 rounded-[10px] bg-[var(--gold-soft)] px-3 py-3">
                        <p className="text-sm font-bold text-[var(--text)]">
                          Venda do contrato registrada:{" "}
                          {r.contractSaleAmountCents != null
                            ? brl.format(r.contractSaleAmountCents / 100)
                            : ""}
                          {r.contractSaleDate
                            ? ` · em ${formatSaleDate(r.contractSaleDate)}`
                            : ""}
                        </p>
                        <p className="mt-0.5 text-sm text-[var(--dim)]">
                          {r.contractCommissionsCount > 0
                            ? `${r.contractCommissionsCount} ${r.contractCommissionsCount === 1 ? "comissão gerada" : "comissões geradas"} (${brl.format(r.contractCommissionsTotalCents / 100)}) — acompanhe e marque como recebida em Rede e comissões.`
                            : "Nenhuma comissão foi gerada por esta venda: os percentuais definidos pelos donos estão em 0% (a definir). A venda fica registrada nas vendas da rede."}
                        </p>
                      </div>
                    ) : (
                      draft.status === "Contrato fechado" && (
                        <div className="mt-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 py-3">
                          <p className="font-display text-sm font-bold text-[var(--text)]">
                            Registrar a venda deste contrato
                          </p>
                          <p className="mt-0.5 text-sm text-[var(--dim)]">
                            Preencha o valor e a data do contrato fechado e
                            salve: a venda entra nas vendas da rede e gera as
                            comissões de quem indicou ({r.referredByName})
                            pelas regras da árvore, com os percentuais
                            definidos pelos donos em Rede e comissões — hoje
                            em 0% (a definir), então nenhuma comissão é
                            gerada enquanto eles não forem definidos. Sem
                            preencher o valor, o salvar só atualiza o
                            acompanhamento e a venda pode ser registrada
                            depois.
                          </p>
                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label className={labelCls}>
                              Valor do contrato (R$)
                              <input
                                inputMode="decimal"
                                value={draft.amount}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [r.id]: { ...draft, amount: e.target.value },
                                  }))
                                }
                                placeholder="Ex.: 1.500,00"
                                className={inputCls}
                                aria-label={`Valor do contrato de ${r.businessName}`}
                              />
                            </label>
                            <label className={labelCls}>
                              Data da venda do contrato
                              <input
                                type="date"
                                value={draft.saleDate}
                                max={todayInput()}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [r.id]: { ...draft, saleDate: e.target.value },
                                  }))
                                }
                                className={inputCls}
                                aria-label={`Data da venda do contrato de ${r.businessName}`}
                              />
                            </label>
                          </div>
                        </div>
                      )
                    )}
                    <FollowupHistory events={r.history} />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!dirty || save.isPending}
                        onClick={() => save.mutate(r)}
                        className={primaryBtn}
                      >
                        {save.isPending ? "Salvando…" : "Salvar acompanhamento"}
                      </button>
                      {whatsappDigits.length >= 10 && (
                        <a
                          href={`https://wa.me/${whatsappDigits.length >= 12 ? whatsappDigits : `55${whatsappDigits}`}?text=${encodeURIComponent(`Olá! Falo da RCI — Rede de Consumo Inteligente — sobre o negócio ${r.businessName}, indicado para ${r.businessTypeLabel.toLowerCase()}. Podemos conversar?`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className={ghostBtn}
                        >
                          Chamar o contato no WhatsApp
                        </a>
                      )}
                    </div>
                    {r.replyEmail ? (
                      <div className="mt-3 border-t border-[var(--border)] pt-3">
                        <label className={labelCls}>
                          Responder por e-mail — vai para {r.replyEmailLabel}:{" "}
                          {r.replyEmail}
                          <textarea
                            {...FIELDS.replyToBusinessReferral.message}
                            value={replyDrafts[r.id] ?? ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [r.id]: e.target.value,
                              }))
                            }
                            rows={3}
                            placeholder="Escreva a mensagem. Ela sai do e-mail oficial da RCI."
                            className={inputCls}
                            aria-label={`Resposta por e-mail sobre a indicação de ${r.businessName}`}
                          />
                        </label>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={
                              !(replyDrafts[r.id] ?? "").trim() || reply.isPending
                            }
                            onClick={() => reply.mutate(r)}
                            className={primaryBtn}
                          >
                            {reply.isPending
                              ? "Enviando…"
                              : "Enviar resposta por e-mail"}
                          </button>
                        </div>
                        <p className="mt-1.5 text-xs text-[var(--dim)]">
                          O envio é automático, do e-mail oficial da RCI, e
                          fica registrado no histórico com o estado real da
                          entrega.
                        </p>
                      </div>
                    ) : (
                      <p className="mt-3 border-t border-[var(--border)] pt-3 text-sm text-[var(--dim)]">
                        Sem e-mail para responder nesta indicação: o contato
                        comercial informado não é um e-mail e quem indicou
                        não tem e-mail cadastrado. Use o WhatsApp do contato
                        comercial, quando houver número.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

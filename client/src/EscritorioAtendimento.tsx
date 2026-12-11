import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { SUPPORT_TICKET_STATUSES, formatDateTime, matchesSearch, officeToken, type SupportTicketStatus, emptyBoxCls, boldTitleCls, lgTitleCls, xl2TitleCls, centerDimCls } from "./lib";
import { cardCls as card, SearchCountRow, StatTile, inputCls, labelCls, primaryBtn } from "./Escritorio";
import { FollowupHistory } from "./Historico";

type Ticket = ApiResponse<
  typeof api,
  "listOfficeSupportTickets"
>["tickets"][number];

const FIELDS = actionFields<typeof Actions>();


function statusBadgeCls(status: string): string {
  if (status === "Resolvido") return "bg-[var(--ok)] text-white";
  if (status === "Novo") return "bg-[var(--gold-strong)] text-[#231a00]";
  return "bg-[var(--accent)] text-[var(--accent-text)]";
}

/* Atendimentos recebidos pelo formulário de contato da Central de Ajuda:
 * cada mensagem chega aqui com status "Novo" e a equipe acompanha
 * mudando o status — Em atendimento ou Resolvido — e anotando uma
 * observação interna. Cada mudança de status fica no histórico do
 * atendimento, com a data e quem mudou; a pessoa que escreveu vê esse
 * histórico (só situações e datas, sem a observação interna) na Central
 * de Ajuda e na Minha conta. A resposta à pessoa é escrita aqui mesmo e
 * sai por e-mail do e-mail oficial da RCI, com o estado real da entrega
 * registrado no histórico. Nenhum atendimento é inventado: só entra o
 * que foi enviado de verdade pelo formulário. */
export function AtendimentoSection() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [drafts, setDrafts] = useState<
    Record<number, { status: string; note: string }>
  >({});
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const query = useQuery({
    queryKey: ["office-support-tickets"],
    queryFn: () => api.listOfficeSupportTickets({ officeToken: officeToken() }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-support-tickets"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
  };

  const save = useMutation({
    mutationFn: async (t: Ticket) => {
      const draft = drafts[t.id] ?? { status: t.status, note: t.officeNote };
      return await api.setSupportTicketStatus({
        officeToken: officeToken(),
        id: t.id,
        status: draft.status as SupportTicketStatus,
        officeNote: draft.note,
      });
    },
    onSuccess: (_data, t) => {
      setNotice(`Atendimento de “${t.name}” atualizado.`);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[t.id];
        return next;
      });
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Não foi possível atualizar o atendimento."),
  });

  const reply = useMutation({
    mutationFn: async (t: Ticket) =>
      await api.replyToSupportTicket({
        officeToken: officeToken(),
        ticketId: t.id,
        message: (replyDrafts[t.id] ?? "").trim(),
      }),
    onSuccess: (data, t) => {
      setNotice(
        data.emailQueued
          ? `Resposta para ${t.email} enviada para a fila do e-mail oficial da RCI. O estado real da entrega — enviando, enviado ou falhou, com o motivo — aparece no histórico do atendimento.`
          : `A resposta para ${t.email} foi registrada, mas o envio automático não começou. O motivo aparece no histórico do atendimento; tente de novo.`,
      );
      setReplyDrafts((prev) => {
        const next = { ...prev };
        delete next[t.id];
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
  const tickets = d?.tickets ?? [];
  // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e sem
  // maiúsculas dos dois lados, por todas as palavras.
  const visible = tickets.filter((t) => {
    if (filter && t.status !== filter) return false;
    if (!matchesSearch(`${t.name} ${t.email} ${t.subject} ${t.message}`, search))
      return false;
    return true;
  });

  return (
    <section aria-labelledby="atendimento-office-title">
      <h3 id="atendimento-office-title" className={xl2TitleCls}>
        Atendimento
      </h3>
      <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">
        As mensagens enviadas pelo formulário de contato da Central de Ajuda
        chegam aqui com a situação <strong className="text-[var(--text)]">Novo</strong>.
        Acompanhe cada uma mudando a situação conforme o andamento: Em
        atendimento, enquanto a equipe cuida do caso, e Resolvido, quando
        estiver concluído. Cada mudança fica no <strong className="text-[var(--text)]">histórico</strong> do
        atendimento, com a data — e a pessoa que escreveu vê esse histórico
        (só as situações e as datas) na Central de Ajuda e na Minha conta.
        Responda à pessoa <strong className="text-[var(--text)]">direto daqui, por e-mail</strong>:
        a resposta sai do e-mail oficial da RCI para o e-mail que ela
        informou, e o estado da entrega fica no histórico. A observação é
        interna, só do Escritório — ela nunca aparece para a pessoa.
      </p>

      {notice && (
        <p role="status" className="mt-3 text-sm text-[var(--dim)]">
          {notice}
        </p>
      )}
      {query.isPending && <p className="mt-4 text-[var(--dim)]">Carregando os atendimentos…</p>}
      {query.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar os atendimentos.{" "}
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}

      {d && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile value={d.total} label="atendimentos recebidos" />
            <StatTile value={d.newCount} label="novos, aguardando atendimento" />
            <StatTile value={d.inProgressCount} label="em atendimento" />
            <StatTile value={d.resolvedCount} label="resolvidos" />
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className={`${labelCls} min-w-52 flex-1`}>
              Buscar atendimento
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nome, e-mail, assunto ou palavra da mensagem — pode escrever sem acento"
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              Situação
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className={inputCls}
                aria-label="Filtrar atendimentos por situação"
              >
                <option value="">Todas</option>
                {SUPPORT_TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {tickets.length > 0 && (
            <SearchCountRow
              className="mt-3"
              clearLabel="Limpar busca e filtros de atendimentos"
              onClear={
                search.trim() !== "" || filter !== ""
                  ? () => {
                      setSearch("");
                      setFilter("");
                    }
                  : undefined
              }
            >
              {visible.length} de {tickets.length}{" "}
              {tickets.length === 1 ? "atendimento" : "atendimentos"}
              {(search.trim() !== "" || filter !== "") && " nesta busca"}
            </SearchCountRow>
          )}

          {tickets.length === 0 ? (
            <div className={emptyBoxCls}>
              <p className={lgTitleCls}>
                Nenhum atendimento ainda
              </p>
              <p className={centerDimCls}>
                Quando alguém escrever pelo formulário de contato da Central
                de Ajuda — nome, e-mail, assunto e mensagem —, o atendimento
                aparece aqui para acompanhamento. Nenhuma mensagem é
                inventada: só entra o que foi enviado de verdade.
              </p>
            </div>
          ) : visible.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--dim)]">Nenhum atendimento neste filtro.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {visible.map((t) => {
                const draft = drafts[t.id] ?? { status: t.status, note: t.officeNote };
                const dirty = draft.status !== t.status || draft.note !== t.officeNote;
                return (
                  <li key={t.id} className={card}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-52 flex-1">
                        <p className={boldTitleCls}>{t.subject}</p>
                        <p className="mt-0.5 text-sm text-[var(--dim)]">
                          De <strong className="text-[var(--text)]">{t.name}</strong> · {t.email} · em{" "}
                          {formatDateTime(t.createdAt)}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 text-xs font-extrabold ${statusBadgeCls(t.status)}`}>
                        {t.status}
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text)]">
                      {t.message}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className={labelCls}>
                        Situação do atendimento
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [t.id]: { status: e.target.value, note: draft.note },
                            }))
                          }
                          className={inputCls}
                          aria-label={`Situação do atendimento de ${t.name}`}
                        >
                          {SUPPORT_TICKET_STATUSES.map((s) => (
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
                              [t.id]: { status: draft.status, note: e.target.value },
                            }))
                          }
                          maxLength={500}
                          placeholder="Ex.: respondi por e-mail, aguardando retorno"
                          className={inputCls}
                          aria-label={`Observação interna do atendimento de ${t.name}`}
                        />
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!dirty || save.isPending}
                        onClick={() => save.mutate(t)}
                        className={primaryBtn}
                      >
                        {save.isPending ? "Salvando…" : "Salvar acompanhamento"}
                      </button>
                    </div>
                    <FollowupHistory events={t.history} />
                    <div className="mt-3 border-t border-[var(--border)] pt-3">
                      <label className={labelCls}>
                        Responder por e-mail para {t.email}
                        <textarea
                          {...FIELDS.replyToSupportTicket.message}
                          value={replyDrafts[t.id] ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [t.id]: e.target.value,
                            }))
                          }
                          rows={3}
                          placeholder="Escreva a resposta para a pessoa. Ela sai do e-mail oficial da RCI, com o assunto “Re: assunto — RCI”."
                          className={inputCls}
                          aria-label={`Resposta por e-mail para ${t.name}`}
                        />
                      </label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={
                            !(replyDrafts[t.id] ?? "").trim() || reply.isPending
                          }
                          onClick={() => reply.mutate(t)}
                          className={primaryBtn}
                        >
                          {reply.isPending
                            ? "Enviando…"
                            : "Enviar resposta por e-mail"}
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-[var(--dim)]">
                        O envio é automático, do e-mail oficial da RCI, e fica
                        registrado no histórico com o estado real da entrega.
                      </p>
                    </div>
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

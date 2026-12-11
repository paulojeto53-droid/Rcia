import { formatDateTime } from "./lib";

export type PublicHistoryEntry = { status: string; changedAt: string };

export type OfficeHistoryEvent = {
  id: number;
  kind: string;
  fromStatus: string;
  toStatus: string;
  detail: string;
  recipient: string;
  actorName: string;
  emailStatus: string;
  emailFailureReason: string;
  emailNote: string;
  createdAt: string;
};

/* Histórico público da situação (Central de Ajuda e Minha conta): só as
 * situações com a data de cada mudança, na ordem em que aconteceram. A
 * observação interna do Escritório nunca chega até aqui — o servidor só
 * devolve situação e data. */
export function StatusHistory({
  entries,
}: {
  entries: PublicHistoryEntry[];
}) {
  if (entries.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-sm font-bold text-[var(--text)]">
        Histórico da situação
      </p>
      <ol className="mt-1.5 space-y-1 border-l-2 border-[var(--border)] pl-3">
        {entries.map((e, i) => (
          <li key={`${e.changedAt}-${i}`} className="text-sm leading-relaxed">
            <span className="font-semibold text-[var(--text)]">{e.status}</span>{" "}
            <span className="text-[var(--dim)]">
              · em {formatDateTime(e.changedAt)}
              {i === 0 ? " (recebido)" : ""}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function emailStateLabel(ev: OfficeHistoryEvent): string {
  if (ev.emailStatus === "Enviado") return "enviado";
  if (ev.emailStatus === "Enviando") return "enviando…";
  if (ev.emailStatus === "Falhou") return "o envio falhou";
  return ev.emailStatus;
}

/* Histórico completo do acompanhamento, só do Escritório: cada mudança
 * de situação com data e quem mudou, e cada resposta por e-mail enviada
 * daqui, com destinatário, assunto e o estado real da entrega. */
export function FollowupHistory({ events }: { events: OfficeHistoryEvent[] }) {
  if (events.length === 0) return null;
  return (
    <div className="mt-3 border-t border-[var(--border)] pt-3">
      <p className="text-sm font-bold text-[var(--text)]">
        Histórico do acompanhamento
      </p>
      <ol className="mt-1.5 space-y-1.5 border-l-2 border-[var(--border)] pl-3">
        {events.map((ev) =>
          ev.kind === "status" ? (
            <li key={ev.id} className="text-sm leading-relaxed text-[var(--dim)]">
              <span className="font-semibold text-[var(--text)]">
                {ev.fromStatus
                  ? `${ev.fromStatus} → ${ev.toStatus}`
                  : ev.toStatus}
              </span>{" "}
              · em {formatDateTime(ev.createdAt)}
              {ev.fromStatus === "" ? " (recebido)" : ""}
              {ev.actorName ? ` · por ${ev.actorName}` : ""}
            </li>
          ) : (
            <li key={ev.id} className="text-sm leading-relaxed text-[var(--dim)]">
              <span className="font-semibold text-[var(--text)]">
                Resposta por e-mail
              </span>{" "}
              para {ev.recipient}
              {ev.detail ? ` · assunto “${ev.detail}”` : ""} · em{" "}
              {formatDateTime(ev.createdAt)}
              {ev.actorName ? ` · por ${ev.actorName}` : ""}
              <span className="block">
                Estado do envio:{" "}
                <strong className="text-[var(--text)]">
                  {emailStateLabel(ev)}
                </strong>
                {ev.emailStatus === "Falhou" && ev.emailNote
                  ? ` — motivo registrado: ${ev.emailNote}`
                  : ""}
              </span>
            </li>
          ),
        )}
      </ol>
    </div>
  );
}

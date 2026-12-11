import { useQuery } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import { formatDateTime } from "./lib";

export type EmailReason = ApiResponse<
  typeof api,
  "getEmailServiceStatus"
>["reason"];

/**
 * Explicação clara e específica do motivo de uma falha de envio de e-mail,
 * a partir do motivo REAL classificado pelo servidor (que lê a nota que a
 * tarefa de envio gravou). Nunca inventa: motivo "other" mostra a nota
 * registrada, sem enfeite; sem motivo, não renderiza nada.
 */
export function EmailFailureHelp({
  reason,
  note,
  officialEmail,
}: {
  reason: EmailReason;
  note?: string;
  officialEmail?: string;
}) {
  if (!reason) return null;
  const official = officialEmail || "o e-mail oficial da RCI";
  return (
    <span className="mt-2 block">
      {reason === "not_connected" && (
        <span className="block">
          <strong>Motivo: o e-mail oficial ainda não está conectado para envio.</strong>{" "}
          Os e-mails automáticos saem de {official}, e essa conta ainda não
          está conectada ao envio — por isso nenhum código chega por e-mail
          por enquanto. Isso é uma configuração da RCI: quem é dono conecta
          a conta oficial no Escritório, em Cobranças (botão “Conectar a
          conta oficial no Gmail”); depois de conectar, peça um código novo
          aqui. Se você não é dono, avise a RCI pelo atendimento.
        </span>
      )}
      {reason === "permission" && (
        <span className="block">
          <strong>Motivo: a permissão de envio de e-mails ainda não foi liberada.</strong>{" "}
          O envio automático foi barrado porque o envio de e-mails do site
          ainda não foi permitido na conta conectada. Quem administra a
          conta precisa liberar o envio (aprovar o cartão de autorização do
          Gmail quando ele aparecer, ou permitir o envio nas permissões da
          conta). Depois de liberar, peça um código novo aqui.
        </span>
      )}
      {reason === "stuck" && (
        <span className="block">
          <strong>Motivo: o envio automático travou e não confirmou.</strong>{" "}
          Nenhum e-mail chegou. Peça um código novo para tentar de novo —
          não precisa esperar.
        </span>
      )}
      {reason === "other" && (
        <span className="block">
          <strong>Motivo registrado no envio:</strong>{" "}
          {note || "o envio automático falhou."} Peça um código novo para
          tentar de novo; se continuar falhando, avise a RCI pelo
          atendimento.
        </span>
      )}
      {note && reason !== "other" && (
        <span className="mt-1 block text-xs opacity-80">
          Detalhe registrado no envio: {note}
        </span>
      )}
    </span>
  );
}

/**
 * Faixa de situação dos e-mails automáticos, mostrada nas telas que pedem
 * código por e-mail (entrada do Escritório e recuperação de senha da Minha
 * conta). Diz de qual e-mail os códigos saem e, quando o ÚLTIMO envio
 * registrado terminou em falha, avisa na hora — com o motivo classificado
 * (conta oficial não conectada, permissão de envio não liberada, envio
 * travado ou outro) — para ninguém ficar esperando um código que não pode
 * chegar. Tudo vem de resultados reais gravados pelos envios; enquanto a
 * situação carrega ou nunca houve envio, mostra só a linha do remetente.
 */
export function EmailServiceBanner() {
  const statusQuery = useQuery({
    queryKey: ["email-service-status"],
    queryFn: () => api.getEmailServiceStatus({}),
    staleTime: 60_000,
  });
  const data = statusQuery.data;
  if (!data) return null;
  const official = data.officialEmail;
  if (data.state === "problem") {
    const headline =
      data.reason === "not_connected"
        ? "Aviso: os e-mails automáticos estão parados — conta oficial não conectada"
        : data.reason === "permission"
          ? "Aviso: os e-mails automáticos estão parados — permissão de envio não liberada"
          : data.reason === "stuck"
            ? "Aviso: um envio automático travou"
            : "Aviso: o último envio automático falhou";
    return (
      <div
        role="alert"
        className="mt-4 border border-[var(--danger)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)]"
      >
        <p className="font-display font-bold">{headline}</p>
        <p className="mt-1">
          Os códigos deste site são enviados automaticamente de{" "}
          <strong>{official}</strong>. No último envio registrado
          {data.lastResultAt && <> ({formatDateTime(data.lastResultAt)})</>},
          o e-mail <strong>não saiu</strong> — se você pedir um código
          agora, ele pode não chegar até isso ser resolvido.
        </p>
        <EmailFailureHelp
          reason={data.reason}
          note={data.note}
          officialEmail={official}
        />
        {data.reason === "not_connected" && data.gmailConnectUrl && (
          <a
            href={data.gmailConnectUrl}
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
  return (
    <p role="status" className="mt-4 border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)]">
      Os códigos são enviados automaticamente do e-mail oficial da RCI (
      {official}).
      {data.state === "ok" && data.lastResultAt && (
        <>
          {" "}
          O último envio registrado, em {formatDateTime(data.lastResultAt)},
          saiu normalmente.
        </>
      )}
      {data.state === "unknown" && (
        <>
          {" "}
          Se um código não chegar, esta tela mostra aqui mesmo o estado real
          do envio — enviado, enviando ou falhou, com o motivo.
        </>
      )}
    </p>
  );
}

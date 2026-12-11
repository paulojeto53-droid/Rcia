import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, TriangleAlert } from "lucide-react";

/**
 * Mostra o QR Code Pix de uma cobrança (desenhado na hora a partir do código
 * Pix copia e cola gerado pelo servidor) e o botão de copiar o código.
 * O QR Code vai grande e centralizado no telefone, e o aviso de conferir
 * recebedor e valor no banco aparece em caixa de alerta, antes do código.
 */
export function PixPayment({
  payload,
  payerName,
  amountCents,
}: {
  payload: string;
  payerName: string;
  amountCents?: number;
}) {
  const [src, setSrc] = useState("");
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const amountLabel =
    typeof amountCents === "number" && amountCents > 0
      ? new Intl.NumberFormat("pt-BR", {
          style: "currency",
          currency: "BRL",
        }).format(amountCents / 100)
      : "";

  // O selo "Código copiado" some sozinho depois de alguns segundos.
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(t);
  }, [copied]);

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(payload, { width: 400, margin: 1 })
      .then((url) => {
        if (alive) setSrc(url);
      })
      .catch(() => {
        if (alive) setSrc("");
      });
    return () => {
      alive = false;
    };
  }, [payload]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      return;
    } catch {
      const input = inputRef.current;
      if (input) {
        input.focus();
        input.select();
        try {
          document.execCommand("copy");
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }
    }
  }

  return (
    <div className="mt-3 border-2 border-[var(--accent)] bg-[var(--surface-alt)] px-4 py-4">
      <p className="text-center font-display text-lg font-extrabold text-[var(--text)] sm:text-left">
        Pagar com Pix agora
        {amountLabel && <> — {amountLabel}</>}
      </p>
      <p className="mt-1 text-center text-sm text-[var(--dim)] sm:text-left">
        Escaneie o QR Code com o aplicativo do seu banco, ou copie o código
        Pix abaixo e cole na opção “Pix copia e cola” do banco.
      </p>
      <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        {src ? (
          <img
            src={src}
            alt={`QR Code Pix da cobrança de ${payerName}`}
            width={200}
            height={200}
            className="h-[200px] w-[200px] shrink-0 bg-white p-2"
          />
        ) : (
          <p className="flex h-[200px] w-[200px] shrink-0 items-center justify-center bg-white px-3 text-center text-sm text-[var(--dim)]">
            Gerando QR Code…
          </p>
        )}
        <div className="w-full min-w-0 flex-1">
          <p className="flex items-start gap-2 border-2 border-[var(--gold-strong)] bg-[var(--gold-soft)] px-3 py-2.5 text-sm font-semibold text-[var(--text)]">
            <TriangleAlert size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--gold)]" />
            <span>
              Antes de confirmar no aplicativo do banco, confira: o
              recebedor deve ser a <strong>RCI</strong>
              {amountLabel && (
                <>
                  {" "}e o valor, <strong>{amountLabel}</strong>
                </>
              )}
              . Se aparecer outro nome ou outro valor, <strong>não pague</strong>{" "}
              e fale com a RCI.
            </span>
          </p>
          <label className="mt-3 block">
            <span className="text-sm font-bold text-[var(--text)]">
              Pix copia e cola
            </span>
            <input
              ref={inputRef}
              readOnly
              value={payload}
              onFocus={(e) => e.target.select()}
              aria-label="Código Pix copia e cola"
              className="mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 text-sm text-[var(--text)]"
            />
          </label>
          <button
            type="button"
            onClick={copy}
            aria-label="Copiar código Pix copia e cola"
            className="mt-2 inline-flex w-full items-center justify-center gap-2 bg-[var(--accent)] px-4 py-3 font-display text-base font-bold text-[var(--accent-text)] sm:w-auto"
          >
            {copied ? (
              <Check size={18} aria-hidden="true" />
            ) : (
              <Copy size={18} aria-hidden="true" />
            )}
            {copied ? "Código copiado" : "Copiar código Pix"}
          </button>
        </div>
      </div>
    </div>
  );
}

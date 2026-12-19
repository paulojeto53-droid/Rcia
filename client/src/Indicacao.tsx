import { useEffect, useState } from "react";
import { Check, Copy, Link2, Share2 } from "lucide-react";
import { referralLink } from "./lib";
import { inviteText } from "./Materiais";

/**
 * Caixa do link de indicação — o lugar ÚNICO e bem visível onde cada
 * pessoa (dono no Escritório, afiliado/consultor/consumidor na Minha
 * conta, e quem acabou de se cadastrar) acha, copia e envia o próprio
 * link. Quem abre o link cai direto no Cadastro com o código de quem
 * indicou já preenchido e entra na rede dessa pessoa.
 */
export function ReferralLinkBox({
  code,
  className = "",
}: {
  code: string;
  className?: string;
}) {
  const [copied, setCopied] = useState<"" | "link" | "code">("");
  const [copyNote, setCopyNote] = useState("");
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(""), 3000);
    return () => window.clearTimeout(t);
  }, [copied]);

  if (!code) return null;
  const link = referralLink(code);

  async function copy(kind: "link" | "code", text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setCopyNote("");
    } catch {
      setCopied("");
      setCopyNote(
        kind === "link"
          ? `Não deu para copiar sozinho — copie o link manualmente: ${link}`
          : `Não deu para copiar sozinho — copie o código manualmente: ${code}`,
      );
    }
  }

  return (
    <div
      className={`rounded-[10px] border-2 border-[var(--gold-strong)] bg-[var(--gold-soft)] px-4 py-4 ${className}`}
    >
      <h4 className="flex items-center gap-2 font-display text-lg font-extrabold text-[var(--text)]">
        <Link2 size={20} aria-hidden="true" className="text-[var(--gold)]" />
        Seu link de indicação
      </h4>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        É este link que você manda para quem quer convidar. Quem abrir cai
        direto no cadastro com o seu código{" "}
        <strong className="text-[var(--text)]">{code}</strong> já preenchido —
        e entra na sua rede, logo abaixo de você.
      </p>
      <p className="mt-3 break-all bg-[var(--accent-deep)] px-3 py-2.5 font-display text-[15px] font-bold text-white select-all">
        {link}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void copy("link", link)}
          className="flex items-center gap-1.5 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
          aria-label="Copiar meu link de indicação"
        >
          {copied === "link" ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Copy size={16} aria-hidden="true" />
          )}
          {copied === "link" ? "Link copiado!" : "Copiar meu link"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(inviteText(code))}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--text)]"
          aria-label="Enviar meu link de indicação no WhatsApp"
        >
          <Share2 size={16} aria-hidden="true" /> Enviar no WhatsApp
        </a>
        <button
          type="button"
          onClick={() => void copy("code", code)}
          className="flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--text)]"
          aria-label="Copiar só o meu código de indicação"
        >
          {copied === "code" ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Copy size={16} aria-hidden="true" />
          )}
          {copied === "code" ? "Código copiado!" : "Copiar só o código"}
        </button>
      </div>
      {copyNote && (
        <p role="status" className="mt-2 break-all text-sm text-[var(--text)]">
          {copyNote}
        </p>
      )}
    </div>
  );
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { officeToken, lgTitleCls, xl2TitleCls } from "./lib";
import { base64ToBytes, buildZipBlob, type ZipEntry } from "./zipStore";
import { cardCls, ghostBtn, primaryBtn } from "./Escritorio";

/**
 * Seção "Exportar projeto" do Escritório (só donos): baixa o pacote .zip
 * com o projeto completo da RCI — frontend, servidor, migrações Drizzle
 * e arquivos de publicação para GitHub/Vercel. Nada é publicado aqui, e
 * o pacote leva só código: sem banco de dados, sem arquivos enviados e
 * sem segredos (ver o .env.example dentro do pacote).
 */

function kb(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
}

const STEPS = [
  "Baixe o pacote nesta página e descompacte numa pasta vazia.",
  "Envie ao GitHub: os comandos estão no README.md do pacote (repositório paulojeto53-droid/rcia), ou arraste os arquivos em \"Add file > Upload files\" no repositório.",
  "Na Vercel, importe o repositório rcia — o vercel.json do pacote já traz build e saída (client/dist).",
  "Cadastre as variáveis de ambiente abaixo em Settings > Environment Variables, antes do primeiro deploy.",
  "Faça o deploy. O README explica o banco (migrações Drizzle) e a adaptação — os e-mails automáticos fora do Muse precisam das variáveis GMAIL_* ligadas.",
];

export function ExportSection() {
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const manifest = useQuery({
    queryKey: ["project-export-manifest"],
    queryFn: () => api.getProjectExportManifest({ officeToken: officeToken() }),
  });
  const data = manifest.data;

  async function download() {
    if (!data || busy) return;
    setBusy(true);
    setError("");
    setDone(false);
    try {
      const paths = [
        ...data.generatedFiles.map((f) => f.path),
        ...data.sourceFiles.map((f) => f.path),
      ];
      const entries: ZipEntry[] = [];
      for (let i = 0; i < paths.length; i += 20) {
        setProgress(`Baixando os arquivos: ${Math.min(i + 20, paths.length)} de ${paths.length}…`);
        const res = await api.getProjectExportFiles({
          officeToken: officeToken(),
          paths: paths.slice(i, i + 20),
        });
        for (const f of res.files) {
          entries.push({ path: f.path, data: base64ToBytes(f.contentBase64) });
        }
      }
      setProgress("Montando o arquivo .zip…");
      entries.sort((a, b) => a.path.localeCompare(b.path));
      const url = URL.createObjectURL(buildZipBlob(entries));
      const a = document.createElement("a");
      a.href = url;
      a.download = "rci-projeto-portatil.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível montar o pacote agora. Tente de novo.");
    }
    setProgress("");
    setBusy(false);
  }

  const totalBytes = data
    ? [...data.sourceFiles, ...data.generatedFiles].reduce((s, f) => s + f.sizeBytes, 0)
    : 0;

  return (
    <section aria-labelledby="export-title">
      <h2 id="export-title" className={xl2TitleCls}>
        Exportar projeto
      </h2>
      <p className="mt-1 max-w-3xl text-sm text-[var(--dim)]">
        O projeto completo da RCI como código portátil, pronto para o
        repositório <strong className="text-[var(--text)]">paulojeto53-droid/rcia</strong> e
        para a Vercel. Baixar <strong className="text-[var(--text)]">não publica nada</strong> —
        quem envia ao repositório é você, quando quiser.
      </p>

      <div className={`${cardCls} mt-4`}>
        <h3 className={lgTitleCls}>Baixar o pacote</h3>
        {manifest.isPending && (
          <p role="status" className="mt-2 text-sm text-[var(--dim)]">Lendo a lista de arquivos do projeto…</p>
        )}
        {manifest.isError && (
          <div className="mt-2">
            <p role="alert" className="text-sm font-semibold text-[var(--danger)]">
              Não foi possível ler a lista de arquivos agora.
            </p>
            <button type="button" className={`${ghostBtn} mt-2`} onClick={() => void manifest.refetch()}>
              Tentar de novo
            </button>
          </div>
        )}
        {data && (
          <>
            <p className="mt-2 text-sm text-[var(--text)]">
              {data.sourceFiles.length + data.generatedFiles.length} arquivos ({kb(totalBytes)}):
              o frontend completo (client/src), o servidor completo (server/src), o banco com
              todas as migrações Drizzle (drizzle) e os arquivos de publicação — README com o
              passo a passo, package.json, vite.config.ts, vercel.json, drizzle.config.ts,
              .env.example, as funções da Vercel (api), a camada de adaptação (server-adapter)
              e o substituto local do SDK (packages/space-sdk).
            </p>
            <p className="mt-2 rounded-[10px] bg-[var(--gold-soft)] px-3 py-2 text-sm text-[var(--text)]">
              <strong>Só vai código.</strong> O banco com dono, códigos, cadastros, curso e
              apostila não é exportado nem apagado — continua salvo aqui. Fotos, PDFs, chave
              Pix, CNPJ, WhatsApp e senhas também ficam fora do pacote.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" className={primaryBtn} disabled={busy} onClick={() => void download()}>
                {busy ? "Preparando o pacote…" : "Baixar o projeto (.zip)"}
              </button>
              {progress && <p role="status" className="text-sm text-[var(--dim)]">{progress}</p>}
              {done && !busy && (
                <p role="status" className="text-sm font-semibold text-[var(--ok)]">
                  Pacote baixado. Agora é só enviar ao GitHub (passo 2).
                </p>
              )}
            </div>
            {error && (
              <p role="alert" className="mt-2 text-sm font-semibold text-[var(--danger)]">{error}</p>
            )}
          </>
        )}
      </div>

      <div className={`${cardCls} mt-4`}>
        <h3 className={lgTitleCls}>Como publicar (GitHub → Vercel)</h3>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-[var(--text)]">
          {STEPS.map((s) => (
            <li key={s.slice(0, 24)}>{s}</li>
          ))}
        </ol>
      </div>

      <div className={`${cardCls} mt-4`}>
        <h3 className={lgTitleCls}>Variáveis de ambiente</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Os mesmos nomes estão no .env.example do pacote. Cadastre os valores na Vercel —
          nenhum valor real entra no código.
        </p>
        {data && (
          <ul className="mt-3 space-y-3">
            {data.envVars.map((v) => (
              <li key={v.name} className="text-sm">
                <p className="flex flex-wrap items-baseline gap-2">
                  <code className="rounded bg-[var(--gold-soft)] px-1.5 py-0.5 font-mono text-[13px] font-bold text-[var(--text)]">
                    {v.name}
                  </code>
                  <span className="text-xs font-semibold text-[var(--gold)]">{v.required}</span>
                </p>
                <p className="mt-0.5 text-[var(--dim)]">{v.description}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

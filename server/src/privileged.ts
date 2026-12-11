import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import {
  definePrivilegedContracts,
  definePrivilegedHandlers,
  z,
} from "@hatch/space-sdk";

/**
 * Exportação do projeto portátil (GitHub/Vercel).
 *
 * Estes handlers rodam no hospedeiro e fazem SOMENTE leitura dos arquivos
 * de código-fonte do próprio site, para a seção "Exportar projeto" do
 * Escritório montar o pacote .zip com o projeto completo. A lista é
 * fechada: só entram as pastas de código (client/src, server/src,
 * drizzle) e quatro arquivos de configuração nomeados. Nada de banco de
 * dados (app.db), nada de blobs (fotos/PDF enviados), nada de segredos —
 * o pacote é código, e os dados reais continuam só no site.
 */

export const privileged = definePrivilegedContracts({
  listProjectSourceFiles: {
    request: z.object({ spaceDir: z.string().min(1).max(500) }),
    response: z.object({
      files: z.array(z.object({ path: z.string(), sizeBytes: z.number() })),
    }),
    timeoutMs: 30000,
  },
  readProjectSourceFiles: {
    request: z.object({
      spaceDir: z.string().min(1).max(500),
      paths: z.array(z.string().min(1).max(300)).min(1).max(12),
    }),
    response: z.object({
      files: z.array(
        z.object({ path: z.string(), contentBase64: z.string() }),
      ),
    }),
    timeoutMs: 30000,
  },
});

const SOURCE_ROOTS = ["client/src", "server/src", "drizzle"] as const;
const SOURCE_FILES = [
  "client/index.html",
  "client/tsconfig.json",
  "server/tsconfig.json",
  "tsconfig.base.json",
] as const;
const EXCLUDED_DIRS = new Set(["dist", "dist-cvm", ".generated", "node_modules"]);
const ALLOWED_EXT = /\.(ts|tsx|css|html|json|sql|md|mjs|webp|woff2)$/;

function isAllowedSourcePath(p: string): boolean {
  if (p.includes("..") || p.startsWith("/") || p.includes("\\")) return false;
  if ((SOURCE_FILES as readonly string[]).includes(p)) return true;
  return (
    SOURCE_ROOTS.some((root) => p.startsWith(`${root}/`)) && ALLOWED_EXT.test(p)
  );
}

async function walkSourceDir(
  dir: string,
  base: string,
  out: string[],
): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) {
        await walkSourceDir(full, base, out);
      }
    } else if (entry.isFile()) {
      const rel = relative(base, full).split(sep).join("/");
      if (isAllowedSourcePath(rel)) out.push(rel);
    }
  }
}

export const privilegedHandlers = definePrivilegedHandlers(privileged, {
  async listProjectSourceFiles({ spaceDir }) {
    const paths: string[] = [];
    for (const root of SOURCE_ROOTS) {
      await walkSourceDir(join(spaceDir, root), spaceDir, paths);
    }
    for (const file of SOURCE_FILES) paths.push(file);
    paths.sort();
    const files: { path: string; sizeBytes: number }[] = [];
    for (const path of paths) {
      const info = await stat(join(spaceDir, path));
      files.push({ path, sizeBytes: info.size });
    }
    return { files };
  },

  async readProjectSourceFiles({ spaceDir, paths }) {
    const files: { path: string; contentBase64: string }[] = [];
    for (const path of paths) {
      if (!isAllowedSourcePath(path)) {
        throw new Error(`Arquivo fora da lista de exportação: ${path}`);
      }
      const buf = await readFile(join(spaceDir, path));
      files.push({ path, contentBase64: buf.toString("base64") });
    }
    return { files };
  },
});

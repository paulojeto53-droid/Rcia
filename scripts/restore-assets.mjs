// Antes de compilar, devolve os arquivos originais, byte a byte, a
// partir das formas empacotadas em texto:
// - "<arquivo>.b64": binário (logo, fontes) em base64 — é assim que eles
//   vão no GitHub, cujo envio de arquivos é só de texto.
// - "<arquivo>.gz.b64": arquivo grande comprimido e em base64.
// - "<arquivo>.gz.b64.partNNN" / "<arquivo>.b64.partNNN": o mesmo,
//   fatiado em partes, para o deploy direto de arquivos com limite de
//   tamanho por arquivo (o site publicado na Vercel).
// No pacote .zip do Escritório os arquivos já vão prontos e nada
// acontece. Só mexe dentro de client/src, server/src, server-adapter,
// api, drizzle, packages e scripts — nunca em node_modules nem dist.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const ROOTS = [
  "client/src",
  "server/src",
  "server-adapter",
  "api",
  "drizzle",
  "packages",
  "scripts",
];

async function collect(dir, out) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await collect(full, out);
    else if (entry.isFile()) out.push(full);
  }
}

const files = [];
for (const root of ROOTS) await collect(join(process.cwd(), root), files);

// 1) Junta as partes: "x.gz.b64.part000" + "x.gz.b64.part001" -> "x.gz.b64".
const partGroups = new Map();
for (const file of files) {
  const match = file.match(/^(.*)\.part\d+$/);
  if (match) {
    const base = match[1];
    if (!partGroups.has(base)) partGroups.set(base, []);
    partGroups.get(base).push(file);
  }
}
for (const [base, parts] of partGroups) {
  parts.sort();
  let joined = "";
  for (const part of parts) joined += await readFile(part, "utf8");
  await writeFile(base, joined);
  files.push(base);
}

// 2) Desempacota ".gz.b64" (comprimido) e ".b64" (só base64). Duas
// passadas: um ".woff2.b64" que viajou empacotado só aparece na
// primeira passada e é decodificado na segunda.
for (let pass = 0; pass < 2; pass++) {
  const current = [];
  for (const root of ROOTS) await collect(join(process.cwd(), root), current);
  for (const file of current) {
  if (file.endsWith(".gz.b64")) {
    const encoded = await readFile(file, "utf8");
    const bytes = gunzipSync(
      Buffer.from(encoded.replace(/\s+/g, ""), "base64"),
    );
    await writeFile(file.slice(0, -".gz.b64".length), bytes);
  } else if (file.endsWith(".b64") && !/\.part\d+$/.test(file)) {
    const encoded = await readFile(file, "utf8");
    await writeFile(
      file.slice(0, -".b64".length),
      Buffer.from(encoded.replace(/\s+/g, ""), "base64"),
    );
  }
  }
}

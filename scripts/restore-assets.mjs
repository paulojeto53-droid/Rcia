// No GitHub, a logo e as fontes vão como texto .b64 (o envio de
// arquivos do repositório é só de texto). Antes de compilar, este
// script devolve os arquivos binários originais, byte a byte. No
// pacote .zip do Escritório os binários já vão prontos e nada acontece.
//
// Também aceita as formas empacotadas usadas no deploy direto para a
// Vercel (arquivos grandes viajam em pedaços menores):
// - "arquivo.gz.b64": gzip em base64 do arquivo original;
// - "arquivo.b64.part1", "arquivo.b64.part2", ...: o .b64 dividido
//   em partes, remontado e decodificado aqui.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const SKIP = new Set(["node_modules", ".git", "dist", ".data", ".vercel"]);

async function walk(dir, found) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory() && SKIP.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, found);
    else if (entry.isFile()) found.push(full);
  }
}

const files = [];
await walk(process.cwd(), files);

const parts = new Map();
for (const full of files) {
  const partMatch = full.match(/^(.*\.b64)\.part(\d+)$/);
  if (partMatch) {
    const list = parts.get(partMatch[1]) ?? [];
    list.push({ index: Number(partMatch[2]), full });
    parts.set(partMatch[1], list);
  }
}
for (const [base, list] of parts) {
  list.sort((a, b) => a.index - b.index);
  let encoded = "";
  for (const part of list) encoded += await readFile(part.full, "utf8");
  await writeFile(
    base.slice(0, -".b64".length),
    Buffer.from(encoded.replace(/\s+/g, ""), "base64"),
  );
}

for (const full of files) {
  if (full.endsWith(".gz.b64")) {
    const encoded = await readFile(full, "utf8");
    const gz = Buffer.from(encoded.replace(/\s+/g, ""), "base64");
    await writeFile(full.slice(0, -".gz.b64".length), gunzipSync(gz));
  } else if (full.endsWith(".b64")) {
    const encoded = await readFile(full, "utf8");
    await writeFile(
      full.slice(0, -".b64".length),
      Buffer.from(encoded.replace(/\s+/g, ""), "base64"),
    );
  }
}

// No GitHub, a logo e as fontes vão como texto .b64 (o envio de
// arquivos do repositório é só de texto). Antes de compilar, este
// script devolve os arquivos binários originais, byte a byte. No
// pacote .zip do Escritório os binários já vão prontos e nada acontece.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (entry.isFile() && entry.name.endsWith(".b64")) {
      const encoded = await readFile(full, "utf8");
      await writeFile(
        full.slice(0, -".b64".length),
        Buffer.from(encoded.replace(/\s+/g, ""), "base64"),
      );
    }
  }
}

await walk(join(process.cwd(), "client/src/assets"));

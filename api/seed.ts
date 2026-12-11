import { put, head } from "@vercel/blob";
import { timingSafeEqual } from "node:crypto";

export const config = { runtime: "nodejs", maxDuration: 60 };

export default async function handler(req: any, res: any) {
  const expected = process.env.RCI_SEED_SECRET ?? "";
  const given = String(req.headers?.["x-rci-seed-secret"] ?? "");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "method" });
    return;
  }
  const kind = String(req.query?.kind ?? "");
  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  const data = Buffer.from(String(body?.dataBase64 ?? ""), "base64");
  if (!data.length) {
    res.status(400).json({ error: "empty" });
    return;
  }
  const target =
    kind === "db"
      ? { path: "database/rci.db", type: "application/vnd.sqlite3" }
      : kind === "pdf"
        ? {
            path: "files/learning/apostila-design-de-sobrancelhas.pdf",
            type: "application/pdf",
          }
        : null;
  if (!target) {
    res.status(400).json({ error: "kind" });
    return;
  }
  await put(target.path, data, {
    access: "private",
    allowOverwrite: true,
    contentType: target.type,
    cacheControlMaxAge: 60,
  });
  const meta = await head(target.path);
  res.status(200).json({ ok: true, path: target.path, size: meta.size, etag: meta.etag });
}

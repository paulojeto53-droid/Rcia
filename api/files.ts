// Função serverless da Vercel (rota /api/files): serve os arquivos
// guardados pela camada de adaptação (foto de produto, PDF da apostila)
// somente com o endereço assinado e temporário que ctx.blobs.getUrl
// devolve. Sem assinatura válida, nenhum arquivo é entregue.
import { readBlobFile, verifySignedFileUrl } from "../server-adapter/runtime";

export const config = { runtime: "nodejs", maxDuration: 60 };

export default async function handler(req: any, res: any) {
  const key = String(req.query?.key ?? "");
  const exp = String(req.query?.exp ?? "");
  const sig = String(req.query?.sig ?? "");
  if (!verifySignedFileUrl(key, exp, sig)) {
    res.status(403).json({ error: "Endereço de arquivo inválido ou vencido." });
    return;
  }
  const file = await readBlobFile(key);
  if (!file) {
    res.status(404).json({ error: "Arquivo não encontrado." });
    return;
  }
  const filename = key.split("/").pop() || "arquivo";
  res.setHeader("content-type", file.contentType);
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("cache-control", "private, max-age=300");
  res.setHeader(
    "content-disposition",
    'inline; filename="' + filename.replace(/"/g, "") + '"',
  );
  res.status(200).send(file.data);
}

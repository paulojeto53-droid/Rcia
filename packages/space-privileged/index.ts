// Descritores dos contratos privilegiados fora do Muse. O adaptador
// em server-adapter/runtime.ts executa estes contratos lendo o código
// deste repositório (lista fechada), para a seção Exportar projeto do
// Escritório funcionar também no site publicado.
import { z } from "@hatch/space-sdk";

const brand = "@hatch/space-sdk/privileged-contract/v1" as const;

export const privileged = {
  listProjectSourceFiles: {
    __brand: brand,
    name: "listProjectSourceFiles",
    request: z.object({ spaceDir: z.string() }),
    response: z.object({
      files: z.array(z.object({ path: z.string(), sizeBytes: z.number() })),
    }),
  },
  readProjectSourceFiles: {
    __brand: brand,
    name: "readProjectSourceFiles",
    request: z.object({ spaceDir: z.string(), paths: z.array(z.string()) }),
    response: z.object({
      files: z.array(
        z.object({ path: z.string(), contentBase64: z.string() }),
      ),
    }),
  },
};

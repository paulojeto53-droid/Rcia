import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// O cliente é o MESMO código de client/src. Os aliases trocam o SDK do
// Muse pelo shim local em packages/space-sdk.
export default defineConfig({
  root: "client",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: "@hatch/space-sdk/client",
        replacement: new URL("./packages/space-sdk/client.ts", import.meta.url)
          .pathname,
      },
      {
        find: "@hatch/space-sdk/fields",
        replacement: new URL("./packages/space-sdk/fields.ts", import.meta.url)
          .pathname,
      },
      {
        find: "@hatch/space-sdk",
        replacement: new URL("./packages/space-sdk/index.ts", import.meta.url)
          .pathname,
      },
    ],
  },
  build: { outDir: "dist", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:3000" } },
});

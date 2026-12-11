import { spaceQueryClient } from "@hatch/space-sdk/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { loadSiteFonts } from "./fonts";
import "./theme.css";

loadSiteFonts();

/**
 * Última linha de defesa contra a tela branca: se qualquer tela quebrar
 * ao desenhar (dado inesperado, erro de código), o aplicativo NÃO some —
 * ele mostra esta explicação com um botão de tentar de novo, que recarrega
 * o site com um parâmetro novo na URL (para o aparelho não reaproveitar
 * uma cópia quebrada guardada em cache). Sem esta barreira, um erro de
 * desenho desmonta o aplicativo inteiro e a pessoa fica olhando para uma
 * página vazia, sem saída — foi assim nos relatos de "apertei pra abrir
 * e ficou tudo branco".
 */
class AppErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    // Só registra no console do aparelho/navegador, para diagnóstico.
    console.error("Erro ao desenhar o aplicativo RCI:", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "14px",
          padding: "24px",
          textAlign: "center",
          background: "#0c2e1a",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <p style={{ margin: 0, fontSize: "34px", fontWeight: 800, letterSpacing: "0.04em" }}>
          RCI
        </p>
        <p style={{ margin: 0, fontSize: "15px", opacity: 0.85 }}>
          Rede de Consumo Inteligente
        </p>
        <p style={{ margin: "10px 0 0", fontSize: "15px", maxWidth: "420px" }}>
          Algo deu errado ao abrir esta tela e o aplicativo foi interrompido
          para não mostrar uma página quebrada. Toque no botão para tentar de
          novo — seus dados e seu carrinho ficam guardados.
        </p>
        <button
          type="button"
          onClick={() => {
            try {
              const url = new URL(window.location.href);
              url.searchParams.set("rci_retry", String(Date.now()));
              window.location.replace(url.toString());
            } catch {
              window.location.reload();
            }
          }}
          style={{
            marginTop: "8px",
            minHeight: "44px",
            padding: "10px 22px",
            border: 0,
            borderRadius: "10px",
            background: "#d9a514",
            color: "#12240f",
            fontSize: "15px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Tentar de novo
        </button>
      </div>
    );
  }
}

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

// If you edit this file: keep `<QueryClientProvider client={spaceQueryClient}>`
// wrapping the app (every space shares the SDK's QueryClient), and keep
// BOTH the `hatch-space-root` class AND the `data-hatch-space-root`
// attribute on the outer div. The SDK styles select on
// `.hatch-space-root[data-hatch-space-root]` to apply mobile safe-area
// insets (notches, gesture bars, etc.), correct viewport sizing, and the
// hosting header/chrome offsets — dropping either breaks layout silently.
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-hatch-space-root>
        <AppErrorBoundary>
          <App />
        </AppErrorBoundary>
      </div>
    </QueryClientProvider>
  </StrictMode>,
);

// O aplicativo abriu: desarma o aviso de demora da tela de abertura
// (index.html), que só aparece se este código nunca rodar.
const bootWindow = window as unknown as {
  __rciBooted?: boolean;
  __rciBootTimer?: number;
};
bootWindow.__rciBooted = true;
if (bootWindow.__rciBootTimer) window.clearTimeout(bootWindow.__rciBootTimer);

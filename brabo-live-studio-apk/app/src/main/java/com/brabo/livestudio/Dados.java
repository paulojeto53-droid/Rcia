package com.brabo.livestudio;

/** Dados reais do Paulo. Nada inventado. */
public final class Dados {
    public static final String NOME = "BraboDoEfootball";
    public static final String TIKTOK = "@brabodoscapas";
    public static final String HORARIO_LIVE = "19h";
    public static final String BOTAPIX = "botapix.gg/brabodoscapas";
    public static final String META_PIX = "R$ 300/mês";

    public static final String[] TABELA = {
            "R$ 1 — aparece na live",
            "R$ 2 — escolhe a música do próximo jogo",
            "R$ 5 — seu áudio toca na live",
            "R$ 10 — X1 contra o Brabo",
            "R$ 15 — escolhe o time inteiro",
            "R$ 20 — escolhe a formação",
            "R$ 30 — partida só com jogadores brasileiros",
            "R$ 50 — você vira o técnico"
    };

    public static String tabelaTexto() {
        StringBuilder sb = new StringBuilder();
        for (String linha : TABELA) sb.append(linha).append("\n");
        return sb.toString().trim();
    }

    public static final String TITULO_LIVE =
            "🔴 AO VIVO eFootball | X1 por R$ 10 | Pix de R$ 20 escolhe a formação!";

    public static final String COMENTARIO_FIXADO =
            "💸 TABELA DA LIVE: R$1 aparece • R$2 música • R$5 áudio • R$10 X1 • "
                    + "R$15 time • R$20 formação • R$30 só brasileiros • R$50 técnico\n"
                    + "👉 " + BOTAPIX;

    private Dados() {}
}

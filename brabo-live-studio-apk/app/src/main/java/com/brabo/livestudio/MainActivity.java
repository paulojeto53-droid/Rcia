package com.brabo.livestudio;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Tela inicial simples: botão grande BOLHA + 6 áreas.
 * Cada parte no seu lugar, textos curtos, botões grandes.
 */
public class MainActivity extends Activity {

    private LinearLayout raiz;
    private LinearLayout conteudo;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#0B0B12"));
        raiz = new LinearLayout(this);
        raiz.setOrientation(LinearLayout.VERTICAL);
        raiz.setPadding(dp(18), dp(24), dp(18), dp(24));
        scroll.addView(raiz);
        setContentView(scroll);

        TextView titulo = texto("🔴 Brabo Live Studio IA", 26, true);
        raiz.addView(titulo);
        raiz.addView(texto(Dados.NOME + " • " + Dados.TIKTOK
                + " • live todo dia às " + Dados.HORARIO_LIVE, 16, false));

        Button bolha = botaoGrande("🔴 BOLHA DA LIVE", "#FF2E4D");
        bolha.setOnClickListener(v -> ligarBolha());
        raiz.addView(bolha);
        raiz.addView(texto("1 toque liga a bolha por cima do jogo e do TikTok. "
                + "Ela não fecha quando você sai do app.", 14, false));

        // 6 áreas, cada parte no seu lugar
        LinearLayout linha1 = linha();
        linha1.addView(botaoArea("📺\nLive", () -> mostrarLive()));
        linha1.addView(botaoArea("😂\nMemes", () -> mostrarMemes()));
        linha1.addView(botaoArea("🎨\nCena", () -> mostrarCena()));
        raiz.addView(linha1);

        LinearLayout linha2 = linha();
        linha2.addView(botaoArea("✍️\nCriar", () -> mostrarCriar()));
        linha2.addView(botaoArea("🚀\nCrescer", () -> mostrarCrescer()));
        linha2.addView(botaoArea("📊\nDepois", () -> mostrarDepois()));
        raiz.addView(linha2);

        conteudo = new LinearLayout(this);
        conteudo.setOrientation(LinearLayout.VERTICAL);
        conteudo.setPadding(0, dp(16), 0, 0);
        raiz.addView(conteudo);

        mostrarLive();

        if (getIntent() != null && getIntent().getBooleanExtra("pedir_camera", false)) {
            pedirCamera();
        }
    }

    // ---------- bolha ----------

    private void ligarBolha() {
        if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this)) {
            Toast.makeText(this,
                    "Permita \"Aparecer por cima de outros apps\" e volte aqui.",
                    Toast.LENGTH_LONG).show();
            Intent i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName()));
            startActivity(i);
            return;
        }
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(
                    new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 2);
        }
        Intent servico = new Intent(this, BubbleService.class);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(servico);
        else startService(servico);
        Toast.makeText(this, "Bolha ligada! Pode abrir o jogo/TikTok.",
                Toast.LENGTH_LONG).show();
    }

    private void pedirCamera() {
        if (checkSelfPermission(android.Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{android.Manifest.permission.CAMERA}, 1);
        } else {
            Toast.makeText(this, "Câmera permitida. Ligue na bolha quando quiser.",
                    Toast.LENGTH_LONG).show();
        }
    }

    // ---------- áreas ----------

    private void limpar() { conteudo.removeAllViews(); }

    private void mostrarLive() {
        limpar();
        conteudo.addView(texto("📺 Live de hoje", 22, true));
        conteudo.addView(texto(
                "Ordem simples:\n"
                        + "1) BotaPix → Colocar na live → Jogando no celular (QR + Alertas)\n"
                        + "2) Botão BOLHA aqui no app\n"
                        + "3) TikTok → LIVE → Jogos para celular → eFootball, tela inteira\n"
                        + "4) Fixe o comentário com a tabela\n\n"
                        + "💸 Live Pix: " + Dados.BOTAPIX + "\n"
                        + "🎯 Meta Pix: " + Dados.META_PIX + "\n\n"
                        + "Tabela da live:\n" + Dados.tabelaTexto(), 16, false));
        Button copiar = botaoGrande("Copiar comentário fixado", "#1E7A34");
        copiar.setOnClickListener(v -> copiar(Dados.COMENTARIO_FIXADO));
        conteudo.addView(copiar);
        Button abrirPix = botaoGrande("Abrir minha página Live Pix", "#0F6E5C");
        abrirPix.setOnClickListener(v -> startActivity(new Intent(
                Intent.ACTION_VIEW, Uri.parse("https://" + Dados.BOTAPIX))));
        conteudo.addView(abrirPix);
    }

    private void mostrarMemes() {
        limpar();
        conteudo.addView(texto("😂 Memes e sons", 22, true));
        conteudo.addView(texto("Os mesmos sons da bolha, aqui dentro do app. "
                + "Na live, use pela bolha por cima do jogo.", 16, false));
        Button gol = botaoGrande("⚽ GOOOL!", "#1E7A34");
        gol.setOnClickListener(v -> Sons.gol(this));
        conteudo.addView(gol);
        Button errou = botaoGrande("😱 ERROU!", "#8A1F2D");
        errou.setOnClickListener(v -> Sons.errou(this));
        conteudo.addView(errou);
        Button pix = botaoGrande("💸 PIX!", "#0F6E5C");
        pix.setOnClickListener(v -> Sons.pix(this));
        conteudo.addView(pix);
        Button x1 = botaoGrande("🥊 X1!", "#6A2FB5");
        x1.setOnClickListener(v -> Sons.x1(this));
        conteudo.addView(x1);
        Button parar = botaoGrande("⏹ Parar som", "#33333F");
        parar.setOnClickListener(v -> Sons.parar());
        conteudo.addView(parar);
    }

    private void mostrarCena() {
        limpar();
        conteudo.addView(texto("🎨 Cena da live", 22, true));
        conteudo.addView(texto(
                "Jogo no meio da tela, bordas enfeitadas com as informações:\n\n"
                        + "• Câmera pequena no canto — só se você ativar na bolha\n"
                        + "• Ranking tap tap do lado\n"
                        + "• Meta de seguidores em tira fina no topo\n"
                        + "• Barra de prioridade: X1 R$ 10 • formação R$ 20\n"
                        + "• QR do BotaPix em cima à direita\n"
                        + "• Faixa de preços embaixo\n\n"
                        + "Nada em cima do placar, do joystick, do minimapa "
                        + "nem dos botões do jogo.", 16, false));
        Button copiar = botaoGrande("Copiar faixa de preços", "#6A2FB5");
        copiar.setOnClickListener(v -> copiar(
                "X1 R$10 • FORMAÇÃO R$20 • ÁUDIO R$5 • " + Dados.BOTAPIX));
        conteudo.addView(copiar);
    }

    private void mostrarCriar() {
        limpar();
        conteudo.addView(texto("✍️ Criar textos", 22, true));
        conteudo.addView(texto("Prontos pra copiar e colar:", 16, false));
        Button titulo = botaoGrande("Copiar título da live", "#FF2E4D");
        titulo.setOnClickListener(v -> copiar(Dados.TITULO_LIVE));
        conteudo.addView(titulo);
        conteudo.addView(texto(Dados.TITULO_LIVE, 15, false));
        Button comentario = botaoGrande("Copiar comentário fixado", "#1E7A34");
        comentario.setOnClickListener(v -> copiar(Dados.COMENTARIO_FIXADO));
        conteudo.addView(comentario);
        conteudo.addView(texto(Dados.COMENTARIO_FIXADO, 15, false));
        Button chamada = botaoGrande("Copiar chamada pra live", "#0F6E5C");
        chamada.setOnClickListener(v -> copiar(
                "🔴 Hoje tem live de eFootball às " + Dados.HORARIO_LIVE + " no "
                        + Dados.TIKTOK + "! X1 por R$ 10 e Pix de R$ 20 escolhe "
                        + "minha formação. Chega mais! ⚽"));
        conteudo.addView(chamada);
    }

    private void mostrarCrescer() {
        limpar();
        conteudo.addView(texto("🚀 Crescer", 22, true));
        conteudo.addView(texto(
                "Plano simples, todo dia:\n"
                        + "1) 2 vídeos curtos (manhã e antes da live), gol forte nos "
                        + "2 primeiros segundos\n"
                        + "2) Live todo dia às " + Dados.HORARIO_LIVE + ", mesmo horário\n"
                        + "3) Cumprimente quem entra pelo nome\n"
                        + "4) Fale a tabela a cada jogo\n"
                        + "5) Peça pra compartilhar a cada 10 minutos\n\n"
                        + "Meta: 1.000 seguidores pra liberar o link na bio.", 16, false));
    }

    private void mostrarDepois() {
        limpar();
        conteudo.addView(texto("📊 Depois da live", 22, true));
        conteudo.addView(texto(
                "Confira no fim:\n"
                        + "• Quanto entrou de Pix (meta " + Dados.META_PIX + ")\n"
                        + "• Quantos X1 foram jogados\n"
                        + "• Seguidores novos\n"
                        + "• Qual vídeo chamou mais gente\n\n"
                        + "Amanhã, repita o que funcionou.", 16, false));
        Button pix = botaoGrande("Ver minha página Live Pix", "#0F6E5C");
        pix.setOnClickListener(v -> startActivity(new Intent(
                Intent.ACTION_VIEW, Uri.parse("https://" + Dados.BOTAPIX))));
        conteudo.addView(pix);
    }

    // ---------- ajudantes de tela ----------

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density);
    }

    private TextView texto(String s, int tamanho, boolean negrito) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextColor(Color.WHITE);
        t.setTextSize(tamanho);
        if (negrito) t.setTypeface(t.getTypeface(), android.graphics.Typeface.BOLD);
        t.setPadding(0, dp(6), 0, dp(6));
        return t;
    }

    private LinearLayout linha() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.HORIZONTAL);
        l.setPadding(0, dp(8), 0, 0);
        return l;
    }

    private Button botaoArea(String s, Runnable acao) {
        Button b = new Button(this);
        b.setText(s);
        b.setTextColor(Color.WHITE);
        b.setTextSize(17);
        b.setAllCaps(false);
        b.setBackgroundColor(Color.parseColor("#1B1B28"));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                0, dp(84), 1f);
        lp.setMargins(dp(4), dp(4), dp(4), dp(4));
        b.setLayoutParams(lp);
        b.setOnClickListener(v -> acao.run());
        return b;
    }

    private Button botaoGrande(String s, String cor) {
        Button b = new Button(this);
        b.setText(s);
        b.setTextColor(Color.WHITE);
        b.setTextSize(19);
        b.setAllCaps(false);
        b.setGravity(Gravity.CENTER);
        b.setBackgroundColor(Color.parseColor(cor));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(64));
        lp.setMargins(0, dp(10), 0, dp(6));
        b.setLayoutParams(lp);
        return b;
    }

    private void copiar(String s) {
        ClipboardManager cm =
                (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Brabo", s));
        Toast.makeText(this, "Copiado! É só colar.", Toast.LENGTH_SHORT).show();
    }
}

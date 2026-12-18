# Brabo Live Studio IA — aplicativo Android (APK)

App nativo do Paulo (**BraboDoEfootball**, TikTok **@brabodoscapas**, live todo
dia às **19h**), feito pra live de eFootball pelo celular.

O ponto principal: **bolha flutuante de verdade**, por cima do TikTok e do
eFootball, que **não fecha quando você sai do app**. Um toque na bolha abre o
painel rápido: **GOOOL, ERROU, PIX, X1, parar som e câmera** (a câmera só liga
se você ativar na bolha).

## Jeito mais fácil: baixar o APK pronto do GitHub

1. Abra a página **Releases** deste repositório no GitHub.
2. Toque em **brabo-live-studio-ia.apk** pra baixar.
3. Abra o arquivo baixado e toque em **Instalar**.
4. Se o Galaxy perguntar, permita **instalar deste app** (é normal fora da
   Play Store).
5. Abra o **Brabo Live Studio IA** e toque no botão grande **BOLHA DA LIVE**.
6. Permita **"Aparecer por cima de outros apps"** e volte ao app.
7. Toque em **BOLHA DA LIVE** de novo. Pronto: a bolha fica por cima do jogo
   e do TikTok. Arraste pra mover, toque pra abrir as funções.

> Cada vez que o código muda no GitHub, o GitHub Actions gera um APK novo
> sozinho e publica em **Releases** e em **Actions → artifact**.

## O que tem no app

- **BOLHA DA LIVE** — liga a bolha flutuante (1 toque).
- **Live** — ordem simples da live, tabela de preços e comentário fixado pra
  copiar. Live Pix: **botapix.gg/brabodoscapas** • meta **R$ 300/mês**.
- **Memes** — sons GOOOL / ERROU / PIX / X1 e parar som.
- **Cena** — como montar a cena: jogo no meio, bordas enfeitadas com câmera,
  ranking, meta, prioridade, QR e preços, sem cobrir os botões do jogo.
- **Criar** — título da live, comentário fixado e chamada, prontos pra copiar.
- **Crescer** — plano simples de todo dia.
- **Depois** — o que conferir no fim da live.

Tabela da live: R$ 1 aparece • R$ 2 música • R$ 5 áudio • R$ 10 X1 •
R$ 15 time • R$ 20 formação • R$ 30 só brasileiros • R$ 50 técnico.

## O que funciona sem internet

Quase tudo: bolha, painel, sons, textos pra copiar e as áreas do app.
Internet só pra abrir a página do Live Pix e pro TikTok/BotaPix da live.

## Gerar o APK você mesmo (opcional)

### Pelo GitHub (recomendado, sem computador)
O arquivo `.github/workflows/build-apk.yml` já faz tudo: a cada envio de
código ele compila o APK e publica em **Releases**. Pra gerar na mão:
aba **Actions** → **Gerar APK do Brabo Live Studio IA** → **Run workflow**.

### Pelo Android Studio (computador)
1. Instale o Android Studio.
2. **Open** → escolha esta pasta.
3. Menu **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
4. O APK sai em `app/build/outputs/apk/debug/app-debug.apk`.
5. Passe pro celular e instale como no passo a passo acima.

O APK gerado é a versão **debug assinada**: instala direto no Galaxy A34,
sem Play Store. Pra publicar na Play Store um dia, precisa de conta de
desenvolvedor e assinatura própria — isso é outro passo.

## Permissões que o app pede (e por quê)

- **Aparecer por cima de outros apps** — pra bolha ficar por cima do jogo.
- **Notificações** — o Android exige um aviso fixo enquanto a bolha está ligada.
- **Câmera** — só quando você toca em "Ligar câmera" na bolha. Desligada por padrão.
- **Vibrar** — vibra junto com os sons de gol/Pix/X1.

## Limites honestos

- O app **não transmite a live** nem entra no seu TikTok: quem transmite é o
  TikTok (Jogos para celular, tela inteira), com BotaPix/SyncLive por cima.
- Os sons são efeitos gerados no aparelho (sem internet). Narração famosa e
  meme protegido não vêm embutidos.
- A câmera da bolha é uma janelinha simples no canto; confira no seu A34 se a
  imagem sai na posição certa antes da live.

package com.brabo.livestudio;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Camera;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Bolha flutuante de verdade: fica por cima do TikTok/eFootball e NÃO fecha
 * ao sair do app (serviço em primeiro plano + SYSTEM_ALERT_WINDOW).
 * Um toque abre o painel rápido; arrastar move a bolha.
 * Câmera só liga se o Paulo ativar aqui na bolha.
 */
public class BubbleService extends Service {

    private WindowManager wm;
    private TextView bolha;
    private LinearLayout painel;
    private SurfaceView cameraView;
    private Camera camera;
    private WindowManager.LayoutParams bolhaParams;
    private boolean painelAberto = false;
    private boolean cameraLigada = false;

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        iniciarForeground();
        if (bolha == null) criarBolha();
        return START_STICKY; // se o Android matar, ele tenta voltar
    }

    private void iniciarForeground() {
        String canal = "brabo_bolha";
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26 && nm != null) {
            nm.createNotificationChannel(new NotificationChannel(
                    canal, "Bolha da live", NotificationManager.IMPORTANCE_LOW));
        }
        Intent abrir = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(this, 0, abrir,
                PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, canal)
                .setContentTitle("Brabo Live Studio IA")
                .setContentText("Bolha da live ligada — toque pra abrir o app")
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentIntent(pi)
                .setOngoing(true)
                .build();
        startForeground(1, n);
    }

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density);
    }

    private GradientDrawable fundo(int cor, int raioDp) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(cor);
        g.setCornerRadius(dp(raioDp));
        g.setStroke(dp(2), Color.parseColor("#FF2E4D"));
        return g;
    }

    private void criarBolha() {
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        bolha = new TextView(this);
        bolha.setText("🔴\nBRABO");
        bolha.setTextColor(Color.WHITE);
        bolha.setTextSize(13);
        bolha.setGravity(Gravity.CENTER);
        bolha.setBackground(fundo(Color.parseColor("#16161F"), 999));

        int tipo = Build.VERSION.SDK_INT >= 26
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
        bolhaParams = new WindowManager.LayoutParams(
                dp(72), dp(72), tipo,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                PixelFormat.TRANSLUCENT);
        bolhaParams.gravity = Gravity.TOP | Gravity.START;
        bolhaParams.x = dp(16);
        bolhaParams.y = dp(220);

        bolha.setOnTouchListener(new View.OnTouchListener() {
            private int inicioX, inicioY;
            private float toqueX, toqueY;
            private long tempoToque;

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        inicioX = bolhaParams.x;
                        inicioY = bolhaParams.y;
                        toqueX = e.getRawX();
                        toqueY = e.getRawY();
                        tempoToque = System.currentTimeMillis();
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        bolhaParams.x = inicioX + (int) (e.getRawX() - toqueX);
                        bolhaParams.y = inicioY + (int) (e.getRawY() - toqueY);
                        wm.updateViewLayout(bolha, bolhaParams);
                        if (painelAberto) posicionarPainel();
                        return true;
                    case MotionEvent.ACTION_UP:
                        float dx = Math.abs(e.getRawX() - toqueX);
                        float dy = Math.abs(e.getRawY() - toqueY);
                        long dt = System.currentTimeMillis() - tempoToque;
                        if (dx < dp(12) && dy < dp(12) && dt < 400) {
                            alternarPainel();
                        }
                        return true;
                }
                return false;
            }
        });

        wm.addView(bolha, bolhaParams);
        Toast.makeText(this, "Bolha ligada! Toque nela pra abrir as funções.",
                Toast.LENGTH_LONG).show();
    }

    private Button botaoPainel(String texto, int cor, View.OnClickListener clique) {
        Button b = new Button(this);
        b.setText(texto);
        b.setTextColor(Color.WHITE);
        b.setTextSize(16);
        b.setAllCaps(false);
        b.setBackground(fundo(cor, 14));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(52));
        lp.setMargins(dp(6), dp(4), dp(6), dp(4));
        b.setLayoutParams(lp);
        b.setOnClickListener(clique);
        return b;
    }

    private void alternarPainel() {
        if (painelAberto) fecharPainel(); else abrirPainel();
    }

    private void abrirPainel() {
        painel = new LinearLayout(this);
        painel.setOrientation(LinearLayout.VERTICAL);
        painel.setBackground(fundo(Color.parseColor("#101018"), 20));
        painel.setPadding(dp(8), dp(10), dp(8), dp(10));

        TextView titulo = new TextView(this);
        titulo.setText("⚽ " + Dados.NOME + " • live " + Dados.HORARIO_LIVE);
        titulo.setTextColor(Color.WHITE);
        titulo.setTextSize(15);
        titulo.setGravity(Gravity.CENTER);
        painel.addView(titulo);

        painel.addView(botaoPainel("⚽ GOOOL!", Color.parseColor("#1E7A34"),
                v -> Sons.gol(this)));
        painel.addView(botaoPainel("😱 ERROU!", Color.parseColor("#8A1F2D"),
                v -> Sons.errou(this)));
        painel.addView(botaoPainel("💸 PIX!", Color.parseColor("#0F6E5C"),
                v -> Sons.pix(this)));
        painel.addView(botaoPainel("🥊 X1!", Color.parseColor("#6A2FB5"),
                v -> Sons.x1(this)));
        painel.addView(botaoPainel("⏹ Parar som", Color.parseColor("#33333F"),
                v -> Sons.parar()));
        painel.addView(botaoPainel(
                cameraLigada ? "📷 Desligar câmera" : "📷 Ligar câmera",
                Color.parseColor("#33333F"), v -> alternarCamera()));
        painel.addView(botaoPainel("✖ Fechar painel", Color.parseColor("#22222C"),
                v -> fecharPainel()));
        painel.addView(botaoPainel("🔴 Desligar bolha", Color.parseColor("#5C1220"),
                v -> pararTudo()));

        int tipo = Build.VERSION.SDK_INT >= 26
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(
                dp(240), WindowManager.LayoutParams.WRAP_CONTENT, tipo,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.START;
        painel.setTag(p);
        posicionarPainelParams(p);
        wm.addView(painel, p);
        painelAberto = true;
    }

    private void posicionarPainelParams(WindowManager.LayoutParams p) {
        int larguraTela = getResources().getDisplayMetrics().widthPixels;
        p.x = Math.min(bolhaParams.x, larguraTela - dp(256));
        if (p.x < dp(8)) p.x = dp(8);
        p.y = bolhaParams.y + dp(80);
    }

    private void posicionarPainel() {
        if (painel == null) return;
        WindowManager.LayoutParams p =
                (WindowManager.LayoutParams) painel.getTag();
        posicionarPainelParams(p);
        wm.updateViewLayout(painel, p);
    }

    private void fecharPainel() {
        if (painel != null) {
            try { wm.removeView(painel); } catch (Exception ignored) {}
            painel = null;
        }
        painelAberto = false;
    }

    /** Câmera SÓ liga se o Paulo ativar aqui na bolha. */
    private void alternarCamera() {
        if (cameraLigada) {
            desligarCamera();
            fecharPainel();
            abrirPainel();
            return;
        }
        if (checkSelfPermission(android.Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
            Toast.makeText(this, "Permita a câmera no app primeiro.",
                    Toast.LENGTH_LONG).show();
            Intent i = new Intent(this, MainActivity.class);
            i.putExtra("pedir_camera", true);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
            return;
        }
        try {
            int idFrontal = 0;
            for (int i = 0; i < Camera.getNumberOfCameras(); i++) {
                Camera.CameraInfo info = new Camera.CameraInfo();
                Camera.getCameraInfo(i, info);
                if (info.facing == Camera.CameraInfo.CAMERA_FACING_FRONT) {
                    idFrontal = i;
                    break;
                }
            }
            camera = Camera.open(idFrontal);
            cameraView = new SurfaceView(this);
            final Camera cam = camera;
            cameraView.getHolder().addCallback(new SurfaceHolder.Callback() {
                @Override
                public void surfaceCreated(SurfaceHolder h) {
                    try {
                        cam.setPreviewDisplay(h);
                        cam.setDisplayOrientation(90);
                        cam.startPreview();
                    } catch (Exception ignored) {}
                }
                @Override public void surfaceChanged(SurfaceHolder h, int f, int w, int ht) {}
                @Override public void surfaceDestroyed(SurfaceHolder h) {}
            });
            int tipo = Build.VERSION.SDK_INT >= 26
                    ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                    : WindowManager.LayoutParams.TYPE_PHONE;
            WindowManager.LayoutParams p = new WindowManager.LayoutParams(
                    dp(150), dp(200), tipo,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                    PixelFormat.TRANSLUCENT);
            p.gravity = Gravity.TOP | Gravity.END;
            p.x = dp(12);
            p.y = dp(90);
            wm.addView(cameraView, p);
            cameraLigada = true;
            fecharPainel();
            abrirPainel();
        } catch (Exception e) {
            Toast.makeText(this, "Não deu pra ligar a câmera neste aparelho.",
                    Toast.LENGTH_LONG).show();
            desligarCamera();
        }
    }

    private void desligarCamera() {
        try { if (camera != null) { camera.stopPreview(); camera.release(); } }
        catch (Exception ignored) {}
        camera = null;
        if (cameraView != null) {
            try { wm.removeView(cameraView); } catch (Exception ignored) {}
            cameraView = null;
        }
        cameraLigada = false;
    }

    private void pararTudo() {
        Sons.parar();
        desligarCamera();
        fecharPainel();
        stopSelf();
    }

    @Override
    public void onDestroy() {
        desligarCamera();
        fecharPainel();
        if (bolha != null) {
            try { wm.removeView(bolha); } catch (Exception ignored) {}
            bolha = null;
        }
        super.onDestroy();
    }
}

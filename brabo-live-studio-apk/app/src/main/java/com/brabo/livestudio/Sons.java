package com.brabo.livestudio;

import android.content.Context;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;

/** Sons de efeito gerados no aparelho (sem internet, sem arquivo). */
public final class Sons {
    private static ToneGenerator tom;

    private static ToneGenerator tom() {
        if (tom == null) tom = new ToneGenerator(AudioManager.STREAM_MUSIC, 100);
        return tom;
    }

    public static void parar() {
        try { tom().stopTone(); } catch (Exception ignored) {}
    }

    private static void vibrar(Context ctx, long ms) {
        try {
            Vibrator v = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                v.vibrate(ms);
            }
        } catch (Exception ignored) {}
    }

    /** Sequência de tons: cada par é (tom, duração ms). */
    private static void sequencia(final int[][] passos) {
        new Thread(() -> {
            for (int[] p : passos) {
                try {
                    tom().startTone(p[0], p[1]);
                    Thread.sleep(p[1] + 40);
                } catch (Exception ignored) {}
            }
        }).start();
    }

    public static void gol(Context ctx) {
        vibrar(ctx, 300);
        sequencia(new int[][]{
                {ToneGenerator.TONE_DTMF_1, 150},
                {ToneGenerator.TONE_DTMF_3, 150},
                {ToneGenerator.TONE_DTMF_5, 150},
                {ToneGenerator.TONE_DTMF_8, 500},
                {ToneGenerator.TONE_DTMF_0, 600},
        });
    }

    public static void errou(Context ctx) {
        vibrar(ctx, 200);
        sequencia(new int[][]{
                {ToneGenerator.TONE_DTMF_8, 250},
                {ToneGenerator.TONE_DTMF_5, 250},
                {ToneGenerator.TONE_DTMF_2, 500},
        });
    }

    public static void pix(Context ctx) {
        vibrar(ctx, 120);
        sequencia(new int[][]{
                {ToneGenerator.TONE_DTMF_9, 120},
                {ToneGenerator.TONE_DTMF_0, 120},
                {ToneGenerator.TONE_DTMF_9, 300},
        });
    }

    public static void x1(Context ctx) {
        vibrar(ctx, 250);
        sequencia(new int[][]{
                {ToneGenerator.TONE_DTMF_4, 150},
                {ToneGenerator.TONE_DTMF_4, 150},
                {ToneGenerator.TONE_DTMF_7, 450},
        });
    }

    private Sons() {}
}

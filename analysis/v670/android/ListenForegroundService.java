package com.emptybox.companion;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.view.accessibility.AccessibilityEventCompat;

/* JADX INFO: loaded from: classes10.dex */
public class ListenForegroundService extends Service {
    private static final String CHANNEL = "emptybox_listen";
    private static final int NOTIFICATION_ID = 4109;
    private PowerManager.WakeLock wakeLock;

    @Override // android.app.Service
    public void onCreate() {
        super.onCreate();
        createChannel();
        PowerManager pm = (PowerManager) getSystemService("power");
        if (pm != null) {
            this.wakeLock = pm.newWakeLock(1, "EmptyBox:Listen");
            this.wakeLock.setReferenceCounted(false);
            this.wakeLock.acquire();
        }
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "一起听歌", 2);
            channel.setDescription("锁屏时保持一起听歌播放");
            channel.setShowBadge(false);
            NotificationManager nm = (NotificationManager) getSystemService(NotificationManager.class);
            if (nm != null) {
                nm.createNotificationChannel(channel);
            }
        }
    }

    @Override // android.app.Service
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification.Builder builder;
        String title = intent == null ? "一起听歌" : intent.getStringExtra("title");
        String character = intent == null ? "Load" : intent.getStringExtra("character");
        if (title == null || title.isEmpty()) {
            title = "一起听歌";
        }
        if (character == null || character.isEmpty()) {
            character = "Load";
        }
        Intent open = new Intent(this, (Class<?>) MainActivity.class);
        open.addFlags(872415232);
        int piFlags = 134217728 | AccessibilityEventCompat.TYPE_VIEW_TARGETED_BY_SCROLL;
        PendingIntent content = PendingIntent.getActivity(this, 0, open, piFlags);
        if (Build.VERSION.SDK_INT >= 26) {
            builder = new Notification.Builder(this, CHANNEL);
        } else {
            builder = new Notification.Builder(this);
        }
        builder.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("一起听歌 · " + character).setContentText(title).setContentIntent(content).setOngoing(true).setOnlyAlertOnce(true);
        builder.setCategory(NotificationCompat.CATEGORY_TRANSPORT);
        startForeground(NOTIFICATION_ID, builder.build());
        return 2;
    }

    @Override // android.app.Service
    public void onDestroy() {
        if (this.wakeLock != null && this.wakeLock.isHeld()) {
            this.wakeLock.release();
        }
        super.onDestroy();
    }

    @Override // android.app.Service
    public IBinder onBind(Intent intent) {
        return null;
    }
}

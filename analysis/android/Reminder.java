package com.lily.emptybox;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.util.Calendar;

/* JADX INFO: loaded from: classes.dex */
public class Reminder {
    public static final String CHANNEL = "daily";
    private static final int REQ = 2001;

    public static void ensureChannel(Context context) {
        NotificationManager notificationManager;
        if (Build.VERSION.SDK_INT < 26 || (notificationManager = (NotificationManager) context.getSystemService("notification")) == null || notificationManager.getNotificationChannel(CHANNEL) != null) {
            return;
        }
        NotificationChannel notificationChannel = new NotificationChannel(CHANNEL, "每日提醒", 3);
        notificationChannel.setDescription("提醒你去看看他们");
        notificationManager.createNotificationChannel(notificationChannel);
    }

    public static void schedule(Context context) {
        try {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService("alarm");
            PendingIntent broadcast = PendingIntent.getBroadcast(context, REQ, new Intent(context, (Class<?>) Receiver.class), 201326592);
            Calendar calendar = Calendar.getInstance();
            calendar.set(11, 20);
            calendar.set(12, 0);
            calendar.set(13, 0);
            if (calendar.getTimeInMillis() <= System.currentTimeMillis()) {
                calendar.add(6, 1);
            }
            if (alarmManager != null) {
                alarmManager.setInexactRepeating(0, calendar.getTimeInMillis(), 86400000L, broadcast);
            }
        } catch (Exception unused) {
        }
    }

    public static void show(Context context) {
        Notification.Builder builder;
        try {
            ensureChannel(context);
            NotificationManager notificationManager = (NotificationManager) context.getSystemService("notification");
            if (notificationManager == null) {
                return;
            }
            PendingIntent activity = PendingIntent.getActivity(context, 3001, new Intent(context, (Class<?>) MainActivity.class), 201326592);
            String str = new String[]{"他还在等你。今天要不要去见一面？", "「你回来了。」——去看看他吧。", "今天也还没说话呢。"}[(int) ((System.currentTimeMillis() / 86400000) % ((long) 3))];
            if (Build.VERSION.SDK_INT >= 26) {
                builder = new Notification.Builder(context, CHANNEL);
            } else {
                builder = new Notification.Builder(context);
            }
            builder.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("空盒子 · 日常").setContentText(str).setAutoCancel(true).setContentIntent(activity);
            notificationManager.notify(4001, builder.build());
        } catch (Exception unused) {
        }
    }

    public static class Receiver extends BroadcastReceiver {
        @Override // android.content.BroadcastReceiver
        public void onReceive(Context context, Intent intent) {
            Reminder.show(context);
        }
    }
}

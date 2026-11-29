package com.lily.emptybox;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.Calendar;
import org.json.JSONArray;

/* JADX INFO: loaded from: classes.dex */
public class Proactive {
    public static final String CHANNEL = "proactive";
    private static final String KEY = "pending";
    private static final int NOTIFY_ID = 5002;
    private static final String PREFS = "emptybox_proactive";
    private static final int REQ = 5001;

    public static void ensureChannel(Context context) {
        NotificationManager notificationManager;
        if (Build.VERSION.SDK_INT < 26 || (notificationManager = (NotificationManager) context.getSystemService("notification")) == null || notificationManager.getNotificationChannel(CHANNEL) != null) {
            return;
        }
        NotificationChannel notificationChannel = new NotificationChannel(CHANNEL, "他的消息", 4);
        notificationChannel.setDescription("Load 想找你时发来的消息");
        notificationManager.createNotificationChannel(notificationChannel);
    }

    public static void schedule(Context context) {
        try {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService("alarm");
            if (alarmManager == null) {
                return;
            }
            alarmManager.set(0, nextTrigger(), PendingIntent.getBroadcast(context, REQ, new Intent(context, (Class<?>) Receiver.class), 201326592));
        } catch (Exception unused) {
        }
    }

    public static void cancel(Context context) {
        try {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService("alarm");
            PendingIntent broadcast = PendingIntent.getBroadcast(context, REQ, new Intent(context, (Class<?>) Receiver.class), 201326592);
            if (alarmManager != null) {
                alarmManager.cancel(broadcast);
            }
        } catch (Exception unused) {
        }
    }

    private static long nextTrigger() {
        Calendar calendar = Calendar.getInstance();
        calendar.add(12, ((int) (Math.random() * 65.0d)) + 45);
        int i = calendar.get(11);
        if (i >= 23 || i < 9) {
            calendar.add(6, i >= 23 ? 1 : 0);
            calendar.set(11, 9);
            calendar.set(12, ((int) (Math.random() * 50.0d)) + 20);
            calendar.set(13, 0);
        }
        return calendar.getTimeInMillis();
    }

    public static void trigger(Context context) throws Throwable {
        ensureChannel(context);
        try {
            String strThink = ProactiveBrain.think(context);
            if (strThink != null && !strThink.isEmpty()) {
                queue(context, strThink);
                post(context, strThink);
            }
        } catch (Exception unused) {
        }
        schedule(context);
    }

    private static void queue(Context context, String str) {
        JSONArray jSONArray;
        try {
            SharedPreferences sharedPreferences = context.getSharedPreferences(PREFS, 0);
            try {
                jSONArray = new JSONArray(sharedPreferences.getString(KEY, "[]"));
            } catch (Exception unused) {
                jSONArray = new JSONArray();
            }
            jSONArray.put(str);
            while (jSONArray.length() > 30) {
                jSONArray.remove(0);
            }
            sharedPreferences.edit().putString(KEY, jSONArray.toString()).apply();
        } catch (Exception unused2) {
        }
    }

    public static String takePending(Context context) {
        try {
            SharedPreferences sharedPreferences = context.getSharedPreferences(PREFS, 0);
            String string = sharedPreferences.getString(KEY, "[]");
            sharedPreferences.edit().putString(KEY, "[]").apply();
            return string;
        } catch (Exception unused) {
            return "[]";
        }
    }

    public static void postTest(Context context) {
        ensureChannel(context);
        post(context, "这是一条测试消息。看到它就说明通知是通的。");
    }

    private static void post(Context context, String str) {
        Notification.Builder builder;
        try {
            NotificationManager notificationManager = (NotificationManager) context.getSystemService("notification");
            if (notificationManager == null) {
                return;
            }
            Intent intent = new Intent(context, (Class<?>) MainActivity.class);
            intent.setFlags(335544320);
            PendingIntent activity = PendingIntent.getActivity(context, NOTIFY_ID, intent, 201326592);
            if (Build.VERSION.SDK_INT >= 26) {
                builder = new Notification.Builder(context, CHANNEL);
            } else {
                builder = new Notification.Builder(context);
            }
            builder.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("Load").setContentText(str).setStyle(new Notification.BigTextStyle().bigText(str)).setAutoCancel(true).setContentIntent(activity);
            notificationManager.notify(NOTIFY_ID, builder.build());
        } catch (Exception unused) {
        }
    }

    public static class Receiver extends BroadcastReceiver {
        @Override // android.content.BroadcastReceiver
        public void onReceive(final Context context, Intent intent) {
            final BroadcastReceiver.PendingResult pendingResultGoAsync = goAsync();
            new Thread(new Runnable() { // from class: com.lily.emptybox.Proactive$Receiver$$ExternalSyntheticLambda0
                @Override // java.lang.Runnable
                public final void run() {
                    Proactive.Receiver.lambda$onReceive$0(context, pendingResultGoAsync);
                }
            }).start();
        }

        static /* synthetic */ void lambda$onReceive$0(Context context, BroadcastReceiver.PendingResult pendingResult) {
            try {
                Proactive.trigger(context);
            } finally {
                pendingResult.finish();
            }
        }
    }
}

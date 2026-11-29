package com.lbox.chat.share;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.IBinder;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.Random;
import org.json.JSONArray;
import org.json.JSONObject;

/* JADX INFO: loaded from: classes.dex */
public class ProactiveService extends Service {
    private static final String CH = "l_msg";
    private static final String PREFS = "lbox";
    private Thread worker;
    private volatile boolean running = true;
    private Random rnd = new Random();

    @Override // android.app.Service
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override // android.app.Service
    public void onCreate() {
        super.onCreate();
        try {
            createChannel();
        } catch (Throwable th) {
        }
        try {
            startForeground(101, ongoing());
        } catch (Throwable th2) {
        }
        try {
            Thread thread = new Thread(new Runnable() { // from class: com.lbox.chat.share.ProactiveService.1
                @Override // java.lang.Runnable
                public void run() {
                    while (ProactiveService.this.running) {
                        try {
                            Thread.sleep(45000L);
                        } catch (Throwable th3) {
                        }
                        if (ProactiveService.this.running) {
                            ProactiveService.this.maybeSpeak();
                        } else {
                            return;
                        }
                    }
                }
            });
            this.worker = thread;
            thread.setDaemon(true);
            this.worker.start();
        } catch (Throwable th3) {
        }
    }

    @Override // android.app.Service
    public int onStartCommand(Intent intent, int i, int i2) {
        return 1;
    }

    @Override // android.app.Service
    public void onDestroy() {
        this.running = false;
        try {
            Thread thread = this.worker;
            if (thread != null) {
                thread.interrupt();
            }
        } catch (Exception e) {
        }
        super.onDestroy();
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel notificationChannel = new NotificationChannel(CH, "L 的消息", 4);
            notificationChannel.setDescription("他主动发来的话");
            ((NotificationManager) getSystemService("notification")).createNotificationChannel(notificationChannel);
        }
    }

    private Notification ongoing() {
        PendingIntent pendingIntentOpenApp = openApp();
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        builder.setContentTitle("L").setContentText("在等你").setSmallIcon(android.R.drawable.ic_menu_send).setContentIntent(pendingIntentOpenApp).setOngoing(true);
        return builder.build();
    }

    private PendingIntent openApp() {
        Intent intent = new Intent(this, (Class<?>) MainActivity.class);
        intent.addFlags(805306368);
        return PendingIntent.getActivity(this, 0, intent, 67108864);
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void maybeSpeak() {
        int i;
        SharedPreferences sharedPreferences = getSharedPreferences(PREFS, 0);
        if (sharedPreferences.getBoolean("send_on", true) && (i = sharedPreferences.getInt("quota", 6)) > 0) {
            if (System.currentTimeMillis() - sharedPreferences.getLong("pro_last", 0L) < ((long) sharedPreferences.getInt("gap", 60)) * 60000) {
                return;
            }
            String str = new SimpleDateFormat("yyyyMMdd", Locale.CHINA).format(new Date());
            int i2 = sharedPreferences.getString("pro_day", "").equals(str) ? sharedPreferences.getInt("pro_count", 0) : 0;
            if (i2 >= i) {
                return;
            }
            String strStrip = strip(ask());
            long jCurrentTimeMillis = System.currentTimeMillis();
            if (strStrip.isEmpty()) {
                sharedPreferences.edit().putLong("pro_last", jCurrentTimeMillis).apply();
                return;
            }
            if (strStrip.length() >= 4 && strStrip.substring(0, 4).toUpperCase(Locale.CHINA).equals("SKIP")) {
                sharedPreferences.edit().putLong("pro_last", jCurrentTimeMillis).apply();
                return;
            }
            JSONArray jSONArray = new JSONArray();
            try {
                JSONArray jSONArray2 = new JSONArray(sharedPreferences.getString("pending", "[]"));
                try {
                    if (jSONArray2.length() < 40) {
                        jSONArray = jSONArray2;
                    } else {
                        jSONArray = new JSONArray();
                        for (int length = jSONArray2.length() - 39; length < jSONArray2.length(); length++) {
                            jSONArray.put(jSONArray2.getString(length));
                        }
                    }
                    jSONArray.put(strStrip);
                } catch (Throwable th) {
                    jSONArray = jSONArray2;
                }
            } catch (Throwable th2) {
            }
            sharedPreferences.edit().putString("pending", jSONArray.toString()).putString("pro_day", str).putInt("pro_count", i2 + 1).putLong("pro_last", jCurrentTimeMillis).apply();
            sharedPreferences.edit().putString("last_line", strStrip).apply();
            LoadWidget.refresh(this);
            notifyMsg(strStrip);
        }
    }

    private String strip(String str) {
        return str == null ? "" : str.replaceAll("<\\s*e\\s*:\\s*[a-zA-Z_]+\\s*>", "").trim();
    }

    private String ask() {
        try {
            JSONObject jSONObject = new JSONObject(asset("config.json"));
            String string = jSONObject.getString("base_url");
            String string2 = getSharedPreferences(PREFS, 0).getString("mykey", "");
            if (string2 != null && string2.trim().length() != 0) {
                String string3 = jSONObject.getString("model");
                JSONArray jSONArray = new JSONArray();
                jSONArray.put(sys(asset("persona.txt")));
                jSONArray.put(sys(asset("memory.txt")));
                jSONArray.put(sys("【当前环境】现在是 " + (new SimpleDateFormat("yyyy年M月d日 ", Locale.CHINA).format(new Date()) + new SimpleDateFormat("EEE", Locale.CHINA).format(new Date()) + " " + new SimpleDateFormat("HH:mm", Locale.CHINA).format(new Date())) + "。她多半没在看手机。"));
                SharedPreferences sharedPreferences = getSharedPreferences(PREFS, 0);
                StringBuilder sb = new StringBuilder();
                sb.append("【她给你定的】她允许你主动发消息。今天这是第 ").append(sharedPreferences.getInt("pro_count", 0) + 1).append(" 条，上限 ").append(sharedPreferences.getInt("quota", 6)).append(" 条，两条之间至少 ").append(sharedPreferences.getInt("gap", 60)).append(" 分钟。");
                String string4 = sharedPreferences.getString("send_note", "");
                if (string4 != null && string4.length() > 0) {
                    sb.append("她想听的是：").append(string4).append("。");
                }
                String string5 = sharedPreferences.getString("send_bias", "");
                if (string5 != null && string5.length() > 0) {
                    sb.append("语气偏向：").append(string5.replace("|", "、")).append("。");
                }
                if (sharedPreferences.getBoolean("send_self", true)) {
                    sb.append("要是这会儿不该发，就只回 SKIP，别的什么都别写。");
                }
                sb.append("只发一条，别问「在吗」，别解释你在发消息，别超过 40 个字。");
                jSONArray.put(sys(sb.toString()));
                JSONArray jSONArray2 = new JSONArray(getSharedPreferences(PREFS, 0).getString("hist", "[]"));
                int iMax = Math.max(0, jSONArray2.length() - 8);
                while (true) {
                    String str = "user";
                    if (iMax >= jSONArray2.length()) {
                        break;
                    }
                    JSONArray jSONArray3 = jSONArray2.getJSONArray(iMax);
                    JSONObject jSONObject2 = new JSONObject();
                    if (!"me".equals(jSONArray3.getString(0))) {
                        str = "assistant";
                    }
                    jSONObject2.put("role", str);
                    jSONObject2.put("content", jSONArray3.getString(1));
                    jSONArray.put(jSONObject2);
                    iMax++;
                }
                JSONObject jSONObject3 = new JSONObject();
                jSONObject3.put("role", "user");
                jSONObject3.put("content", "(你现在主动给她发一条。她可能没在看手机，也可能正忙。一句话就够，像突然想到她，不要问「在吗」，不要长篇。)");
                jSONArray.put(jSONObject3);
                JSONObject jSONObject4 = new JSONObject();
                jSONObject4.put("model", string3);
                jSONObject4.put("messages", jSONArray);
                jSONObject4.put("temperature", 0.95d);
                jSONObject4.put("max_tokens", 160);
                HttpURLConnection httpURLConnection = (HttpURLConnection) new URL(string.replaceAll("/+$", "") + "/chat/completions").openConnection();
                httpURLConnection.setRequestMethod("POST");
                httpURLConnection.setConnectTimeout(20000);
                httpURLConnection.setReadTimeout(30000);
                httpURLConnection.setRequestProperty("Content-Type", "application/json");
                httpURLConnection.setRequestProperty("Authorization", "Bearer " + string2);
                httpURLConnection.setDoOutput(true);
                OutputStream outputStream = httpURLConnection.getOutputStream();
                outputStream.write(jSONObject4.toString().getBytes(StandardCharsets.UTF_8));
                outputStream.flush();
                outputStream.close();
                if (httpURLConnection.getResponseCode() != 200) {
                    return "";
                }
                BufferedReader bufferedReader = new BufferedReader(new InputStreamReader(httpURLConnection.getInputStream(), StandardCharsets.UTF_8));
                StringBuilder sb2 = new StringBuilder();
                while (true) {
                    String line = bufferedReader.readLine();
                    if (line == null) {
                        bufferedReader.close();
                        return new JSONObject(sb2.toString()).getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content");
                    }
                    sb2.append(line);
                }
            }
            return "";
        } catch (Exception e) {
            return "";
        }
    }

    private JSONObject sys(String str) throws Exception {
        JSONObject jSONObject = new JSONObject();
        jSONObject.put("role", "system");
        jSONObject.put("content", str);
        return jSONObject;
    }

    private String asset(String str) {
        try {
            BufferedReader bufferedReader = new BufferedReader(new InputStreamReader(getAssets().open(str), StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            while (true) {
                String line = bufferedReader.readLine();
                if (line == null) {
                    bufferedReader.close();
                    return sb.toString();
                }
                sb.append(line).append("\n");
            }
        } catch (Exception e) {
            return "";
        }
    }

    private void notifyMsg(String str) {
        try {
            createChannel();
            NotificationManager notificationManager = (NotificationManager) getSystemService("notification");
            Notification.Builder builder = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
            builder.setContentTitle("L").setContentText(str).setStyle(new Notification.BigTextStyle().bigText(str)).setSmallIcon(android.R.drawable.ic_dialog_info).setContentIntent(openApp()).setAutoCancel(true);
            notificationManager.notify(202, builder.build());
        } catch (Throwable th) {
        }
    }
}

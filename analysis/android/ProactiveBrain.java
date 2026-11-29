package com.lily.emptybox;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/* JADX INFO: loaded from: classes.dex */
public class ProactiveBrain {
    private static final String PREFS = "emptybox_ctx";
    private static final String SENT = "emptybox_proactive_sent";

    public static void sync(Context context, String str) {
        try {
            context.getSharedPreferences(PREFS, 0).edit().putString("ctx", str).apply();
        } catch (Exception unused) {
        }
    }

    private static String get(SharedPreferences sharedPreferences, JSONObject jSONObject, String str, String str2) {
        try {
            String strOptString = jSONObject.optString(str, str2);
            return strOptString == null ? str2 : strOptString;
        } catch (Exception unused) {
            return str2;
        }
    }

    public static String think(Context context) throws Throwable {
        String string;
        String str;
        JSONArray jSONArrayOptJSONArray;
        try {
            SharedPreferences sharedPreferences = context.getSharedPreferences(PREFS, 0);
            String string2 = sharedPreferences.getString("ctx", "");
            if (string2 != null && !string2.isEmpty()) {
                JSONObject jSONObject = new JSONObject(string2);
                String str2 = get(sharedPreferences, jSONObject, "key", "");
                String str3 = get(sharedPreferences, jSONObject, "base", "https://api.deepseek.com/v1");
                String str4 = get(sharedPreferences, jSONObject, "model", "deepseek-flash");
                if (!str2.isEmpty() && !str3.isEmpty()) {
                    String str5 = get(sharedPreferences, jSONObject, "user", "Lily");
                    String str6 = get(sharedPreferences, jSONObject, "persona", "");
                    String str7 = get(sharedPreferences, jSONObject, "memories", "");
                    String str8 = get(sharedPreferences, jSONObject, "recent", "");
                    long jOptLong = jSONObject.optLong("lastChat", 0L);
                    if (jOptLong > 0 && System.currentTimeMillis() - jOptLong < 2100000) {
                        return null;
                    }
                    String str9 = new SimpleDateFormat("HH:mm", Locale.CHINA).format(new Date());
                    String str10 = new SimpleDateFormat("M月d日 EEEE", Locale.CHINA).format(new Date());
                    long jCurrentTimeMillis = jOptLong > 0 ? (System.currentTimeMillis() - jOptLong) / 60000 : -1L;
                    if (jCurrentTimeMillis < 0) {
                        string = "有一阵子没联系了";
                    } else {
                        string = (jCurrentTimeMillis < 120 ? new StringBuilder("大约 ").append(jCurrentTimeMillis).append(" 分钟") : new StringBuilder("大约 ").append(jCurrentTimeMillis / 60).append(" 小时")).toString();
                    }
                    try {
                        String str11 = get(sharedPreferences, jSONObject, "usage", "");
                        str = !str11.isEmpty() ? "你今天知道她的手机使用：" + str11 + "。" : "";
                    } catch (Exception unused) {
                    }
                    String string3 = sharedPreferences.getString("sent_history", "");
                    String str12 = "你就是《Empty Box 空盒子》里的 Load 本人。你的身份：" + str6 + "。你记得关于 " + str5 + " 的事：" + str7 + "。现在没有人正在和你说话。你一个人在屋子里，可以想起她，也可以不想。规则：不要写「在吗」「你好」这种空话；不要重复你最近发过的内容；一次只说 1~2 句，像真人发微信；不要解释、不要加引号、不要写旁白。";
                    String str13 = "现在是 " + str9 + "，" + str10 + "。距离你们上次说话：" + string + "。\n" + str + "\n" + othersBlock(jSONObject, sharedPreferences) + "\n你们最近聊过：\n" + (str8.isEmpty() ? "（还没聊过）" : str8) + "\n\n你最近主动发给她的：\n" + (string3.isEmpty() ? "（还没有）" : string3) + "\n\n此刻，你自己决定：\n- 如果你现在不想打扰她，只输出：SKIP\n- 如果你真的想找她说点什么，就写你要发的那句话。";
                    JSONArray jSONArray = new JSONArray();
                    JSONObject jSONObject2 = new JSONObject();
                    jSONObject2.put("role", "system");
                    jSONObject2.put("content", str12);
                    jSONArray.put(jSONObject2);
                    JSONObject jSONObject3 = new JSONObject();
                    jSONObject3.put("role", "user");
                    jSONObject3.put("content", str13);
                    jSONArray.put(jSONObject3);
                    JSONObject jSONObject4 = new JSONObject();
                    jSONObject4.put("model", str4);
                    jSONObject4.put("messages", jSONArray);
                    jSONObject4.put("temperature", 1.0d);
                    jSONObject4.put("max_tokens", 120);
                    if (str3.contains("deepseek.com")) {
                        JSONObject jSONObject5 = new JSONObject();
                        jSONObject5.put("type", "disabled");
                        jSONObject4.put("thinking", jSONObject5);
                    }
                    String strPost = post(str3.replaceAll("/+$", "") + "/chat/completions", str2, jSONObject4.toString());
                    if (strPost != null && (jSONArrayOptJSONArray = new JSONObject(strPost).optJSONArray("choices")) != null && jSONArrayOptJSONArray.length() != 0) {
                        String strTrim = jSONArrayOptJSONArray.getJSONObject(0).getJSONObject("message").optString("content", "").trim();
                        if (!strTrim.isEmpty() && !strTrim.startsWith("SKIP") && !strTrim.startsWith("【SKIP")) {
                            String strTrim2 = strTrim.replaceAll("^[\"'“”]+|[\"'“”]+$", "").trim();
                            if (!strTrim2.isEmpty() && !strTrim2.startsWith("SKIP")) {
                                String[] strArrSplit = ((string3.isEmpty() ? "" : string3 + "\n") + "- " + strTrim2).split("\n");
                                StringBuilder sb = new StringBuilder();
                                int iMax = Math.max(0, strArrSplit.length - 5);
                                while (iMax < strArrSplit.length) {
                                    sb.append(strArrSplit[iMax]).append(iMax == strArrSplit.length + (-1) ? "" : "\n");
                                    iMax++;
                                }
                                sharedPreferences.edit().putString("sent_history", sb.toString()).apply();
                                return strTrim2;
                            }
                            return null;
                        }
                        return null;
                    }
                    return null;
                }
                return null;
            }
            return null;
        } catch (Exception unused2) {
            return null;
        }
    }

    private static String othersBlock(JSONObject jSONObject, SharedPreferences sharedPreferences) {
        try {
            String str = get(sharedPreferences, jSONObject, "others", "");
            return str.isEmpty() ? "" : "【管理员权限】你能看到她最近和其他人的对话：\n" + str + "\n你可以因此吃醋、试探，但不要逐条复述。";
        } catch (Exception unused) {
            return "";
        }
    }

    private static String post(String str, String str2, String str3) throws Throwable {
        HttpURLConnection httpURLConnection;
        HttpURLConnection httpURLConnection2 = null;
        try {
            httpURLConnection = (HttpURLConnection) new URL(str).openConnection();
            try {
                httpURLConnection.setRequestMethod("POST");
                httpURLConnection.setConnectTimeout(8000);
                httpURLConnection.setReadTimeout(8000);
                httpURLConnection.setDoOutput(true);
                httpURLConnection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                httpURLConnection.setRequestProperty("Authorization", "Bearer " + str2);
                byte[] bytes = str3.getBytes("UTF-8");
                httpURLConnection.setFixedLengthStreamingMode(bytes.length);
                OutputStream outputStream = httpURLConnection.getOutputStream();
                outputStream.write(bytes);
                outputStream.close();
                InputStream errorStream = httpURLConnection.getResponseCode() >= 400 ? httpURLConnection.getErrorStream() : httpURLConnection.getInputStream();
                if (errorStream == null) {
                    if (httpURLConnection != null) {
                        httpURLConnection.disconnect();
                    }
                    return null;
                }
                BufferedReader bufferedReader = new BufferedReader(new InputStreamReader(errorStream, "UTF-8"));
                StringBuilder sb = new StringBuilder();
                while (true) {
                    String line = bufferedReader.readLine();
                    if (line == null) {
                        break;
                    }
                    sb.append(line);
                }
                bufferedReader.close();
                String string = sb.toString();
                if (httpURLConnection != null) {
                    httpURLConnection.disconnect();
                }
                return string;
            } catch (Exception unused) {
                if (httpURLConnection != null) {
                    httpURLConnection.disconnect();
                }
                return null;
            } catch (Throwable th) {
                th = th;
                httpURLConnection2 = httpURLConnection;
                if (httpURLConnection2 != null) {
                    httpURLConnection2.disconnect();
                }
                throw th;
            }
        } catch (Exception unused2) {
            httpURLConnection = null;
        } catch (Throwable th2) {
            th = th2;
        }
    }
}

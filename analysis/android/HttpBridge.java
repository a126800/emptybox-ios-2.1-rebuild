package com.lily.emptybox;

import android.webkit.JavascriptInterface;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Iterator;
import org.json.JSONObject;

/* JADX INFO: loaded from: classes.dex */
public class HttpBridge {
    @JavascriptInterface
    public String post(String str, String str2, String str3) throws Throwable {
        HttpURLConnection httpURLConnection = null;
        try {
            try {
                HttpURLConnection httpURLConnection2 = (HttpURLConnection) new URL(str).openConnection();
                try {
                    httpURLConnection2.setRequestMethod("POST");
                    httpURLConnection2.setConnectTimeout(20000);
                    httpURLConnection2.setReadTimeout(180000);
                    httpURLConnection2.setDoOutput(true);
                    httpURLConnection2.setDoInput(true);
                    httpURLConnection2.setRequestProperty("Accept", "application/json");
                    JSONObject jSONObject = new JSONObject(str2);
                    Iterator<String> itKeys = jSONObject.keys();
                    while (itKeys.hasNext()) {
                        String next = itKeys.next();
                        httpURLConnection2.setRequestProperty(next, jSONObject.getString(next));
                    }
                    byte[] bytes = str3.getBytes("UTF-8");
                    httpURLConnection2.setFixedLengthStreamingMode(bytes.length);
                    OutputStream outputStream = httpURLConnection2.getOutputStream();
                    outputStream.write(bytes);
                    outputStream.flush();
                    outputStream.close();
                    int responseCode = httpURLConnection2.getResponseCode();
                    InputStream errorStream = responseCode >= 400 ? httpURLConnection2.getErrorStream() : httpURLConnection2.getInputStream();
                    if (errorStream == null) {
                        String str4 = "{\"error\":{\"message\":\"HTTP " + responseCode + "\"}}";
                        if (httpURLConnection2 != null) {
                            httpURLConnection2.disconnect();
                        }
                        return str4;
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
                    if (!string.isEmpty()) {
                        if (httpURLConnection2 != null) {
                            httpURLConnection2.disconnect();
                        }
                        return string;
                    }
                    String str5 = "{\"error\":{\"message\":\"HTTP " + responseCode + " 返回为空\"}}";
                    if (httpURLConnection2 != null) {
                        httpURLConnection2.disconnect();
                    }
                    return str5;
                } catch (Exception e) {
                    e = e;
                    httpURLConnection = httpURLConnection2;
                    String str6 = "{\"error\":{\"message\":\"" + String.valueOf(e.getMessage()).replace("\\", " ").replace("\"", "'").replace("\n", " ") + "\"}}";
                    if (httpURLConnection != null) {
                        httpURLConnection.disconnect();
                    }
                    return str6;
                } catch (Throwable th) {
                    th = th;
                    httpURLConnection = httpURLConnection2;
                    if (httpURLConnection != null) {
                        httpURLConnection.disconnect();
                    }
                    throw th;
                }
            } catch (Throwable th2) {
                th = th2;
            }
        } catch (Exception e2) {
            e = e2;
        }
    }
}

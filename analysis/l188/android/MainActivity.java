package com.lbox.chat.share;

import android.app.Activity;
import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Process;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileWriter;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import org.json.JSONArray;
import org.json.JSONObject;

/* JADX INFO: loaded from: classes.dex */
public class MainActivity extends Activity {
    private static final int PICK_FILE = 1001;
    private static final int REQ_SCREEN = 4601;
    private static final int REQ_SPEECH = 4602;
    private int capH;
    private int capW;
    private ValueCallback<Uri[]> fileCb;
    private Handler h;
    private HandlerThread hThread;
    private ImageReader ir;
    private MediaProjectionManager mpm;
    private MediaProjection proj;
    private ServerSocket server;
    private SpeechRecognizer sr;
    private TextToSpeech tts;
    private Handler uiH;
    private VirtualDisplay vd;
    private WebView web;
    private int port = 8765;
    private volatile String frameB64 = "";
    private boolean listening = false;
    private final Runnable capTask = new Runnable() { // from class: com.lbox.chat.share.MainActivity.9
        @Override // java.lang.Runnable
        public void run() {
            Image imageAcquireLatestImage = null;
            try {
                try {
                    if (MainActivity.this.ir != null) {
                        imageAcquireLatestImage = MainActivity.this.ir.acquireLatestImage();
                    }
                    if (imageAcquireLatestImage != null) {
                        ByteBuffer buffer = imageAcquireLatestImage.getPlanes()[0].getBuffer();
                        int rowStride = imageAcquireLatestImage.getPlanes()[0].getRowStride() / Math.max(1, imageAcquireLatestImage.getPlanes()[0].getPixelStride());
                        Bitmap bitmapCreateBitmap = Bitmap.createBitmap(rowStride, imageAcquireLatestImage.getHeight(), Bitmap.Config.ARGB_8888);
                        bitmapCreateBitmap.copyPixelsFromBuffer(buffer);
                        Bitmap bitmapCreateBitmap2 = Bitmap.createBitmap(bitmapCreateBitmap, 0, 0, Math.min(MainActivity.this.capW, rowStride), imageAcquireLatestImage.getHeight());
                        ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream();
                        bitmapCreateBitmap2.compress(Bitmap.CompressFormat.JPEG, 52, byteArrayOutputStream);
                        MainActivity.this.frameB64 = "data:image/jpeg;base64," + Base64.encodeToString(byteArrayOutputStream.toByteArray(), 2);
                        byteArrayOutputStream.close();
                        bitmapCreateBitmap2.recycle();
                        bitmapCreateBitmap.recycle();
                    }
                    if (imageAcquireLatestImage != null) {
                        imageAcquireLatestImage.close();
                    }
                } catch (Exception e) {
                    if (imageAcquireLatestImage != null) {
                        imageAcquireLatestImage.close();
                    }
                } catch (Throwable th) {
                    if (imageAcquireLatestImage != null) {
                        try {
                            imageAcquireLatestImage.close();
                        } catch (Exception e2) {
                        }
                    }
                    throw th;
                }
            } catch (Exception e3) {
            }
            if (MainActivity.this.h != null) {
                MainActivity.this.h.postDelayed(this, 6000L);
            }
        }
    };

    @Override // android.app.Activity
    protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        try {
            installCrashGuard();
        } catch (Throwable th) {
        }
        try {
            SharedPreferences sharedPreferences = getSharedPreferences("lbox", 0);
            if (sharedPreferences.getBoolean("asr_pending", false)) {
                sharedPreferences.edit().putString("asr_mode", "system").putBoolean("asr_pending", false).apply();
            }
        } catch (Throwable th2) {
        }
        try {
            boot(bundle);
        } catch (Throwable th3) {
            showCrash(th3);
        }
    }

    private void installCrashGuard() {
        final Thread.UncaughtExceptionHandler defaultUncaughtExceptionHandler = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() { // from class: com.lbox.chat.share.MainActivity.1
            @Override // java.lang.Thread.UncaughtExceptionHandler
            public void uncaughtException(Thread thread, Throwable th) {
                try {
                    File externalFilesDir = MainActivity.this.getExternalFilesDir(null);
                    if (externalFilesDir != null) {
                        externalFilesDir.mkdirs();
                        FileWriter fileWriter = new FileWriter(new File(externalFilesDir, "crash.txt"), true);
                        fileWriter.write(System.lineSeparator() + "===== " + new Date().toString() + " ===== " + System.lineSeparator());
                        StringWriter stringWriter = new StringWriter();
                        th.printStackTrace(new PrintWriter(stringWriter));
                        fileWriter.write(stringWriter.toString());
                        fileWriter.flush();
                        fileWriter.close();
                    }
                } catch (Throwable th2) {
                }
                Thread.UncaughtExceptionHandler uncaughtExceptionHandler = defaultUncaughtExceptionHandler;
                if (uncaughtExceptionHandler != null) {
                    uncaughtExceptionHandler.uncaughtException(thread, th);
                }
            }
        });
    }

    private void showCrash(Throwable th) {
        try {
            StringWriter stringWriter = new StringWriter();
            th.printStackTrace(new PrintWriter(stringWriter));
            String str = "启动的时候断了。把这一屏截图发给我就行：\n\n" + stringWriter.toString();
            ScrollView scrollView = new ScrollView(this);
            TextView textView = new TextView(this);
            textView.setText(str);
            textView.setTextSize(12.0f);
            textView.setTextColor(-1513234);
            textView.setBackgroundColor(-16053488);
            textView.setPadding(28, 40, 28, 40);
            textView.setTextIsSelectable(true);
            scrollView.addView(textView);
            setContentView(scrollView);
        } catch (Throwable th2) {
        }
    }

    private void boot(Bundle bundle) {
        try {
            this.mpm = (MediaProjectionManager) getSystemService("media_projection");
        } catch (Throwable th) {
        }
        startServer();
        WebView webView = new WebView(this);
        this.web = webView;
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(false);
        this.web.setWebChromeClient(new WebChromeClient() { // from class: com.lbox.chat.share.MainActivity.2
            @Override // android.webkit.WebChromeClient
            public boolean onShowFileChooser(WebView webView2, ValueCallback<Uri[]> valueCallback, WebChromeClient.FileChooserParams fileChooserParams) {
                MainActivity.this.fileCb = valueCallback;
                try {
                    MainActivity.this.startActivityForResult(fileChooserParams.createIntent(), MainActivity.PICK_FILE);
                    return true;
                } catch (Exception e) {
                    MainActivity.this.fileCb = null;
                    return false;
                }
            }
        });
        this.web.setWebViewClient(new WebViewClient());
        this.web.addJavascriptInterface(new Bridge(), "LPhone");
        setContentView(this.web);
        try {
            this.web.postDelayed(new Runnable() { // from class: com.lbox.chat.share.MainActivity.3
                @Override // java.lang.Runnable
                public void run() {
                    try {
                        MainActivity.this.startService(new Intent(MainActivity.this, (Class<?>) ProactiveService.class));
                    } catch (Throwable th2) {
                    }
                }
            }, 1500L);
        } catch (Throwable th2) {
        }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) {
            try {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2001);
            } catch (Exception e) {
            }
        }
        try {
            this.mpm = (MediaProjectionManager) getSystemService("media_projection");
        } catch (Exception e2) {
        }
        try {
            this.tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() { // from class: com.lbox.chat.share.MainActivity.4
                @Override // android.speech.tts.TextToSpeech.OnInitListener
                public void onInit(int i) {
                    if (i == 0) {
                        try {
                            MainActivity.this.tts.setLanguage(Locale.CHINA);
                            MainActivity.this.tts.setSpeechRate(1.0f);
                            MainActivity.this.tts.setPitch(0.95f);
                        } catch (Exception e3) {
                        }
                    }
                }
            });
        } catch (Exception e3) {
        }
        this.web.loadUrl("http://127.0.0.1:" + this.port + "/");
    }

    @Override // android.app.Activity
    protected void onDestroy() {
        try {
            stopCapture();
        } catch (Exception e) {
        }
        try {
            SpeechRecognizer speechRecognizer = this.sr;
            if (speechRecognizer != null) {
                speechRecognizer.destroy();
                this.sr = null;
            }
        } catch (Exception e2) {
        }
        try {
            TextToSpeech textToSpeech = this.tts;
            if (textToSpeech != null) {
                textToSpeech.stop();
                this.tts.shutdown();
                this.tts = null;
            }
        } catch (Exception e3) {
        }
        try {
            ServerSocket serverSocket = this.server;
            if (serverSocket != null) {
                serverSocket.close();
            }
        } catch (Exception e4) {
        }
        super.onDestroy();
    }

    private void startServer() {
        try {
            this.server = new ServerSocket(8765, 50, InetAddress.getByName("127.0.0.1"));
            this.port = 8765;
        } catch (Exception e) {
            try {
                ServerSocket serverSocket = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
                this.server = serverSocket;
                this.port = serverSocket.getLocalPort();
            } catch (Exception e2) {
                this.port = 8765;
            }
        }
        Thread thread = new Thread(new Runnable() { // from class: com.lbox.chat.share.MainActivity.5
            @Override // java.lang.Runnable
            public void run() {
                while (true) {
                    try {
                        final Socket socketAccept = MainActivity.this.server.accept();
                        Thread thread2 = new Thread(new Runnable() { // from class: com.lbox.chat.share.MainActivity.5.1
                            @Override // java.lang.Runnable
                            public void run() {
                                MainActivity.this.handle(socketAccept);
                            }
                        });
                        thread2.setDaemon(true);
                        thread2.start();
                    } catch (Exception e3) {
                        if (MainActivity.this.server == null || MainActivity.this.server.isClosed()) {
                            return;
                        }
                    }
                }
            }
        });
        thread.setDaemon(true);
        thread.start();
    }

    /* JADX INFO: Access modifiers changed from: private */
    /* JADX WARN: Code duplicated, block: B:20:0x0049  */
    public void handle(Socket socket) {
        String str;
        byte[] asset;
        boolean z;
        int i;
        try {
            try {
                BufferedInputStream bufferedInputStream = new BufferedInputStream(socket.getInputStream());
                String line = readLine(bufferedInputStream);
                String strTrim = null;
                while (true) {
                    String line2 = readLine(bufferedInputStream);
                    if (line2 == null || line2.length() == 0) {
                        break;
                    }
                    try {
                        if (line2.toLowerCase().startsWith("range:")) {
                            strTrim = line2.substring(6).trim();
                        }
                    } catch (Throwable th) {
                    }
                }
                if (line == null) {
                    str = "/";
                } else {
                    String[] strArrSplit = line.split(" ");
                    if (strArrSplit.length >= 2) {
                        str = strArrSplit[1];
                    } else {
                        str = "/";
                    }
                }
                String str2 = "text/html; charset=utf-8";
                if (str.equals("/") || str.startsWith("/L.html")) {
                    asset = readAsset("L.html");
                } else if (str.startsWith("/bgm/") || str.startsWith("/cg/")) {
                    String strSubstring = str.substring(1);
                    int iIndexOf = strSubstring.indexOf(63);
                    if (iIndexOf >= 0) {
                        strSubstring = strSubstring.substring(0, iIndexOf);
                    }
                    byte[] asset2 = readAsset(strSubstring);
                    String str3 = str.startsWith("/bgm/") ? "audio/mpeg" : "image/jpeg";
                    if (asset2.length != 0) {
                        str2 = str3;
                        asset = asset2;
                    } else {
                        asset = "not found".getBytes("UTF-8");
                        str2 = "text/plain; charset=utf-8";
                    }
                } else {
                    asset = "not found".getBytes("UTF-8");
                    str2 = "text/plain; charset=utf-8";
                }
                OutputStream outputStream = socket.getOutputStream();
                int length = asset.length - 1;
                if (strTrim != null && strTrim.startsWith("bytes=") && asset.length > 0) {
                    try {
                        String strTrim2 = strTrim.substring(6).split(",")[0].trim();
                        int iIndexOf2 = strTrim2.indexOf(45);
                        if (iIndexOf2 < 0) {
                            z = false;
                            i = 0;
                        } else {
                            String strTrim3 = strTrim2.substring(0, iIndexOf2).trim();
                            String strTrim4 = strTrim2.substring(iIndexOf2 + 1).trim();
                            i = strTrim3.length() > 0 ? Integer.parseInt(strTrim3) : 0;
                            try {
                                if (strTrim4.length() > 0) {
                                    length = Integer.parseInt(strTrim4);
                                }
                                if (i < 0) {
                                    i = 0;
                                }
                                if (length > asset.length - 1) {
                                    length = asset.length - 1;
                                }
                                z = length >= i;
                            } catch (Throwable th2) {
                                z = false;
                            }
                        }
                    } catch (Throwable th3) {
                        i = 0;
                    }
                } else {
                    z = false;
                    i = 0;
                }
                if (z) {
                    int i2 = (length - i) + 1;
                    outputStream.write(("HTTP/1.1 206 Partial Content\r\nContent-Type: " + str2 + "\r\nContent-Length: " + i2 + "\r\nContent-Range: bytes " + i + "-" + length + "/" + asset.length + "\r\nAccept-Ranges: bytes\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
                    byte[] bArr = new byte[i2];
                    System.arraycopy(asset, i, bArr, 0, i2);
                    outputStream.write(bArr);
                } else {
                    outputStream.write(("HTTP/1.1 200 OK\r\nContent-Type: " + str2 + "\r\nContent-Length: " + asset.length + "\r\nAccept-Ranges: bytes\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
                    outputStream.write(asset);
                }
                outputStream.flush();
                if (socket != null) {
                    socket.close();
                }
            } catch (Throwable th4) {
            }
        } catch (Throwable th5) {
            if (socket != null) {
                socket.close();
            }
        }
    }

    private String readLine(InputStream inputStream) {
        try {
            StringBuilder sb = new StringBuilder();
            do {
                int i = inputStream.read();
                if (i == -1 || i == 10) {
                    break;
                    break;
                }
                if (i != 13) {
                    sb.append((char) i);
                }
            } while (sb.length() <= 4096);
            if (sb.length() == 0) {
                return null;
            }
            return sb.toString();
        } catch (Exception e) {
            return null;
        }
    }

    private byte[] readAsset(String str) {
        try {
            InputStream inputStreamOpen = getAssets().open(str);
            ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream();
            byte[] bArr = new byte[8192];
            while (true) {
                int i = inputStreamOpen.read(bArr);
                if (i > 0) {
                    byteArrayOutputStream.write(bArr, 0, i);
                } else {
                    inputStreamOpen.close();
                    return byteArrayOutputStream.toByteArray();
                }
            }
        } catch (Exception e) {
            return new byte[0];
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public boolean notiGranted() {
        String string = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        return string != null && string.contains(getPackageName());
    }

    /* JADX INFO: Access modifiers changed from: private */
    public boolean usageGranted() {
        try {
            return ((AppOpsManager) getSystemService("appops")).checkOpNoThrow("android:get_usage_stats", Process.myUid(), getPackageName()) == 0;
        } catch (Exception e) {
            return false;
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public String labelOf(String str) {
        try {
            PackageManager packageManager = getPackageManager();
            CharSequence applicationLabel = packageManager.getApplicationLabel(packageManager.getApplicationInfo(str, 0));
            return applicationLabel == null ? str : applicationLabel.toString();
        } catch (Exception e) {
            return str;
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public List<String[]> recentApps() {
        ArrayList arrayList = new ArrayList();
        try {
            UsageStatsManager usageStatsManager = (UsageStatsManager) getSystemService("usagestats");
            long jCurrentTimeMillis = System.currentTimeMillis();
            UsageEvents usageEventsQueryEvents = usageStatsManager.queryEvents(jCurrentTimeMillis - 900000, jCurrentTimeMillis);
            UsageEvents.Event event = new UsageEvents.Event();
            LinkedHashSet linkedHashSet = new LinkedHashSet();
            while (usageEventsQueryEvents.hasNextEvent()) {
                usageEventsQueryEvents.getNextEvent(event);
                int eventType = event.getEventType();
                if (eventType == 1 || eventType == 1) {
                    String packageName = event.getPackageName();
                    if (packageName != null && !packageName.equals(getPackageName()) && linkedHashSet.add(packageName)) {
                        arrayList.add(new String[]{packageName, String.valueOf(event.getTimeStamp())});
                    }
                }
            }
        } catch (Exception e) {
        }
        return arrayList;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public JSONArray notisJson() {
        JSONArray jSONArray = new JSONArray();
        synchronized (Store.class) {
            for (int size = Store.notis.size() - 1; size >= 0 && jSONArray.length() < 5; size--) {
                String[] strArr = Store.notis.get(size);
                try {
                    JSONObject jSONObject = new JSONObject();
                    jSONObject.put("app", strArr[0]);
                    jSONObject.put("title", strArr[1]);
                    jSONObject.put("text", strArr[2]);
                    jSONObject.put("time", strArr[3]);
                    jSONArray.put(jSONObject);
                } catch (Exception e) {
                }
            }
        }
        return jSONArray;
    }

    @Override // android.app.Activity
    protected void onActivityResult(int i, int i2, Intent intent) {
        if (i == PICK_FILE) {
            if (this.fileCb != null) {
                Uri data = intent != null ? intent.getData() : null;
                this.fileCb.onReceiveValue(data == null ? null : new Uri[]{data});
                this.fileCb = null;
                return;
            }
            return;
        }
        if (i == REQ_SPEECH) {
            if (i2 == -1 && intent != null) {
                try {
                    ArrayList<String> stringArrayListExtra = intent.getStringArrayListExtra("android.speech.extra.RESULTS");
                    if (stringArrayListExtra != null && !stringArrayListExtra.isEmpty() && stringArrayListExtra.get(0) != null && stringArrayListExtra.get(0).length() > 0) {
                        toJs("__onSpeech", stringArrayListExtra.get(0));
                    } else {
                        toJs("__onSpeechErr", "7");
                    }
                    return;
                } catch (Throwable th) {
                    return;
                }
            }
            return;
        }
        if (i != REQ_SCREEN) {
            super.onActivityResult(i, i2, intent);
            return;
        }
        if (i2 == -1 && intent != null) {
            try {
                beginCapture(i2, intent);
                return;
            } catch (Exception e) {
                this.frameB64 = "";
                return;
            }
        }
        this.frameB64 = "";
    }

    @Override // android.app.Activity
    public void onRequestPermissionsResult(int i, String[] strArr, int[] iArr) {
        if (i == 3001 && iArr != null) {
            try {
                if (iArr.length > 0 && iArr[0] == 0) {
                    startListen();
                }
            } catch (Throwable th) {
            }
        }
        super.onRequestPermissionsResult(i, strArr, iArr);
    }

    private Handler uih() {
        if (this.uiH == null) {
            this.uiH = new Handler(getMainLooper());
        }
        return this.uiH;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void toJs(String str, String str2) {
        try {
            StringBuilder sbAppend = new StringBuilder().append("window.").append(str).append("&&window.").append(str).append("(");
            if (str2 == null) {
                str2 = "";
            }
            final String string = sbAppend.append(JSONObject.quote(str2)).append(")").toString();
            runOnUiThread(new Runnable() { // from class: com.lbox.chat.share.MainActivity.6
                @Override // java.lang.Runnable
                public void run() {
                    try {
                        MainActivity.this.web.evaluateJavascript(string, null);
                    } catch (Throwable th) {
                    }
                }
            });
        } catch (Throwable th) {
        }
    }

    private SharedPreferences lsp() {
        return getSharedPreferences("lbox", 0);
    }

    private boolean asrSystemMode() {
        try {
            return "system".equals(lsp().getString("asr_mode", "inline"));
        } catch (Throwable th) {
            return false;
        }
    }

    private void asrMode(String str) {
        try {
            lsp().edit().putString("asr_mode", str).apply();
        } catch (Throwable th) {
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void asrPending(boolean z) {
        try {
            lsp().edit().putBoolean("asr_pending", z).apply();
        } catch (Throwable th) {
        }
    }

    private SpeechRecognizer makeSr() {
        SpeechRecognizer speechRecognizer = this.sr;
        if (speechRecognizer != null) {
            return speechRecognizer;
        }
        SpeechRecognizer speechRecognizerCreateSpeechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        this.sr = speechRecognizerCreateSpeechRecognizer;
        speechRecognizerCreateSpeechRecognizer.setRecognitionListener(new RecognitionListener() { // from class: com.lbox.chat.share.MainActivity.7
            @Override // android.speech.RecognitionListener
            public void onReadyForSpeech(Bundle bundle) {
            }

            @Override // android.speech.RecognitionListener
            public void onBeginningOfSpeech() {
            }

            @Override // android.speech.RecognitionListener
            public void onRmsChanged(float f) {
            }

            @Override // android.speech.RecognitionListener
            public void onBufferReceived(byte[] bArr) {
            }

            @Override // android.speech.RecognitionListener
            public void onEndOfSpeech() {
            }

            @Override // android.speech.RecognitionListener
            public void onError(int i) {
                MainActivity.this.listening = false;
                MainActivity.this.asrPending(false);
                if (i == 9) {
                    try {
                        MainActivity.this.requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, 3001);
                    } catch (Throwable th) {
                    }
                }
                MainActivity.this.toJs("__onSpeechErr", String.valueOf(i));
            }

            @Override // android.speech.RecognitionListener
            public void onResults(Bundle bundle) {
                String str;
                MainActivity.this.listening = false;
                MainActivity.this.asrPending(false);
                try {
                    ArrayList<String> stringArrayList = bundle.getStringArrayList("results_recognition");
                    str = (stringArrayList == null || stringArrayList.isEmpty()) ? "" : stringArrayList.get(0);
                } catch (Throwable th) {
                    str = "";
                }
                String str2 = str != null ? str : "";
                if (str2.length() > 0) {
                    MainActivity.this.toJs("__onSpeech", str2);
                } else {
                    MainActivity.this.toJs("__onSpeechErr", "7");
                }
            }

            @Override // android.speech.RecognitionListener
            public void onPartialResults(Bundle bundle) {
                try {
                    ArrayList<String> stringArrayList = bundle.getStringArrayList("results_recognition");
                    if (stringArrayList != null && !stringArrayList.isEmpty()) {
                        MainActivity.this.toJs("__onSpeechPartial", stringArrayList.get(0));
                    }
                } catch (Throwable th) {
                }
            }

            @Override // android.speech.RecognitionListener
            public void onEvent(int i, Bundle bundle) {
            }
        });
        return this.sr;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void startListen() {
        if (asrSystemMode()) {
            systemSpeech();
            return;
        }
        try {
            if (checkSelfPermission("android.permission.RECORD_AUDIO") != 0) {
                try {
                    requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, 3001);
                    return;
                } catch (Throwable th) {
                    return;
                }
            }
            if (!SpeechRecognizer.isRecognitionAvailable(this)) {
                toJs("__onSpeechErr", "norec");
                return;
            }
            asrPending(true);
            SpeechRecognizer speechRecognizerMakeSr = makeSr();
            try {
                speechRecognizerMakeSr.cancel();
            } catch (Throwable th2) {
            }
            Intent intent = new Intent("android.speech.action.RECOGNIZE_SPEECH");
            intent.putExtra("android.speech.extra.LANGUAGE_MODEL", "free_form");
            intent.putExtra("android.speech.extra.LANGUAGE", "zh-CN");
            intent.putExtra("android.speech.extra.PARTIAL_RESULTS", true);
            intent.putExtra("android.speech.extra.MAX_RESULTS", 1);
            this.listening = true;
            speechRecognizerMakeSr.startListening(intent);
        } catch (Throwable th3) {
            this.listening = false;
            asrPending(false);
            try {
                SpeechRecognizer speechRecognizer = this.sr;
                if (speechRecognizer != null) {
                    speechRecognizer.destroy();
                }
            } catch (Throwable th4) {
            }
            this.sr = null;
            asrMode("system");
            systemSpeech();
        }
    }

    private void systemSpeech() {
        try {
            Intent intent = new Intent("android.speech.action.RECOGNIZE_SPEECH");
            intent.putExtra("android.speech.extra.LANGUAGE_MODEL", "free_form");
            intent.putExtra("android.speech.extra.LANGUAGE", "zh-CN");
            intent.putExtra("android.speech.extra.PROMPT", "对着手机说，说完他就听见了");
            startActivityForResult(intent, REQ_SPEECH);
        } catch (Throwable th) {
            toJs("__onSpeechErr", "norec");
        }
    }

    private void stopListen() {
        this.listening = false;
        asrPending(false);
        try {
            SpeechRecognizer speechRecognizer = this.sr;
            if (speechRecognizer != null) {
                speechRecognizer.stopListening();
            }
        } catch (Throwable th) {
        }
    }

    private void destroySr() {
        try {
            final SpeechRecognizer speechRecognizer = this.sr;
            if (speechRecognizer == null) {
                return;
            }
            this.sr = null;
            uih().postDelayed(new Runnable() { // from class: com.lbox.chat.share.MainActivity.8
                @Override // java.lang.Runnable
                public void run() {
                    try {
                        speechRecognizer.destroy();
                    } catch (Throwable th) {
                    }
                }
            }, 600L);
        } catch (Throwable th) {
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void askScreen() {
        try {
            MediaProjectionManager mediaProjectionManager = this.mpm;
            if (mediaProjectionManager == null) {
                return;
            }
            startActivityForResult(mediaProjectionManager.createScreenCaptureIntent(), REQ_SCREEN);
        } catch (Exception e) {
        }
    }

    private void beginCapture(int i, Intent intent) {
        stopCapture();
        this.proj = this.mpm.getMediaProjection(i, intent);
        DisplayMetrics displayMetrics = getResources().getDisplayMetrics();
        int i2 = displayMetrics.widthPixels;
        int i3 = displayMetrics.heightPixels;
        if (i2 <= 0 || i3 <= 0) {
            i2 = 1080;
            i3 = 2340;
        }
        float f = i2;
        float fMin = Math.min(1.0f, 560.0f / f);
        this.capW = Math.max(2, (((int) (f * fMin)) / 2) * 2);
        int iMax = Math.max(2, (((int) (i3 * fMin)) / 2) * 2);
        this.capH = iMax;
        this.ir = ImageReader.newInstance(this.capW, iMax, 1, 2);
        this.vd = this.proj.createVirtualDisplay("lboxcap", this.capW, this.capH, displayMetrics.densityDpi, 16, this.ir.getSurface(), null, null);
        HandlerThread handlerThread = new HandlerThread("lboxcap");
        this.hThread = handlerThread;
        handlerThread.start();
        Handler handler = new Handler(this.hThread.getLooper());
        this.h = handler;
        handler.postDelayed(this.capTask, 400L);
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void stopCapture() {
        try {
            Handler handler = this.h;
            if (handler != null) {
                handler.removeCallbacksAndMessages(null);
                this.h = null;
            }
        } catch (Exception e) {
        }
        try {
            HandlerThread handlerThread = this.hThread;
            if (handlerThread != null) {
                handlerThread.quitSafely();
                this.hThread = null;
            }
        } catch (Exception e2) {
        }
        try {
            VirtualDisplay virtualDisplay = this.vd;
            if (virtualDisplay != null) {
                virtualDisplay.release();
                this.vd = null;
            }
        } catch (Exception e3) {
        }
        try {
            ImageReader imageReader = this.ir;
            if (imageReader != null) {
                imageReader.close();
                this.ir = null;
            }
        } catch (Exception e4) {
        }
        try {
            MediaProjection mediaProjection = this.proj;
            if (mediaProjection != null) {
                mediaProjection.stop();
                this.proj = null;
            }
        } catch (Exception e5) {
        }
        this.frameB64 = "";
    }

    class Bridge {
        Bridge() {
        }

        @JavascriptInterface
        public String getInfo() {
            try {
                JSONObject jSONObject = new JSONObject();
                jSONObject.put("notiGranted", MainActivity.this.notiGranted());
                jSONObject.put("usageGranted", MainActivity.this.usageGranted());
                List listRecentApps = MainActivity.this.recentApps();
                JSONArray jSONArray = new JSONArray();
                for (int i = 0; i < listRecentApps.size() && i < 4; i++) {
                    jSONArray.put(MainActivity.this.labelOf(((String[]) listRecentApps.get(i))[0]));
                }
                jSONObject.put("apps", jSONArray);
                jSONObject.put("foreground", listRecentApps.isEmpty() ? "" : MainActivity.this.labelOf(((String[]) listRecentApps.get(0))[0]));
                jSONObject.put("notis", MainActivity.this.notisJson());
                return jSONObject.toString();
            } catch (Exception e) {
                return "{\"notiGranted\":false,\"usageGranted\":false,\"apps\":[],\"notis\":[]}";
            }
        }

        @JavascriptInterface
        public void speak(String str) {
            try {
                if (MainActivity.this.tts != null && str != null) {
                    String strTrim = str.replaceAll("<\\s*e\\s*:\\s*[a-zA-Z_]+\\s*>", "").trim();
                    if (strTrim.length() == 0) {
                        return;
                    }
                    MainActivity.this.tts.speak(strTrim, 1, null, "l" + System.currentTimeMillis());
                }
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public void stopSpeak() {
            try {
                if (MainActivity.this.tts != null) {
                    MainActivity.this.tts.stop();
                }
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public void saveKey(String str) {
            try {
                SharedPreferences.Editor editorEdit = MainActivity.this.getSharedPreferences("lbox", 0).edit();
                if (str == null) {
                    str = "";
                }
                editorEdit.putString("mykey", str).apply();
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public void setSendCfg(String str) {
            try {
                if (str == null) {
                    str = "{}";
                }
                JSONObject jSONObject = new JSONObject(str);
                MainActivity.this.getSharedPreferences("lbox", 0).edit().putBoolean("send_on", jSONObject.optBoolean("on", true)).putInt("quota", jSONObject.optInt("quota", 6)).putInt("gap", jSONObject.optInt("gap", 60)).putString("send_note", jSONObject.optString("note", "")).putString("send_bias", jSONObject.optString("bias", "")).putBoolean("send_self", jSONObject.optBoolean("self", true)).apply();
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public void listen() {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.lbox.chat.share.MainActivity.Bridge.1
                @Override // java.lang.Runnable
                public void run() {
                    MainActivity.this.startListen();
                }
            });
        }

        @JavascriptInterface
        public void stopListen() {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.lbox.chat.share.MainActivity.Bridge.2
                @Override // java.lang.Runnable
                public void run() {
                    Bridge.this.stopListen();
                }
            });
        }

        @JavascriptInterface
        public void startScreen() {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.lbox.chat.share.MainActivity.Bridge.3
                @Override // java.lang.Runnable
                public void run() {
                    MainActivity.this.askScreen();
                }
            });
        }

        @JavascriptInterface
        public void stopScreen() {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.lbox.chat.share.MainActivity.Bridge.4
                @Override // java.lang.Runnable
                public void run() {
                    MainActivity.this.stopCapture();
                }
            });
        }

        @JavascriptInterface
        public String screenFrame() {
            return MainActivity.this.frameB64;
        }

        @JavascriptInterface
        public boolean screenOn() {
            return MainActivity.this.proj != null;
        }

        @JavascriptInterface
        public void setLastLine(String str) {
            String strTrim = "";
            if (str != null) {
                try {
                    strTrim = str.replaceAll("<\\s*e\\s*:\\s*[a-zA-Z_]+\\s*>", "").trim();
                } catch (Exception e) {
                    return;
                }
            }
            MainActivity.this.getSharedPreferences("lbox", 0).edit().putString("last_line", strTrim).apply();
            LoadWidget.refresh(MainActivity.this);
        }

        @JavascriptInterface
        public String backup(String str, String str2) {
            if (str == null) {
                str = "Load备份.json";
            }
            if (str2 == null) {
                str2 = "{}";
            }
            return saveText(str, str2);
        }

        @JavascriptInterface
        public void saveHistory(String str) {
            try {
                SharedPreferences.Editor editorEdit = MainActivity.this.getSharedPreferences("lbox", 0).edit();
                if (str == null) {
                    str = "[]";
                }
                editorEdit.putString("hist", str).apply();
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public String takePending() {
            try {
                SharedPreferences sharedPreferences = MainActivity.this.getSharedPreferences("lbox", 0);
                String string = sharedPreferences.getString("pending", "[]");
                sharedPreferences.edit().putString("pending", "[]").apply();
                return string;
            } catch (Exception e) {
                return "[]";
            }
        }

        @JavascriptInterface
        public String saveText(String str, String str2) {
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues contentValues = new ContentValues();
                    contentValues.put("_display_name", str);
                    contentValues.put("mime_type", "application/json");
                    contentValues.put("relative_path", Environment.DIRECTORY_DOWNLOADS + "/L");
                    Uri uriInsert = MainActivity.this.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, contentValues);
                    if (uriInsert == null) {
                        return "";
                    }
                    OutputStream outputStreamOpenOutputStream = MainActivity.this.getContentResolver().openOutputStream(uriInsert);
                    outputStreamOpenOutputStream.write(str2.getBytes("UTF-8"));
                    outputStreamOpenOutputStream.flush();
                    outputStreamOpenOutputStream.close();
                    return "下载/L/" + str;
                }
                Intent intent = new Intent("android.intent.action.SEND");
                intent.setType("text/plain");
                intent.putExtra("android.intent.extra.SUBJECT", str);
                intent.putExtra("android.intent.extra.TEXT", str2);
                MainActivity.this.startActivity(Intent.createChooser(intent, "把记录发给自己").addFlags(268435456));
                return "分享";
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            try {
                Intent intent = new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
                intent.addFlags(268435456);
                MainActivity.this.startActivity(intent);
            } catch (Exception e) {
                try {
                    MainActivity.this.startActivity(new Intent("android.settings.SETTINGS"));
                } catch (Exception e2) {
                }
            }
        }

        @JavascriptInterface
        public void openUsageSettings() {
            try {
                Intent intent = new Intent("android.settings.USAGE_ACCESS_SETTINGS");
                intent.addFlags(268435456);
                MainActivity.this.startActivity(intent);
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public String listApps() {
            try {
                PackageManager packageManager = MainActivity.this.getPackageManager();
                Intent intent = new Intent("android.intent.action.MAIN", (Uri) null);
                intent.addCategory("android.intent.category.LAUNCHER");
                List<ResolveInfo> listQueryIntentActivities = packageManager.queryIntentActivities(intent, 0);
                JSONArray jSONArray = new JSONArray();
                TreeMap treeMap = new TreeMap();
                for (ResolveInfo resolveInfo : listQueryIntentActivities) {
                    String str = resolveInfo.activityInfo.packageName;
                    if (str != null && !str.equals(MainActivity.this.getPackageName())) {
                        treeMap.put(String.valueOf(resolveInfo.loadLabel(packageManager)), str);
                    }
                }
                for (Map.Entry entry : treeMap.entrySet()) {
                    JSONObject jSONObject = new JSONObject();
                    jSONObject.put("label", entry.getKey());
                    jSONObject.put("p", entry.getValue());
                    jSONArray.put(jSONObject);
                }
                return jSONArray.toString();
            } catch (Throwable th) {
                return "[]";
            }
        }

        @JavascriptInterface
        public void setLockCfg(String str) {
            try {
                if (str == null) {
                    str = "{}";
                }
                JSONObject jSONObject = new JSONObject(str);
                JSONArray jSONArrayOptJSONArray = jSONObject.optJSONArray("apps");
                StringBuilder sb = new StringBuilder();
                if (jSONArrayOptJSONArray != null) {
                    for (int i = 0; i < jSONArrayOptJSONArray.length(); i++) {
                        if (i > 0) {
                            sb.append(',');
                        }
                        sb.append(jSONArrayOptJSONArray.getString(i));
                    }
                }
                MainActivity.this.getSharedPreferences("lbox", 0).edit().putBoolean("lock_on", jSONObject.optBoolean("on", false)).putString("lock_apps", sb.toString()).putInt("lock_min", jSONObject.optInt("min", 30)).putString("lock_txt", jSONObject.optString("txt", "")).apply();
                try {
                    LockService.arm(MainActivity.this.getApplicationContext());
                } catch (Throwable th) {
                }
            } catch (Throwable th2) {
            }
        }

        @JavascriptInterface
        public void lockNow() {
            try {
                SharedPreferences sharedPreferences = MainActivity.this.getSharedPreferences("lbox", 0);
                if (sharedPreferences.getBoolean("lock_on", false)) {
                    sharedPreferences.edit().putLong("lock_until", System.currentTimeMillis() + (((long) Math.max(1, sharedPreferences.getInt("lock_min", 30))) * 60000)).apply();
                    MainActivity.this.runOnUiThread(new Runnable() { // from class: com.lbox.chat.share.MainActivity.Bridge.5
                        @Override // java.lang.Runnable
                        public void run() {
                            try {
                                LockService.checkNow(MainActivity.this);
                            } catch (Throwable th) {
                            }
                        }
                    });
                }
            } catch (Throwable th) {
            }
        }

        @JavascriptInterface
        public void unlock() {
            try {
                MainActivity.this.getSharedPreferences("lbox", 0).edit().putLong("lock_until", 0L).apply();
                LockActivity.closeIfOpen();
            } catch (Throwable th) {
            }
        }

        @JavascriptInterface
        public void openAccess() {
            try {
                Intent intent = new Intent("android.settings.ACCESSIBILITY_SETTINGS");
                intent.addFlags(268435456);
                MainActivity.this.startActivity(intent);
            } catch (Throwable th) {
            }
        }
    }
}

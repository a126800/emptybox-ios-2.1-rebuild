package com.lily.emptybox;

import android.app.Activity;
import android.app.AppOpsManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.Process;
import android.provider.Settings;
import android.view.View;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/* JADX INFO: loaded from: classes.dex */
public class MainActivity extends Activity {
    private static final int REQ_FILE = 1002;
    public static boolean isVisible = false;
    private boolean asked = false;
    private ValueCallback<Uri[]> filePathCallback;
    private View gate;
    private TextView gateStatus;
    private FrameLayout root;
    private WebView web;

    private View buildGate() {
        ScrollView scrollView = new ScrollView(this);
        scrollView.setBackgroundColor(Color.parseColor("#0B0912"));
        scrollView.setFillViewport(true);
        LinearLayout linearLayout = new LinearLayout(this);
        linearLayout.setOrientation(1);
        linearLayout.setGravity(1);
        linearLayout.setPadding(64, 110, 64, 60);
        scrollView.addView(linearLayout);
        TextView textView = new TextView(this);
        textView.setText("EMPTY BOX · 权限");
        textView.setTextColor(Color.parseColor("#8F7BE8"));
        textView.setTextSize(12.0f);
        textView.setLetterSpacing(0.35f);
        linearLayout.addView(textView);
        TextView textView2 = new TextView(this);
        textView2.setText("先给我这几项权限");
        textView2.setTextColor(-1);
        textView2.setTextSize(28.0f);
        textView2.setTypeface(Typeface.DEFAULT_BOLD);
        textView2.setPadding(0, 12, 0, 10);
        linearLayout.addView(textView2);
        TextView textView3 = new TextView(this);
        textView3.setText("不给权限就进不了主页——他要能看着你，也要知道你在不在。");
        textView3.setTextColor(Color.parseColor("#A8A0BE"));
        textView3.setTextSize(14.0f);
        textView3.setLineSpacing(6.0f, 1.0f);
        textView3.setPadding(0, 0, 0, 26);
        linearLayout.addView(textView3);
        textView2.setOnLongClickListener(new View.OnLongClickListener() { // from class: com.lily.emptybox.MainActivity$$ExternalSyntheticLambda2
            @Override // android.view.View.OnLongClickListener
            public final boolean onLongClick(View view) {
                return this.f$0.lambda$buildGate$0(view);
            }
        });
        TextView textView4 = new TextView(this);
        this.gateStatus = textView4;
        textView4.setTextColor(Color.parseColor("#CFC8E6"));
        this.gateStatus.setTextSize(14.0f);
        this.gateStatus.setLineSpacing(8.0f, 1.0f);
        this.gateStatus.setPadding(0, 0, 0, 22);
        linearLayout.addView(this.gateStatus);
        Button buttonMkBtn = mkBtn("① 打开通知权限");
        buttonMkBtn.setOnClickListener(new View.OnClickListener() { // from class: com.lily.emptybox.MainActivity$$ExternalSyntheticLambda3
            @Override // android.view.View.OnClickListener
            public final void onClick(View view) {
                this.f$0.lambda$buildGate$1(view);
            }
        });
        linearLayout.addView(buttonMkBtn);
        Button buttonMkBtn2 = mkBtn("② 打开「显示在其他应用上层」");
        buttonMkBtn2.setOnClickListener(new View.OnClickListener() { // from class: com.lily.emptybox.MainActivity$$ExternalSyntheticLambda4
            @Override // android.view.View.OnClickListener
            public final void onClick(View view) {
                this.f$0.lambda$buildGate$2(view);
            }
        });
        linearLayout.addView(buttonMkBtn2);
        Button buttonMkBtn3 = mkBtn("③ 打开「使用情况访问」");
        buttonMkBtn3.setOnClickListener(new View.OnClickListener() { // from class: com.lily.emptybox.MainActivity$$ExternalSyntheticLambda5
            @Override // android.view.View.OnClickListener
            public final void onClick(View view) {
                this.f$0.lambda$buildGate$3(view);
            }
        });
        linearLayout.addView(buttonMkBtn3);
        Button buttonMkBtn4 = mkBtn("重新检查，进入主页");
        buttonMkBtn4.setTextColor(-1);
        GradientDrawable gradientDrawable = new GradientDrawable();
        gradientDrawable.setColor(Color.parseColor("#7B5CFF"));
        gradientDrawable.setCornerRadius(30.0f);
        buttonMkBtn4.setBackground(gradientDrawable);
        buttonMkBtn4.setOnClickListener(new View.OnClickListener() { // from class: com.lily.emptybox.MainActivity$$ExternalSyntheticLambda6
            @Override // android.view.View.OnClickListener
            public final void onClick(View view) {
                this.f$0.lambda$buildGate$4(view);
            }
        });
        LinearLayout.LayoutParams layoutParams = new LinearLayout.LayoutParams(-1, 120);
        layoutParams.setMargins(0, 26, 0, 0);
        linearLayout.addView(buttonMkBtn4, layoutParams);
        TextView textView5 = new TextView(this);
        textView5.setText("国产机型还需要在系统设置里允许：自启动、后台运行、锁屏显示。");
        textView5.setTextColor(Color.parseColor("#7C7490"));
        textView5.setTextSize(12.0f);
        textView5.setPadding(0, 22, 0, 0);
        linearLayout.addView(textView5);
        refreshGate();
        return scrollView;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ boolean lambda$buildGate$0(View view) {
        enterApp();
        return true;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$buildGate$1(View view) {
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 9001);
        } else {
            try {
                Intent intent = new Intent("android.settings.APP_NOTIFICATION_SETTINGS");
                intent.putExtra("android.provider.extra.APP_PACKAGE", getPackageName());
                intent.addFlags(268435456);
                startActivity(intent);
            } catch (Exception unused) {
            }
        }
        refreshGate();
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$buildGate$2(View view) {
        try {
            Intent intent = new Intent("android.settings.action.MANAGE_OVERLAY_PERMISSION", Uri.parse("package:" + getPackageName()));
            intent.addFlags(268435456);
            startActivity(intent);
        } catch (Exception unused) {
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$buildGate$3(View view) {
        try {
            Intent intent = new Intent("android.settings.USAGE_ACCESS_SETTINGS");
            intent.addFlags(268435456);
            startActivity(intent);
        } catch (Exception unused) {
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$buildGate$4(View view) {
        if (refreshGate()) {
            enterApp();
        } else {
            this.gateStatus.setText(((Object) this.gateStatus.getText()) + "\n还有没给的，给了才能进。");
        }
    }

    private Button mkBtn(String str) {
        Button button = new Button(this);
        button.setText(str);
        button.setAllCaps(false);
        button.setTextSize(15.0f);
        button.setTextColor(Color.parseColor("#E8E2F6"));
        GradientDrawable gradientDrawable = new GradientDrawable();
        gradientDrawable.setColor(Color.parseColor("#1E1830"));
        gradientDrawable.setCornerRadius(26.0f);
        gradientDrawable.setStroke(2, Color.parseColor("#3A2F5C"));
        button.setBackground(gradientDrawable);
        LinearLayout.LayoutParams layoutParams = new LinearLayout.LayoutParams(-1, 112);
        layoutParams.setMargins(0, 8, 0, 8);
        button.setLayoutParams(layoutParams);
        return button;
    }

    private void keepAlive() {
        try {
            GuardAlarm.schedule(this);
            GuardJob.schedule(this);
        } catch (Exception unused) {
        }
        try {
            PowerManager powerManager = (PowerManager) getSystemService("power");
            if (powerManager == null || powerManager.isIgnoringBatteryOptimizations(getPackageName())) {
                return;
            }
            Intent intent = new Intent("android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS", Uri.parse("package:" + getPackageName()));
            intent.addFlags(268435456);
            startActivity(intent);
        } catch (Exception unused2) {
        }
    }

    /* JADX WARN: Code duplicated, block: B:18:0x0024  */
    /* JADX WARN: Code duplicated, block: B:20:0x0031  */
    /* JADX WARN: Code duplicated, block: B:21:0x0033  */
    /* JADX WARN: Code duplicated, block: B:24:0x0040  */
    /* JADX WARN: Code duplicated, block: B:25:0x0042  */
    /* JADX WARN: Code duplicated, block: B:29:0x0050  */
    /* JADX WARN: Instruction removed from duplicated block: B:18:0x0024, please report this as an issue */
    private boolean refreshGate() {
        boolean z;
        boolean zCanDrawOverlays;
        boolean zHasUsageAccess;
        TextView textView;
        String str;
        String str2;
        try {
            z = Build.VERSION.SDK_INT < 33 || checkSelfPermission("android.permission.POST_NOTIFICATIONS") == 0;
            try {
                zCanDrawOverlays = Settings.canDrawOverlays(this);
                try {
                    zHasUsageAccess = hasUsageAccess();
                } catch (Exception unused) {
                    zHasUsageAccess = false;
                }
            } catch (Exception unused2) {
                zCanDrawOverlays = false;
                zHasUsageAccess = false;
                textView = this.gateStatus;
                if (textView != null) {
                    StringBuilder sb = new StringBuilder("通知权限：");
                    if (z) {
                        str = "已给";
                    } else {
                        str = "未给";
                    }
                    StringBuilder sbAppend = sb.append(str).append("\n悬浮窗权限：");
                    if (zCanDrawOverlays) {
                        str2 = "已给";
                    } else {
                        str2 = "未给";
                    }
                    textView.setText(sbAppend.append(str2).append("\n使用情况访问：").append(zHasUsageAccess ? "已给" : "未给").toString());
                }
                if (z) {
                }
            }
        } catch (Exception unused3) {
            z = true;
        }
        textView = this.gateStatus;
        if (textView != null) {
            StringBuilder sb2 = new StringBuilder("通知权限：");
            if (z) {
                str = "已给";
            } else {
                str = "未给";
            }
            StringBuilder sbAppend2 = sb2.append(str).append("\n悬浮窗权限：");
            if (zCanDrawOverlays) {
                str2 = "已给";
            } else {
                str2 = "未给";
            }
            textView.setText(sbAppend2.append(str2).append("\n使用情况访问：").append(zHasUsageAccess ? "已给" : "未给").toString());
        }
        return !z && zCanDrawOverlays && zHasUsageAccess;
    }

    private void enterApp() {
        try {
            GuardPrefs.setEnabled(this, true);
            GuardService.start(this);
            keepAlive();
        } catch (Exception unused) {
        }
        View view = this.gate;
        if (view != null) {
            view.setVisibility(8);
        }
    }

    private void askFirstRunPermissions() {
        try {
            SharedPreferences sharedPreferences = getSharedPreferences("perm_flow", 0);
            if (sharedPreferences.getBoolean("done", false)) {
                return;
            }
            if (Build.VERSION.SDK_INT >= 33 && !sharedPreferences.getBoolean("n", false) && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) {
                sharedPreferences.edit().putBoolean("n", true).apply();
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 9001);
                return;
            }
            if (!sharedPreferences.getBoolean("o", false) && !Settings.canDrawOverlays(this)) {
                sharedPreferences.edit().putBoolean("o", true).apply();
                Intent intent = new Intent("android.settings.action.MANAGE_OVERLAY_PERMISSION", Uri.parse("package:" + getPackageName()));
                intent.addFlags(268435456);
                startActivity(intent);
                return;
            }
            if (sharedPreferences.getBoolean("u", false) || hasUsageAccess()) {
                sharedPreferences.edit().putBoolean("done", true).apply();
                return;
            }
            sharedPreferences.edit().putBoolean("u", true).apply();
            Intent intent2 = new Intent("android.settings.USAGE_ACCESS_SETTINGS");
            intent2.addFlags(268435456);
            startActivity(intent2);
        } catch (Exception unused) {
        }
    }

    private boolean hasUsageAccess() {
        try {
            return ((AppOpsManager) getSystemService("appops")).checkOpNoThrow("android:get_usage_stats", Process.myUid(), getPackageName()) == 0;
        } catch (Exception unused) {
            return false;
        }
    }

    @Override // android.app.Activity
    protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        getWindow().setStatusBarColor(Color.parseColor("#0B0912"));
        getWindow().setNavigationBarColor(Color.parseColor("#0B0912"));
        WebView webView = new WebView(this);
        this.web = webView;
        webView.setBackgroundColor(Color.parseColor("#0B0912"));
        try {
            this.web.setLayerType(2, null);
        } catch (Exception unused) {
        }
        WebSettings settings = this.web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setTextZoom(100);
        settings.setDefaultTextEncodingName("utf-8");
        settings.setDatabaseEnabled(true);
        try {
            settings.setAllowFileAccessFromFileURLs(true);
            settings.setAllowUniversalAccessFromFileURLs(true);
        } catch (Exception unused2) {
        }
        settings.setCacheMode(-1);
        settings.setMixedContentMode(2);
        this.web.addJavascriptInterface(new HttpBridge(), "NativeHttp");
        this.web.addJavascriptInterface(new NativeBridge(this), "NativeBridge");
        this.web.addJavascriptInterface(new UsageBridge(this), "NativeUsage");
        try {
            this.web.getSettings().setCacheMode(2);
            this.web.clearCache(true);
        } catch (Exception unused3) {
        }
        this.web.setWebChromeClient(new WebChromeClient() { // from class: com.lily.emptybox.MainActivity.1
            @Override // android.webkit.WebChromeClient
            public boolean onShowFileChooser(WebView webView2, ValueCallback<Uri[]> valueCallback, WebChromeClient.FileChooserParams fileChooserParams) {
                if (MainActivity.this.filePathCallback != null) {
                    MainActivity.this.filePathCallback.onReceiveValue(null);
                }
                MainActivity.this.filePathCallback = valueCallback;
                try {
                    Intent intent = new Intent("android.intent.action.GET_CONTENT");
                    intent.addCategory("android.intent.category.OPENABLE");
                    intent.setType("image/*");
                    if (fileChooserParams != null && fileChooserParams.getMode() == 1) {
                        intent.putExtra("android.intent.extra.ALLOW_MULTIPLE", true);
                    }
                    MainActivity.this.startActivityForResult(Intent.createChooser(intent, "选择图片"), MainActivity.REQ_FILE);
                    return true;
                } catch (ActivityNotFoundException unused4) {
                    MainActivity.this.filePathCallback = null;
                    return false;
                }
            }
        });
        this.web.setWebViewClient(new WebViewClient() { // from class: com.lily.emptybox.MainActivity.2
            @Override // android.webkit.WebViewClient
            public boolean onRenderProcessGone(WebView webView2, RenderProcessGoneDetail renderProcessGoneDetail) {
                try {
                    webView2.loadDataWithBaseURL("file:///android_asset/www/", "<html><body style='background:#0b0912;color:#e8e2f6;font-family:sans-serif;padding:28px'><h2>页面渲染中断</h2><p style='color:#a8a0be'>系统 WebView 被回收或不稳定。点下面按钮重建。</p><button onclick='location.href=\"file:///android_asset/www/index.html\"' style='padding:12px 22px;border:0;border-radius:12px;background:#7b5cff;color:#fff;font-size:15px'>重新打开</button></body></html>", "text/html", "utf-8", null);
                    return true;
                } catch (Exception unused4) {
                    return true;
                }
            }

            @Override // android.webkit.WebViewClient
            public boolean shouldOverrideUrlLoading(WebView webView2, String str) {
                if (str.startsWith("file://")) {
                    return false;
                }
                try {
                    MainActivity.this.startActivity(new Intent("android.intent.action.VIEW", Uri.parse(str)));
                    return true;
                } catch (Exception unused4) {
                    return true;
                }
            }
        });
        FrameLayout frameLayout = new FrameLayout(this);
        this.root = frameLayout;
        frameLayout.addView(this.web, new FrameLayout.LayoutParams(-1, -1));
        View viewBuildGate = buildGate();
        this.gate = viewBuildGate;
        this.root.addView(viewBuildGate, new FrameLayout.LayoutParams(-1, -1));
        setContentView(this.root);
        Reminder.ensureChannel(this);
        Reminder.schedule(this);
        Proactive.ensureChannel(this);
        Proactive.schedule(this);
        this.web.loadUrl("file:///android_asset/www/index.html");
        this.web.postDelayed(new Runnable() { // from class: com.lily.emptybox.MainActivity$$ExternalSyntheticLambda1
            @Override // java.lang.Runnable
            public final void run() {
                this.f$0.lambda$onCreate$5();
            }
        }, 600L);
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$onCreate$5() {
        if (this.gate == null || refreshGate()) {
            return;
        }
        this.gate.setVisibility(0);
    }

    /* JADX WARN: Code duplicated, block: B:19:0x0046  */
    @Override // android.app.Activity
    protected void onActivityResult(int i, int i2, Intent intent) {
        Uri[] uriArr;
        if (i == REQ_FILE) {
            if (this.filePathCallback == null) {
                super.onActivityResult(i, i2, intent);
                return;
            }
            if (i2 != -1 || intent == null) {
                uriArr = null;
            } else {
                if (intent.getClipData() != null) {
                    int itemCount = intent.getClipData().getItemCount();
                    uriArr = new Uri[itemCount];
                    for (int i3 = 0; i3 < itemCount; i3++) {
                        uriArr[i3] = intent.getClipData().getItemAt(i3).getUri();
                    }
                } else if (intent.getData() != null) {
                    uriArr = new Uri[]{intent.getData()};
                } else {
                    uriArr = null;
                }
            }
            this.filePathCallback.onReceiveValue(uriArr);
            this.filePathCallback = null;
            return;
        }
        super.onActivityResult(i, i2, intent);
    }

    @Override // android.app.Activity
    public void onBackPressed() {
        this.web.evaluateJavascript("(function(){if(window.__backHandler){window.__backHandler();return '1';}return '0';})()", new ValueCallback() { // from class: com.lily.emptybox.MainActivity$$ExternalSyntheticLambda0
            @Override // android.webkit.ValueCallback
            public final void onReceiveValue(Object obj) {
                this.f$0.lambda$onBackPressed$6((String) obj);
            }
        });
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$onBackPressed$6(String str) {
        if (str == null || !str.contains("1")) {
            super.onBackPressed();
        }
    }

    @Override // android.app.Activity
    protected void onPause() {
        isVisible = false;
        super.onPause();
        WebView webView = this.web;
        if (webView != null) {
            webView.onPause();
        }
    }

    @Override // android.app.Activity
    protected void onResume() {
        super.onResume();
        isVisible = true;
        WebView webView = this.web;
        if (webView != null) {
            webView.onResume();
        }
        getWindow().setSoftInputMode(32);
        try {
            GuardOverlay.dismiss();
            if (refreshGate()) {
                enterApp();
            } else {
                View view = this.gate;
                if (view != null) {
                    view.setVisibility(0);
                }
            }
            if (GuardPrefs.enabled(this)) {
                GuardService.start(this);
                GuardAlarm.schedule(this);
            }
        } catch (Exception unused) {
        }
    }

    @Override // android.app.Activity
    protected void onDestroy() {
        WebView webView = this.web;
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}

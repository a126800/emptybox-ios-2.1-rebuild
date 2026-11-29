package com.emptybox.companion;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Process;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.View;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/* JADX INFO: loaded from: classes10.dex */
public class MainActivity extends BridgeActivity {

    /* JADX INFO: renamed from: com.emptybox.companion.MainActivity$1, reason: invalid class name */
    class AnonymousClass1 {
        AnonymousClass1() {
        }

        /* JADX INFO: Access modifiers changed from: private */
        public /* synthetic */ void lambda$setFullscreen$0(boolean full) {
            MainActivity.this.applyFullscreen(full);
        }

        @JavascriptInterface
        public void setFullscreen(final boolean full) {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.emptybox.companion.MainActivity$1$$ExternalSyntheticLambda1
                @Override // java.lang.Runnable
                public final void run() {
                    this.f$0.lambda$setFullscreen$0(full);
                }
            });
        }

        @JavascriptInterface
        public String lockStatus() {
            try {
                JSONObject out = new JSONObject();
                out.put("available", true);
                out.put("enabled", LockPrefs.isEnabled(MainActivity.this));
                out.put("accessibility", MainActivity.this.isAccessibilityEnabled());
                out.put("overlay", Settings.canDrawOverlays(MainActivity.this));
                out.put("minutes", LockPrefs.minutes(MainActivity.this));
                out.put("packages", new JSONArray((Collection) LockPrefs.packages(MainActivity.this)));
                return out.toString();
            } catch (Exception e) {
                return "{\"available\":false}";
            }
        }

        @JavascriptInterface
        public String listApps() {
            try {
                PackageManager pm = MainActivity.this.getPackageManager();
                List<ApplicationInfo> apps = pm.getInstalledApplications(0);
                List<JSONObject> rows = new ArrayList<>();
                for (ApplicationInfo info : apps) {
                    if (!info.packageName.equals(MainActivity.this.getPackageName()) && pm.getLaunchIntentForPackage(info.packageName) != null) {
                        JSONObject row = new JSONObject();
                        row.put("package", info.packageName);
                        row.put("label", String.valueOf(pm.getApplicationLabel(info)));
                        rows.add(row);
                    }
                }
                Collections.sort(rows, new Comparator<JSONObject>(this) { // from class: com.emptybox.companion.MainActivity.1.1
                    @Override // java.util.Comparator
                    public int compare(JSONObject a, JSONObject b) {
                        return a.optString("label").compareToIgnoreCase(b.optString("label"));
                    }
                });
                JSONArray arr = new JSONArray();
                Iterator<JSONObject> it = rows.iterator();
                while (it.hasNext()) {
                    arr.put(it.next());
                }
                return arr.toString();
            } catch (Exception e) {
                return "[]";
            }
        }

        @JavascriptInterface
        public void configureLock(String json) {
            try {
                JSONObject obj = new JSONObject(json);
                LockPrefs.configure(MainActivity.this, obj.optBoolean("enabled", false), obj.optInt("minutes", 10), obj.optJSONArray("packages") == null ? new JSONArray() : obj.optJSONArray("packages"));
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public void openOverlaySettings() {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.emptybox.companion.MainActivity$1$$ExternalSyntheticLambda4
                @Override // java.lang.Runnable
                public final void run() {
                    this.f$0.lambda$openOverlaySettings$1();
                }
            });
        }

        /* JADX INFO: Access modifiers changed from: private */
        public /* synthetic */ void lambda$openOverlaySettings$1() {
            Intent intent = new Intent("android.settings.action.MANAGE_OVERLAY_PERMISSION", Uri.parse("package:" + MainActivity.this.getPackageName()));
            try {
                MainActivity.this.startActivity(intent);
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public void openAccessibilitySettings() {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.emptybox.companion.MainActivity$1$$ExternalSyntheticLambda3
                @Override // java.lang.Runnable
                public final void run() {
                    this.f$0.lambda$openAccessibilitySettings$2();
                }
            });
        }

        /* JADX INFO: Access modifiers changed from: private */
        public /* synthetic */ void lambda$openAccessibilitySettings$2() {
            try {
                MainActivity.this.startActivity(new Intent("android.settings.ACCESSIBILITY_SETTINGS"));
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public void startListen(String title, String character) {
            try {
                Intent intent = new Intent(MainActivity.this, (Class<?>) ListenForegroundService.class);
                intent.putExtra("title", title);
                intent.putExtra("character", character);
                if (Build.VERSION.SDK_INT >= 26) {
                    MainActivity.this.startForegroundService(intent);
                } else {
                    MainActivity.this.startService(intent);
                }
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public void stopListen() {
            try {
                MainActivity.this.stopService(new Intent(MainActivity.this, (Class<?>) ListenForegroundService.class));
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public boolean hasUsageAccess() {
            return MainActivity.this.usageAccessGranted();
        }

        @JavascriptInterface
        public void openUsageSettings() {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.emptybox.companion.MainActivity$1$$ExternalSyntheticLambda2
                @Override // java.lang.Runnable
                public final void run() {
                    this.f$0.lambda$openUsageSettings$3();
                }
            });
        }

        /* JADX INFO: Access modifiers changed from: private */
        public /* synthetic */ void lambda$openUsageSettings$3() {
            try {
                MainActivity.this.startActivity(new Intent("android.settings.USAGE_ACCESS_SETTINGS"));
            } catch (Exception e) {
            }
        }

        @JavascriptInterface
        public String getUsageToday() {
            return MainActivity.this.queryUsageToday();
        }

        @JavascriptInterface
        public void openBatterySettings() {
            MainActivity.this.runOnUiThread(new Runnable() { // from class: com.emptybox.companion.MainActivity$1$$ExternalSyntheticLambda0
                @Override // java.lang.Runnable
                public final void run() {
                    this.f$0.lambda$openBatterySettings$4();
                }
            });
        }

        /* JADX INFO: Access modifiers changed from: private */
        public /* synthetic */ void lambda$openBatterySettings$4() {
            try {
                MainActivity.this.startActivity(new Intent("android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS"));
            } catch (Exception e) {
            }
        }
    }

    @Override // com.getcapacitor.BridgeActivity, androidx.fragment.app.FragmentActivity, androidx.activity.ComponentActivity, androidx.core.app.ComponentActivity, android.app.Activity
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getBridge().getWebView().addJavascriptInterface(new AnonymousClass1(), "AndroidLock");
        if (getIntent() != null && getIntent().getBooleanExtra("open_home", false)) {
            dispatchHome(getIntent().getIntExtra("lock_violations", 0));
        }
    }

    @Override // com.getcapacitor.BridgeActivity, androidx.activity.ComponentActivity, android.app.Activity
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent != null && intent.getBooleanExtra("open_home", false)) {
            dispatchHome(intent.getIntExtra("lock_violations", 0));
        }
    }

    private void dispatchHome(final int violations) {
        try {
            getBridge().getWebView().postDelayed(new Runnable() { // from class: com.emptybox.companion.MainActivity$$ExternalSyntheticLambda0
                @Override // java.lang.Runnable
                public final void run() {
                    this.f$0.lambda$dispatchHome$0(violations);
                }
            }, 250L);
        } catch (Exception e) {
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$dispatchHome$0(int violations) {
        try {
            getBridge().getWebView().evaluateJavascript("window.dispatchEvent(new CustomEvent('emptybox-go-home',{detail:{violations:" + violations + "}}))", null);
        } catch (Exception e) {
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public boolean usageAccessGranted() {
        try {
            AppOpsManager ops = (AppOpsManager) getSystemService("appops");
            if (ops == null) {
                return false;
            }
            int mode = ops.checkOpNoThrow("android:get_usage_stats", Process.myUid(), getPackageName());
            return mode == 0;
        } catch (Exception e) {
            return false;
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public String queryUsageToday() {
        String str;
        String str2 = "{\"granted\":false,\"apps\":[]}";
        try {
            boolean access = usageAccessGranted();
            UsageStatsManager manager = (UsageStatsManager) getSystemService("usagestats");
            if (manager == null) {
                return "{\"granted\":false,\"apps\":[]}";
            }
            Calendar calendar = Calendar.getInstance();
            calendar.set(11, 0);
            calendar.set(12, 0);
            calendar.set(13, 0);
            calendar.set(14, 0);
            long start = calendar.getTimeInMillis();
            long end = System.currentTimeMillis();
            List<UsageStats> stats = manager.queryUsageStats(0, start, end);
            Map<String, Long> totals = new HashMap();
            if (stats != null) {
                for (UsageStats item : stats) {
                    if (item != null) {
                        String pkg = item.getPackageName();
                        long value = item.getTotalTimeInForeground();
                        if (pkg != null && value > 0) {
                            Long old = totals.get(pkg);
                            if (old == null || value > old.longValue()) {
                                totals.put(pkg, Long.valueOf(value));
                            }
                        }
                    }
                }
            }
            if (totals.isEmpty()) {
                totals = usageFromEvents(manager, start, end);
            }
            JSONArray apps = new JSONArray();
            for (Map.Entry<String, Long> entry : totals.entrySet()) {
                JSONObject row = new JSONObject();
                row.put("package", entry.getKey());
                boolean access2 = access;
                str = str2;
                try {
                    row.put("minutes", entry.getValue().longValue() / 60000);
                    apps.put(row);
                    str2 = str;
                    access = access2;
                } catch (Exception e) {
                    return str;
                }
            }
            boolean access3 = access;
            str = str2;
            JSONObject out = new JSONObject();
            out.put("granted", access3 || apps.length() > 0);
            out.put("apps", apps);
            return out.toString();
        } catch (Exception e2) {
            return str2;
        }
    }

    private Map<String, Long> usageFromEvents(UsageStatsManager manager, long start, long end) {
        boolean foreground;
        Long began;
        Map<String, Long> totals = new HashMap<>();
        Map<String, Long> starts = new HashMap<>();
        try {
            UsageEvents events = manager.queryEvents(start, end);
            if (events == null) {
                return totals;
            }
            UsageEvents.Event event = new UsageEvents.Event();
            while (true) {
                long jLongValue = 0;
                if (!events.hasNextEvent()) {
                    break;
                }
                events.getNextEvent(event);
                String pkg = event.getPackageName();
                if (pkg != null) {
                    int type = event.getEventType();
                    boolean background = false;
                    if (Build.VERSION.SDK_INT >= 29) {
                        foreground = type == 1;
                    } else {
                        foreground = type == 1;
                    }
                    if (Build.VERSION.SDK_INT >= 29) {
                        if (type == 2 || type == 23) {
                            background = true;
                        }
                    } else if (type == 2) {
                        background = true;
                    }
                    long time = event.getTimeStamp();
                    if (foreground) {
                        if (!starts.containsKey(pkg)) {
                            starts.put(pkg, Long.valueOf(time));
                        }
                    } else if (background && (began = starts.remove(pkg)) != null && time > began.longValue()) {
                        Long old = totals.get(pkg);
                        if (old != null) {
                            jLongValue = old.longValue();
                        }
                        totals.put(pkg, Long.valueOf(jLongValue + (time - began.longValue())));
                    }
                }
            }
            long now = System.currentTimeMillis();
            for (Map.Entry<String, Long> entry : starts.entrySet()) {
                long duration = Math.max(0L, now - entry.getValue().longValue());
                if (duration > 0) {
                    Long old2 = totals.get(entry.getKey());
                    totals.put(entry.getKey(), Long.valueOf((old2 == null ? 0L : old2.longValue()) + duration));
                }
            }
        } catch (Exception e) {
        }
        return totals;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public boolean isAccessibilityEnabled() {
        try {
            ComponentName component = new ComponentName(this, (Class<?>) LockAccessibilityService.class);
            String enabled = Settings.Secure.getString(getContentResolver(), "enabled_accessibility_services");
            if (TextUtils.isEmpty(enabled)) {
                return false;
            }
            return enabled.contains(component.flattenToString());
        } catch (Exception e) {
            return false;
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void applyFullscreen(boolean full) {
        View decor = getWindow().getDecorView();
        if (full) {
            decor.setSystemUiVisibility(5894);
        } else {
            decor.setSystemUiVisibility(0);
        }
    }
}

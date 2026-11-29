package com.lily.emptybox;

import android.app.Activity;
import android.app.AppOpsManager;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Process;
import android.webkit.JavascriptInterface;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/* JADX INFO: loaded from: classes.dex */
public class UsageBridge {
    private final Activity act;

    public UsageBridge(Activity activity) {
        this.act = activity;
    }

    @JavascriptInterface
    public boolean hasUsageAccess() {
        int iCheckOpNoThrow;
        try {
            AppOpsManager appOpsManager = (AppOpsManager) this.act.getSystemService("appops");
            if (appOpsManager == null) {
                return false;
            }
            if (Build.VERSION.SDK_INT >= 29) {
                iCheckOpNoThrow = appOpsManager.unsafeCheckOpNoThrow("android:get_usage_stats", Process.myUid(), this.act.getPackageName());
            } else {
                iCheckOpNoThrow = appOpsManager.checkOpNoThrow("android:get_usage_stats", Process.myUid(), this.act.getPackageName());
            }
            return iCheckOpNoThrow == 0;
        } catch (Exception unused) {
            return false;
        }
    }

    @JavascriptInterface
    public void openUsageSettings() {
        this.act.runOnUiThread(new Runnable() { // from class: com.lily.emptybox.UsageBridge$$ExternalSyntheticLambda1
            @Override // java.lang.Runnable
            public final void run() {
                this.f$0.lambda$openUsageSettings$0();
            }
        });
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$openUsageSettings$0() {
        try {
            try {
                try {
                    Intent intent = new Intent("android.settings.USAGE_ACCESS_SETTINGS");
                    intent.addFlags(268435456);
                    this.act.startActivity(intent);
                } catch (Exception unused) {
                    Intent intent2 = new Intent("android.settings.SETTINGS");
                    intent2.addFlags(268435456);
                    this.act.startActivity(intent2);
                }
            } catch (Exception unused2) {
            }
        } catch (Exception unused3) {
            Intent intent3 = new Intent("android.settings.APPLICATION_DETAILS_SETTINGS");
            intent3.setData(Uri.parse("package:" + this.act.getPackageName()));
            intent3.addFlags(268435456);
            this.act.startActivity(intent3);
        }
    }

    @JavascriptInterface
    public String usageToday() {
        String packageName;
        JSONObject jSONObject = new JSONObject();
        try {
            try {
                jSONObject.put("granted", hasUsageAccess());
                if (!hasUsageAccess()) {
                    return jSONObject.toString();
                }
                UsageStatsManager usageStatsManager = (UsageStatsManager) this.act.getSystemService("usagestats");
                if (usageStatsManager == null) {
                    jSONObject.put("granted", false);
                    return jSONObject.toString();
                }
                Calendar calendar = Calendar.getInstance();
                calendar.set(11, 0);
                calendar.set(12, 0);
                calendar.set(13, 0);
                calendar.set(14, 0);
                List<UsageStats> listQueryUsageStats = usageStatsManager.queryUsageStats(0, calendar.getTimeInMillis(), System.currentTimeMillis());
                HashMap map = new HashMap();
                long j = 0;
                if (listQueryUsageStats != null) {
                    for (UsageStats usageStats : listQueryUsageStats) {
                        long totalTimeInForeground = usageStats.getTotalTimeInForeground();
                        if (totalTimeInForeground > 0 && (packageName = usageStats.getPackageName()) != null && !packageName.equals(this.act.getPackageName())) {
                            Long l = (Long) map.get(packageName);
                            map.put(packageName, Long.valueOf((l == null ? 0L : l.longValue()) + totalTimeInForeground));
                        }
                    }
                }
                PackageManager packageManager = this.act.getPackageManager();
                ArrayList<Map.Entry> arrayList = new ArrayList(map.entrySet());
                arrayList.sort(new Comparator() { // from class: com.lily.emptybox.UsageBridge$$ExternalSyntheticLambda0
                    @Override // java.util.Comparator
                    public final int compare(Object obj, Object obj2) {
                        return Long.compare(((Long) ((Map.Entry) obj2).getValue()).longValue(), ((Long) ((Map.Entry) obj).getValue()).longValue());
                    }
                });
                JSONArray jSONArray = new JSONArray();
                int i = 0;
                long j2 = 0;
                for (Map.Entry entry : arrayList) {
                    long jLongValue = ((Long) entry.getValue()).longValue() / 60000;
                    if (jLongValue > j) {
                        j2 += jLongValue;
                        if (i < 8) {
                            String string = (String) entry.getKey();
                            try {
                                CharSequence applicationLabel = packageManager.getApplicationLabel(packageManager.getApplicationInfo((String) entry.getKey(), 0));
                                if (applicationLabel != null && applicationLabel.length() > 0) {
                                    string = applicationLabel.toString();
                                }
                            } catch (Exception unused) {
                            }
                            JSONObject jSONObject2 = new JSONObject();
                            jSONObject2.put("pkg", entry.getKey());
                            jSONObject2.put("name", string);
                            jSONObject2.put("min", jLongValue);
                            jSONArray.put(jSONObject2);
                            i++;
                            j = 0;
                        }
                    }
                }
                jSONObject.put("apps", jSONArray);
                jSONObject.put("total", j2);
                return jSONObject.toString();
            } catch (Exception unused2) {
            }
        } catch (Exception unused3) {
            jSONObject.put("granted", false);
        }
    }
}

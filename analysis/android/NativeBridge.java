package com.lily.emptybox;

import android.app.Activity;
import android.app.AppOpsManager;
import android.app.NotificationManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Process;
import android.webkit.JavascriptInterface;

/* JADX INFO: loaded from: classes.dex */
public class NativeBridge {
    private final Activity act;

    public NativeBridge(Activity activity) {
        this.act = activity;
    }

    @JavascriptInterface
    public void copyToClipboard(String str) {
        try {
            ((ClipboardManager) this.act.getSystemService("clipboard")).setPrimaryClip(ClipData.newPlainText("emptybox", str));
        } catch (Exception unused) {
        }
    }

    @JavascriptInterface
    public String readClipboard() {
        CharSequence charSequenceCoerceToText;
        try {
            ClipboardManager clipboardManager = (ClipboardManager) this.act.getSystemService("clipboard");
            if (clipboardManager.hasPrimaryClip() && clipboardManager.getPrimaryClip() != null && clipboardManager.getPrimaryClip().getItemCount() != 0 && (charSequenceCoerceToText = clipboardManager.getPrimaryClip().getItemAt(0).coerceToText(this.act)) != null) {
                return charSequenceCoerceToText.toString();
            }
            return "";
        } catch (Exception unused) {
            return "";
        }
    }

    @JavascriptInterface
    public boolean hasNotifications() {
        if (Build.VERSION.SDK_INT >= 33) {
            return this.act.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == 0;
        }
        NotificationManager notificationManager = (NotificationManager) this.act.getSystemService("notification");
        return notificationManager != null && notificationManager.areNotificationsEnabled();
    }

    @JavascriptInterface
    public void requestNotifications() {
        this.act.runOnUiThread(new Runnable() { // from class: com.lily.emptybox.NativeBridge$$ExternalSyntheticLambda4
            @Override // java.lang.Runnable
            public final void run() {
                this.f$0.lambda$requestNotifications$0();
            }
        });
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$requestNotifications$0() {
        if (Build.VERSION.SDK_INT >= 33) {
            this.act.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1001);
        } else {
            this.act.startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", this.act.getPackageName()));
        }
        Reminder.schedule(this.act);
    }

    @JavascriptInterface
    public void testNotification() {
        this.act.runOnUiThread(new Runnable() { // from class: com.lily.emptybox.NativeBridge$$ExternalSyntheticLambda0
            @Override // java.lang.Runnable
            public final void run() {
                this.f$0.lambda$testNotification$1();
            }
        });
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$testNotification$1() {
        if (!hasNotifications()) {
            requestNotifications();
        }
        Proactive.postTest(this.act);
    }

    @JavascriptInterface
    public void guardForceLock() {
        GuardPrefs.setLocked(this.act, true);
        GuardService.start(this.act);
        this.act.runOnUiThread(new Runnable() { // from class: com.lily.emptybox.NativeBridge$$ExternalSyntheticLambda2
            @Override // java.lang.Runnable
            public final void run() {
                this.f$0.lambda$guardForceLock$2();
            }
        });
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$guardForceLock$2() {
        if (GuardOverlay.canDraw(this.act)) {
            GuardOverlay.show(this.act);
            return;
        }
        try {
            Intent intent = new Intent(this.act, (Class<?>) MainActivity.class);
            intent.addFlags(268566528);
            this.act.startActivity(intent);
        } catch (Exception unused) {
        }
    }

    @JavascriptInterface
    public String guardDiag() {
        boolean z = false;
        try {
            if (((AppOpsManager) this.act.getSystemService("appops")).checkOpNoThrow("android:get_usage_stats", Process.myUid(), this.act.getPackageName()) == 0) {
                z = true;
            }
        } catch (Exception unused) {
        }
        return "{\"enabled\":" + GuardPrefs.enabled(this.act) + ",\"locked\":" + GuardPrefs.locked(this.act) + ",\"canDraw\":" + GuardOverlay.canDraw(this.act) + ",\"usage\":" + z + ",\"service\":" + GuardService.ALIVE + ",\"idle\":" + (GuardPrefs.lastChat(this.act) <= 0 ? -1L : GuardPrefs.idleMs(this.act) / 1000) + "}";
    }

    @JavascriptInterface
    public void openUrl(final String str) {
        this.act.runOnUiThread(new Runnable() { // from class: com.lily.emptybox.NativeBridge$$ExternalSyntheticLambda1
            @Override // java.lang.Runnable
            public final void run() {
                this.f$0.lambda$openUrl$3(str);
            }
        });
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$openUrl$3(String str) {
        try {
            try {
                Intent intent = new Intent("android.intent.action.VIEW", Uri.parse(str));
                intent.addFlags(268435456);
                this.act.startActivity(intent);
            } catch (Exception unused) {
                if (str.startsWith("snssdk1128://search?keyword=")) {
                    str = "https://www.douyin.com/search/" + str.substring(28);
                }
                Intent intent2 = new Intent("android.intent.action.VIEW", Uri.parse(str));
                intent2.addFlags(268435456);
                this.act.startActivity(intent2);
            }
        } catch (Exception unused2) {
        }
    }

    @JavascriptInterface
    public void guardNoteChat() {
        GuardPrefs.noteChat(this.act);
        GuardPrefs.setLocked(this.act, false);
        GuardOverlay.dismiss();
    }

    @JavascriptInterface
    public boolean guardEnabled() {
        return GuardPrefs.enabled(this.act);
    }

    @JavascriptInterface
    public void guardSetEnabled(boolean z) {
        GuardPrefs.setEnabled(this.act, z);
        if (z) {
            if (GuardPrefs.lastChat(this.act) <= 0) {
                GuardPrefs.noteChat(this.act);
            }
            GuardService.start(this.act);
            return;
        }
        GuardService.stop(this.act);
    }

    @JavascriptInterface
    public boolean guardCanDraw() {
        return GuardOverlay.canDraw(this.act);
    }

    @JavascriptInterface
    public void guardRequestOverlay() {
        this.act.runOnUiThread(new Runnable() { // from class: com.lily.emptybox.NativeBridge$$ExternalSyntheticLambda3
            @Override // java.lang.Runnable
            public final void run() {
                this.f$0.lambda$guardRequestOverlay$4();
            }
        });
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$guardRequestOverlay$4() {
        try {
            try {
                Intent intent = new Intent("android.settings.action.MANAGE_OVERLAY_PERMISSION", Uri.parse("package:" + this.act.getPackageName()));
                intent.addFlags(268435456);
                this.act.startActivity(intent);
            } catch (Exception unused) {
                this.act.startActivity(new Intent("android.settings.action.MANAGE_OVERLAY_PERMISSION"));
            }
        } catch (Exception unused2) {
        }
    }

    @JavascriptInterface
    public String guardStatus() {
        return "{\"enabled\":" + GuardPrefs.enabled(this.act) + ",\"canDraw\":" + GuardOverlay.canDraw(this.act) + ",\"idle\":" + (GuardPrefs.idleMs(this.act) / 1000) + "}";
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$guardTest$5() {
        GuardOverlay.show(this.act);
    }

    @JavascriptInterface
    public void guardTest() {
        this.act.runOnUiThread(new Runnable() { // from class: com.lily.emptybox.NativeBridge$$ExternalSyntheticLambda5
            @Override // java.lang.Runnable
            public final void run() {
                this.f$0.lambda$guardTest$5();
            }
        });
    }

    @JavascriptInterface
    public void guardDismiss() {
        GuardOverlay.dismiss();
    }

    @JavascriptInterface
    public void syncContext(String str) {
        ProactiveBrain.sync(this.act, str);
    }

    @JavascriptInterface
    public String takePendingMessages() {
        return Proactive.takePending(this.act);
    }

    @JavascriptInterface
    public void setProactive(boolean z) {
        if (z) {
            Proactive.ensureChannel(this.act);
            Proactive.schedule(this.act);
        } else {
            Proactive.cancel(this.act);
        }
    }

    @JavascriptInterface
    public String appVersion() {
        return "2.1";
    }
}

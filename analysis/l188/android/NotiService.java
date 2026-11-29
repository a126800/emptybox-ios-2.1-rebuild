package com.lbox.chat.share;

import android.app.Notification;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/* JADX INFO: loaded from: classes.dex */
public class NotiService extends NotificationListenerService {
    @Override // android.service.notification.NotificationListenerService
    public void onNotificationPosted(StatusBarNotification statusBarNotification) {
        try {
            Notification notification = statusBarNotification.getNotification();
            if (notification == null) {
                return;
            }
            Bundle bundle = notification.extras;
            String strValueOf = String.valueOf(bundle.getCharSequence("android.title"));
            CharSequence charSequence = bundle.getCharSequence("android.text");
            String string = charSequence == null ? "" : charSequence.toString();
            String strAppLabel = appLabel(statusBarNotification.getPackageName());
            String str = new SimpleDateFormat("HH:mm", Locale.CHINA).format(new Date());
            if (string.length() > 60) {
                string = string.substring(0, 60) + "...";
            }
            if (looksSensitive(strValueOf + " " + string)) {
                string = "[已隐藏·验证码或钱款一类]";
            }
            if (strValueOf.equals("null")) {
                strValueOf = "";
            }
            Store.add(strAppLabel, strValueOf, string, str);
        } catch (Exception e) {
        }
    }

    private boolean looksSensitive(String str) {
        String[] strArr = {"验证码", "动态码", "密码", "银行", "支付", "转账", "余额", "身份证", "信用卡", "借记卡", "取件码", "汇款"};
        for (int i = 0; i < 12; i++) {
            if (str.contains(strArr[i])) {
                return true;
            }
        }
        return false;
    }

    private String appLabel(String str) {
        try {
            PackageManager packageManager = getPackageManager();
            return packageManager.getApplicationLabel(packageManager.getApplicationInfo(str, 0)).toString();
        } catch (Exception e) {
            return str;
        }
    }
}

package com.lbox.chat.share;

import java.util.ArrayList;

/* JADX INFO: loaded from: classes.dex */
public class Store {
    public static final ArrayList<String[]> notis = new ArrayList<>();

    public static synchronized void add(String str, String str2, String str3, String str4) {
        notis.add(new String[]{str, str2, str3, str4});
        while (true) {
            ArrayList<String[]> arrayList = notis;
            if (arrayList.size() > 30) {
                arrayList.remove(0);
            }
        }
    }
}

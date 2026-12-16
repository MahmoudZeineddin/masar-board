package org.masartech.shortcuts;

import android.app.Activity;
import android.app.StatusBarManager;
import android.content.ComponentName;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public final class SetupActivity extends Activity {
    private static final String TILE_HELP = "اسحب شريط الإشعارات مرتين، اضغط تعديل، واسحب زر «مسار» إلى الإعدادات السريعة.";
    private TextView status;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        ScrollView scroll = new ScrollView(this);
        LinearLayout content = new LinearLayout(this);
        content.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        content.setOrientation(LinearLayout.VERTICAL);
        int padding = (int) (20 * getResources().getDisplayMetrics().density);
        content.setPadding(padding, padding, padding, padding);
        scroll.setClipToPadding(false);
        scroll.setFitsSystemWindows(true);
        scroll.addView(content);
        addText(content, "اختصارات مسار", 24);
        addText(content, "فعّل إضافة مسار وافتح لوحتها مرة من Obsidian. الاختصاران يفتحان نافذة «التقط فكرة».", 16);
        addButton(content, "إضافة أيقونة للشاشة الرئيسية", this::pinShortcut);
        addButton(content, "إضافة زر للإعدادات السريعة", this::addTile);
        addButton(content, "افتح التقاط مسار", () -> startActivity(CaptureActivity.launchIntent(this)));
        status = addText(content, "", 15);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        setContentView(scroll);
    }

    private TextView addText(LinearLayout content, String text, int size) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(size);
        content.addView(view);
        return view;
    }

    private void addButton(LinearLayout content, String text, Runnable action) {
        Button button = new Button(this);
        button.setText(text);
        button.setOnClickListener(view -> action.run());
        content.addView(button);
    }

    private void pinShortcut() {
        ShortcutManager manager = getSystemService(ShortcutManager.class);
        if (!manager.isRequestPinShortcutSupported()) {
            status.setText("الشاشة الرئيسية الحالية ما بتدعم تثبيت الاختصارات من التطبيق.");
            return;
        }
        ShortcutInfo shortcut = new ShortcutInfo.Builder(this, "masar-capture")
            .setShortLabel("مسار")
            .setLongLabel("التقط فكرة في مسار")
            .setIcon(Icon.createWithResource(this, R.drawable.masar_icon))
            .setIntent(CaptureActivity.launchIntent(this))
            .build();
        if (manager.requestPinShortcut(shortcut, null)) status.setText("أكّد الإضافة لما تظهر نافذة النظام.");
        else status.setText("تعذّر طلب تثبيت الاختصار من الشاشة الرئيسية.");
    }

    private void addTile() {
        if (Build.VERSION.SDK_INT < 33) {
            status.setText(TILE_HELP);
            return;
        }
        StatusBarManager manager = getSystemService(StatusBarManager.class);
        manager.requestAddTileService(new ComponentName(this, CaptureTile.class), "مسار",
            Icon.createWithResource(this, R.drawable.masar_tile), getMainExecutor(), result -> {
                if (result == StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ADDED ||
                    result == StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED) {
                    status.setText("زر «مسار» موجود في الإعدادات السريعة. حرّكه للصفحة الأولى من زر تعديل.");
                } else {
                    status.setText(TILE_HELP);
                }
            });
    }
}

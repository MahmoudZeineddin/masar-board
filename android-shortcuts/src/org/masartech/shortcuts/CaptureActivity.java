package org.masartech.shortcuts;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

public final class CaptureActivity extends Activity {
    static Intent launchIntent(Context context) {
        return new Intent(context, CaptureActivity.class).setAction(Intent.ACTION_VIEW)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            Intent capture = new Intent(Intent.ACTION_VIEW, Uri.parse("obsidian://masar?mode=capture"))
                .setPackage("md.obsidian");
            startActivity(capture);
        } catch (ActivityNotFoundException error) {
            Toast.makeText(this, "ثبّت Obsidian وفعّل إضافة مسار أولًا.", Toast.LENGTH_LONG).show();
        }
        finish();
    }
}

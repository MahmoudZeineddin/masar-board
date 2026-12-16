package org.masartech.shortcuts;

import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

public final class CaptureTile extends TileService {
    @Override
    public void onStartListening() {
        Tile tile = getQsTile();
        if (tile != null) {
            tile.setState(Tile.STATE_INACTIVE);
            tile.updateTile();
        }
    }

    @Override
    public void onClick() {
        if (isLocked()) unlockAndRun(this::openCapture);
        else openCapture();
    }

    @SuppressWarnings("deprecation")
    private void openCapture() {
        Intent capture = CaptureActivity.launchIntent(this);
        if (Build.VERSION.SDK_INT >= 34) {
            startActivityAndCollapse(PendingIntent.getActivity(this, 0, capture, PendingIntent.FLAG_IMMUTABLE));
        } else {
            startActivityAndCollapse(capture);
        }
    }
}

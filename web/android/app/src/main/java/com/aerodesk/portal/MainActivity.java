package com.aerodesk.portal;

import android.content.pm.ApplicationInfo;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Register custom Capacitor plugin BEFORE super.onCreate initializes the bridge
        registerPlugin(AeroSecurityPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Protect sensitive screens from screenshots/recents preview in release builds
        boolean isDebuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (!isDebuggable) {
            getWindow().setFlags(
                WindowManager.LayoutParams.FLAG_SECURE,
                WindowManager.LayoutParams.FLAG_SECURE
            );
        }
    }
}

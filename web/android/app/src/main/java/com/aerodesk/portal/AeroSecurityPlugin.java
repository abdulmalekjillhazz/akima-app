package com.aerodesk.portal;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.provider.Settings;
import android.view.WindowManager;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.security.MessageDigest;

@CapacitorPlugin(name = "AeroSecurity")
public class AeroSecurityPlugin extends Plugin {

    @PluginMethod
    public void getSecurityStatus(PluginCall call) {
        Context context = getContext();
        JSObject result = new JSObject();

        boolean isDebuggable = (context.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        boolean isEmulator = detectEmulator();
        boolean isRooted = detectRootBinary();
        boolean isUsbDebugging = Settings.Global.getInt(
            context.getContentResolver(),
            Settings.Global.ADB_ENABLED,
            0
        ) == 1;

        boolean flagSecure = false;
        if (getActivity() != null && getActivity().getWindow() != null) {
            int flags = getActivity().getWindow().getAttributes().flags;
            flagSecure = (flags & WindowManager.LayoutParams.FLAG_SECURE) != 0;
        }

        result.put("packageName", context.getPackageName());
        result.put("isDebuggable", isDebuggable);
        result.put("isEmulator", isEmulator);
        result.put("isRooted", isRooted);
        result.put("isUsbDebuggingEnabled", isUsbDebugging);
        result.put("isFlagSecureEnabled", flagSecure);
        result.put("signingCertSha256", getSigningCertificateSha256(context));
        result.put("deviceModel", Build.MANUFACTURER + " " + Build.MODEL);
        result.put("androidVersion", Build.VERSION.RELEASE);

        try {
            PackageInfo pInfo = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            result.put("versionName", pInfo.versionName != null ? pInfo.versionName : "1.0");
            result.put("versionCode", PackageInfoCompat.getLongVersionCode(pInfo));
        } catch (Exception e) {
            result.put("versionName", "1.0");
            result.put("versionCode", 1);
        }

        call.resolve(result);
    }

    @PluginMethod
    public void setFlagSecure(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        if (getActivity() == null) {
            call.reject("Activity unavailable");
            return;
        }

        getActivity().runOnUiThread(() -> {
            if (enabled) {
                getActivity().getWindow().setFlags(
                    WindowManager.LayoutParams.FLAG_SECURE,
                    WindowManager.LayoutParams.FLAG_SECURE
                );
            } else {
                getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            }
            JSObject res = new JSObject();
            res.put("isFlagSecureEnabled", enabled);
            call.resolve(res);
        });
    }

    private boolean detectEmulator() {
        String fp = Build.FINGERPRINT != null ? Build.FINGERPRINT.toLowerCase() : "";
        String model = Build.MODEL != null ? Build.MODEL.toLowerCase() : "";
        String hw = Build.HARDWARE != null ? Build.HARDWARE.toLowerCase() : "";
        String brand = Build.BRAND != null ? Build.BRAND.toLowerCase() : "";
        String device = Build.DEVICE != null ? Build.DEVICE.toLowerCase() : "";
        String product = Build.PRODUCT != null ? Build.PRODUCT.toLowerCase() : "";

        return fp.startsWith("generic")
            || fp.startsWith("unknown")
            || fp.contains("emulator")
            || model.contains("google_sdk")
            || model.contains("emulator")
            || model.contains("android sdk built for")
            || hw.contains("goldfish")
            || hw.contains("ranchu")
            || (brand.startsWith("generic") && device.startsWith("generic"))
            || product.contains("sdk_gphone")
            || product.contains("vbox86p");
    }

    private boolean detectRootBinary() {
        String tags = Build.TAGS;
        if (tags != null && tags.contains("test-keys")) {
            return true;
        }
        String[] paths = {
            "/system/app/Superuser.apk",
            "/sbin/su",
            "/system/bin/su",
            "/system/xbin/su",
            "/data/local/xbin/su",
            "/data/local/bin/su",
            "/system/sd/xbin/su",
            "/system/bin/failsafe/su",
            "/data/local/su",
            "/su/bin/su"
        };
        for (String path : paths) {
            if (new File(path).exists()) {
                return true;
            }
        }
        return false;
    }

    @SuppressWarnings("deprecation")
    private String getSigningCertificateSha256(Context context) {
        try {
            PackageManager pm = context.getPackageManager();
            Signature[] signatures;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo info = pm.getPackageInfo(
                    context.getPackageName(),
                    PackageManager.GET_SIGNING_CERTIFICATES
                );
                if (info.signingInfo == null) return "";
                signatures = info.signingInfo.hasMultipleSigners()
                    ? info.signingInfo.getApkContentsSigners()
                    : info.signingInfo.getSigningCertificateHistory();
            } else {
                PackageInfo info = pm.getPackageInfo(
                    context.getPackageName(),
                    PackageManager.GET_SIGNATURES
                );
                signatures = info.signatures;
            }

            if (signatures == null || signatures.length == 0) return "";
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(signatures[0].toByteArray());
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < digest.length; i++) {
                if (i > 0) sb.append(":");
                sb.append(String.format("%02X", digest[i]));
            }
            return sb.toString();
        } catch (Exception e) {
            return "UNAVAILABLE";
        }
    }
}

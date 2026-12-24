package klaar.drive;

import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** What the shared store layer (store/web/native.js) needs on Android and no ready-made plugin has. Widgets, the exam timer and native tabs are iPhone only. */
@CapacitorPlugin(name = "KlaarNative")
public class KlaarNative extends Plugin {

    /** The notification settings of this app, for someone who said no and changed their mind. */
    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        i.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }
}

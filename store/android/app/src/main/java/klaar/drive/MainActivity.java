package klaar.drive;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.graphics.drawable.IconCompat;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import java.util.Arrays;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(KlaarNative.class);
        // Android gives the same address again when the app is reopened from the list of recent apps, or made again after it was closed.
        // It was already used then: a shortcut starts one exam, not another one each time.
        boolean again = savedInstanceState != null || (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        Intent opened = getIntent();
        if (again) setIntent(new Intent(opened).setAction(Intent.ACTION_MAIN).setData(null));
        super.onCreate(savedInstanceState);   // Capacitor reads the address here, and only here
        setIntent(opened);
        EdgeToEdge.enable(this);
        ShortcutManagerCompat.setDynamicShortcuts(
            this,
            Arrays.asList(
                shortcut("practice", R.string.short_practice, R.string.short_practice_long, R.drawable.ic_short_practice),
                shortcut("mock", R.string.short_mock, R.string.short_mock_long, R.drawable.ic_short_mock)
            )
        );
    }

    /** Hold the app icon: the same two shortcuts as on the iPhone. The address goes to native.js, which knows only a few places. */
    private ShortcutInfoCompat shortcut(String place, int label, int longLabel, int icon) {
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse(getString(R.string.link_scheme) + "://" + place), this, MainActivity.class);
        return new ShortcutInfoCompat.Builder(this, place)
            .setShortLabel(getString(label))
            .setLongLabel(getString(longLabel))
            .setIcon(IconCompat.createWithResource(this, icon))
            .setIntent(open)
            .build();
    }
}

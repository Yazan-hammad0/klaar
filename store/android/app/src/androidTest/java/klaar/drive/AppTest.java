package klaar.drive;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.app.Instrumentation;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.SystemClock;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.By;
import androidx.test.uiautomator.UiDevice;
import androidx.test.uiautomator.UiObject2;
import androidx.test.uiautomator.Until;
import java.io.File;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.FixMethodOrder;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.MethodSorters;

/**
 * The real app on an emulator, with the internet switched off (store/ci/android.sh turns on airplane mode first).
 * Drives the page inside the app and the phone around it, and saves a picture of the main screens.
 */
@RunWith(AndroidJUnit4.class)
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
public class AppTest {

    private final Instrumentation in = InstrumentationRegistry.getInstrumentation();
    private final UiDevice phone = UiDevice.getInstance(in);
    private final Context app = in.getTargetContext();
    private ActivityScenario<MainActivity> scene;

    /** Someone who has done every lesson and 12 questions today, with an exam in 12 days. */
    private static final String SEED =
        "(function(){var d=new Date(),k=function(x){return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2)},p={},r={};" +
        "LESSON_ORDER.drive.forEach(function(t){p[t]=-1});r[k(d)]=12;var e=new Date(d.getTime()+12*864e5);" +
        "localStorage.clear();KLAAR.replace({v:1,onboarded:true,track:'drive',goal:30,prof:{v:2,at:Date.now(),exam:{drive:{when:'date',date:k(e)}}},t:{drive:{primers:p,right:r,days:r,ans:20,ok:12}}});" +
        "var s=document.getElementById('setup');if(s)s.remove();document.body.style.overflow='';document.querySelector('.tab[data-view=\"home\"]').click();return true})()";

    private String js(String code) throws Exception {
        String[] out = new String[1];
        CountDownLatch done = new CountDownLatch(1);
        scene.onActivity(a -> a.getBridge().getWebView().evaluateJavascript(code, v -> { out[0] = v; done.countDown(); }));
        assertTrue("no answer from the page to " + code, done.await(20, TimeUnit.SECONDS));
        return out[0];
    }

    private void until(String code) throws Exception {
        for (int i = 0; i < 100; i++) {
            if ("true".equals(js(code))) return;
            SystemClock.sleep(200);
        }
        throw new AssertionError("still not true after 20 seconds: " + code);
    }

    private void open() throws Exception {
        scene = ActivityScenario.launch(MainActivity.class);
        until("!!(window.KLAAR && window.KLAAR_NATIVE && document.readyState==='complete')");
    }

    private void seeded() throws Exception {
        open();
        js(SEED);
        until("!document.getElementById('intro')");
    }

    private void picture(String name) throws Exception {
        SystemClock.sleep(1500);
        File dir = new File(app.getExternalFilesDir(null), "pictures");
        dir.mkdirs();
        assertTrue(phone.takeScreenshot(new File(dir, name + ".png")));
    }

    @Test
    public void a_newPersonStartsOffline() throws Exception {
        open();
        assertEquals("\"android\"", js("Capacitor.getPlatform()"));
        until("!!document.getElementById('setup')");
        assertEquals("true", js("!document.querySelector('.install, #upd') && !(navigator.serviceWorker && navigator.serviceWorker.controller)"));
        assertEquals("\"https://localhost\"", js("location.origin"));
        picture("1-first-start");
    }

    @Test
    public void b_screens() throws Exception {
        seeded();
        for (String mode : new String[] { "light", "dark" }) {
            phone.executeShellCommand("cmd uimode night " + (mode.equals("dark") ? "yes" : "no"));
            until("matchMedia('(prefers-color-scheme: dark)').matches===" + mode.equals("dark"));
            js("KLAAR.start('home')");
            picture("2-today-" + mode);
            js("KLAAR.start('practice')");
            picture("3-question-" + mode);
            js("KLAAR.start('learn')");
            picture("4-learn-" + mode);
            js("KLAAR.start('mock')");
            until("!!document.getElementById('x-timer')");
            picture("5-mock-" + mode);
            js("document.querySelector('[data-act=quit]').click()");
        }
        phone.executeShellCommand("cmd uimode night no");
        // nothing under the status bar or the navigation bar
        assertEquals("true", js("document.querySelector('.top').getBoundingClientRect().top >= 0 && document.querySelector('.tabbar').getBoundingClientRect().bottom <= innerHeight + 1"));
    }

    @Test
    public void c_backButton() throws Exception {
        seeded();
        js("KLAAR.start('learn');document.getElementById('prof-btn').click();KLAAR.sheet('<h2>Test</h2>')");
        phone.pressBack();
        until("!document.querySelector('.overlay:not(.out)') && document.body.getAttribute('data-view')==='profile'");
        phone.pressBack();
        until("document.body.getAttribute('data-view')==='learn'");
        phone.pressBack();
        until("document.body.getAttribute('data-view')==='home'");
        phone.pressBack();
        assertTrue("back on Today does not leave the app", phone.wait(Until.gone(By.pkg(app.getPackageName()).depth(0)), 8000));
    }

    @Test
    public void d_remindersAskThenArePlanned() throws Exception {
        seeded();
        assertEquals("the phone was asked too early", PackageManager.PERMISSION_DENIED, app.checkSelfPermission("android.permission.POST_NOTIFICATIONS"));
        js("KLAAR_NATIVE.on('unit',{lesson:true})");
        until("!!document.getElementById('nt-yes')");
        picture("6-reminder-question");
        js("document.getElementById('nt-yes').click()");
        UiObject2 allow = phone.wait(Until.findObject(By.res("com.android.permissioncontroller", "permission_allow_button")), 10000);
        assertNotNull("the phone's own question did not come", allow);
        picture("7-phone-asks");
        allow.click();
        js("window.__n=-1;setTimeout(function(){Capacitor.Plugins.LocalNotifications.getPending().then(function(r){window.__n=r.notifications.length})},2500)");
        until("window.__n>=12");   // 11 or 12 days plus the two around the exam
        js("document.getElementById('prof-btn').click()");
        js("document.querySelector('#nt').scrollIntoView({block:'center'})");
        picture("8-reminders-in-profile");
        // one that is due now really arrives
        js("Capacitor.Plugins.LocalNotifications.schedule({notifications:[{id:1,title:'Time for some questions',body:'12 days to your exam. Your goal: 30 right answers today.',channelId:'reminders',isExactNotification:false,schedule:{at:new Date(Date.now()+3000)}}]})");
        NotificationManager nm = app.getSystemService(NotificationManager.class);
        for (int i = 0; i < 90 && nm.getActiveNotifications().length == 0; i++) SystemClock.sleep(1000);
        assertTrue("the reminder did not arrive within 90 seconds", nm.getActiveNotifications().length > 0);
        phone.openNotification();
        picture("9-notification");
        phone.pressBack();
        js("document.querySelector('[data-nt=off]').click()");
        // none of the app's own (7100 and up) is left. The one above has arrived, and the plugin keeps it in this list
        js("window.__n=-1;setTimeout(function(){Capacitor.Plugins.LocalNotifications.getPending().then(function(r){window.__n=r.notifications.filter(function(n){return n.id!==1}).length})},2000)");
        until("window.__n===0");
    }

    @Test
    public void e_shortcuts() throws Exception {
        seeded();
        List<?> all = ShortcutManagerCompat.getDynamicShortcuts(app);
        assertEquals(2, all.size());
        app.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("klaardrive://mock"), app, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        until("!!document.getElementById('x-timer')");
    }

    @Test
    public void g_shortcutCountsOnce() throws Exception {
        seeded();
        SystemClock.sleep(1500);   // the page's storage reaches the disk
        scene.close();
        scene = ActivityScenario.launch(new Intent(Intent.ACTION_VIEW, Uri.parse("klaardrive://mock"), app, MainActivity.class));
        until("!!document.getElementById('x-timer')");
        js("document.querySelector('[data-act=quit]').click()");
        until("!document.getElementById('x-timer')");
        scene.recreate();
        until("!!(window.KLAAR && window.KLAAR_NATIVE && document.readyState==='complete')");
        SystemClock.sleep(3000);
        assertEquals("the old shortcut started another exam", "false", js("!!document.getElementById('x-timer')"));
    }

    @Test
    public void f_permissions() throws Exception {
        PackageInfo p = app.getPackageManager().getPackageInfo(app.getPackageName(), PackageManager.GET_PERMISSIONS);
        List<String> asked = Arrays.asList(p.requestedPermissions);
        assertFalse("asks for exact alarms", asked.contains("android.permission.SCHEDULE_EXACT_ALARM"));
        for (String bad : new String[] { "LOCATION", "CAMERA", "RECORD_AUDIO", "CONTACTS", "AD_ID", "READ_EXTERNAL", "READ_MEDIA" }) {
            for (String a : asked) assertFalse("asks for " + a, a.contains(bad));
        }
    }
}

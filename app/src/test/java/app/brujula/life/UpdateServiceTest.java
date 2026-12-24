package app.brujula.life;

import android.Manifest;
import android.app.Application;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.job.JobScheduler;
import android.content.Intent;
import android.database.sqlite.SQLiteDatabase;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {33, 36})
public class UpdateServiceTest {
    private Application app;
    private NotificationManager notices;
    private JobScheduler jobs;

    @Before public void setup() {
        app = RuntimeEnvironment.getApplication();
        notices = app.getSystemService(NotificationManager.class);
        jobs = app.getSystemService(JobScheduler.class);
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);
    }

    private JSONObject release(String version) throws Exception {
        JSONObject asset = new JSONObject().put("name", "Brujula.apk").put("state", "uploaded")
            .put("size", 100).put("browser_download_url",
                "https://github.com/anderrow/brujula/releases/download/v" + version + "/Brujula.apk");
        return new JSONObject().put("tag_name", "v" + version).put("draft", false)
            .put("prerelease", false).put("assets", new JSONArray().put(asset));
    }

    @Test public void onlyCompletedNewerStableAndroidReleasesQualify() throws Exception {
        assertTrue(UpdateService.configure(app, true, "en"));
        String installed = app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName;
        for (String version : new String[]{installed, "0.9.9", "2.0.0-beta", "2", "2.0.0.1", "99.1.1\n", "20000000000.1.0"}) {
            UpdateService.notifyIfNew(app, release(version));
        }
        UpdateService.notifyIfNew(app, new JSONObject());
        UpdateService.notifyIfNew(app, release("9.0.0").put("prerelease", true));
        UpdateService.notifyIfNew(app, release("9.0.0").put("draft", true));
        UpdateService.notifyIfNew(app, release("9.0.0").put("assets", new JSONArray()));
        for (String key : new String[]{"size", "name", "state", "browser_download_url"}) {
            JSONObject bad = release("9.0.0");
            bad.getJSONArray("assets").getJSONObject(0).put(key, "https://unrelated.invalid/");
            UpdateService.notifyIfNew(app, bad);
        }
        assertTrue(shadowOf(notices).getAllNotifications().isEmpty());
    }

    @Test public void nextVersionIsAnnouncedOnceInTheSelectedLanguageAndOpensOnlyTheOfficialPage() throws Exception {
        assertTrue(UpdateService.configure(app, true, "es"));
        UpdateService.notifyIfNew(app, release("1.10.0"));
        Notification first = shadowOf(notices).getAllNotifications().get(0);
        assertEquals("Avisos de actualización", notices.getNotificationChannel(first.getChannelId()).getName());
        assertNotEquals(Reminders.CHANNEL, first.getChannelId());
        assertTrue(first.extras.getString(Notification.EXTRA_TITLE).contains("1.10.0"));
        assertEquals("Actualizar", first.actions[0].title);
        assertSame(first.contentIntent, first.actions[0].actionIntent);
        assertTrue(first.contentIntent.isImmutable());
        Intent target = shadowOf(first.contentIntent).getSavedIntent();
        assertEquals(Intent.ACTION_VIEW, target.getAction());
        assertEquals("https://anderrow.github.io/brujula/#android", target.getDataString());
        notices.cancelAll();
        UpdateService.notifyIfNew(app, release("1.10.0"));
        UpdateService.notifyIfNew(app, release("1.9.9"));
        assertTrue(shadowOf(notices).getAllNotifications().isEmpty());
        UpdateService.updateLocale(app, "en");
        UpdateService.notifyIfNew(app, release("2.0.0"));
        Notification next = shadowOf(notices).getAllNotifications().get(0);
        assertEquals("Update alerts", notices.getNotificationChannel(next.getChannelId()).getName());
        assertEquals("Update", next.actions[0].title);
        assertTrue(UpdateService.configure(app, false, "en"));
        assertTrue(shadowOf(notices).getAllNotifications().isEmpty());
    }

    @Test public void optOutAndPermissionLossPreventChecksAndLateResults() throws Exception {
        assertFalse(UpdateService.canCheck(app));
        assertTrue(UpdateService.configure(app, true, "en"));
        assertTrue(UpdateService.canCheck(app));
        shadowOf(app).denyPermissions(Manifest.permission.POST_NOTIFICATIONS);
        assertFalse(UpdateService.canCheck(app));
        UpdateService.notifyIfNew(app, release("2.0.0"));
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);
        assertTrue(UpdateService.configure(app, false, "en"));
        assertFalse(UpdateService.canCheck(app));
        UpdateService.notifyIfNew(app, release("2.0.1"));
        assertTrue(shadowOf(notices).getAllNotifications().isEmpty());
        assertTrue(jobs.getAllPendingJobs().isEmpty());
    }

    @Test public void resetOnlyStopsChecksAfterWritingTheEmptyState() {
        assertTrue(UpdateService.configure(app, true, "es"));
        try (SQLiteDatabase db = SQLiteDatabase.create(null)) {
            assertFalse(MainActivity.resetState(app, db, "{}"));
            assertTrue(UpdateService.canCheck(app));
            db.execSQL("CREATE TABLE state (id INTEGER PRIMARY KEY, json TEXT NOT NULL)");
            assertTrue(MainActivity.resetState(app, db, "{}"));
            assertFalse(UpdateService.canCheck(app));
            assertTrue(jobs.getAllPendingJobs().isEmpty());
        }
    }
}

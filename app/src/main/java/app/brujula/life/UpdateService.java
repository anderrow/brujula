package app.brujula.life;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Network;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Optional daily release check. The worker has no dependency on the journal or its backups. */
public final class UpdateService extends JobService {
    private static final String CHANNEL = "updates";
    private static final int ID = 42;
    private static final String LATEST = "https://api.github.com/repos/anderrow/brujula/releases/latest";
    private static final String DOWNLOAD = "https://github.com/anderrow/brujula/releases/download/";
    private static final String PAGE = "https://anderrow.github.io/brujula/#android";
    private Thread worker;

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(CHANNEL, MODE_PRIVATE);
    }

    // Only explicit consent writes a locale. A first launch or restore cannot enable checks.
    static boolean canCheck(Context context) {
        return prefs(context).contains("locale") && Reminders.allowed(context, CHANNEL);
    }

    static JSONObject settings(Context context) {
        JSONObject result = new JSONObject();
        try {
            result.put("enabled", prefs(context).contains("locale"))
                .put("canNotify", Reminders.allowed(context, CHANNEL))
                .put("scheduled", context.getSystemService(JobScheduler.class).getPendingJob(ID) != null);
        } catch (JSONException | RuntimeException ignored) { }
        return result;
    }

    private static void setLanguage(Context context, String locale) {
        boolean spanish = "es".equals(locale);
        String name = spanish ? "Avisos de actualización" : "Update alerts";
        context.getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel(CHANNEL, name, NotificationManager.IMPORTANCE_DEFAULT));
        prefs(context).edit().putString("locale", spanish ? "es" : "en").apply();
    }

    static synchronized void updateLocale(Context context, String locale) {
        if (prefs(context).contains("locale")) setLanguage(context, locale);
    }

    static synchronized boolean configure(Context context, boolean enabled, String locale) {
        try {
            if (!enabled) {
                prefs(context).edit().remove("locale").apply();
                context.getSystemService(NotificationManager.class).cancel(ID);
                context.getSystemService(JobScheduler.class).cancel(ID);
                return true;
            }
            if (!Reminders.allowed(context, CHANNEL)) return false;
            setLanguage(context, locale);
            if (schedule(context)) return true;
        } catch (RuntimeException ignored) { /* Report the failure to Settings. */ }
        prefs(context).edit().remove("locale").apply();
        return false;
    }

    static synchronized void reset(Context context) {
        configure(context, false, "");
        prefs(context).edit().clear().apply();
    }

    private static boolean schedule(Context context) {
        JobScheduler jobs = context.getSystemService(JobScheduler.class);
        if (jobs.getPendingJob(ID) != null) return true;
        JobInfo check = new JobInfo.Builder(ID, new ComponentName(context, UpdateService.class))
            .setPeriodic(TimeUnit.DAYS.toMillis(1))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setPersisted(true).build();
        return jobs.schedule(check) == JobScheduler.RESULT_SUCCESS;
    }

    static synchronized void resume(Context context) {
        if (!prefs(context).contains("locale")) return;
        try {
            String previous = prefs(context).getString("notified", null);
            if (previous != null && !newer(previous, installed(context))) {
                context.getSystemService(NotificationManager.class).cancel(ID);
            }
            if (canCheck(context)) schedule(context);
            else context.getSystemService(JobScheduler.class).cancel(ID);
        } catch (RuntimeException ignored) { /* Retry when the app returns to the foreground. */ }
    }

    private static String installed(Context context) {
        try { return context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName; }
        catch (PackageManager.NameNotFoundException ignored) { return null; }
    }

    private static boolean newer(String candidate, String current) {
        String format = "[0-9]{1,9}(\\.[0-9]{1,9}){2}";
        if (current == null || !current.matches(format) || !candidate.matches(format)) return false;
        String[] a = candidate.split("\\."), b = current.split("\\.");
        for (int i = 0; i < a.length; i++) {
            int diff = Integer.parseInt(a[i]) - Integer.parseInt(b[i]);
            if (diff != 0) return diff > 0;
        }
        return false;
    }

    private static boolean hasApk(JSONArray assets, String tag) {
        if (assets == null) return false;
        for (int i = 0; i < assets.length(); i++) {
            JSONObject asset = assets.optJSONObject(i);
            if (asset != null && "Brujula.apk".equals(asset.optString("name"))
                    && "uploaded".equals(asset.optString("state")) && asset.optLong("size") > 0
                    && (DOWNLOAD + tag + "/Brujula.apk").equals(asset.optString("browser_download_url"))) return true;
        }
        return false;
    }

    @SuppressLint("MissingPermission") // canCheck checks both the runtime permission and this channel.
    static synchronized void notifyIfNew(Context context, JSONObject release) {
        if (!canCheck(context) || release.optBoolean("draft", true) || release.optBoolean("prerelease", true)) return;
        String tag = release.optString("tag_name");
        if (!tag.startsWith("v")) return;
        String version = tag.substring(1);
        SharedPreferences state = prefs(context);
        if (!newer(version, installed(context)) || !newer(version, state.getString("notified", "0.0.0"))
                || !hasApk(release.optJSONArray("assets"), tag)) return;

        boolean es = "es".equals(state.getString("locale", ""));
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse(PAGE));
        PendingIntent action = PendingIntent.getActivity(context, ID, open, PendingIntent.FLAG_IMMUTABLE);
        Notification notice = new Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Brújula " + version + (es ? " ya está disponible" : " is available"))
            .setContentText(es ? "Descarga la nueva versión desde la web de Brújula." : "Download the latest version from the Brújula website.")
            .setContentIntent(action).setAutoCancel(true)
            .addAction(new Notification.Action.Builder(null, es ? "Actualizar" : "Update", action).build())
            .build();
        context.getSystemService(NotificationManager.class).notify(ID, notice);
        state.edit().putString("notified", version).apply();
    }

    private static JSONObject latest(Network network) throws IOException, JSONException {
        URL url = new URL(LATEST);
        HttpsURLConnection request = (HttpsURLConnection) (network == null ? url.openConnection() : network.openConnection(url));
        try {
            request.setInstanceFollowRedirects(false);
            request.setUseCaches(false);
            request.setRequestProperty("User-Agent", "Brujula");
            request.setConnectTimeout(10000);
            request.setReadTimeout(10000);
            if (request.getResponseCode() != 200) return null;
            try (InputStream input = request.getInputStream()) {
                ByteArrayOutputStream data = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int n;
                while ((n = input.read(buffer)) != -1) {
                    if (Thread.currentThread().isInterrupted() || data.size() + n > 262144) return null;
                    data.write(buffer, 0, n);
                }
                return new JSONObject(data.toString(StandardCharsets.UTF_8.name()));
            }
        } finally { request.disconnect(); }
    }

    @Override public boolean onStartJob(JobParameters params) {
        if (!canCheck(this)) return false;
        Network network = Build.VERSION.SDK_INT >= 28 ? params.getNetwork() : null;
        worker = new Thread(() -> {
            Thread current = Thread.currentThread();
            try {
                if (!current.isInterrupted() && canCheck(this)) {
                    JSONObject release = latest(network);
                    if (release != null && !current.isInterrupted()) notifyIfNew(this, release);
                }
            } catch (IOException | JSONException | RuntimeException ignored) {
                // A failed check is silent and leaves the next daily check in place.
            } finally {
                new Handler(Looper.getMainLooper()).post(() -> {
                    if (worker == current) {
                        worker = null;
                        jobFinished(params, false);
                    }
                });
            }
        }, "Brujula-update");
        worker.start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (worker != null) worker.interrupt();
        worker = null;
        return false;
    }
}

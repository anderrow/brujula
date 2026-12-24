package app.brujula.life;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.security.keystore.KeyProperties;
import android.security.keystore.KeyProtection;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import javax.crypto.SecretKey;
import org.json.JSONArray;
import org.json.JSONObject;

/** A single writer for this installation. The chosen provider owns any network sync. */
final class AutomaticBackups {
    static final int ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final String ALIAS = "brujula-backup-";
    private static AutomaticBackups instance;
    private final SharedPreferences settings;
    private final ContentResolver resolver;
    private final ScheduledThreadPoolExecutor worker = new ScheduledThreadPoolExecutor(1);
    private volatile WeakReference<MainActivity> activity = new WeakReference<>(null);
    private ScheduledFuture<?> pending;
    private String latest;
    private SecretKey setupKey;
    private int generation;
    private boolean busy;

    static synchronized AutomaticBackups get(Context context) {
        if (instance == null) instance = new AutomaticBackups(context.getApplicationContext());
        return instance;
    }

    private AutomaticBackups(Context context) {
        settings = context.getSharedPreferences("private-backups", Context.MODE_PRIVATE);
        resolver = context.getContentResolver();
        worker.setRemoveOnCancelPolicy(true);
    }

    void attach(MainActivity target) { activity = new WeakReference<>(target); }

    private void changed(String result) {
        MainActivity target = activity.get();
        if (target != null) target.refreshBackups(result);
    }

    private static KeyStore keyStore() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        return store;
    }

    private String id() { return settings.getString("id", ""); }

    synchronized String status() {
        try {
            return new JSONObject().put("supported", true).put("enabled", !id().isEmpty())
                .put("busy", busy).put("failed", settings.getBoolean("failed", false))
                .put("folder", settings.getString("folder", ""))
                .put("cleanupFailed", new JSONArray(settings.getString("files", "[]")).length() > 3)
                .put("last", settings.getLong("last", 0)).toString();
        } catch (Exception ignored) { return "{\"failed\":true}"; }
    }

    synchronized void prepare(String recovery) { setupKey = PrivateBackup.parseKey(recovery); }

    synchronized void selected(Uri tree, String data) {
        SecretKey key = setupKey;
        setupKey = null;
        if (tree == null || key == null || data.isEmpty() || !id().isEmpty()) {
            changed(tree == null ? "cancelled" : "failed");
            return;
        }
        int session = ++generation;
        worker.execute(() -> {
            String id = UUID.randomUUID().toString();
            try {
                resolver.takePersistableUriPermission(tree, ACCESS);
                KeyProtection protection = new KeyProtection.Builder(KeyProperties.PURPOSE_ENCRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build();
                keyStore().setEntry(ALIAS + id, new KeyStore.SecretKeyEntry(key), protection);
                Uri root = documentRoot(tree);
                String label = "";
                try (Cursor cursor = resolver.query(root, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME},
                                                    null, null, null)) {
                    if (cursor != null && cursor.moveToFirst()) label = cursor.getString(0);
                } catch (RuntimeException ignored) { /* Some providers do not expose a folder name. */ }
                synchronized (this) {
                    if (session != generation) throw new IOException("Backup setup cancelled");
                    if (!settings.edit().clear().putString("id", id).putString("tree", tree.toString())
                            .putString("folder", label).commit()) throw new IOException("Backup settings unavailable");
                }
                changed("enabled");
                write(id, data, true);
            } catch (Exception ignored) {
                if (id.equals(id())) settings.edit().clear().apply();
                release(id, tree);
                changed("failed");
            }
        });
    }

    private static Uri documentRoot(Uri tree) {
        return DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
    }

    private void release(String id, Uri tree) {
        try { keyStore().deleteEntry(ALIAS + id); } catch (Exception ignored) { }
        try { resolver.releasePersistableUriPermission(tree, ACCESS); } catch (RuntimeException ignored) { }
    }

    synchronized void stop() {
        ++generation;
        setupKey = null;
        if (pending != null) pending.cancel(false);
        latest = null;
        String id = id();
        if (id.isEmpty()) return;
        Uri tree = Uri.parse(settings.getString("tree", ""));
        settings.edit().clear().apply();
        worker.execute(() -> release(id, tree));
        changed(null);
    }

    synchronized void schedule(String data) {
        if (id().isEmpty() || data.isEmpty()) return;
        latest = data;
        if (pending != null) pending.cancel(false);
        pending = worker.schedule(this::flush, 2500, TimeUnit.MILLISECONDS);
    }

    synchronized void flush() {
        if (latest != null) retry(latest, false);
    }

    synchronized void retry(String data, boolean force) {
        String id = id();
        if (id.isEmpty() || data.isEmpty()) return;
        if (pending != null) pending.cancel(false);
        latest = null;
        worker.execute(() -> write(id, data, force));
    }

    void export(String data, BackupTransfer transfer) {
        String id = id();
        worker.execute(() -> {
            try {
                SecretKey key = (SecretKey) keyStore().getKey(ALIAS + id, null);
                if (key == null || transfer == null) throw new IOException("Key unavailable");
                transfer.export(PrivateBackup.seal(data.getBytes(StandardCharsets.UTF_8), key), false);
            } catch (Exception ignored) {
                MainActivity target = activity.get();
                if (target != null) target.runOnUiThread(target::backupStagingFailed);
            }
        });
    }

    private void write(String id, String data, boolean force) {
        synchronized (this) {
            if (!id.equals(id())) return;
            busy = true;
        }
        changed(null);
        boolean success = false;
        try {
            byte[] plain = data.getBytes(StandardCharsets.UTF_8);
            String digest = Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-256").digest(plain));
            JSONArray files = new JSONArray(settings.getString("files", "[]"));
            if (force || !digest.equals(settings.getString("digest", ""))) {
                SecretKey key = (SecretKey) keyStore().getKey(ALIAS + id, null);
                byte[] content = PrivateBackup.seal(plain, key).getBytes(StandardCharsets.UTF_8);
                Uri tree = Uri.parse(settings.getString("tree", ""));
                String name = "brujula-" + id + "-" + System.currentTimeMillis() + "-" +
                    UUID.randomUUID().toString().substring(0, 8) + ".json";
                if (!id.equals(id())) return;
                Uri file = DocumentsContract.createDocument(resolver, documentRoot(tree), "application/json", name);
                if (file == null) throw new IOException("Folder unavailable");
                try {
                    try (OutputStream out = resolver.openOutputStream(file, "wt")) {
                        if (out == null) throw new IOException("Write unavailable");
                        out.write(content);
                    }
                    try (InputStream input = resolver.openInputStream(file)) {
                        if (input == null || !matches(input, content)) throw new IOException("Incomplete backup");
                    }
                } catch (Exception incomplete) {
                    // This URI was just created. Never remove a previous version on a failed write.
                    try { DocumentsContract.deleteDocument(resolver, file); } catch (Exception ignored) { }
                    throw incomplete;
                }
                synchronized (this) {
                    if (!id.equals(id())) return;
                    files.put(file.toString());
                    if (!settings.edit().putString("files", files.toString()).putString("digest", digest)
                        .putLong("last", System.currentTimeMillis()).commit()) throw new IOException("Cannot store backup status");
                }
            }
            while (files.length() > 3 && id.equals(id())) {
                try {
                    Uri old = Uri.parse(files.getString(0));
                    if (!DocumentsContract.deleteDocument(resolver, old)) break;
                } catch (java.io.FileNotFoundException gone) {
                    // A previously written file may have already been removed by the user.
                } catch (RuntimeException denied) { break; }
                files.remove(0);
                synchronized (this) {
                    if (id.equals(id())) settings.edit().putString("files", files.toString()).apply();
                }
            }
            success = true;
        } catch (Exception ignored) {
            // Keep the previous versions and their timestamp. The next edit or retry can recover.
        } finally {
            synchronized (this) {
                busy = false;
                if (id.equals(id())) settings.edit().putBoolean("failed", !success).apply();
            }
            changed(null);
        }
    }

    static boolean matches(InputStream source, byte[] expected) throws IOException {
        byte[] buffer = new byte[16384];
        int offset = 0;
        int count;
        while ((count = source.read(buffer)) != -1) {
            if (offset + count > expected.length) return false;
            for (int i = 0; i < count; ++i) if (expected[offset++] != buffer[i]) return false;
        }
        return offset == expected.length;
    }
}

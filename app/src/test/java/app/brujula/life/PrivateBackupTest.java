package app.brujula.life;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.security.GeneralSecurityException;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.junit.Test;
import static org.junit.Assert.*;

public class PrivateBackupTest {
    @Test public void onlyExactReadbackCanRotateOlderFiles() throws Exception {
        byte[] content = new byte[16385];
        content[16384] = 3;
        assertTrue(AutomaticBackups.matches(new java.io.ByteArrayInputStream(content), content));
        for (int length : new int[]{0, 16384, 16385, 16386}) {
            assertFalse(AutomaticBackups.matches(new java.io.ByteArrayInputStream(new byte[length]), content));
        }
    }

    @Test public void androidUsesTheWebAndIphoneEnvelopeAndFreshNonces() throws Exception {
        StringBuilder fixture = new StringBuilder();
        for (int i = 0; i < 32; ++i) fixture.append(String.format(java.util.Locale.ROOT, "%02X", i));
        SecretKey key = PrivateBackup.parseKey(fixture.toString());
        String note = "🌱".repeat(10_000);
        byte[] data = note.getBytes(StandardCharsets.UTF_8);
        String file = PrivateBackup.seal(data, key);
        assertFalse(file.contains(note));
        assertNotEquals(file, PrivateBackup.seal(data, key));
        String prefix = "{\"format\":\"brujula-secure-v1\",\"payload\":\"";
        assertTrue(file.startsWith(prefix));
        byte[] payload = Base64.getDecoder().decode(file.substring(prefix.length(), file.length() - 2));
        assertEquals(data.length + 28, payload.length);
        Cipher reader = Cipher.getInstance("AES/GCM/NoPadding");
        reader.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, payload, 0, 12));
        reader.updateAAD("brujula-secure-v1".getBytes(StandardCharsets.UTF_8));
        assertArrayEquals(data, reader.doFinal(payload, 12, payload.length - 12));
        payload[15] ^= 1;
        reader.updateAAD("brujula-secure-v1".getBytes(StandardCharsets.UTF_8));
        assertThrows(GeneralSecurityException.class, () -> reader.doFinal(payload, 12, payload.length - 12));
        assertThrows(IllegalArgumentException.class, () -> PrivateBackup.parseKey("incomplete"));
        assertThrows(IllegalArgumentException.class, () -> PrivateBackup.seal(new byte[8_000_001], key));
    }
}

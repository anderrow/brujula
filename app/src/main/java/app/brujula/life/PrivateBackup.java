package app.brujula.life;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

final class PrivateBackup {
    private static final String FORMAT = "brujula-secure-v1";

    private PrivateBackup() {}

    static SecretKey parseKey(String recovery) {
        String hex = recovery.replace("-", "");
        if (!hex.matches("[A-Fa-f0-9]{64}")) throw new IllegalArgumentException("Invalid backup key");
        byte[] raw = new byte[32];
        try {
            for (int i = 0; i < raw.length; i++) raw[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
            return new SecretKeySpec(raw, "AES");
        } finally { Arrays.fill(raw, (byte) 0); }
    }

    static String seal(byte[] data, SecretKey key) throws GeneralSecurityException {
        if (data.length > 8_000_000) throw new IllegalArgumentException("Backup too large");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key);
        cipher.updateAAD(FORMAT.getBytes(StandardCharsets.UTF_8));
        byte[] iv = cipher.getIV();
        if (iv.length != 12) throw new GeneralSecurityException("Unsupported nonce length");
        byte[] combined = Arrays.copyOf(iv, iv.length + cipher.getOutputSize(data.length));
        int length = cipher.doFinal(data, 0, data.length, combined, iv.length);
        if (length != data.length + 16) throw new GeneralSecurityException("Unsupported tag length");
        return "{\"format\":\"" + FORMAT + "\",\"payload\":\"" +
            Base64.getEncoder().encodeToString(combined) + "\"}";
    }
}

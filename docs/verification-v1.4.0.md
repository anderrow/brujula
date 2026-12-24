# Brújula 1.4.0 verification

- APK: `Brujula-1.4.0.apk`
- Full-screen notes support 20,000 characters, optional prompts and on-device dictation. Encrypted backups can be saved manually or in a folder chosen by the user.
- Update compatibility: versionCode 9; same application ID and signing certificate as previous releases
- Data migration: existing version-1 data is validated and migrated to version 2 without erasing scores, notes, or history; backups remain importable
- Application ID: `app.brujula.life`
- Size: 76,779 bytes
- SHA-256: `4c95710481cab8613f8428760d084ef96f1b7e4181ca22035d2a7ef667c38bfd`
- Android: minimum API 26 (8.0), target/compile API 36
- Release build: successful (`assembleRelease`, `bundleRelease`)
- Android release lint: passed in the current qualified verification invocation; inspect its retained report for advisories.
- Dedicated release signing: APK Signature Scheme v2 verified with `apksigner`
- Signing certificate SHA-256: `9ba64e260876d4c314f13c747486316bbf6078de623274b35a7151855ef94dbe`
- ZIP alignment: verified with `zipalign -c -v 4`
- Archive CRC: verified for all entries
- Packaged HTML, CSS, JavaScript: byte-for-byte matches delivered source
- Android requests POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED and RECORD_AUDIO. The microphone is optional. INTERNET and exact-alarm permissions are absent.
- Required checks: aab-signature, alignment, android-release, apk-signature, bundle-validation, calendar, calendar-compile, core, packaging-tests, privacy-generated, web-generated; every recorded command exited successfully for this source fingerprint
- Source fingerprint: `57098a06c441590c0516ca8366770a9b9a4ed6639fac8d36d8709cb0753c0553`
- Source base revision: `1512f49f6e0c6bb4693e9dd5f7c278c8245bb460`; the fingerprint identifies the exact working source
- Android release host tests: 38 passing tests, counted from current XML reports
- Browser UI and physical-device acceptance: not attested by this packaging receipt; consult separately dated execution evidence
- App Bundle: structure validated with bundletool 1.18.3; every payload entry verified against the existing release signing certificate
- App Bundle SHA-256: `d36491daa74024c72011ea6b99d27847b2d7e3e5494f9c32c0d2ff21fdda3968`
- No bundled native libraries; Java-only runtime satisfies the native-code aspect of 16 KB page-size compatibility

## Reminder behavior

Reminders start disabled. A local inexact AlarmManager alarm is registered only when enabled and notifications are permitted. Turning reminders off cancels both the alarm and any visible reflection notice. Months shorter than the selected day use their last day. The notification contains no reflection data. System date/timezone changes, reboot, and app updates re-register enabled schedules. Android may delay delivery for power management; a force-stopped app must be reopened.

## Test boundary

This receipt does not attest a physical-device or emulator installation/runtime test. Android scheduling and native-shell tests used Robolectric (including Android 16); any separately executed browser UI checks must be identified by their own current evidence; this package does not infer their success. Actual notification delivery timing, manufacturer battery restrictions, OS permission dialogs, native SQLite lifecycle, keyboard/insets, document pickers, and installation still require device acceptance.

The deliverables are a signed release APK and Android App Bundle. Google Play account setup, public support email, declarations, closed testing where required, pre-launch reports and review remain pending; nothing has been uploaded to Play Console. No test data, build toolchain, signing password, or private keystore is included in it.

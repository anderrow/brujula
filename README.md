# Brújula

Brújula is a private wheel of life for Android, iPhone and the web. It supports English and Spanish, works offline after setup, and has no accounts, ads or analytics. The native apps also offer local reminders.

**[Download Brújula](https://anderrow.github.io/brujula/)** · [Latest release](https://github.com/anderrow/brujula/releases/latest) · [Direct APK download](https://github.com/anderrow/brujula/releases/latest/download/Brujula.apk)

<img src="docs/app-preview-en.png" width="330" alt="Brújula with an empty wheel of life">

## Install or update

Download the latest APK from this repository's **Releases** section, copy it to the phone, open it in Files, and choose Install or Update. Allow installation from that source if Android asks. Requires Android 8.0 / API 26 or later and an up-to-date Android System WebView. The universal APK has no native CPU-specific dependencies. Release checksums are provided alongside the APK.

The APK uses the same application ID and release signing key as earlier versions. Updating in place preserves existing data. **Do not uninstall to update.**

## A clean starting point

New installations contain **no preset scores, notes, or historical evaluations**. All eight categories start as Not rated / Sin valorar. An unanswered category is different from an intentional zero. Your first saved check-in is created only after you explicitly rate all eight categories and save.

Updating in place keeps your data. **Settings → Clear data and start fresh** clears local reflections, disables the reminder and stops automatic backups. External files stay in the folder you chose.

## Reflection and history

Tap a chart label or an area row to rate it from 0 to 10 and add a note. Rated chart points can be dragged. Changes are saved automatically. Save a named check-in to create a historical snapshot; later edits cannot change its notes or scores. The history view includes category trends and overlays for comparison. Notes are also accessible in their own tab.

The displayed average uses only rated categories until all eight are complete. A blank wheel has no average and does not suggest a category needing improvement.

Open a note from **Notes** to start writing immediately, or select an area on the wheel to rate it first. Each full-screen editor saves changes as you type. Open the guide for three optional prompts. The questions stay outside the note. Each area accepts up to 20,000 UTF-16 code units, the same limit on all platforms.

**Dictate** uses only speech recognition that can run on the device. Brújula saves editable text and never records an audio file. When the recognizer or language is unavailable, the editor explains how to use keyboard dictation. The keyboard provider may use the network.

## Optional reminders

Tap the **bell labeled Reminders** in the app header, or use the prominent **Reflection reminder** entry near the top of Settings. The shortcut indicates whether a reminder is saved or notifications are blocked. Reminders are off by default. Enable the switch, choose one of these schedules, select a local time, and save:

- Every day.
- One selected day of the week, Monday through Sunday.
- One selected day of the month, 1 through 31. Months without that date use their last day; later months return to the chosen date.

Turn the switch off and save to cancel the schedule and dismiss an existing reminder notification. Android 13+ asks for notification permission when you first enable reminders. If notifications are blocked, the app explains this and provides a link to Android notification settings.

Reminders are generated entirely on the phone, without Internet access. The notification invites you to reflect and opens Brújula when tapped. It contains no scores or notes. A single inexact Android alarm is scheduled at a time and is re-registered after a reminder, reboot, app update, or system clock/timezone change. Android battery management may delay delivery. Reopen the app after a force-stop to resume scheduling. No exact-alarm permission is requested. See the [Android alarm guidance](https://developer.android.com/develop/background-work/services/alarms).

Reminder preferences are device-specific and are not included in reflection-data backups. Restoring a backup does not enable reminders or modify the current schedule. Exporting and importing backups does not require notification permission.

## Update alerts

- **Android** — Install the latest signed APK over the existing app. In **Settings → Update alerts**, turn on the switch and allow notifications. This is separate from reflection reminders and off by default. Android schedules a network check roughly once a day. Battery restrictions and connectivity can delay it. GitHub sees the IP address and standard request metadata. The request carries no notes, scores, backups, device identifier or installed version. The bundled editor blocks network loads.
- **Web** — The app offers **Refresh** or **Later** once a new offline version is ready. It waits until the editor is closed and changes have been saved. There is no push subscription.
- **iPhone** — TestFlight handles beta delivery separately. See the [signed build and notification steps](docs/app-store-preparation.md#deliver-the-iphone-update).

Android checks the latest stable release for a newer numeric `vX.Y.Z` tag and an uploaded `Brujula.apk`. Each new version triggers at most one notice. The action opens the official download page. Installation is always a user choice. Turning off alerts cancels the job and notification. Clearing local data also resets that choice. Restoring a reflection backup cannot enable it.

## Local storage and backup

Android stores reflections in private SQLite storage and reminder settings in private preferences. Device backups and automatic transfers are excluded. On iPhone, the app uses protected files. In the browser, it uses local storage for this origin.

**Settings → Set up automatic backups** generates a recovery key. Keep it separate from the backup files, for example in your password manager. Choose a writable folder in a compatible provider. Brújula writes the first backup immediately, saves further versions after changes while the app can run, and keeps three recent versions per installation. The time shown is the last verified file write. Check the provider for remote sync status. The app retries pending changes when reopened. Turning off automatic backups forgets the folder and local key and leaves existing files intact.

**Save encrypted backup** also works without automatic folder access. Standalone exports show a new key. While automatic backups are working, manual files use the same key. The app uses AES-256-GCM through Web Crypto, Android Keystore and Apple CryptoKit. The browser stores a non-extractable encryption key and directory handle in IndexedDB. iPhone uses a device-only Keychain item. There is no recovery service. Keep the key and at least one synced or separately stored file before changing devices.

**Restore backup** accepts encrypted files and older JSON files. Select the file, enter its key if requested, then confirm replacement. This restores the wheel, notes and up to 5,000 check-ins. Update Brújula before restoring encrypted files or notes over 4,000 characters. The decoded UTF-8 state limit remains 8,000,000 bytes. Encrypted files may be larger due to encoding. Oversized or unreadable local data can be exported as a separate, unencrypted emergency recovery file. Keep that file private. It may need manual repair.

## Build and verify on Windows

Use an ASCII-only checkout/build path such as `C:/dev/brujula`. Gradle test-worker classpaths can fail under Windows paths containing accented characters; disabling the Android path check does not repair that limitation. A separate build worktree can preserve your editing workspace.

```powershell
python tools/bootstrap.py
powershell -NoProfile -ExecutionPolicy Bypass -File tools/prepare.ps1
node --test tests/*.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File tools/build.ps1
python tools/package.py
```

`build.ps1` requires the existing release keystore and DPAPI-protected password. If they live in the original workspace, pass its toolchain directory with `-SigningDirectory`. The script refuses to create a replacement identity. It executes the required model, calendar, generator, packaging, Android release, signature and alignment checks and writes `output/verification-<version>.json`, bound to source and artifact hashes. Packaging rejects missing, failed, skipped-lint or stale receipts. Browser UI and device checks are separately recorded and never inferred from old logs. `-GradleCacheDirectory` can reuse an existing ASCII-path Gradle cache; the checkout itself must also use an ASCII path on Windows.

The workspace-local toolchain uses JDK 21, Gradle 8.11.1, Android Gradle Plugin 8.10.1, SDK 36, and Build Tools 35.0.0. Runtime code uses Android platform APIs only. JUnit 4.13.2 and Robolectric 4.16.1 are development-only test dependencies; they are not bundled in the APK. `build.ps1` runs release compilation, Android lint, Android host tests, signing verification, alignment verification, and generation/validation of a signed Android App Bundle. Application bytecode remains Java 17; JDK 21 also supports Android 16 host tests.

For a standard Android SDK installation on Linux, macOS, or Windows, set `JAVA_HOME` and `ANDROID_HOME`, install SDK 36 / Build Tools 35.0.0, and run `./gradlew testDebugUnitTest lintDebug assembleDebug` (`gradlew.bat` on Windows). The CI workflow performs these checks without release signing credentials. Its development APK uses a separate debug signature; use the APK from Releases to update an installed release build.

Calendar recurrence is also tested independently by compiling `ReminderSchedule.java` together with `tests/ReminderScheduleTest.java` and running the test main class. It covers daily/weekly/monthly dates, leap years, short months, year transitions, midnight, and daylight-saving changes.

Keep `.toolchain/brujula-release.jks` and `.toolchain/signing-password.dpapi` on the original Windows account for compatible future updates. The signing password is DPAPI-protected and is supplied to tools through temporary environment variables. Signing material is excluded from source archives.

## Validation boundaries

See the [latest Android verification report](https://github.com/anderrow/brujula/releases/latest/download/VERIFICATION.md) for the file hashes, checks and limitations of the published release. Robolectric tests exercise Android scheduling, permission checks, notification construction, cancellation, and receiver behavior on simulated Android API 33 and API 36 runtimes. Native-shell tests also cover Android 16 cutout/keyboard insets and offline WebView settings. Headless Playwright tests exercise first use, score entry, migration, resets, and reminder controls using a test bridge. Neither test environment proves delivery timing, manufacturer battery behavior, or permission-dialog behavior on a physical Android phone.

Headless UI checks use `tools/ui-check.ps1`. Install Playwright CLI or set `BRUJULA_PLAYWRIGHT_CLI` to its `playwright/cli.js`. Screenshots and logs are in `output/playwright/`.

- For Android UI checks, serve `app/src/main/assets/web` at `127.0.0.1:8765` and run the `open`, `reminders` and `close` stages in order.
- For the browser and the website, serve the repository root at `127.0.0.1:8877`. Run `open-web`, `writing`, `private-backups`, `languages`, `reliability` and `close`. These checks use temporary profiles, simulated speech events and a private browser filesystem. Verify microphone behavior and the chosen sync provider separately on a device.

## Download website

The public static download website lives in `docs/` and is served by GitHub Pages. It uses the latest stable GitHub release API to display the current version and download link. Its permanent fallback link works even if JavaScript or the API is unavailable.

The header offers English and Spanish. The first visit follows the browser language, and an explicit selection is remembered locally in that browser. Page content, release dates, metadata, and accessibility labels follow the selected language. Language switching also works when browser storage is unavailable, without persisting the choice.

When publishing a future release, attach the signed APK under its versioned name and also as **`Brujula.apk`**. Include `Brujula.apk.sha256` for that alias. The packaging script generates both aliases from the verified APK. Upload all assets to the draft before publishing. The permanent `/releases/latest/download/Brujula.apk` URL then follows the newest stable release without a website edit. The page also supports versioned-only APK names when release metadata is available. Publishing a release does not automatically install the update on a phone.

## Future Google Play submission

The Android App Bundle targets API 36 and uses the existing Brújula release certificate. The APK remains available for direct installation. See [Google Play preparation](docs/google-play-preparation.md) for store copy, declarations, signing compatibility, and the account, testing and review steps that remain. No Play Console upload or submission has been performed.

The [public privacy policy](https://anderrow.github.io/brujula/privacy.html) is also bundled offline in Settings in English and Spanish. Run `node tools/generate-privacy.cjs` after changing the canonical app policy to regenerate its public copy. Release packaging verifies that both copies match.

## Future App Store submission

The iPhone source is maintained separately from Android. See [App Store preparation](docs/app-store-preparation.md) for the internal TestFlight path, listing copy, and the account steps that remain. Earlier distribution observations are recorded with their build/date in that checklist. This source update does not establish a new TestFlight upload or App Store submission. The iPhone interface defaults to the phone language and supports a saved system/English/Spanish selection in Settings.

## Browser application boundaries

The web app stores reflections in localStorage for this browser and origin. It shares the website’s English or Spanish language preference. It has no scheduled reminders. One upgraded page holds exclusive editing access; another page offers recovery/reload instead of writing a stale snapshot. Browsers without Web Locks remain read-only. Close and reload older cached pages when updating: uncooperative old code cannot be prevented from writing, although detected changes freeze further writes in the new page.

Wait for the offline status to show that setup is complete, then verify an offline reopen. Browser storage clearing, quota limits and cache eviction can remove data or offline access. Export private backups before relying on long-term browser retention. A persistent failed-save notice means current draft edits remain only in memory; retry or export a recovery copy before closing.

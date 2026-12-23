package app.brujula.life;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;

/** A single user-initiated utterance. All calls and callbacks run on the main thread. */
final class LocalDictation implements RecognitionListener {
    static final int MICROPHONE = 22;
    final int id;
    private final MainActivity owner;
    private final String language;
    private SpeechRecognizer recognizer;
    private boolean closed;

    LocalDictation(MainActivity owner, int id, String language) {
        this.owner = owner;
        this.id = id;
        this.language = language;
    }

    void start() {
        if (closed) return;
        try {
            if (Build.VERSION.SDK_INT < 31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(owner)) {
                finish("unavailable", "");
                return;
            }
            if (owner.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                owner.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MICROPHONE);
                return;
            }
            recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(owner);
            recognizer.setRecognitionListener(this);
            Intent request = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
                .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
            recognizer.startListening(request);
        } catch (RuntimeException error) {
            finish("unavailable", "");
        }
    }

    void stop() {
        if (recognizer == null) { cancel(); return; }
        try { recognizer.stopListening(); }
        catch (RuntimeException error) { finish("unavailable", ""); }
    }

    void cancel() { finish("cancelled", ""); }
    void denied() { finish("denied", ""); }

    private void finish(String event, String text) {
        if (closed) return;
        closed = true;
        if (recognizer != null) {
            recognizer.destroy();
            recognizer = null;
        }
        owner.dictationResult(this, event, text);
    }

    @Override public void onReadyForSpeech(Bundle params) {
        if (!closed) owner.dictationResult(this, "listening", "");
    }
    @Override public void onResults(Bundle results) {
        ArrayList<String> words = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (words == null || words.isEmpty()) finish("empty", "");
        else finish("final", words.get(0));
    }
    @Override public void onError(int error) {
        if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) denied();
        else if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) finish("empty", "");
        else finish("unavailable", "");
    }
    @Override public void onBeginningOfSpeech() { }
    @Override public void onRmsChanged(float rms) { }
    @Override public void onBufferReceived(byte[] buffer) { }
    @Override public void onEndOfSpeech() { }
    @Override public void onPartialResults(Bundle results) { }
    @Override public void onEvent(int type, Bundle params) { }
}

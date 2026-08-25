"use client";

import { useEffect, useRef, useState } from "react";
import {
  ding,
  hasSpeechRecognition,
  recognizeAttempt,
  speak,
  stopSpeaking,
  type RecognitionSession,
} from "@/lib/speech";
import { LANGUAGES, type LangCode } from "@/lib/languages";
import { useClientValue } from "@/lib/useClientValue";
import { useActionKey, useReplayKey } from "@/lib/shortcuts";
import type { SyllableMark } from "@/lib/pronounce";
import KeyHint from "./KeyHint";
import PinyinText from "./PinyinText";
import SyllableReport from "./SyllableReport";
import { useGentleTones } from "./useGentleTones";

interface Props {
  /** The phrase the learner should say, in the target language. */
  target: string;
  /** Mandarin only — Spanish is its own pronunciation. */
  pinyin?: string;
  en: string;
  /** Which language is being practiced. Mandarin unless said otherwise. */
  lang?: LangCode;
  /**
   * Let this card own the page's keyboard shortcuts: Space/Enter for
   * "Say it!" and R for "Listen". The bindings are global, so only a
   * page's SOLE MicPractice may set this — the lesson pages render two
   * cards and must leave it off, or one keypress would drive both.
   */
  keyboard?: boolean;
}

// Plain-language explanations for every Web Speech recognition error code.
const recErrors = (langName: string): Record<string, string> => ({
  "not-allowed":
    "Microphone access is blocked. Click the 🔒/🎤 icon in the address bar, allow the microphone, and reload.",
  "service-not-allowed":
    "This browser blocked its speech service. Try Google Chrome — its speech recognizer is the most reliable.",
  "language-not-supported": `This browser's speech recognizer doesn't support ${langName}. Use Google Chrome for scored practice — or use Record & Compare below, which works everywhere.`,
  network:
    "The speech recognizer needs an internet connection (it runs in the cloud). Check your connection — or use Record & Compare below, which works offline.",
  "audio-capture":
    "No microphone was found. Check it's plugged in and enabled in Windows Settings → Privacy & security → Microphone.",
  "no-speech": "Didn't hear anything — try again and speak a bit louder.",
  aborted: "Listening was cancelled.",
});

/**
 * Type size for the target, by how long it is.
 *
 * A fixed text-3xl was right while every target was a word or a short
 * sentence. The clinical path hands this card things like "Puede sentir
 * como si estuviera orinando, pero no es así." — 77 characters, which
 * wrapped to three lines and pushed the microphone itself onto a second
 * page at 844x390, exactly when the learner is being asked to speak.
 *
 * Mandarin is unaffected: hanzi targets are a handful of characters and
 * stay at the original size.
 */
function targetSize(text: string): string {
  if (text.length > 44) return "text-xl short:text-base";
  if (text.length > 24) return "text-2xl short:text-lg";
  return "text-3xl short:text-xl";
}

/**
 * Microphone pronunciation practice, two ways:
 *  1. "Say it!" — the browser's speech recognizer for the target language
 *     scores your attempt (Chrome/Edge, needs internet).
 *  2. "Record & Compare" — record your voice and play it back next to the
 *     native audio (works in any browser, offline).
 */
export default function MicPractice({
  target,
  pinyin,
  en,
  lang = "zh",
  keyboard = false,
}: Props) {
  const language = LANGUAGES[lang];
  const isMandarin = lang === "zh";
  // speak() defaults to Mandarin; other languages carry their own tags.
  const speakOpts = isMandarin
    ? {}
    : {
        lang: language.speechLang,
        voicePrefer: language.preferredVoices,
        voiceAvoid: language.wrongVarietyVoices,
      };
  const REC_ERRORS = recErrors(language.name);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [report, setReport] = useState<SyllableMark[] | null>(null);
  const [toneHint, setToneHint] = useState(false);
  // Strict by default for adults — drill the tones — but relaxable.
  const gentle = useGentleTones("adult");
  // Server render (and hydration) assume supported, matching what this
  // component has always shown first; the client then reads the truth.
  const supported = useClientValue(hasSpeechRecognition, true);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<RecognitionSession | null>(null);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Record & Compare state
  const [recording, setRecording] = useState(false);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [recError, setRecError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      sessionRef.current?.abort();
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
      if (watchdogRef.current) clearTimeout(watchdogRef.current);
      recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Revoke old object URLs so recordings don't leak memory.
  useEffect(() => {
    return () => {
      if (clipUrl) URL.revokeObjectURL(clipUrl);
    };
  }, [clipUrl]);

  const start = () => {
    // Tear the previous attempt down silently — after abort() none of
    // its callbacks fire, so it can never touch this attempt's UI.
    // recognizeAttempt itself restarts a session that dies young against
    // Chrome's half-torn-down previous one (the failed-retry race).
    sessionRef.current?.abort();
    // Never listen while the speakers are playing the target phrase.
    stopSpeaking();
    setHeard(null);
    setScore(null);
    setReport(null);
    setToneHint(false);
    setError(null);
    setListening(true);
    // If the service hangs, force the session closed so the button
    // comes back instead of pulsing forever. stop(), not abort():
    // whatever it did hear still settles into a score.
    watchdogRef.current = setTimeout(() => sessionRef.current?.stop(), 12000);
    const session = recognizeAttempt(language.recognitionLang, target, {
      phase: (p) => {
        if (p === "mic") ding(); // the mic is truly open — speak now
      },
      settle: async (best) => {
        // Sound-level rescoring is a pinyin service — Mandarin only.
        if (isMandarin && best.candidates.length > 0) {
          // Rescore by sound (pinyin + tones): a homophone transcript of
          // a correct pronunciation must not read as failure. Also
          // fetches the per-syllable report.
          try {
            const res = await fetch(
              `/api/score?target=${encodeURIComponent(target)}&heard=${encodeURIComponent(best.candidates.join("|"))}`
            );
            if (res.ok) {
              const sound: {
                transcript: string;
                score: number;
                toneHint: boolean;
                syllables: SyllableMark[];
              } = await res.json();
              setReport(sound.syllables);
              setToneHint(sound.toneHint);
              setHeard(
                sound.score > best.score ? sound.transcript : best.transcript
              );
              setScore(Math.max(best.score, sound.score));
              return;
            }
          } catch {
            // Scoring API unreachable — the character score still stands.
          }
        }
        if (best.score >= 0) {
          setHeard(best.transcript);
          setScore(best.score);
        } else {
          setError((er) => er ?? REC_ERRORS["no-speech"]);
        }
      },
      error: (code) =>
        setError(
          code === "nomatch"
            ? REC_ERRORS["no-speech"]
            : (REC_ERRORS[code] ?? `Speech recognition error: ${code}`)
        ),
      ended: () => {
        if (watchdogRef.current) clearTimeout(watchdogRef.current);
        setListening(false);
      },
    });
    if (!session) {
      if (watchdogRef.current) clearTimeout(watchdogRef.current);
      setError("Could not start listening — try again in a moment.");
      setListening(false);
      return;
    }
    sessionRef.current = session;
  };

  // Space/Enter = Say it! / try again, R = Listen — where this is the
  // page's only mic. Replay is unbound while listening: the recognizer
  // would hear the speakers, not the learner.
  useActionKey(
    keyboard && supported && !listening ? start : undefined,
    "Say it into the microphone"
  );
  useReplayKey(
    keyboard && !listening
      ? () => speak(target, { rate: 0.85, ...speakOpts })
      : undefined,
    "Listen to the phrase"
  );

  const startRecording = async () => {
    setRecError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType });
        setClipUrl(URL.createObjectURL(blob));
        setRecording(false);
      };
      recorder.start();
      setRecording(true);
      // Auto-stop after 6 seconds so a missed click doesn't record forever.
      stopTimerRef.current = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 6000);
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setRecError(
        name === "NotAllowedError"
          ? "Microphone permission is blocked — allow it via the 🔒/🎤 icon in the address bar, then reload."
          : name === "NotFoundError"
            ? "No microphone found — check Windows sound settings."
            : "Could not start recording."
      );
    }
  };

  const stopRecording = () => {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  };

  const feedback =
    score === null
      ? null
      : score >= 90
        ? { emoji: "🎉", msg: "Perfect! The recognizer heard exactly the right phrase.", color: "text-green-600 dark:text-green-400" }
        : gentle && toneHint
          ? { emoji: "🎉", msg: "All the right sounds! (Gentle mode — tones not required. Listen again to copy the melody.)", color: "text-green-600 dark:text-green-400" }
          : score >= 60
            ? { emoji: "👍", msg: isMandarin ? "Close! Most of it came through — listen again and watch the tones." : "Close! Most of it came through — listen again and copy the rhythm.", color: "text-amber-600 dark:text-amber-400" }
            : { emoji: "🔁", msg: "Not quite — listen to the slow version and try again.", color: "text-red-600 dark:text-red-400" };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm short:p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div
        className={`mb-1 font-semibold ${targetSize(target)}`}
        lang={language.speechLang}
      >
        {target}
      </div>
      {pinyin && <PinyinText pinyin={pinyin} className="text-lg" />}
      <div className="mb-4 text-sm text-zinc-500 short:mb-2">{en}</div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => speak(target, { rate: 0.85, ...speakOpts })}
          aria-keyshortcuts={keyboard ? "R" : undefined}
          title={keyboard ? "Listen again (R)" : undefined}
          className="rounded-full bg-zinc-100 px-4 py-2 text-sm font-medium transition hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
        >
          🔊 Listen{keyboard && <KeyHint>R</KeyHint>}
        </button>
        <button
          type="button"
          onClick={() => speak(target, { rate: 0.5, ...speakOpts })}
          className="rounded-full bg-zinc-100 px-4 py-2 text-sm font-medium transition hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
        >
          🐢 Slow
        </button>
        {supported && (
          <button
            type="button"
            onClick={start}
            disabled={listening}
            aria-keyshortcuts={keyboard ? "Space" : undefined}
            title={keyboard ? "Say it (Space)" : undefined}
            className={`rounded-full px-5 py-2 text-sm font-semibold text-white transition active:scale-95 ${
              listening
                ? "animate-pulse bg-red-500"
                : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {listening ? (
              "🎤 Listening…"
            ) : (
              <>🎤 Say it!{keyboard && <KeyHint>Space</KeyHint>}</>
            )}
          </button>
        )}
      </div>

      {!supported && (
        <p className="mt-3 text-sm text-amber-600 dark:text-amber-400">
          Scored practice needs Google Chrome (this browser has no{" "}
          {language.name} speech recognizer) — but Record &amp; Compare below
          works here.
        </p>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {heard !== null && feedback && (
        <div className="mt-4 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800">
          <div className={`font-semibold ${feedback.color}`}>
            {feedback.emoji} {score}% match
          </div>
          <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            We heard:{" "}
            <span className="text-lg" lang={language.speechLang}>
              {heard || "(nothing)"}
            </span>
          </div>
          <div className="mt-1 text-sm text-zinc-500">{feedback.msg}</div>
          {report && (
            <div className="mt-3">
              <SyllableReport syllables={report} score={score ?? 0} />
            </div>
          )}
        </div>
      )}

      <div className="mt-4 border-t border-dashed border-zinc-200 pt-4 dark:border-zinc-700">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">
            🎙️ Record &amp; Compare:
          </span>
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="rounded-full bg-zinc-100 px-4 py-2 text-sm font-medium transition hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
            >
              ⏺ Record me
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="animate-pulse rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white"
            >
              ⏹ Stop
            </button>
          )}
          {clipUrl && !recording && (
            <>
              <audio src={clipUrl} controls className="h-9 max-w-52" />
              <button
                type="button"
                onClick={() => speak(target, { rate: 0.85, ...speakOpts })}
                className="rounded-full bg-zinc-100 px-4 py-2 text-sm font-medium transition hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
              >
                🔊 Native again
              </button>
            </>
          )}
        </div>
        {recError && <p className="mt-2 text-sm text-red-600">{recError}</p>}
        {clipUrl && !recording && (
          <p className="mt-2 text-xs text-zinc-400">
            {isMandarin
              ? "Play your voice, then the native audio — do the tones rise and fall the same way?"
              : "Play your voice, then the native audio — does your rhythm match, vowels short and pure?"}
          </p>
        )}
      </div>
    </div>
  );
}

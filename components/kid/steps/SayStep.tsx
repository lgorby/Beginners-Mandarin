"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PinyinText from "@/components/PinyinText";
import SentenceRow from "../SentenceRow";
import StepShell from "../StepShell";
import {
  ding,
  hasSpeechRecognition,
  micPermissionGranted,
  recognizeAttempt,
  stopSpeaking,
  type RecognitionSession,
} from "@/lib/speech";
import {
  languageOf,
  sentenceText,
  speakText,
  surfaceForms,
} from "@/lib/kidSpeech";
import { sayPieces, type SayPiece } from "@/lib/sayPieces";
import { scoreSpanish } from "@/lib/spanishSounds";
import { useClientValue } from "@/lib/useClientValue";
import { useActionKey } from "@/lib/shortcuts";
import type { Step } from "@/lib/steps";
import type { SyllableMark } from "@/lib/pronounce";
import MicDebugOverlay from "../../MicDebugOverlay";
import SyllableReport from "../../SyllableReport";
import VoiceLevel from "../VoiceLevel";
import { useGentleTones } from "../../useGentleTones";
import { usePinyinVisible } from "../usePinyinVisible";

export default function SayStep({
  step,
  onDone,
  onBack,
}: {
  step: Extract<Step, { kind: "SAY" }>;
  onDone: (r: { correct: boolean; spoken: boolean }) => void;
  onBack?: () => void;
}) {
  const language = languageOf(step.words);
  // Pinyin-and-tones rescoring only exists for Mandarin; other languages
  // are spelled the way they sound, so the transcript match IS the score.
  const isMandarin = language.code === "zh";
  const question = step.en.endsWith("?");
  const pinyinVisible = usePinyinVisible();

  // Anything longer than a beginner can hold is echoed a bit at a time
  // before the whole thing — hear 学, say 学; hear 生, say 生; then 学生.
  // Which targets earn a ladder, and where they break, is derived in
  // lib/sayPieces.ts from the words themselves, so a course can grow
  // without anyone maintaining a list of the hard ones here.
  // SayPiece, not a shape restated here: the last rung is the whole
  // target and must carry exactly what a ladder rung carries, agreed
  // forms included.
  const parts: SayPiece[] = useMemo(
    () => [
      ...sayPieces(step.words),
      {
        text: sentenceText(step.words, { question }),
        words: step.words,
        forms: surfaceForms(step.words),
        en: step.en,
      },
    ],
    [step.words, step.en, question],
  );
  const [part, setPart] = useState(0);
  const current = parts[part];
  const isLast = part === parts.length - 1;
  const target = current.text;

  // A lazy useState initialiser would run during the server render too and
  // hydrate to a different value; this reads the browser after hydration.
  const supported = useClientValue(hasSpeechRecognition, false);
  const [listening, setListening] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  // "offline" is NOT a kind of "unheard": recognition is a cloud
  // service, so a dropped connection ends the session with no sound and
  // no text — indistinguishable from silence unless the error code is
  // kept. Telling a child "I didn't hear you" when the internet went
  // away sends them to say it louder, which cannot possibly work.
  const [trouble, setTrouble] = useState<
    "none" | "unheard" | "blocked" | "offline"
  >("none");
  const [attempt, setAttempt] = useState(0);
  const [toneHint, setToneHint] = useState(false);
  const [report, setReport] = useState<SyllableMark[] | null>(null);
  // What the recognizer actually wrote down. Mandarin has the syllable
  // report to explain a miss; Spanish had nothing at all, so a wrong
  // word and a wrong sound looked identical — to the child and to
  // anyone trying to work out why a step would not pass.
  const [heard, setHeard] = useState("");
  // Attempts on this rung that actually produced a score — button taps
  // that heard nothing do not count towards the credit below.
  const [tries, setTries] = useState(0);
  // Whether the browser has already been given the microphone. null
  // while we are still asking. A profile that has never granted it —
  // a new browser, a new phone, an incognito window — cannot be opened
  // hands-free, and until this was on screen the step simply spoke the
  // word and then sat there: no mic, no prompt, nothing to read.
  const [micAllowed, setMicAllowed] = useState<boolean | null>(null);
  // Gentle by default for children: tones stabilise around six or seven
  // even for native speakers, so right sounds are a win and tones are
  // coached playfully. A grown-up can switch to strict in settings.
  const gentle = useGentleTones("kid");
  const [phase, setPhase] = useState<
    "starting" | "session" | "mic" | "sound" | "speech"
  >("starting");
  const sessionRef = useRef<RecognitionSession | null>(null);
  const speakTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Speaking any rung earns the step's star. A child who echoed every
  // bit has spoken, whatever the last attempt happened to score.
  const spoke = useRef(false);
  // Hands-free listening is armed once per rung; any manual tap — 🎤,
  // the gloss replay, or a word tile — disarms it so the mic never opens
  // against the child's actions. This matters more than it looks:
  // speak() calls speechSynthesis.cancel() on entry, which fires the
  // utterance-in-flight's onend — and the auto-speak's onDone is what
  // opens the microphone. Without disarming, tapping a word mid-read
  // would hand the child an open mic they never asked for.
  const autoArmed = useRef(true);
  const disarm = useCallback(() => {
    autoArmed.current = false;
  }, []);
  // speakWord, not speakSentence: a rung can be a bare character or a
  // syllable, which is no word ref and has no sentence to join. The
  // question wrap is already baked into the last rung's text.
  const replay = useCallback(() => {
    disarm();
    speakText(target, language);
  }, [disarm, target, language]);

  const listen = useCallback(() => {
    autoArmed.current = false;
    // Tear the previous attempt down SILENTLY: after abort() none of its
    // callbacks fire, so a superseded session can never flip this
    // attempt's listening state or clear its watchdog. (It used to —
    // that stale `ended` was one way a retry's mic died under the child.)
    sessionRef.current?.abort();
    // The word must never play into an open microphone: the recognizer
    // would hear the speakers, not the child.
    if (speakTimer.current) clearTimeout(speakTimer.current);
    stopSpeaking();
    setTrouble("none");
    setListening(true);
    setAttempt((a) => a + 1);
    setPhase("starting");
    setScore(null);
    setReport(null);
    setHeard("");
    // If the service hangs, reset the UI directly — a wedged recognizer
    // may not even honor stop() with an end event. stop(), not abort():
    // whatever it did hear still settles into a score.
    watchdog.current = setTimeout(() => {
      sessionRef.current?.stop();
      setListening(false);
      setTrouble((t) => (t === "none" ? "unheard" : t));
    }, 12000);
    const session = recognizeAttempt(language.recognitionLang, target, {
      phase: (p) => {
        setPhase(p);
        if (p === "mic") ding(); // the mic is truly open — speak now
      },
      settle: async (best) => {
        spoke.current = true;
        setTries((t) => t + 1);
        if (isMandarin && best.candidates.length > 0) {
          // Rescore by sound: the recognizer often writes a correct
          // pronunciation down as a homophone (吃 → 持), and characters
          // must never punish that. Also fetches the per-syllable report.
          try {
            const res = await fetch(
              `/api/score?target=${encodeURIComponent(target)}&heard=${encodeURIComponent(best.candidates.join("|"))}`,
            );
            if (res.ok) {
              const sound: {
                score: number;
                toneHint: boolean;
                syllables: SyllableMark[];
              } = await res.json();
              setReport(sound.syllables);
              setScore(Math.max(best.score, sound.score));
              setToneHint(sound.toneHint && sound.score >= best.score);
              setTrouble("none");
              return;
            }
          } catch {
            // Scoring API unreachable — the character score still stands.
          }
        }
        if (!isMandarin && best.candidates.length > 0) {
          // Same reason Mandarin rescores: the recognizer's choice among
          // homophones must never cost a correct pronunciation its
          // score. "té" comes back as "te", "the" or a bare "T", and
          // only one of those matched letter for letter.
          const sound = scoreSpanish(target, best.candidates);
          setScore(Math.max(best.score, sound.score));
          setHeard(sound.transcript || best.transcript);
          setToneHint(false);
          setTrouble("none");
          return;
        }
        if (best.score >= 0) {
          setScore(best.score);
          setHeard(best.transcript);
          setToneHint(false);
          setTrouble("none");
        } else if (best.heardSound) {
          // Sound arrived but nothing was recognized — that's a "try
          // again", not a false "I didn't hear you".
          setScore(0);
          setToneHint(false);
          setTrouble("none");
        } else {
          // No sound at all — say so rather than showing nothing.
          spoke.current = false;
          setTrouble((t) => (t === "none" ? "unheard" : t));
        }
      },
      error: (code) =>
        setTrouble(
          ["not-allowed", "service-not-allowed", "audio-capture"].includes(code)
            ? "blocked"
            : code === "network"
              ? "offline"
              : "unheard",
        ),
      ended: () => {
        if (watchdog.current) clearTimeout(watchdog.current);
        setListening(false);
      },
    });
    if (!session) {
      if (watchdog.current) clearTimeout(watchdog.current);
      setTrouble("unheard");
      setListening(false);
      return;
    }
    sessionRef.current = session;
  }, [target, language.recognitionLang, isMandarin]);

  // Re-asked after every attempt: the first tap on 🎤 is what raises
  // the browser's prompt, so the answer changes the moment it is
  // granted and the hint below has to go away with it.
  useEffect(() => {
    let live = true;
    void micPermissionGranted().then((ok) => live && setMicAllowed(ok));
    return () => {
      live = false;
    };
  }, [attempt]);

  // Space/Enter = say it (again): the same action as tapping 🎤, so a
  // "try again" never needs the mouse. Unbound while already listening
  // or when this browser cannot score speech at all. (R hears it again —
  // wired through StepShell's onReplay below, which disarms the
  // hands-free mic exactly as tapping the gloss does.)
  useActionKey(
    supported && !listening ? listen : undefined,
    "Say it into the microphone",
  );

  // Speak the target, then open the mic hands-free: hear it, echo it —
  // no button on the first go. Waits for the TTS to actually finish,
  // opens only when the mic is already allowed (the first-ever grant
  // needs a deliberate tap), and fires at most once per rung. Re-runs on
  // every rung of the ladder — each bit is heard before it is asked for,
  // and the previous rung's score clears with it.
  useEffect(() => {
    setScore(null);
    setReport(null);
    setHeard("");
    setTries(0);
    setToneHint(false);
    setTrouble("none");
    setAttempt(0);
    setPhase("starting");
    setListening(false);
    autoArmed.current = true;
    speakTimer.current = setTimeout(() => {
      speakText(target, language, {
        onDone: async () => {
          if (!autoArmed.current || !hasSpeechRecognition()) return;
          if (!(await micPermissionGranted())) return;
          if (!autoArmed.current) return; // disarmed while we awaited
          // Measured on this machine: speechSynthesis 'end' fires, then
          // the browser itself takes ~650ms to actually open the mic —
          // so the child gets a window where nobody is listening. At
          // 350ms that window was 1010ms, long enough to say a whole
          // word into. This is the only part of it we own; the rest is
          // the 🔔, which is why the "I didn't hear you" line names it.
          speakTimer.current = setTimeout(() => {
            if (autoArmed.current) listen();
          }, 150);
        },
      });
    }, 900);
    const armed = autoArmed;
    const session = sessionRef;
    const timers = [speakTimer, watchdog];
    return () => {
      armed.current = false;
      timers.forEach((t) => t.current && clearTimeout(t.current));
      session.current?.abort();
    };
  }, [target, language, listen]);

  // What counts as a win. Gentle is the kid default, and at this stage
  // being understood IS the win — an exact match is a grown-up's
  // standard, and a child who lands most of the sounds has done the
  // thing that was asked. Strict keeps the old bar for a parent who
  // wants it.
  const good = gentle ? 60 : 85;
  const close = gentle ? 25 : 50;
  /**
   * After this many real attempts, the trying IS the win.
   *
   * Browser speech recognition is a cloud guess, and on a single short
   * word with no sentence around it to disambiguate, it is a bad one —
   * "té" said perfectly has come back as the digit "6". Letting that
   * be the last word on whether a five-year-old spoke is how a child
   * decides they cannot speak Spanish. The step still shows the score
   * and what was heard, so a grown-up can see it was the microphone.
   */
  const TRIES_BEFORE_CREDIT = 3;
  const credited =
    score !== null && score < 90 && !toneHint && tries >= TRIES_BEFORE_CREDIT;
  // Never "wrong", only "again": the mic is right there either way, and
  // a five-year-old who reads "Try again!" twice stops speaking.
  const praise =
    score === null
      ? ""
      : score >= 90
        ? "🎉 Perfect!"
        : credited
          ? "🎉 Good trying! This one is tricky for the microphone."
          : toneHint
            ? gentle
              ? // All the sounds were right — for a young child that IS
                // the win; the tone nudge rides along as a game.
                "🎉 You said it! Now try making it sing 🎵"
              : "😊 Right sounds — now make them sing! Listen 🔊 and copy the tune."
            : score >= good
              ? gentle
                ? "🎉 You said it!"
                : "😊 Nearly — listen 🔊 and copy it once more"
              : score >= close
                ? "😊 So close — have another go 🎤"
                : "🙂 Have another go 🎤";

  const hearLabel = current.en || (isLast ? step.en : "");

  return (
    <StepShell
      kind="SAY"
      tight
      continueLabel={
        !isLast ? "Next bit" : score !== null || !supported ? "Next" : "Skip"
      }
      onBack={part > 0 ? () => setPart((p) => p - 1) : onBack}
      onReplay={replay}
      onContinue={() =>
        isLast
          ? onDone({ correct: true, spoken: spoke.current })
          : setPart((p) => p + 1)
      }
    >
      <MicDebugOverlay />
      {/* A ladder the child can see the end of: "1 of 2" is the promise
          that this is not the whole sentence they just heard. Shown only
          when there IS a ladder — most targets are a single rung. */}
      {parts.length > 1 && (
        <p className="text-sm font-semibold text-zinc-500 sm:text-base short:text-xs">
          {isLast
            ? "Now the whole thing"
            : `Just this bit — ${part + 1} of ${parts.length - 1}`}
        </p>
      )}

      {/* Tapping a tile already speaks that word (PicTile speaks on
          click), so a separate 🔊 button was a second way to do what the
          picture does. Whole-sentence replay is NOT redundant, though —
          a tile says one word, and only the joined text carries the
          language's question intonation (Spanish ¿…?) — so it moved onto
          the English gloss, which is on screen for every SAY step. */}
      {current.words ? (
        <SentenceRow
          words={current.words}
          forms={current.forms}
          size={current.words.length > 2 ? "sm" : "lgTight"}
          onWordTap={disarm}
        />
      ) : (
        // A rung inside a word: a bare character or syllable is not a
        // word the course teaches, so it has no picture and no gloss —
        // only its shape, its sound, and (for Mandarin) its tone.
        <button
          type="button"
          onClick={replay}
          aria-label={`Hear ${current.text} again`}
          className="flex flex-col items-center gap-1 rounded-3xl px-6 py-2 transition active:scale-95"
        >
          <span
            lang={language.speechLang}
            className="text-[clamp(2.5rem,14dvh,7rem)] leading-none font-bold short:text-[clamp(2rem,11dvh,3.5rem)]"
          >
            {current.text}
          </span>
          {current.pinyin && pinyinVisible && (
            <PinyinText
              pinyin={current.pinyin}
              className="text-lg font-medium sm:text-2xl"
            />
          )}
        </button>
      )}

      <button
        type="button"
        onClick={replay}
        aria-label={hearLabel ? `Hear it again: ${hearLabel}` : "Hear it again"}
        aria-keyshortcuts="R"
        title="Hear it again (R)"
        className="rounded-full px-4 py-1 text-base text-zinc-500 transition active:scale-95 hover:bg-zinc-100 sm:text-lg short:py-0 short:text-xs dark:hover:bg-zinc-800"
      >
        {hearLabel || "Hear it again"} <span aria-hidden>🔊</span>
      </button>

      {supported ? (
        <button
          type="button"
          onClick={listen}
          disabled={listening}
          aria-keyshortcuts="Space"
          title="Say it into the microphone (Space)"
          className={`rounded-full px-6 py-2.5 text-2xl transition sm:px-10 sm:py-3 sm:text-3xl short:px-5 short:py-1.5 short:text-2xl ${
            listening
              ? "animate-pulse bg-red-600"
              : "bg-red-100 dark:bg-red-900"
          }`}
          aria-label="Say it into the microphone"
        >
          {/* While listening the glyph becomes the live meter: feedback
              that adds NO height. A block below the button overflowed a
              short viewport and Paged sent it to page 2 — the bars were
              invisible exactly while the child was speaking. The fixed
              h-8 box keeps the button the same size in both states, so
              the swap never reflows the pagination mid-listen. */}
          <span className="flex h-8 items-center justify-center short:h-5">
            {listening ? <VoiceLevel barClassName="bg-white" /> : "🎤"}
          </span>
        </button>
      ) : (
        // Recognition is Chrome/Edge-only and needs internet. The child
        // must never hit a wall because of their browser.
        <p className="max-w-xs text-center text-base text-zinc-500 sm:text-lg">
          Say it out loud, then tap Next.
        </p>
      )}

      {/* ONE status slot, never two. Listening, trouble, the result and
          the microphone hint are four things to say about the same
          moment, and the step used to be able to show the last verdict
          UNDER a live "Attempt 3 · say it now!" — two lines where the
          height budget allows one, which is what pushed the step onto a
          second page. Whatever is true now replaces what was true. */}
      {listening ? (
        // One steady line — no phase-driven text: a line that flips
        // mid-word reads as "it stopped hearing me". (Phases now arrive
        // at most once per attempt — lib/speech.ts dedupes them across
        // silent re-arms, which is also what keeps the ding single.)
        // The equalizer on the mic button is the honest signal instead:
        // its own mic stream, dancing exactly while the voice lands.
        <p className="text-sm text-zinc-500 sm:text-lg short:text-sm">
          Attempt {attempt} ·{" "}
          {phase === "starting" ? "getting ready…" : "🎙️ say it now!"}
        </p>
      ) : trouble !== "none" ? (
        <p className="max-w-xs text-center text-sm text-zinc-500 sm:text-lg short:text-sm">
          {trouble === "blocked"
            ? "🔇 Ask a grown-up to switch on the microphone (the 🔒 by the address bar)"
            : trouble === "offline"
              ? "🌐 No internet — the microphone needs it. Tap 🎤 to try again."
              : // The ding is the "speak now" cue, and answering before it
                // is the commonest way to be heard by nobody: the words
                // land while the microphone is still opening.
                "🙉 I didn't hear you — wait for the 🔔, then say it. Tap 🎤 to go again."}
        </p>
      ) : score !== null ? (
        <div className="flex flex-col items-center gap-2 sm:gap-3 short:gap-0.5">
          <p className="text-lg font-bold sm:text-2xl short:text-sm">
            {praise}
          </p>
          {report && <SyllableReport syllables={report} score={score} />}
          {!report && heard && score < 90 && (
            // Only on a miss, and only where there is no syllable
            // report: "I heard X" is the one thing that turns "it keeps
            // saying try again" into something a child can act on.
            <p className="text-sm text-zinc-400 short:text-xs">
              I heard “<span lang={language.speechLang}>{heard}</span>” ·{" "}
              {score}% match
            </p>
          )}
        </div>
      ) : supported && micAllowed === false ? (
        <p className="max-w-xs text-center text-sm text-zinc-500 sm:text-lg short:text-sm">
          👆 Tap 🎤 to switch on the microphone
        </p>
      ) : null}
    </StepShell>
  );
}

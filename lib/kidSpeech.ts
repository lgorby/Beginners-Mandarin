"use client";

// The kid path's only way to speak course content. Binds a word ref to
// its language's voice via the curriculum, so no step component ever
// joins words or picks a language itself.

import { getWord, languageOf, sentenceText, surfaceForms } from "./curriculum";
import type { Language } from "./languages";
import { speak } from "./speech";

/** How speak() should voice one of this language's utterances. */
function voiceOpts(language: Language) {
  return {
    lang: language.speechLang,
    voicePrefer: language.preferredVoices,
    voiceAvoid: language.wrongVarietyVoices,
  };
}

export function speakWord(
  text: string,
  opts?: { onDone?: () => void }
): void {
  speakText(text, languageOf([text]), opts);
}

/**
 * Speak text in a language given outright, for the one thing the
 * curriculum cannot look up: a piece of a word. A bare character or a
 * syllable is not a word ref — sayPieces() breaks hard targets into
 * them, and getWord() would throw on every one. Anything that HAS a ref
 * should use speakWord and let the ref name its language.
 */
export function speakText(
  text: string,
  language: Language,
  opts?: { onDone?: () => void }
): void {
  speak(text, { ...opts, ...voiceOpts(language) });
}

/**
 * Speak a sentence of word refs. `question` (derived from the English
 * gloss ending in "?") lets a language that asks by intonation wrap the
 * text so the TTS actually rises — Spanish ¿…?, nothing for Mandarin.
 *
 * `forms` says how the words are written HERE, for a caller holding a
 * slice of a longer sentence — see sentenceText. A caller that drew
 * tiles from resolved forms must pass those same forms, or the child
 * hears an ending the tile in front of them does not have.
 */
export function speakSentence(
  words: string[],
  opts?: { question?: boolean; forms?: string[]; onDone?: () => void }
): void {
  speak(sentenceText(words, { question: opts?.question, forms: opts?.forms }), {
    ...voiceOpts(languageOf(words)),
    onDone: opts?.onDone,
  });
}

export { getWord, languageOf, sentenceText, surfaceForms };

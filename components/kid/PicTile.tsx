"use client";

import { useState } from "react";
import Image from "next/image";
import PinyinText from "@/components/PinyinText";
import { getWord, languageOf } from "@/lib/curriculum";
import { speakText } from "@/lib/kidSpeech";
import { usePinyinVisible } from "./usePinyinVisible";

/**
 * The atom the whole kid path is built from: picture, the word in its
 * own script, optional pinyin (Mandarin only), and the word's sound.
 * This is the ONLY component that renders those together — every step
 * composes it rather than reimplementing it.
 */

/**
 * Tile dimensions — the ONE place they are defined, so every step and
 * the blank slot in SentenceRow scale together.
 *
 * Sized against the viewport HEIGHT, not width: a step has to fit
 * between the instruction pill and the Continue button, and it is height
 * that runs out first (a 1366x768 laptop in landscape leaves ~600px; a
 * phone in landscape leaves ~390px). clamp() keeps the rem floor for
 * fat-finger targets and the rem ceiling so tiles never balloon on a
 * 1080p desktop. `container-type: size` on the box lets the emoji
 * fallback scale with it (see below).
 */
export const SIZES = {
  sm: {
    box: "h-[clamp(2.75rem,9dvh,5rem)] w-[clamp(2.75rem,9dvh,5rem)]",
    pic: 48,
    text: "text-[clamp(0.8125rem,2.2dvh,1.25rem)]",
  },
  md: {
    box: "h-[clamp(3.5rem,13dvh,7rem)] w-[clamp(3.5rem,13dvh,7rem)]",
    pic: 64,
    text: "text-[clamp(0.9375rem,3dvh,1.5rem)]",
  },
  lg: {
    box: "h-[clamp(4.5rem,24dvh,14rem)] w-[clamp(4.5rem,24dvh,14rem)]",
    pic: 144,
    text: "text-[clamp(1.5rem,6dvh,3.75rem)]",
  },
  /**
   * lg, sized from what is LEFT OVER rather than from the viewport —
   * for the one step whose chrome cannot give way. SAY stacks a gloss,
   * a microphone and a result line under its tile, and a share-of-dvh
   * tile does not know they are there: at 768px it took 281px of a
   * 486px box and Paged sent the microphone to page two, out of sight
   * exactly when the child was being asked to speak.
   *
   * The subtracted 38rem is everything else on a SAY step — the
   * lesson header, the instruction pill, the Continue rail, and the
   * step's own gloss/mic/status rows. What remains is the tile's, and
   * because it is a calc rather than a breakpoint there is no window
   * height where it suddenly stops fitting. The floor is deliberately
   * tiny — on SAY the tile is not the control (the microphone is; the
   * tile only replays the word), so at 320px it may shrink to a
   * thumbnail rather than push anything onto a second page. The
   * ceiling stops it ballooning on a desktop.
   *
   * MEET and BUILD carry none of that chrome, so they keep plain `lg`.
   */
  lgTight: {
    box:
      "h-[clamp(1.25rem,calc(100dvh-38rem),10rem)] " +
      "w-[clamp(1.25rem,calc(100dvh-38rem),10rem)] " +
      // Below 620px every rail around it has already shrunk, so there
      // is more left over than the full-size subtrahend assumes — at
      // 390px it collapsed the picture to its floor with 54px of the
      // box still unused. Same calc, re-measured for that band.
      "short:h-[clamp(1.25rem,calc(100dvh-21rem),6rem)] " +
      "short:w-[clamp(1.25rem,calc(100dvh-21rem),6rem)]",
    pic: 144,
    text: "text-[clamp(0.75rem,4dvh,2.25rem)]",
  },
} as const;

export type TileSize = keyof typeof SIZES;

export default function PicTile({
  wordKey,
  form,
  size = "md",
  onClick,
  selected = false,
  disabled = false,
  showText = true,
  speakOnClick = true,
}: {
  /** The word's text — its key in WORDS. */
  wordKey: string;
  /**
   * How this word is written HERE, when Spanish agreement has changed
   * its shape (un → una). The caller supplies it because only the
   * caller knows the sentence; a tile standing on its own shows the
   * citation form. Whatever this says is also what the tile speaks —
   * a tile that reads "una" and says "un" is worse than no tile.
   */
  form?: string;
  size?: TileSize;
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
  showText?: boolean;
  speakOnClick?: boolean;
}) {
  const word = getWord(wordKey);
  const language = languageOf([wordKey]);
  const shown = form ?? word.text;
  const pinyinVisible = usePinyinVisible();
  const [broken, setBroken] = useState(false);
  const s = SIZES[size];

  // A long Spanish word ("estudiante") cannot take hanzi-sized type.
  const textSize =
    shown.length > 4 && (size === "lg" || size === "lgTight")
      ? "text-[clamp(1.125rem,4dvh,2.25rem)] short:text-[clamp(0.875rem,2.6dvh,1.25rem)]"
      : s.text;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={word.en}
      onClick={() => {
        if (speakOnClick) speakText(shown, language);
        onClick?.();
      }}
      className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-3xl border-4 bg-white p-1.5 transition active:scale-95 disabled:opacity-40 sm:gap-1 sm:p-2 short:border-2 short:p-1 dark:bg-zinc-900 ${
        selected
          ? "border-red-500 shadow-lg"
          : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700"
      }`}
    >
      {/* container-type:size makes the box a query container, so the
          emoji fallback can be sized in cqh and shrink with the tile —
          a fixed px font-size would overflow a clamped-down box. */}
      <span
        className={`flex ${s.box} items-center justify-center [container-type:size]`}
      >
        {broken ? (
          <span className="text-[70cqh] leading-none">{word.emoji}</span>
        ) : (
          <Image
            src={`/pics/${word.id}.svg`}
            alt=""
            width={s.pic}
            height={s.pic}
            onError={() => setBroken(true)}
            unoptimized
            className="h-full w-full object-contain"
          />
        )}
      </span>
      {showText && (
        <>
          <span
            className={`${textSize} font-semibold`}
            lang={language.speechLang}
          >
            {shown}
          </span>
          {word.pinyin && pinyinVisible && (
            <PinyinText pinyin={word.pinyin} className="text-sm font-medium" />
          )}
        </>
      )}
    </button>
  );
}

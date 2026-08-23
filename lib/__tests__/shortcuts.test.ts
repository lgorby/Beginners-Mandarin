import { describe, expect, it } from "vitest";
import {
  SHORTCUT_KEYS,
  getShortcutsServerSnapshot,
  getShortcutsSnapshot,
  shortcutFor,
  type KeyPress,
  type Shortcut,
} from "@/lib/shortcuts";

// The key map is the whole point of lib/shortcuts.ts: one meaning per
// key, everywhere in the app. These tests are what stop a future page
// from quietly teaching a key a second meaning.

const press = (key: string, extra: Partial<KeyPress> = {}): KeyPress => ({
  key,
  ...extra,
});

describe("shortcutFor", () => {
  it("maps the arrows to previous and next", () => {
    expect(shortcutFor(press("ArrowLeft"))).toBe("prev");
    expect(shortcutFor(press("ArrowRight"))).toBe("next");
  });

  it("maps Space and Enter to the screen's action", () => {
    expect(shortcutFor(press(" "))).toBe("action");
    expect(shortcutFor(press("Enter"))).toBe("action");
  });

  it("maps R to replaying the audio, in either case", () => {
    expect(shortcutFor(press("r"))).toBe("replay");
    // Caps lock, not Shift+R — a held Shift is never ours (below).
    expect(shortcutFor(press("R"))).toBe("replay");
  });

  it("maps ? to the shortcut legend", () => {
    expect(shortcutFor(press("?"))).toBe("help");
  });

  // "?" is Shift+/ on a US layout, so the press ALWAYS arrives with
  // Shift held. Excluding it the way every other key excludes Shift
  // would make the legend unreachable on most keyboards.
  it("accepts ? even though Shift is held to type it", () => {
    expect(shortcutFor(press("?", { shiftKey: true }))).toBe("help");
  });

  it("claims no other key", () => {
    for (const key of ["a", "Escape", "Tab", "ArrowUp", "1", "/"]) {
      expect(shortcutFor(press(key)), key).toBeNull();
    }
  });

  // The dictionary search box keeps its own cursor keys, and typing an
  // "r" into it must never replay audio.
  it("leaves every key alone while typing in a field", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      for (const key of ["ArrowLeft", "ArrowRight", " ", "Enter", "r", "?"]) {
        expect(shortcutFor(press(key, { targetTag: tag })), `${tag} ${key}`)
          .toBeNull();
      }
    }
    expect(shortcutFor(press("r", { targetEditable: true }))).toBeNull();
  });

  // Alt+Left is the browser's Back; Ctrl+R is reload. Stealing either
  // would be a worse bug than having no shortcut at all.
  it("never claims a press with a held modifier", () => {
    expect(shortcutFor(press("ArrowLeft", { altKey: true }))).toBeNull();
    expect(shortcutFor(press("r", { ctrlKey: true }))).toBeNull();
    expect(shortcutFor(press("r", { metaKey: true }))).toBeNull();
    expect(shortcutFor(press("R", { shiftKey: true }))).toBeNull();
  });

  it("ignores a press something else already handled", () => {
    expect(shortcutFor(press("ArrowRight", { defaultPrevented: true }))).toBeNull();
  });

  // A focused button already activates on Enter/Space natively. Claiming
  // those presses too is how one keystroke fires an action twice.
  it("leaves Enter and Space to a focused button or link", () => {
    for (const tag of ["BUTTON", "A"]) {
      expect(shortcutFor(press("Enter", { targetTag: tag })), tag).toBeNull();
      expect(shortcutFor(press(" ", { targetTag: tag })), tag).toBeNull();
    }
  });

  // ...but R does nothing natively on a focused button, so it must still
  // work there — otherwise tabbing to Next would silently kill replay.
  it("still replays on R while a button holds focus", () => {
    expect(shortcutFor(press("r", { targetTag: "BUTTON" }))).toBe("replay");
  });

  it("still pages on the arrows while a button holds focus", () => {
    expect(shortcutFor(press("ArrowRight", { targetTag: "BUTTON" }))).toBe(
      "next"
    );
  });
});

describe("the legend's data", () => {
  const ALL: Shortcut[] = ["prev", "next", "action", "replay", "help"];

  it("names a key for every shortcut the map can return", () => {
    for (const s of ALL) {
      expect(SHORTCUT_KEYS[s], s).toBeTruthy();
    }
    expect(Object.keys(SHORTCUT_KEYS).sort()).toEqual([...ALL].sort());
  });

  it("writes each key the way the map reads it", () => {
    // The legend must not teach a key the app does not answer to.
    expect(shortcutFor({ key: "?" })).toBe("help");
    expect(shortcutFor({ key: "r" })).toBe("replay");
    expect(shortcutFor({ key: " " })).toBe("action");
    expect(SHORTCUT_KEYS.help).toBe("?");
    expect(SHORTCUT_KEYS.replay).toBe("R");
    expect(SHORTCUT_KEYS.action).toBe("Space");
  });

  // A server render knows nothing about a keyboard, and the snapshot it
  // returns must be reference-stable or useSyncExternalStore loops.
  it("gives the server an empty, stable snapshot", () => {
    expect(getShortcutsServerSnapshot()).toEqual([]);
    expect(getShortcutsServerSnapshot()).toBe(getShortcutsServerSnapshot());
  });

  it("lists nothing until something binds", () => {
    // No component has mounted in this process, so nothing is bound.
    expect(getShortcutsSnapshot()).toEqual([]);
    expect(getShortcutsSnapshot()).toBe(getShortcutsSnapshot());
  });
});

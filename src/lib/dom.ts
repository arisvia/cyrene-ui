/** Returns true while an IME composition session is active (e.g. CJK Pinyin/Kana). */
export function isComposingEvent(e: KeyboardEvent): boolean {
  return Boolean(e.isComposing || e.keyCode === 229)
}

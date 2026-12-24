/** Splits a document's text around the part an answer came from, so it can be marked.
 *  Line breaks may differ between the two, because passages are tidied before they are
 *  stored. Null when the part is not there (the document changed since). */
export function markedIn(text: string, passage: string): [before: string, marked: string, after: string] | null {
  const words = passage.split(/\s+/).filter(Boolean)
  if (words.length === 0) return null
  const pattern = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')
  const match = new RegExp(pattern).exec(text)
  if (!match) return null
  return [text.slice(0, match.index), match[0], text.slice(match.index + match[0].length)]
}

const SENTENCE = /[^.!?\n]+[.!?]*\s*/g

/** The sentence of a passage that shares the most words with the question and its answer. */
export function bestSentence(passage: string, answer: string): string {
  const wanted = new Set(wordsOf(answer))
  let best = passage
  let most = 0
  for (const [sentence] of passage.matchAll(SENTENCE)) {
    const shared = new Set(wordsOf(sentence).filter((word) => wanted.has(word))).size
    if (shared > most) [best, most] = [sentence.trim(), shared]
  }
  return best
}

function wordsOf(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => word.length > 2 || /\d/.test(word))
}

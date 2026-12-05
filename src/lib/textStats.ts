/** Word, character, and reading-time helpers for the status bar and Info panel. */
interface WordSegment {
  isWordLike?: boolean;
}

interface WordSegmenter {
  segment(input: string): Iterable<WordSegment>;
}

type SegmenterConstructor = new (
  locale: string | undefined,
  options: { granularity: "word" },
) => WordSegmenter;

export function countWords(text: string): number {
  if (!text.trim()) return 0;

  const Segmenter = (Intl as unknown as { Segmenter?: SegmenterConstructor }).Segmenter;
  if (Segmenter) {
    const segmenter = new Segmenter(undefined, { granularity: "word" });
    let count = 0;
    for (const segment of segmenter.segment(text)) {
      if (segment.isWordLike) count += 1;
    }
    return count;
  }

  return text.match(/\S+/g)?.length ?? 0;
}

/** Counts Unicode code points, not UTF-16 code units. */
export function countCharacters(text: string): number {
  return Array.from(text).length;
}

export function readingMinutes(words: number): number {
  if (words <= 0) return 0;
  return Math.max(1, Math.ceil(words / 200));
}

import { describe, expect, it } from 'vitest';
import { loadContent, type Content } from '@slow-matter/content';
import { letterClassProblems, revealProblems } from './reveal';

const content = loadContent();

/** The bundled content with extra text keys and reveal declarations. */
function withText(locale: Record<string, string>, keys: Record<string, string[]> = {}): Content {
  const reveal = content.correspondence.story.reveal;
  return {
    ...content,
    locale: { ...content.locale, ...locale },
    correspondence: {
      ...content.correspondence,
      story: {
        ...content.correspondence.story,
        reveal: { ...reveal, keys: { ...reveal.keys, ...keys } },
      },
    },
  };
}

describe('reveal rules', () => {
  it('pass for the bundled content', () => {
    expect(revealProblems(content)).toEqual([]);
    expect(letterClassProblems(content)).toEqual([]);
  });

  it('fail on a locked word without its unlock', () => {
    const word = content.correspondence.story.reveal.words[0];
    if (!word) throw new Error('no locked words');
    const text = `x ${word.pattern.replace(/\\b|\(\?:[^)]*\)|\\/g, '')} y`;
    const c = withText({ 'test.early': text });
    expect(revealProblems(c).some((p) => p.includes('test.early'))).toBe(true);
    // Behind its unlock, or declared plain, it passes.
    expect(
      revealProblems(withText({ 'test.early': text }, { 'test.early': [word.unlock] })),
    ).toEqual([]);
  });

  it('follow what an unlock implies', () => {
    const reveal = content.correspondence.story.reveal;
    const [unlock, implied] = Object.entries(reveal.implies)[0] ?? [];
    const word = reveal.words.find((w) => implied?.includes(w.unlock));
    if (!unlock || !word) return;
    const text = `x ${word.pattern.replace(/\\b|\(\?:[^)]*\)|\\/g, '')} y`;
    expect(revealProblems(withText({ 'test.late': text }, { 'test.late': [unlock] }))).toEqual([]);
  });

  it('fail on a Chair letter without a class', () => {
    const c = withText({ 'letter.lambda.testOnly': 'A letter.' });
    expect(letterClassProblems(c)).toEqual([
      'data/correspondence.json: letter "testOnly" has no class (business or flavour)',
    ]);
  });
});

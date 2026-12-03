import type { Content } from '@slow-matter/content';

/**
 * Reveal rules (STORY.md Part 2, STORY_PLAN.md 1.8): a text key that uses a locked word must be
 * declared behind that word's unlock, directly or through what its unlocks imply. "plain" declares
 * the word in its ordinary sense. Returns one line per problem.
 */
export function revealProblems(content: Content, waivedOut: string[] = []): string[] {
  const reveal = content.correspondence.story.reveal;
  const problems: string[] = [];
  const closure = (unlocks: readonly string[]): Set<string> => {
    const seen = new Set<string>();
    const stack = [...unlocks];
    while (stack.length > 0) {
      const u = stack.pop() as string;
      if (seen.has(u)) continue;
      seen.add(u);
      stack.push(...(reveal.implies[u] ?? []));
    }
    return seen;
  };
  for (const [key, text] of Object.entries(content.locale)) {
    const declared = reveal.keys[key];
    if (declared?.includes('plain')) continue;
    const held = closure(declared ?? []);
    for (const word of reveal.words) {
      if (!new RegExp(word.pattern, 'i').test(text)) continue;
      if (held.has(word.unlock)) continue;
      const line = `locales/en.json: "${key}" uses the locked word "${word.id}" without ${word.unlock}`;
      const why = reveal.waived[key];
      if (why) waivedOut.push(`${line} (waived: ${why})`);
      else problems.push(line);
    }
  }
  for (const key of [...Object.keys(reveal.keys), ...Object.keys(reveal.waived)])
    if (!(key in content.locale)) problems.push(`reveal: "${key}" is not a text key`);
  return problems;
}

/**
 * Every letter a Chair or the Assay sends outside the story beats has a class (STORY_PLAN.md 1.3):
 * business letters are never dropped, flavour letters may be.
 */
export function letterClassProblems(content: Content): string[] {
  const story = content.correspondence.story;
  const beats = new Set(story.beats.map((b) => b.id));
  const problems: string[] = [];
  for (const key of Object.keys(content.locale)) {
    const m = /^letter\.(lambda|quench|assay)\.([A-Za-z0-9]+)$/.exec(key);
    const id = m?.[2];
    if (!id || beats.has(id)) continue;
    if (!(id in content.correspondence.letters))
      problems.push(`data/correspondence.json: letter "${id}" has no class (business or flavour)`);
  }
  return problems;
}

/**
 * Words the 2.0 story keeps out of player text (docs/story/STORY.md, "Never in player text"). They
 * belonged to version 1. Ids in code may keep them (keelCutting, holding); player-visible text may
 * not. "stay" and "return" are too common as plain words and are not checked; "the return" is.
 */
const BANNED: readonly RegExp[] = [
  /\bkeels?\b/i,
  /\bthaw(s|ed|ing)?\b/i,
  /\bcold contact\b/i,
  /\bstills\b/i,
  /\bthe vigil\b/i,
  /\bthe floor\b/i,
  /\bsinking\b/i,
  /\bsurfacing\b/i,
  /\bthe return\b/i,
  /\blien\b/i,
  /\bstatute\b/i,
  /\bcures?\b/i,
  /\bholdings?\b/i,
  /\bthe tenured\b/i,
  /\bcasts\b/i,
  /\bthe factor\b/i,
];

/** Ordinary uses that read nothing like the version 1 terms. */
const ALLOWED: readonly string[] = ['holding it up', 'Holding your berth', 'the return leg'];

export function bannedWordProblems(locale: Readonly<Record<string, string>>): string[] {
  const problems: string[] = [];
  for (const [key, value] of Object.entries(locale)) {
    let text = value;
    for (const ok of ALLOWED) text = text.split(ok).join('');
    for (const re of BANNED) {
      const hit = re.exec(text);
      if (hit)
        problems.push(
          `locales/en.json: "${key}" uses "${hit[0]}", kept out of player text (STORY.md)`,
        );
    }
  }
  return problems;
}

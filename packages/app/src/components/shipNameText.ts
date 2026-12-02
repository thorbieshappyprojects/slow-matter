import { content, t } from '../i18n';

/**
 * The Assay's convoy names, set apart from the sentence around them (QUESTIONS.md point 87):
 * italic on screen, in quotes where text is plain (notifications). The texts stay plain strings;
 * the names are found in them, longest first, so the locale needs no markup.
 */
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let cached: RegExp | null = null;
function pattern(): RegExp {
  cached ??= new RegExp(
    `(${content.traders.convoyNames
      .map((n) => t(`convoy.${n}`))
      .sort((a, b) => b.length - a.length)
      .map(escape)
      .join('|')})`,
    'g',
  );
  return cached;
}

/** The text cut at every ship name: odd entries are names. */
export function splitShipNames(text: string): string[] {
  return text.split(pattern());
}

/** For plain text: each ship name in quotes. */
export function quoteShipNames(text: string): string {
  return text.replace(pattern(), '“$1”');
}

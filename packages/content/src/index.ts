import en from '../locales/en.json';

/** A flat map of message keys to English text. All player-facing text lives here. */
export type Locale = Readonly<Record<string, string>>;

export interface Content {
  readonly locale: Locale;
}

export function loadContent(): Content {
  return { locale: en };
}

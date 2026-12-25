// Inputs are deliberately shared across the app submission and server parser tests.
export const scoreNames = [
  ['---', null],
  [' ._ ', null],
  ['\u0301\u0301\u0301', null],
  ['abc!', null],
  ['ab', null],
  ['  Cafe\u0301   42 ', 'Café 42'],
  ["Zoë O'Neil-2_x.", "Zoë O'Neil-2_x."],
  ['नमस्ते', 'नमस्ते'],
  ['𐐀'.repeat(24), '𐐀'.repeat(24)],
  ['𐐀'.repeat(25), null],
  ['a'.repeat(23) + 'e\u0301', 'a'.repeat(23) + 'é'],
  [' '.repeat(200) + 'Ada', null],
] as const;

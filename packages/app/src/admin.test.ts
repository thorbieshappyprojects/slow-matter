import { expect, it, vi } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { offeredSpeeds, selectedSpeed, writeAdmin } from './admin';
import { MemoryStorage } from './game/saveStore';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NewGame } from './screens/NewGame';

vi.mock('./testMode', () => ({ TEST_MODE: true }));
const content = loadContent();
const normal = content.settings.defaultGameSpeed;

it('selects a visible speed when test settings exclude the normal default', () => {
  const choices = offeredSpeeds(content, { gameSpeeds: ['x4', 'x2'] });
  expect(choices).toEqual(['x2', 'x4']);
  expect(selectedSpeed(choices, normal, normal)).toBe('x2');
  expect(selectedSpeed(choices, 'x4', normal)).toBe('x4');
});

it('prefers the normal default when available and handles obsolete test options', () => {
  for (const gameSpeeds of [[], ['obsolete'], ['x0.5', normal]]) {
    const choices = offeredSpeeds(content, { gameSpeeds });
    expect(selectedSpeed(choices, 'removed', normal)).toBe(normal);
  }
});

it('renders a checked radio for the only offered speed', () => {
  vi.stubGlobal('localStorage', new MemoryStorage());
  try {
    writeAdmin({ gameSpeeds: ['x4'] });
    const html = renderToStaticMarkup(
      createElement(NewGame, { loadError: null, onStart: vi.fn() }),
    );
    const speeds = html.match(/<input[^>]*name="speed"[^>]*>/g);
    expect(speeds).toHaveLength(1);
    expect(speeds?.[0]).toContain('checked');
    expect(html).toContain('x4');
  } finally {
    vi.unstubAllGlobals();
  }
});

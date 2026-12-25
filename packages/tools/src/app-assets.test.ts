import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { loadContent } from '@slow-matter/content';
import { ACHIEVEMENTS, MISSIONS } from '@slow-matter/core';

const visuals = fileURLToPath(new URL('../../../visuals/icons', import.meta.url));
const appAssets = fileURLToPath(new URL('../../app/src/assets', import.meta.url));
const snake = (id: string) => id.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const content = loadContent();

/** Every icon and image the app looks up by id exists, so no screen renders a gap. */
it('every research field has an icon', () => {
  expect(
    content.research
      .map((r) => r.id)
      .filter((id) => !existsSync(`${visuals}/research/${snake(id)}.svg`)),
  ).toEqual([]);
});

it('every difficulty has an icon', () => {
  expect(
    content.settings.difficulties
      .map((d) => d.id)
      .filter((id) => !existsSync(`${visuals}/difficulty/${id}.svg`)),
  ).toEqual([]);
});

it('the icons the app names exist', () => {
  const names = [
    'overview',
    'planet',
    'research',
    'shipyard',
    'fleet',
    'galaxy',
    'trade',
    'inbox',
    'settings',
  ].map((n) => `nav/${n}`);
  names.push(...['metal', 'crystal', 'fuel', 'energy', 'notes'].map((n) => `resource/${n}`));
  names.push(
    ...[
      'kit',
      'instruments',
      'assay',
      'collections_clerk',
      'house_lambda',
      'house_quench',
      'house_vale',
      'house_orrel',
      'mara',
    ].map((n) => `senders/${n}`),
  );
  names.push('mission/export', 'mission/collect');
  // Every achievement has a badge, earned and unearned (visuals/icons/achievements).
  names.push(...ACHIEVEMENTS.flatMap((a) => [`achievements/${a}`, `achievements/${a}_unearned`]));
  names.push(
    ...[
      'timer',
      'cancel',
      'confirm',
      'locked',
      'fields',
      'queue',
      'vacation',
      'save_export',
      'save_import',
      'hostile_incoming',
      'heat_output',
      'heat_capacity',
      'cooling',
      'speed',
      'cargo',
      'fleet_slot',
      'probe_report',
      'debris',
      'deterrence',
      'exposure',
    ].map((n) => `ui/${n}`),
  );
  names.push(
    'action/explore',
    'mission/probe',
    'ui/forecast',
    'ui/colony_limit',
    'ui/tribute',
    'mission/raid',
    'mission/colonise',
    'mission/deliver',
    'mission/occupy',
  );
  expect(names.filter((n) => !existsSync(`${visuals}/${n}.svg`))).toEqual([]);
  expect(MISSIONS.length).toBeGreaterThan(0);
});

it('every building, ship, and defence has app-sized art', () => {
  const missing = [
    ...content.buildings.map((b) => `buildings/${b.id}.jpg`),
    ...content.ships.map((s) => `units/${s.art ?? s.id}.jpg`),
    ...content.defences.map((d) => `units/${d.id}.jpg`),
  ].filter((f) => !existsSync(`${appAssets}/${f}`));
  expect(missing).toEqual([]);
});

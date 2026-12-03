/**
 * Validates everything under packages/content: every file against its schema, references between
 * files, and a locale entry for every building and every command error the core can return.
 */
import { COMMAND_ERROR_CODES, MISSIONS } from '@slow-matter/core';
import {
  ContentError,
  RESOURCES,
  UNIT_CLASSES,
  bundledContent,
  validateContent,
} from '@slow-matter/content';
import { letterClassProblems, revealProblems } from './reveal';

const problems: string[] = [];
try {
  const content = validateContent(bundledContent);
  const required = [
    ...COMMAND_ERROR_CODES.map((code) => `error.${code}`),
    ...RESOURCES.map((r) => `resource.${r}`),
    'report.buildComplete',
    ...MISSIONS.flatMap((m) => [`mission.${m}.name`, `mission.${m}.description`]),
    ...content.settings.difficulties.flatMap((d) => [
      `difficulty.${d.id}.name`,
      `difficulty.${d.id}.description`,
    ]),
    ...content.planets.traits.map((tr) => `trait.${tr.id}.name`),
    ...UNIT_CLASSES.map((c) => `class.${c}`),
  ];
  for (const key of required) {
    if (!(key in content.locale)) problems.push(`locales/en.json: missing "${key}"`);
  }
  const waived: string[] = [];
  problems.push(...revealProblems(content, waived), ...letterClassProblems(content));
  if (waived.length > 0) console.warn(`Reveal rules, waived for now:\n${waived.join('\n')}`);
  if (problems.length === 0) {
    console.log(
      `Content check passed: ${String(content.buildings.length)} buildings, ${String(Object.keys(content.locale).length)} messages.`,
    );
  }
} catch (err) {
  if (!(err instanceof ContentError)) throw err;
  problems.push(...err.problems);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

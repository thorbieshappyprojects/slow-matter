import type { Content } from '@slow-matter/content';

/**
 * Every letter a House or the Assay sends has a class: business letters are never dropped, flavour
 * letters may be.
 */
export function letterClassProblems(content: Content): string[] {
  const houses = content.houses.houses.map((h) => h.id).join('|');
  const pattern = new RegExp(`^letter\\.(${houses}|assay)\\.([A-Za-z0-9]+)$`);
  const problems: string[] = [];
  for (const key of Object.keys(content.locale)) {
    const id = pattern.exec(key)?.[2];
    if (id && !(id in content.correspondence.letters))
      problems.push(`data/correspondence.json: letter "${id}" has no class (business or flavour)`);
  }
  return problems;
}

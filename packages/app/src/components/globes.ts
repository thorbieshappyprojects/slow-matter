const planets = import.meta.glob<string>('../assets/planets/*.jpg', {
  eager: true,
  import: 'default',
});

const globes: Record<string, string> = {};
for (const [path, url] of Object.entries(planets)) {
  const match = /(\w+)\.jpg$/.exec(path);
  if (match?.[1]) globes[match[1]] = url;
}

/** Hot planets close to the star, frozen ones far out. */
export function globeFor(slot: number, homeworld: boolean): string {
  if (homeworld) return 'homeworld';
  if (slot <= 2) return 'scorched';
  if (slot <= 4) return 'warm';
  if (slot === 5) return 'temperate';
  if (slot <= 7) return 'cool';
  return 'frozen';
}

/**
 * The globe for a slot: a planet with a known trait shows that trait's globe (traitOreRich, ...,
 * art of 2026-12-14); otherwise the slot's distance from the star decides.
 */
export function globeUrl(
  slot: number,
  homeworld = false,
  trait: string | null = null,
): string | undefined {
  const byTrait =
    trait && !homeworld
      ? globes[`trait${trait.charAt(0).toUpperCase()}${trait.slice(1)}`]
      : undefined;
  return byTrait ?? globes[globeFor(slot, homeworld)];
}

export const starUrl = globes.star;

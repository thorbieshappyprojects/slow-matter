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

export function globeUrl(slot: number, homeworld = false): string | undefined {
  return globes[globeFor(slot, homeworld)];
}

export const starUrl = globes.star;

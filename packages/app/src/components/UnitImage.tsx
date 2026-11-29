const images = import.meta.glob<string>('../assets/units/*.jpg', {
  eager: true,
  import: 'default',
});
const planets = import.meta.glob<string>('../assets/planets/*.jpg', {
  eager: true,
  import: 'default',
});

function byName(glob: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [path, url] of Object.entries(glob)) {
    const match = /(\w+)\.jpg$/.exec(path);
    if (match?.[1]) out[match[1]] = url;
  }
  return out;
}
const units = byName(images);
const globes = byName(planets);

export function UnitImage({ id, className = '' }: { id: string; className?: string }) {
  const url = units[id];
  if (!url) return <div className={`building-image ${className}`} />;
  return <img className={`building-image ${className}`} src={url} alt="" loading="lazy" />;
}

/** Hot planets close to the star, frozen ones far out. */
function globeFor(slot: number, homeworld: boolean): string {
  if (homeworld) return 'homeworld';
  if (slot <= 2) return 'scorched';
  if (slot <= 4) return 'warm';
  if (slot === 5) return 'temperate';
  if (slot <= 7) return 'cool';
  return 'frozen';
}

export function PlanetGlobe({ slot, homeworld = false }: { slot: number; homeworld?: boolean }) {
  const url = globes[globeFor(slot, homeworld)];
  return url ? (
    <img className="globe" src={url} alt="" loading="lazy" />
  ) : (
    <span className="globe" />
  );
}

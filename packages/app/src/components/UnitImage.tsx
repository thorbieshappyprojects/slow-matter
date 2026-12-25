import { content } from '../i18n';
import { globeUrl } from './globes';

const images = import.meta.glob<string>('../assets/units/*.jpg', {
  eager: true,
  import: 'default',
});
const units: Record<string, string> = {};
for (const [path, url] of Object.entries(images)) {
  const match = /(\w+)\.jpg$/.exec(path);
  if (match?.[1]) units[match[1]] = url;
}

export function UnitImage({ id, className = '' }: { id: string; className?: string }) {
  const url = units[content.shipsById[id]?.art ?? id];
  if (!url) return <div className={`building-image ${className}`} />;
  return <img className={`building-image ${className}`} src={url} alt="" loading="lazy" />;
}

export function PlanetGlobe({ slot, homeworld = false }: { slot: number; homeworld?: boolean }) {
  const url = globeUrl(slot, homeworld);
  return url ? (
    <img className="globe" src={url} alt="" loading="lazy" />
  ) : (
    <span className="globe" />
  );
}

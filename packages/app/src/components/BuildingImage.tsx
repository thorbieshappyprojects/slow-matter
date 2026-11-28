const images = import.meta.glob<string>('../assets/buildings/*.jpg', {
  eager: true,
  import: 'default',
});

const byId: Record<string, string> = {};
for (const [path, url] of Object.entries(images)) {
  const match = /(\w+)\.jpg$/.exec(path);
  if (match?.[1]) byId[match[1]] = url;
}

export function BuildingImage({ id, className = '' }: { id: string; className?: string }) {
  const url = byId[id];
  if (!url) return <div className={`building-image ${className}`} />;
  return <img className={`building-image ${className}`} src={url} alt="" loading="lazy" />;
}

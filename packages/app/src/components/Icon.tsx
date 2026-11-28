const sources = import.meta.glob<string>(
  '../../../../visuals/icons/{nav,resource,ui,difficulty}/*.svg',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

const icons: Record<string, string> = {};
for (const [path, svg] of Object.entries(sources)) {
  const match = /icons\/(\w+)\/(\w+)\.svg$/.exec(path);
  if (match) icons[`${match[1] ?? ''}/${match[2] ?? ''}`] = svg;
}

/**
 * Inline SVG from visuals/icons, so CSS `color` recolours the line and the accent classes.
 * `name` is "group/file", for example "resource/metal" or "nav/planet".
 */
export function Icon({
  name,
  label,
  className = '',
}: {
  name: string;
  label?: string;
  className?: string;
}) {
  const svg = icons[name];
  if (svg === undefined) throw new Error(`unknown icon "${name}"`);
  return (
    <span
      className={`icon ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

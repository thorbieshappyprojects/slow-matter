/** energySystems -> research/energy_systems, matching visuals/icons/research. */
export function researchIcon(id: string): string {
  return `research/${id.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}`;
}

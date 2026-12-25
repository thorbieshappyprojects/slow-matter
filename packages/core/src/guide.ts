import type { Content } from '@slow-matter/content';
import type { GameState } from './state';
import { systemView } from './views';

export function visitGuide(state: GameState, topic: number | 'export', content: Content) {
  const independent = state.charter.standing === 'broken';
  let letter = independent ? 'guideExportFree' : 'guideExport';
  let figure = 0;
  let target;
  if (topic !== 'export') {
    figure = topic;
    const view = systemView(state, topic, content);
    const site =
      view.slots.find((s) => s.houseColony) ??
      view.slots.find((s) => s.base && !s.base.destroyed) ??
      view.slots.find(
        (s) =>
          !s.planetId &&
          !s.base &&
          s.content.kind === 'planet' &&
          s.content.trait === 'lapsedWorks',
      ) ??
      view.slots.find(
        (s) => !s.planetId && !s.base && s.content.kind === 'planet' && s.content.trait === 'ruins',
      );
    if (view.discovered && site) target = { system: topic, slot: site.slot };
    letter = !view.discovered
      ? 'guideSurvey'
      : site?.houseColony
        ? independent
          ? 'guideHouseFree'
          : site.houseColony.house === content.houses.charterHouse
            ? 'guideCharterHouse'
            : 'guideHouse'
        : site?.base
          ? 'guideYard'
          : site?.content.kind === 'planet' && site.content.trait === 'lapsedWorks'
            ? 'guideMine'
            : site
              ? 'guideRuins'
              : 'guideOrbit';
  }
  return { letter, figure, target };
}

import type { GameState, Report } from '@slow-matter/core';
import { formatAmounts, formatCoords, formatDuration, formatNumber } from '../format';
import { buildingName, t } from '../i18n';

const planetName = (state: GameState | null, id: string | null) => {
  const p = id ? state?.planets[id] : undefined;
  return p?.homeworld ? t('planet.homeworld') : p ? formatCoords(p) : t('planet.homeworld');
};

const total = (counts: Readonly<Record<string, number>>) =>
  Object.values(counts).reduce((a, b) => a + b, 0);

/** One line per report, in the dry dispatch tone of STORY.md. */
export function reportText(report: Report, state: GameState | null = null): string {
  switch (report.kind) {
    case 'buildComplete':
      return t('report.buildComplete', {
        building: buildingName(report.building),
        level: report.level,
        planet: planetName(state, report.planetId),
      });
    case 'researchComplete':
      return t('report.researchComplete', {
        research: t(`research.${report.research}.name`),
        level: report.level,
      });
    case 'unitsBuilt':
      return t('report.unitsBuilt', {
        count: formatNumber(report.count),
        unit: t(`unit.${report.unit}.name`),
        planet: planetName(state, report.planetId),
      });
    case 'fleetArrived':
      return t(`report.fleetArrived.${report.mission === 'station' ? 'station' : 'transport'}`, {
        target: formatCoords(report.target),
        cargo: formatAmounts(report.cargo),
      });
    case 'fleetReturned':
      return t('report.fleetReturned', {
        mission: t(`mission.${report.mission}.name`),
        planet: planetName(state, report.planetId),
        cargo: formatAmounts(report.cargo),
      });
    case 'systemSurveyed':
      return t('report.systemSurveyed', { system: report.system });
    case 'probeReport':
      return `${t('report.probeReport', { target: formatCoords(report.intel.target) })}${
        report.intel.stock ? '' : ` ${t('report.probeReport.weak')}`
      }`;
    case 'battle': {
      const raid = report.attacker.owner === 'player';
      const ours = raid ? report.attacker : report.defender;
      const theirs = raid ? report.defender : report.attacker;
      const head = t(`report.battle.${raid ? 'raid' : 'defence'}.${report.outcome}`, {
        target: formatCoords(report.location),
        planet: planetName(state, report.planetId),
        loot: formatAmounts(report.loot),
      });
      const summary = t('report.battle.summary', {
        rounds: report.rounds,
        ours: formatNumber(total(ours.lost)),
        theirs: formatNumber(total(theirs.lost)),
        debris: formatAmounts(report.debris),
      });
      return `${head} ${summary}`;
    }
    case 'raidWarning':
      return t('report.raidWarning', {
        planet: planetName(state, report.planetId),
        time: formatDuration(report.arriveAt - report.time),
      });
    case 'raidCalledOff':
      return t('report.raidCalledOff', { planet: planetName(state, report.planetId) });
    case 'salvaged':
      return t('report.salvaged', {
        target: formatCoords(report.target),
        debris: formatAmounts(report.collected),
      });
  }
}

export { planetName };

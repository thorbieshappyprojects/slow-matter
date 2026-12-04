import {
  assayWeights,
  factorNameKey,
  sandboxOf,
  type GameState,
  type Report,
} from '@slow-matter/core';
import {
  formatMoment,
  formatAmounts,
  formatCoords,
  formatDuration,
  formatExact,
  formatNumber,
  formatUnits,
} from '../format';
import { buildingName, content, t, unitName } from '../i18n';

const planetName = (state: GameState | null, id: string | null) => {
  const p = id ? state?.planets[id] : undefined;
  if (!p) return id ? t('planet.lost') : t('planet.homeworld');
  if (p.name) return p.name;
  return p.nameKey ? t(p.nameKey) : t('planet.colony', { coords: formatCoords(p) });
};

export const houseName = (id: string) => t(`house.${id}.name`);

/** "Serac (21:6)" for a named place, the coordinates alone otherwise. */
export function placeLabel(state: GameState | null, c: { system: number; slot: number }): string {
  const coords = formatCoords(c);
  if (!state) return coords;
  const own = Object.values(state.planets).find((p) => p.system === c.system && p.slot === c.slot);
  if (own) return `${planetName(state, own.id)} (${coords})`;
  const holding = Object.values(state.houses.colonies).find(
    (h) => h.system === c.system && h.slot === c.slot,
  );
  return holding ? `${t(holding.nameKey)} (${coords})` : coords;
}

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
        unit: unitName(report.unit, report.count),
        planet: planetName(state, report.planetId),
      });
    case 'fleetArrived':
      return t(`report.fleetArrived.${report.mission === 'station' ? 'station' : 'transport'}`, {
        target: placeLabel(state, report.target),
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
      return `${t('report.probeReport', { target: placeLabel(state, report.intel.target) })}${
        report.intel.stock ? '' : ` ${t('report.probeReport.weak')}`
      }`;
    case 'battle': {
      const raid = report.attacker.owner === 'player';
      const ours = raid ? report.attacker : report.defender;
      const theirs = raid ? report.defender : report.attacker;
      const kind =
        report.attacker.owner === 'vigil'
          ? 'cold'
          : report.defender.owner === 'vigil'
            ? 'floor'
            : report.defender.owner === 'traders'
              ? 'convoy'
              : report.defender.owner === 'house'
                ? 'houseRaid'
                : report.attacker.owner === 'house'
                  ? 'conquest'
                  : raid
                    ? 'raid'
                    : 'defence';
      const head = t(`report.battle.${kind}.${report.outcome}`, {
        target: placeLabel(state, report.location),
        planet: planetName(state, report.planetId),
        loot: formatAmounts(report.loot),
      });
      const summary = t(
        report.attacker.owner === 'vigil' || report.defender.owner === 'vigil'
          ? 'report.battle.coldSummary'
          : 'report.battle.summary',
        {
          rounds: report.rounds,
          ours: formatNumber(total(ours.lost)),
          theirs: formatNumber(total(theirs.lost)),
          debris: formatAmounts(report.debris),
        },
      );
      return `${head} ${summary}`;
    }
    case 'raidWarning':
      // A raid under a Chair's bond says whose (STORY_PLAN.md 10.1).
      return t(report.house ? 'report.raidWarning.bonded' : 'report.raidWarning', {
        planet: planetName(state, report.planetId),
        time: formatDuration(report.arriveAt - report.time),
        house: report.house ? houseName(report.house) : '',
      });
    case 'solarFlare':
      return t('report.solarFlare', {
        planet: planetName(state, report.planetId),
        percent: content.settings.solarFlare.solarPercent,
        when: formatMoment(report.until),
      });
    case 'raidCalledOff':
      return t('report.raidCalledOff', { planet: planetName(state, report.planetId) });
    case 'vigilWarning':
      return t('report.vigilWarning', {
        planet: planetName(state, report.planetId),
        time: formatDuration(report.arriveAt - report.time),
      });
    case 'vigilWithdrawn':
      return t('report.vigilWithdrawn', { planet: planetName(state, report.planetId) });
    case 'salvaged':
      return t('report.salvaged', {
        target: placeLabel(state, report.target),
        debris: formatAmounts(report.collected),
      });
    case 'colonyFounded': {
      const found = report.find.metal + report.find.crystal + report.find.fuel > 0;
      const landed = report.landed
        ? ` ${t('report.colonyFounded.landed', { landed: formatAmounts(report.landed) })}`
        : '';
      // Reports from before the cargo was recorded say nothing about it.
      const cargo = report.cargo;
      const unloaded = cargo
        ? ` ${t('report.colonyFounded.cargo', {
            cargo: formatAmounts(cargo),
            stock: formatAmounts({
              metal: cargo.metal + report.find.metal + (report.landed?.metal ?? 0),
              crystal: cargo.crystal + report.find.crystal + (report.landed?.crystal ?? 0),
              fuel: cargo.fuel + report.find.fuel + (report.landed?.fuel ?? 0),
            }),
          })}`
        : '';
      return `${t('report.colonyFounded', { planet: planetName(state, report.planetId) })}${landed}${unloaded}${
        found ? ` ${t('report.colonyFounded.ruins', { find: formatAmounts(report.find) })}` : ''
      }`;
    }
    case 'coloniseFailed':
      return t(`report.coloniseFailed.${report.reason}`, {
        target: placeLabel(state, report.target),
      });
    case 'convoyArrived':
      return t('report.convoyArrived', {
        convoy: t(report.convoy),
        planet: planetName(state, report.planetId),
        offers: report.offers,
        time: formatDuration(report.leaveAt - report.time),
      });
    case 'contractOffered':
      return t('report.contractOffered', {
        amount: formatNumber(report.contract.amount),
        resource: t(`resource.${report.contract.resource}`).toLowerCase(),
        target: formatCoords(report.contract.target),
        reward: formatNumber(report.contract.reward.amount),
        rewardResource: t(`resource.${report.contract.reward.resource}`).toLowerCase(),
      });
    case 'contractFulfilled': {
      const met = t('report.contractFulfilled', {
        target: formatCoords(report.contract.target),
        reward: formatNumber(report.contract.reward.amount),
        rewardResource: t(`resource.${report.contract.reward.resource}`).toLowerCase(),
      });
      // From act 2 the Assay's two weights, a trace apart (P7).
      const w = state ? assayWeights(state, report) : null;
      return w
        ? `${met} ${t('report.assayWeights', { out: formatNumber(w.out), in: formatNumber(w.in) })}`
        : met;
    }
    case 'contractMissed':
      return t('report.contractMissed', { target: placeLabel(state, report.target) });
    case 'conquestScouts':
      return t('report.conquestScouts', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
        time: formatDuration(report.arriveAt - report.time),
      });
    case 'conquestUltimatum':
      return t('report.conquestUltimatum', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
        tribute: formatAmounts(report.tribute),
      });
    case 'conquestLaunched':
      return t('report.conquestLaunched', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
        time: formatDuration(report.arriveAt - report.time),
        tribute: formatAmounts(report.tribute),
      });
    case 'conquestStoodDown':
      return t(`report.conquestStoodDown.${report.reason}`, {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
      });
    case 'planetOccupied':
      return t('report.planetOccupied', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
      });
    case 'planetRetaken':
      return t('report.planetRetaken', { planet: planetName(state, report.planetId) });
    case 'colonyCaptured':
      return t('report.colonyCaptured', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
        level: report.level,
      });
    case 'letter': {
      const { from, body } = letterParts(report, state);
      return `${from}: ${body}`;
    }
    case 'routeEnded':
      return t(`report.routeEnded.${report.reason}`, {
        origin: planetName(state, report.origin),
        destination: planetName(state, report.destination),
        trips: report.trips,
        delivered: formatAmounts(report.delivered),
        fuel: formatNumber(report.fuelBurned),
      });
    case 'mercenariesLeft':
      return t('report.mercenariesLeft', {
        planet: planetName(state, report.planetId),
        ships: formatUnits(report.ships),
      });
  }
}

export { planetName };

/** A letter's sender and its text, with the entry number for instrument entries. */
export function letterParts(
  report: Extract<Report, { kind: 'letter' }>,
  state: GameState | null,
): { from: string; body: string; text: string } {
  const at = report.planetId ? state?.planets[report.planetId] : undefined;
  const coords = at ? formatCoords(at) : report.target ? formatCoords(report.target) : '';
  const entry = report.entry ?? null;
  const charter = state ? Object.values(state.planets).find((p) => p.homeworld) : undefined;
  const body = t(`letter.${report.sender}.${report.letter}`, {
    coords,
    home: charter ? formatCoords(charter) : '',
    period: report.period ?? 0,
    return: formatExact(report.figure ?? 0),
    figure: formatNumber(report.figure ?? 0),
    figure2: formatNumber(report.figure2 ?? 0),
    entry: entry === null ? '' : String(entry).padStart(4, '0'),
    before: entry === null ? '' : String(entry - 2).padStart(4, '0'),
    holding: holdingName(state, report.target),
    // The holdings where the founder has won a battle, by the records held there.
    entries: (state?.story.records ?? [])
      .filter((r) => `houseColony.${r}` in content.locale)
      .map((r) => t(`houseColony.${r}`))
      .join(', '),
  });
  // Instrument entries carry their running number. It skips now and then: that is not a fault.
  const numbered =
    entry === null ? '' : `${t('letter.entry', { entry: String(entry).padStart(4, '0') })} `;
  const extra = [
    report.extra ? ` ${t(`letter.${report.sender}.${report.extra}`)}` : '',
    report.fees ? ` ${t('letter.lambda.stayFees', { fees: formatNumber(report.fees) })}` : '',
    // Statements: the damages recorded this period, added to the return.
    report.letter.startsWith('statement') && report.figure2
      ? ` ${t('letter.lambda.damages', { damages: formatNumber(report.figure2) })}`
      : '',
  ].join('');
  // The Third Chair: the office and the Assay write to the Chair after the ending (S17).
  const ended = state?.story.actBegan[7]?.time;
  const toChair =
    state !== null &&
    sandboxOf(state) === 'sail' &&
    ended !== undefined &&
    report.time > ended &&
    (report.sender === 'lambda' || report.sender === 'assay');
  return {
    from: t(`letter.from.${report.sender}`, {
      name: state ? t(factorNameKey(state, content)) : '',
    }),
    body: `${toChair ? `${t('letter.toChair')} ` : ''}${numbered}${body}${extra}`,
    text: body,
  };
}

/** The first sentence of a text, for a one-line excerpt. */
export function firstSentence(text: string): string {
  const m = /^.*?[.?](?=\s|$)/s.exec(text);
  return m ? m[0] : text;
}

/** The name of the Chair's holding at a place, if one stands or stood there. */
function holdingName(state: GameState | null, at: { system: number; slot: number } | null): string {
  if (!state || !at) return '';
  const colony = Object.values(state.houses.colonies).find(
    (c) => c.system === at.system && c.slot === at.slot,
  );
  if (colony) return t(colony.nameKey);
  const planet = Object.values(state.planets).find(
    (p) => p.system === at.system && p.slot === at.slot,
  );
  return planet?.nameKey ? t(planet.nameKey) : formatCoords(at);
}

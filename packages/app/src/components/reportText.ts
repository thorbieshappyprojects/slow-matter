import {
  oreCredit,
  maraLedger,
  freightFee,
  pairValue,
  type GameState,
  type HostileView,
  type Planet,
  type Report,
} from '@slow-matter/core';
import {
  formatMoment,
  formatAmounts,
  formatCoords,
  formatExact,
  formatNumber,
  formatUnits,
} from '../format';
import { buildingName, content, t, unitName } from '../i18n';
import { decisionParams, effectText } from './decisionParams';

export function fleetReadout(
  info: Extract<Report, { kind: 'raidWarning' }> | HostileView,
): string | null {
  if (info.ships) return formatUnits(info.ships);
  if (info.size != null)
    return [
      t('hostile.size', { count: formatNumber(info.size) }),
      ...(info.types ?? []).map((id) => t(`unit.${id}.name`)),
    ].join(' · ');
  return info.band ? t(`hostile.band.${info.band}`) : null;
}

export function damageText(battle: Extract<Report, { kind: 'battle' }>): string {
  const d = battle.collateral;
  if (!d) return '';
  return t(d.level ? 'report.damaged' : 'report.destroyed', {
    building: buildingName(d.building),
    level: d.level,
  });
}

/** Coordinates identify a place but are never part of a rename. */
export const editablePlanetName = (p: Planet) => p.name || (p.nameKey ? t(p.nameKey) : '');

const planetName = (state: GameState | null, id: string | null) => {
  const p = id ? state?.planets[id] : undefined;
  if (!p) return id ? t('planet.lost') : t('planet.homeworld');
  const name = editablePlanetName(p);
  const coords = formatCoords(p);
  if (!name) return t('planet.colony', { coords });
  return name === coords || name.endsWith(` (${coords})`) || name === t('planet.colony', { coords })
    ? name
    : `${name} (${coords})`;
};

export function threatText(state: GameState, id: string, planetId: string, time: string) {
  const h = state.hostiles[id];
  const params = {
    planet: planetName(state, planetId),
    time,
    house: h?.house ? houseName(h.house) : '',
  };
  if (h?.kind === 'conquest') return t(`hostile.conquest.${h.stage ?? 'scouts'}`, params);
  return t(
    h?.sighting !== undefined
      ? 'hostile.bannerSighting'
      : h?.house
        ? 'hostile.bannerBonded'
        : 'hostile.banner',
    params,
  );
}

export const houseName = (id: string) => t(`house.${id}.name`);

/** "Serac (21:6)" for a named place, the coordinates alone otherwise. */
export function placeLabel(state: GameState | null, c: { system: number; slot: number }): string {
  const coords = formatCoords(c);
  if (!state) return coords;
  const own = Object.values(state.planets).find((p) => p.system === c.system && p.slot === c.slot);
  if (own) return planetName(state, own.id);
  const holding = Object.values(state.houses.colonies).find(
    (h) => h.system === c.system && h.slot === c.slot,
  );
  return holding ? `${t(holding.nameKey)} (${coords})` : coords;
}

const total = (counts: Readonly<Record<string, number>>) =>
  Object.values(counts).reduce((a, b) => a + b, 0);

/** Keep the same reading in the short log, expanded dispatch and alerts. */
export function interceptionText(r: Extract<Report, { kind: 'battle' }>) {
  if (!r.interception) return null;
  const { taken } = r.interception;
  const params = {
    target: formatCoords(r.location),
    patrol: houseName(r.interception.house),
    cargo: formatAmounts(r.loot, formatExact),
  };
  const title = t(
    taken ? 'dispatch.intercept.taken.title' : 'dispatch.intercept.clear.title',
    params,
  );
  const body = t(
    !taken
      ? 'report.intercept.clear'
      : r.interception.returning
        ? 'report.intercept.return'
        : 'report.intercept.lost',
    params,
  );
  return { title, body };
}

export function flareText(
  r: Extract<Report, { kind: 'solarFlare' }>,
  state: GameState | null,
  moment = formatMoment,
) {
  const params = {
    planet: planetName(state, r.planetId),
    when: moment(r.until),
    level: r.arrayLevel,
    percent: r.solarPercent,
  };
  if (r.sheltered) return t('report.flareShelter', params);
  return [
    r.levelLost ? t('report.flareDamage', params) : '',
    t(r.arrayLevel ? 'report.solarFlare' : 'report.flareOffline', params),
  ]
    .filter(Boolean)
    .join(' ');
}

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
    case 'warWreck':
      return t('report.warWreck', {
        target: formatCoords(report.target),
        debris: formatAmounts(report.debris),
      });
    case 'probeReport':
      return `${t('report.probeReport', { target: placeLabel(state, report.intel.target) })}${
        report.intel.stock ? '' : ` ${t('report.probeReport.weak')}`
      }`;
    case 'battle': {
      const patrol = interceptionText(report);
      const raid = report.attacker.owner === 'player';
      const ours = raid ? report.attacker : report.defender;
      const theirs = raid ? report.defender : report.attacker;
      const kind =
        report.defender.owner === 'traders'
          ? 'convoy'
          : report.defender.owner === 'house'
            ? 'houseRaid'
            : report.attacker.owner === 'house'
              ? 'conquest'
              : raid
                ? 'raid'
                : 'defence';
      const head = patrol
        ? [patrol.title, patrol.body].join('. ')
        : report.strikeBy
          ? t(`report.strike.${report.outcome}`, {
              planet: planetName(state, report.planetId),
              house: houseName(report.strikeBy),
            })
          : t(`report.battle.${kind}.${report.outcome}`, {
              target: placeLabel(state, report.location),
              planet: planetName(state, report.planetId),
              loot: formatAmounts(report.loot),
            });
      const summary = t('report.battle.summary', {
        rounds: report.rounds,
        ours: formatNumber(total(ours.lost)),
        theirs: formatNumber(total(theirs.lost)),
        debris: formatAmounts(report.debris),
      });
      return [
        head,
        report.rounds > 0 ? summary : '',
        damageText(report),
        report.bondedBy ? t('report.bondedBy', { house: houseName(report.bondedBy) }) : '',
        kind === 'convoy'
          ? t('report.convoyPenalty', {
              stop: content.traders.convoyRaidStopDays,
              fee: content.traders.convoyRaidFeeDays,
            })
          : '',
      ]
        .filter(Boolean)
        .join(' ');
    }
    case 'raidWarning': {
      // A raid under a Chair's bond says whose (STORY_PLAN.md 10.1).
      const warning = t(
        report.sighting
          ? 'report.raidWarning.sighting'
          : report.house
            ? 'report.raidWarning.bonded'
            : 'report.raidWarning',
        {
          planet: planetName(state, report.planetId),
          time: formatMoment(report.arriveAt),
          house: report.house ? houseName(report.house) : '',
        },
      );
      return [warning, fleetReadout(report)].filter(Boolean).join(' ');
    }
    case 'fleetSighting':
      return t('report.fleetSighting', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
        when: formatMoment(report.observedAt),
        value: formatNumber(report.value),
      });
    case 'solarFlare':
      return flareText(report, state);
    case 'raidCalledOff':
      if (report.strikeBy)
        return t('report.strikeCalledOff', {
          house: houseName(report.strikeBy),
          planet: planetName(state, report.planetId),
        });
      return t('report.raidCalledOff', { planet: planetName(state, report.planetId) });
    case 'salvageSighted':
      return t('report.salvageSighted', {
        planet: planetName(state, report.planetId),
        count: report.salvagers,
        when: formatMoment(report.arriveAt),
      });
    case 'wreckStripped':
      return report.taken.metal + report.taken.crystal > 0
        ? t('report.wreckStripped', {
            planet: planetName(state, report.planetId),
            debris: formatAmounts(report.taken),
          })
        : t('report.wreckStripped.empty', { planet: planetName(state, report.planetId) });
    case 'collectionManifest': {
      const loaded = { metal: 0, crystal: 0 };
      const short = { metal: 0, crystal: 0 };
      for (const l of report.lines)
        for (const r of ['metal', 'crystal'] as const) {
          loaded[r] += l.loaded[r];
          short[r] += Math.max(0, l.royalty[r] + l.loan[r] - l.loaded[r]);
        }
      return (
        t('report.collectionManifest', {
          period: report.period,
          loaded: formatAmounts(loaded, formatExact),
          short: formatAmounts(report.short ?? short, formatExact),
          when: formatMoment(report.pickupAt),
          notes: formatExact(report.notes ?? 0),
        }) +
        (state && (loaded.metal > 0 || loaded.crystal > 0)
          ? ` ${t('report.collectionManifest.prices', {
              value: formatExact(pairValue(loaded, content)),
              credit: formatExact(
                Math.floor(
                  (pairValue(loaded, content) * oreCredit(state, content).num) /
                    oreCredit(state, content).den,
                ),
              ),
            })}`
          : '')
      );
    }
    case 'decisionOffered':
      return `${t(`event.${report.event}.title`, decisionParams(report, state))}. ${t(`event.${report.event}.body`, decisionParams(report, state))}`;
    case 'decisionMade': {
      const params = decisionParams(
        { ...report, target: report.target ?? null, amount: report.amount ?? 0 },
        state,
      );
      return [
        t(report.automatic ? 'decisions.defaulted' : 'decisions.made', {
          event: t(`event.${report.event}.title`, params),
          choice: t(`event.${report.event}.choice.${report.choice}`, params),
        }),
        effectText(report.effect, state),
      ]
        .filter(Boolean)
        .join(' ');
    }
    case 'saleWarning':
      return t('dispatch.saleWarning.body', {
        house: houseName(report.house),
        when: formatMoment(report.at),
      });
    case 'saleCancelled':
      return t('dispatch.saleCancelled.body');
    case 'campaignEnded':
      return t(`dispatch.ending.${report.ending}.title`);
    case 'exportSold': {
      const sale = t(report.lot ? 'report.exportSold.lot' : `report.exportSold.${report.buyer}`, {
        sold: formatAmounts(report.sold, formatExact),
        proceeds: formatExact(report.proceeds),
        fee: formatExact(report.freightFee ?? 0),
      });
      const s = report.settlement;
      const change =
        s.net !== s.quoted ? ' ' + t('export.revised', { quoted: formatExact(s.quoted) }) : '';
      return (
        sale +
        ' ' +
        t('export.settled', {
          net: formatExact(s.net),
          passage: formatExact(s.passage),
          quench: formatExact(s.quench),
          vale: formatExact(s.vale),
        }) +
        change
      );
    }
    case 'collected':
      return t('report.collected', {
        place: formatCoords(report.target),
        cargo: formatAmounts(report.cargo),
        ships: formatUnits(report.ships),
      });
    case 'houseFounded':
      return t('report.houseFounded', { house: report.house });
    case 'licenceArrived':
      return t('report.licenceArrived', {
        research: t(`research.${report.research}.name`),
        level: report.level,
        house: t(`house.${report.house}.name`),
      });
    case 'collectionReceipt':
      return t('report.collectionReceipt', {
        period: report.period,
        royalty: formatExact(report.royaltyValue),
        loan: formatExact(report.loanValue),
        principal: formatExact(report.principal),
        carried: formatExact(report.carried),
        arrears: formatExact(report.arrears),
      });
    case 'salvaged':
      return t('report.salvaged', {
        target: placeLabel(state, report.target),
        debris: formatAmounts(report.collected),
      });
    case 'colonyFounded': {
      const found = report.find.metal + report.find.crystal + report.find.fuel > 0;
      const { cargo, landed } = report;
      const ship = ' ' + t('report.colonyFounded.landed', { landed: formatAmounts(landed) });
      const unloaded =
        ' ' +
        t('report.colonyFounded.cargo', {
          cargo: formatAmounts(cargo),
          stock: formatAmounts({
            metal: cargo.metal + report.find.metal + landed.metal,
            crystal: cargo.crystal + report.find.crystal + landed.crystal,
            fuel: cargo.fuel + report.find.fuel + landed.fuel,
          }),
        });
      return `${t('report.colonyFounded', { planet: planetName(state, report.planetId) })}${ship}${unloaded}${
        found ? ` ${t('report.colonyFounded.ruins', { find: formatAmounts(report.find) })}` : ''
      }`;
    }
    case 'coloniseFailed':
      return t(`report.coloniseFailed.${report.reason}`, {
        target: placeLabel(state, report.target),
      });
    case 'convoyArrived':
      return t(report.wreckChart ? 'report.convoyChart' : 'report.convoyArrived', {
        convoy: t(report.convoy),
        planet: planetName(state, report.planetId),
        offers: report.offers,
        time: formatMoment(report.leaveAt),
      });
    case 'contractOffered':
      return t('report.contractOffered', {
        when: formatMoment(report.contract.deadline),
        amount: formatNumber(report.contract.amount),
        resource: t(`resource.${report.contract.resource}`).toLowerCase(),
        target: formatCoords(report.contract.target),
        reward: formatExact(report.contract.reward.amount),
        rewardResource: report.contract.reward.inNotes
          ? t('notes.word')
          : t(`resource.${report.contract.reward.resource}`).toLowerCase(),
      });
    case 'contractFulfilled': {
      if (report.contract.guarantee)
        return t('report.guaranteeDelivered', { target: formatCoords(report.contract.target) });
      return t('report.contractFulfilled', {
        settlement: t(
          report.contract.reward.inNotes ? 'trade.paidOnDelivery' : 'trade.paidOnReturn',
        ),
        target: formatCoords(report.contract.target),
        reward: formatExact(report.contract.reward.amount),
        rewardResource: report.contract.reward.inNotes
          ? t('notes.word')
          : t(`resource.${report.contract.reward.resource}`).toLowerCase(),
      });
    }
    case 'contractMissed':
      return t('report.contractMissed', { target: placeLabel(state, report.target) });
    case 'conquestScouts':
      return t('report.conquestScouts', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
        time: formatMoment(report.arriveAt),
      });
    case 'conquestUltimatum':
      return t('report.conquestUltimatum', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
        tribute: formatAmounts(report.tribute),
      });
    case 'conquestLaunched':
      return t(
        report.lastStand
          ? 'report.lastStand'
          : report.recovery
            ? 'report.collectionDefault'
            : 'report.conquestLaunched',
        {
          house: houseName(report.house),
          planet: planetName(state, report.planetId),
          time: formatMoment(report.arriveAt),
          tribute: formatAmounts(report.tribute),
        },
      );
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
    case 'houseWarEnded':
      return t(report.exile ? 'report.exile' : 'report.houseWarEnded', {
        house: houseName(report.house),
        taken: report.taken,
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

/** A letter's sender and its text. */
export function letterParts(
  report: Extract<Report, { kind: 'letter' }>,
  state: GameState | null,
): { from: string; body: string; text: string } {
  const at = report.planetId ? state?.planets[report.planetId] : undefined;
  const coords = at ? formatCoords(at) : report.target ? formatCoords(report.target) : '';
  const charter = state ? Object.values(state.planets).find((p) => p.homeworld) : undefined;
  const body = t(`letter.${report.sender}.${report.letter}`, {
    coords,
    home: charter ? formatCoords(charter) : '',
    period: report.period ?? 0,
    figure: formatExact(report.figure ?? 0),
    figure2: formatExact(report.figure2 ?? 0),
    passageReserve: formatExact(content.notes.founding.passageReserve),
    holding: holdingName(state, report.target),
    ...(report.letter === 'mara.meeting'
      ? {
          cash: formatExact(maraLedger(content).cash),
          total: formatExact(maraLedger(content).total),
          fare: formatExact(content.leads.mara.fare),
        }
      : {}),
    ...(report.letter === 'mara.lot'
      ? { fee: formatExact(report.figure ?? freightFee(content)) }
      : {}),
  });
  const extra = report.extra ? ` ${t(`letter.${report.sender}.${report.extra}`)}` : '';
  return {
    from: t(`letter.from.${report.sender}`),
    body: `${body}${extra}`,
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

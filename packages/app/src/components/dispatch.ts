import { collectionAdvice, collectionDanger, freshOreDeadline } from './collectionAdvice';
import {
  campaignOver,
  CHOICES,
  collectionForecast,
  currentAim,
  coordKey,
  rescueQuote,
  planetEconomy,
  readBattle,
  type GameState,
  type Report,
} from '@slow-matter/core';
import {
  formatExact,
  formatAmounts,
  formatCoords,
  formatWhen,
  formatMoment,
  formatUnits,
} from '../format';
import { content, t } from '../i18n';
import {
  damageText,
  fleetReadout,
  interceptionText,
  flareText,
  houseName,
  letterParts,
  planetName,
} from './reportText';
import { decisionParams } from './decisionParams';

/** A report told at length, by whoever was there: a fleet commander, a station, or the instruments. */
export interface Dispatch {
  from: string;
  title: string;
  body: string;
}

const CHARTER_NEWS = new Set(['fareEarned', 'flagshipStarted']);
const URGENT: ReadonlySet<Report['kind']> = new Set([
  'battle',
  'solarFlare',
  'raidWarning',
  'raidCalledOff',
  'salvageSighted',
  'conquestScouts',
  'conquestUltimatum',
  'conquestLaunched',
  'conquestStoodDown',
  'planetOccupied',
  'planetRetaken',
  'colonyCaptured',
  'houseWarEnded',
  'saleWarning',
  'decisionOffered',
  'saleCancelled',
  'campaignEnded',
  'fleetSighting',
  'houseFounded',
]);

/** Reports the player is told about at once: a pop-up, and an alert while the tab is hidden. */
export function isUrgent(report: Report): boolean {
  return (
    (report.kind === 'letter' &&
      report.sender === 'clerk' &&
      (CHARTER_NEWS.has(report.letter) ||
        ['shortPayment', 'repaymentPlan'].includes(report.letter))) ||
    (report.kind === 'letter' && report.sender === 'crew' && report.letter === 'distress') ||
    URGENT.has(report.kind) ||
    (report.kind === 'letter' &&
      report.sender === 'kit' &&
      ['collectionLastCall', 'collectionStock', 'collectionLate'].includes(report.letter))
  );
}

/** Resolved threats stay in the log. Only the current stage interrupts the player. */
export function needsDispatch(r: Report, state: GameState): boolean {
  if (campaignOver(state)) return r.kind === 'campaignEnded' && r.ending !== 'independent';
  switch (r.kind) {
    case 'letter': {
      if (r.sender === 'clerk' && CHARTER_NEWS.has(r.letter)) return true;
      if (r.sender === 'clerk' && r.letter === 'repaymentPlan')
        return state.charter.standing === 'suspended';
      if (r.sender === 'clerk' && r.letter === 'shortPayment')
        return (
          state.charter.standing === 'good' &&
          state.charter.shortStreak === 1 &&
          r.period === state.charter.period
        );
      if (r.sender === 'crew' && r.letter === 'distress')
        return state.campaign.rescue?.status === 'distress';
      if (r.sender !== 'kit') return false;
      if (r.letter === 'firstCollection')
        return (
          state.settings.guidance !== 'low' &&
          currentAim(state) === 'firstCollection' &&
          !state.charter.refusePickup &&
          !state.charter.manifest
        );
      if (r.letter === 'missedRun') return state.campaign.founding?.stage === 'defaulted';
      if (r.letter.startsWith('collection') && r.letter !== 'collectionDefault') {
        if (
          state.charter.standing === 'broken' ||
          state.charter.refusePickup ||
          r.period !== state.charter.period + 1 ||
          state.campaign.ending
        )
          return false;
        const row = collectionForecast(state, content)?.current;
        if (!row || row.id !== r.planetId || row.onTrack) return false;
        return r.letter === 'collectionLate' ? row.latest < state.time : row.latest >= state.time;
      }
      const planet = r.planetId && state.planets[r.planetId];
      return (
        r.letter === 'emergencyPower' &&
        !!planet &&
        !planet.occupation &&
        planetEconomy(state, planet, content).workRatePermille < 1000
      );
    }
    case 'solarFlare':
      return r.until > state.time;
    case 'salvageSighted': {
      const port = state.planets[r.planetId];
      return r.arriveAt > state.time && !!port && !!state.debris[coordKey(port)];
    }
    case 'planetOccupied':
      return state.planets[r.planetId]?.occupation?.house === r.house;
    case 'planetRetaken':
      return !!state.planets[r.planetId] && !state.planets[r.planetId]?.occupation;
    case 'raidWarning':
      return Boolean(state.hostiles[r.hostileId]);
    case 'conquestScouts':
      return state.hostiles[r.hostileId]?.stage === 'scouts';
    case 'conquestUltimatum':
      return state.hostiles[r.hostileId]?.stage === 'ultimatum';
    case 'conquestLaunched':
      return (
        state.hostiles[r.hostileId]?.stage === 'launched' &&
        state.hostiles[r.hostileId]?.target === r.planetId
      );
    case 'decisionOffered':
      return state.decisions[r.decisionId]?.chosen === null && r.deadline > state.time;
    case 'saleWarning':
      return state.campaign.saleDueAt === r.at && r.at > state.time;
    default:
      return isUrgent(r);
  }
}

/** Offers with a deadline: no pop-up, but an alert while the tab is hidden. */
export function isAlertOnly(report: Report): boolean {
  return report.kind === 'convoyArrived' || report.kind === 'contractOffered';
}

const total = (counts: Readonly<Record<string, number>>) =>
  Object.values(counts).reduce((a, b) => a + b, 0);

const hasAny = (amounts: object) =>
  Object.values(amounts).some((n) => typeof n === 'number' && n > 0);

function battleDispatch(report: Extract<Report, { kind: 'battle' }>, state: GameState | null) {
  const ours = report.attacker.owner === 'player' ? report.attacker : report.defender;
  const theirs = report.attacker.owner === 'player' ? report.defender : report.attacker;
  const attacking = report.attacker.owner === 'player';
  const kind =
    report.defender.owner === 'traders'
      ? 'convoy'
      : report.defender.owner === 'house'
        ? 'houseRaid'
        : report.attacker.owner === 'house'
          ? 'conquest'
          : attacking
            ? 'raid'
            : 'defence';
  const won = report.outcome === (attacking ? 'attacker' : 'defender');
  const survivors = total(ours.start) - total(ours.lost);
  const target = formatCoords(report.location);
  const planet = planetName(state, report.planetId);
  const params = {
    target,
    planet,
    rounds: report.rounds,
    loot: formatAmounts(report.loot),
    debris: formatAmounts(report.debris),
    house: '',
  };
  const losses =
    total(ours.lost) === 0
      ? t('dispatch.losses.none', { theirs: formatUnits(theirs.lost) })
      : t('dispatch.losses', { ours: formatUnits(ours.lost), theirs: formatUnits(theirs.lost) });
  const reading = readBattle(report, content);
  const extra = [
    report.bondedBy ? t('report.bondedBy', { house: houseName(report.bondedBy) }) : '',
    damageText(report),
    reading
      ? `${t(`verdict.${reading.verdict}`)} ${t('verdict.shares', {
          ours: reading.oursLostPercent,
          theirs: reading.theirsLostPercent,
        })}`
      : '',
    hasAny(report.loot) ? t(won ? 'dispatch.loot' : 'dispatch.taken', params) : '',
    hasAny(report.debris) ? t('dispatch.debris', params) : '',
  ].filter(Boolean);

  const patrol = interceptionText(report);
  if (patrol)
    return {
      from: t(
        report.interception?.taken && !report.interception.returning
          ? 'dispatch.from.instruments'
          : 'dispatch.from.fleet',
        { target },
      ),
      title: patrol.title,
      body: [
        patrol.body,
        report.rounds > 0 ? losses : '',
        hasAny(report.debris) ? t('dispatch.debris', params) : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  if (report.strikeBy)
    return {
      from: t('dispatch.from.station', { planet }),
      title: t(`report.strike.${report.outcome}`, { planet, house: houseName(report.strikeBy) }),
      body: [losses, ...extra].join(' '),
    };
  if (report.stationed)
    return {
      from: t('dispatch.from.fleet', { target }),
      title: t('dispatch.stationed.title', params),
      body: [t('dispatch.stationed.body', params), losses, ...extra].join(' '),
    };
  // Nobody came back: the instruments tell what they saw, and a probe has to find out the rest.
  if (kind !== 'convoy' && attacking && !won && survivors === 0) {
    return {
      from: t('dispatch.from.instruments'),
      title: t('dispatch.wiped.title', params),
      body: t('dispatch.wiped.body', { ...params, count: total(ours.start) }),
    };
  }
  // A planet that fell has no station left to report.
  const fell = !attacking && report.outcome === 'attacker' && kind === 'conquest';
  const from = fell
    ? t('dispatch.from.instruments')
    : attacking
      ? t('dispatch.from.fleet', { target })
      : t('dispatch.from.station', { planet });
  return {
    from,
    title: t(`dispatch.${kind}.${report.outcome}.title`, params),
    // Loot and wreckage follow the losses, before the commander signs off.
    body: t(
      fell && state && campaignOver(state)
        ? 'dispatch.conquest.terminal'
        : `dispatch.${kind}.${report.outcome}.body`,
      {
        ...params,
        losses: [
          losses,
          ...extra,
          ...(kind === 'convoy'
            ? [
                t('report.convoyPenalty', {
                  stop: content.traders.convoyRaidStopDays,
                  fee: content.traders.convoyRaidFeeDays,
                }),
              ]
            : []),
        ].join(' '),
      },
    ),
  };
}

/** The long telling of an urgent report, or null for a report that is only a log line. */
export function dispatchFor(
  report: Report,
  state: GameState | null,
  timing: 'live' | 'archive' | ((at: number) => string) = 'live',
): Dispatch | null {
  const moment = typeof timing === 'function' ? timing : formatMoment;
  const arrival = (at: number) =>
    timing !== 'live' || !state
      ? moment(at)
      : formatWhen(state, at - Math.max(state.time, report.time));
  const instruments = t('dispatch.from.instruments');
  const tell = (key: string, params: Readonly<Record<string, string | number>>) => ({
    from: instruments,
    title: t(`dispatch.${key}.title`, params),
    body: t(`dispatch.${key}.body`, params),
  });
  switch (report.kind) {
    case 'letter': {
      if (report.sender === 'crew' && report.letter === 'distress') {
        const letter = letterParts(report, state);
        const call = state?.campaign.rescue;
        if (state && timing === 'live' && call?.status === 'distress') {
          const q = rescueQuote(state, content);
          const latest = call.deadline - content.notes.earth.rescueHours * 3600;
          const options = state.settings.paused
            ? t('error.paused')
            : q.flagship && q.assay
              ? t('rescue.bothReady')
              : q.assay
                ? t('rescue.reserveReady')
                : q.flagship
                  ? t('rescue.flagshipReady')
                  : t('error.rescueUnavailable');
          return {
            from: letter.from,
            title: t('rescue.title'),
            body: t('rescue.live', {
              coords: report.target ? formatCoords(report.target) : '',
              options,
              when: arrival(latest),
            }),
          };
        }
        return { ...letter, title: t('rescue.title') };
      }
      if (report.sender === 'clerk' && isUrgent(report)) {
        const { from, body } = letterParts(report, state);
        return { from, body, title: t(`dispatch.clerk.${report.letter}`) };
      }
      if (
        report.sender !== 'kit' ||
        ![
          'firstCollection',
          'emergencyPower',
          'collectionLate',
          'collectionLastCall',
          'collectionStock',
          'missedRun',
        ].includes(report.letter)
      )
        return null;
      // A returning player may now need stores as well as future output.
      // Keep the original letter in the log and adapt the live advice only.
      if (
        timing === 'live' &&
        state &&
        state.time >= report.time &&
        report.letter.startsWith('collection')
      ) {
        const f = collectionForecast(state, content);
        if (f && f.current.id === report.planetId && report.period === state.charter.period + 1) {
          const tip = collectionAdvice(state, f);
          const title =
            f.current.latest < state.time
              ? 'collectionLate'
              : f.plan.rows[0] && f.plan.rows[0].withoutStores < state.time
                ? 'collectionStock'
                : 'collectionLastCall';
          return {
            from: t('letter.from.kit'),
            body: [f.current.critical && collectionDanger(f), tip.text, freshOreDeadline(state, f)]
              .filter(Boolean)
              .join(' '),
            title: t(`dispatch.kit.${title}`),
          };
        }
      }
      const { from, body } = letterParts(report, state);
      return { from, body, title: t(`dispatch.kit.${report.letter}`) };
    }
    case 'battle':
      return battleDispatch(report, state);
    case 'raidWarning': {
      const reading = fleetReadout(report);
      const params = {
        planet: planetName(state, report.planetId),
        time: arrival(report.arriveAt),
        house: report.house ? houseName(report.house) : '',
        reading: reading
          ? t('dispatch.raidWarning.ships', { ships: reading })
          : t('dispatch.raidWarning.far'),
      };
      const told = tell('raidWarning', params);
      return report.sighting
        ? {
            ...told,
            title: t('dispatch.raidWarning.sightingTitle', params),
            body: t('report.raidWarning.sighting', params),
          }
        : report.house
          ? {
              ...told,
              title: t('dispatch.raidWarning.bondedTitle', params),
              body: t('dispatch.raidWarning.bondedBody', params),
            }
          : told;
    }
    case 'solarFlare':
      return {
        from: instruments,
        title: t('dispatch.solarFlare.title', { planet: planetName(state, report.planetId) }),
        body: flareText(report, state, moment),
      };
    case 'raidCalledOff':
      if (report.strikeBy)
        return {
          from: instruments,
          title: t('report.strikeCalledOff', {
            house: houseName(report.strikeBy),
            planet: planetName(state, report.planetId),
          }),
          body: t('dispatch.strikeCalledOff'),
        };
      return tell('raidCalledOff', { planet: planetName(state, report.planetId) });
    case 'salvageSighted':
      return tell('salvageSighted', {
        planet: planetName(state, report.planetId),
        count: report.salvagers,
        when: moment(report.arriveAt),
      });
    case 'wreckStripped':
      return report.taken.metal + report.taken.crystal > 0
        ? tell('wreckStripped', {
            planet: planetName(state, report.planetId),
            debris: formatAmounts(report.taken),
          })
        : tell('wreckStripped.empty', { planet: planetName(state, report.planetId) });
    case 'conquestScouts':
      return tell('conquestScouts', {
        planet: planetName(state, report.planetId),
        house: houseName(report.house),
        time: arrival(report.arriveAt),
      });
    case 'conquestUltimatum':
      return tell('conquestUltimatum', {
        planet: planetName(state, report.planetId),
        house: houseName(report.house),
        tribute: formatAmounts(report.tribute),
      });
    case 'conquestLaunched':
      return tell(
        report.lastStand ? 'lastStand' : report.recovery ? 'collectionDefault' : 'conquestLaunched',
        {
          planet: planetName(state, report.planetId),
          house: houseName(report.house),
          time: arrival(report.arriveAt),
          tribute: formatAmounts(report.tribute),
        },
      );
    case 'conquestStoodDown':
      return tell(`conquestStoodDown.${report.reason}`, {
        planet: planetName(state, report.planetId),
        house: houseName(report.house),
      });
    case 'planetOccupied':
      if (state && campaignOver(state))
        return {
          from: instruments,
          title: t('dispatch.planetOccupied.title', { planet: planetName(state, report.planetId) }),
          body: t('report.planetOccupied', {
            planet: planetName(state, report.planetId),
            house: houseName(report.house),
          }),
        };
      return tell('planetOccupied', {
        planet: planetName(state, report.planetId),
        house: houseName(report.house),
      });
    case 'planetRetaken':
      return tell('planetRetaken', { planet: planetName(state, report.planetId) });
    case 'colonyCaptured': {
      const params = {
        planet: planetName(state, report.planetId),
        house: houseName(report.house),
        goal: report.goal ?? 0,
      };
      // A House at war says how far it will go; Lambda answers through the charter instead.
      const war = report.goal === undefined ? null : report.goal === null ? 'warEndless' : 'war';
      return {
        from: instruments,
        title: t('dispatch.colonyCaptured.title', params),
        body: t(war ? `dispatch.colonyCaptured.${war}` : 'dispatch.colonyCaptured.body', params),
      };
    }
    case 'houseWarEnded':
      return tell(report.exile ? 'exile' : 'houseWarEnded', {
        house: houseName(report.house),
        taken: report.taken,
      });
    case 'decisionOffered': {
      const params = decisionParams(report, state);
      const live = timing === 'live' && state && needsDispatch(report, state);
      const prompt = live || typeof timing === 'function';
      const choice = CHOICES[report.event]?.[0];
      const body = [t(`event.${report.event}.body`, params)];
      if (prompt && choice) {
        body.push(
          t('decisions.deadline', {
            when: arrival(report.deadline),
            choice: t(`event.${report.event}.choice.${choice}`, params),
          }),
          t('decisions.answerOnHome'),
        );
      }
      return {
        from:
          report.event === 'pumpingMine' || report.event === 'exposedVein'
            ? t('letter.from.kit')
            : instruments,
        title: t(`event.${report.event}.title`, params),
        body: body.join(' '),
      };
    }
    case 'saleWarning':
      return tell('saleWarning', { house: houseName(report.house), when: moment(report.at) });
    case 'saleCancelled':
      return tell('saleCancelled', {});
    case 'campaignEnded': {
      const ending = tell(`ending.${report.ending}`, {
        house: report.house ? houseName(report.house) : '',
      });
      const load = report.shipment;
      if (load)
        ending.body +=
          ' ' +
          t('dispatch.independenceReceipt', {
            metal: formatExact(load.metal),
            crystal: formatExact(load.crystal),
            notes: formatExact(load.notes),
            rights: t(load.treaty ? 'dispatch.forgeTreaty' : 'dispatch.forgeOwned'),
          });
      if (report.ending === 'returned')
        ending.body =
          t(state?.campaign.returnedByShip ? 'fare.byShip' : 'fare.redeemed') + ' ' + ending.body;
      return ending;
    }
    case 'houseFounded':
      return tell('houseFounded', { house: report.house });
    case 'fleetSighting':
      return tell('fleetSighting', {
        house: houseName(report.house),
        planet: planetName(state, report.planetId),
        when: moment(report.observedAt),
      });
    default:
      return null;
  }
}

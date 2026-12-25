import { collectionDanger, coverage } from './collectionAdvice';
import { useState } from 'react';
import {
  collectionForecast,
  campaignOver,
  attentionList,
  type AttentionRow,
  type PlanetId,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { useUnread } from '../game/unread';
import { alertState, isNativeAlerts } from '../game/alerts';
import { formatAmounts, formatNumber, formatWhen } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';
import { placeLabel, planetName, threatText } from './reportText';
import { decisionParams } from './decisionParams';
import { ShipNames } from './ShipNames';

/** At most this many rows, then "and N more" (USABILITY_PLAN.md 2.2). */
const SHOWN = 7;

interface Line {
  key: string;
  text: string;
  action: string;
  hash: string;
  planetId?: PlanetId;
  hostile?: boolean;
  /** A part of the screen to bring into view after opening it. */
  anchor?: string;
}

/** "Needs attention": one sentence and one button per row, most serious first. */
export function Attention() {
  const { state, store } = useGame();
  const unread = useUnread(state);
  const [expanded, setExpanded] = useState(false);
  const when = (at: number) => formatWhen(state, at - state.time);
  const line = (r: AttentionRow, i: number): Line => {
    const key = `${r.kind}-${String(i)}`;
    switch (r.kind) {
      case 'hostile': {
        return {
          key,
          text: threatText(state, r.hostileId, r.planetId, when(r.at)),
          action: t('attention.openDefence'),
          hash: 'shipyard',
          planetId: r.planetId,
          hostile: true,
        };
      }
      case 'tribute':
        return {
          key,
          text: t('attention.tribute', { planet: planetName(state, r.planetId), when: when(r.at) }),
          action: t('attention.openConquest'),
          hash: 'fleet',
          anchor: '#incoming-' + CSS.escape(r.hostileId),
          planetId: r.planetId,
          hostile: true,
        };
      case 'decision': {
        const d = state.decisions[r.decisionId];
        return {
          key,
          text: t('attention.decision', {
            event: t(
              `event.${r.event}.title`,
              decisionParams(
                d ?? { event: r.event, planetId: null, target: null, amount: 0 },
                state,
              ),
            ),
            when: when(r.at),
          }),
          action: t('attention.openDecision'),
          hash: 'home',
          anchor: '#decision-' + r.decisionId,
        };
      }
      case 'collectionShort': {
        const f = collectionForecast(state, content);
        return {
          key,
          text: f
            ? t('collection.attention', {
                planet: planetName(state, r.planetId),
                when: when(r.at),
                status: f.current.critical
                  ? collectionDanger(f)
                  : t('collection.projected', {
                      percent: coverage(f.current.expected, f.plan.bill),
                    }),
              })
            : t('attention.collectionShort', {
                planet: planetName(state, r.planetId),
                when: when(r.at),
              }),
          action: t('attention.openCharter'),
          hash: 'home',
          anchor: '.collection-reserve',
          planetId: r.planetId,
        };
      }
      case 'stockRisk':
      case 'exposed':
        return {
          key,
          text: t(r.kind === 'stockRisk' ? 'attention.stockRisk' : 'attention.exposed.breakers', {
            planet: planetName(state, r.planetId),
          }),
          action: t('attention.openThreat'),
          hash: 'shipyard',
          anchor: '.threat-panel',
          planetId: r.planetId,
        };
      case 'storage':
        return {
          key,
          text:
            r.at <= state.time
              ? t('attention.storageFull', {
                  resource: t(`resource.${r.resource}`),
                  planet: planetName(state, r.planetId),
                })
              : t('attention.storageSoon', {
                  resource: t(`resource.${r.resource}`),
                  planet: planetName(state, r.planetId),
                  when: when(r.at),
                }),
          action: t('attention.openStorage'),
          hash: 'planet',
          planetId: r.planetId,
        };
      case 'convoy': {
        const convoy = state.traders.convoy;
        return {
          key,
          text: t('attention.convoy', {
            convoy: convoy ? t(convoy.nameKey) : '',
            planet: planetName(state, r.planetId),
            when: when(r.at),
          }),
          action: t('attention.openOffers'),
          hash: 'trade',
          planetId: r.planetId,
        };
      }
      case 'contract': {
        const c = state.traders.contracts.find((x) => x.id === r.contractId);
        return {
          key,
          text: c
            ? t('attention.contract', {
                amounts: formatAmounts({ [c.resource]: c.amount }),
                target: placeLabel(state, c.target),
                when: when(r.at),
              })
            : '',
          action: t('attention.openOffers'),
          hash: 'trade',
        };
      }
      case 'energy':
        return {
          key,
          text: t('attention.energy', {
            planet: planetName(state, r.planetId),
            percent: formatNumber(r.percent),
          }),
          action: t('attention.openEnergy'),
          hash: 'planet',
          planetId: r.planetId,
        };
      case 'idle':
        return {
          key,
          text: t('attention.idle', { planet: planetName(state, r.planetId) }),
          action: t('attention.openQueue'),
          hash: 'planet',
          planetId: r.planetId,
        };
      case 'researchIdle':
        return {
          key,
          text: t('attention.researchIdle'),
          action: t('attention.openResearch'),
          hash: 'research',
        };
      case 'shipsIdle':
        return {
          key,
          text: t('attention.shipsIdle', { planet: planetName(state, r.planetId) }),
          action: t('attention.openFleet'),
          hash: 'fleet',
          planetId: r.planetId,
        };
    }
  };
  if (campaignOver(state)) return null;
  const lines = attentionList(state, content).map(line);
  // ARCHITECTURE.md section 10: a refused permission changes no rule, but the player should know.
  if (isNativeAlerts() && alertState() === 'denied')
    lines.push({
      key: 'notifyOff',
      text: t('attention.notifyOff'),
      action: t('attention.openAlerts'),
      hash: 'settings',
    });
  if (unread.letters > 0)
    lines.push({
      key: 'letters',
      text: t('attention.letters', { count: unread.letters }),
      action: t('attention.openLetters'),
      hash: 'inbox',
    });

  const shown = expanded ? lines : lines.slice(0, SHOWN);
  return (
    <section className="attention">
      <h2 className="section-title">{t('attention.title')}</h2>
      {shown.length === 0 ? (
        <p className="empty">{t('attention.none')}</p>
      ) : (
        <ul>
          {shown.map((l) => (
            <li key={l.key} className={l.hostile ? 'hostile' : undefined}>
              {l.hostile && <Icon name="ui/hostile_incoming" />}
              <span>
                <ShipNames text={l.text} />
              </span>
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  if (l.planetId) store.selectPlanet(l.planetId);
                  window.location.hash = l.hash;
                  const anchor = l.anchor;
                  if (anchor)
                    window.setTimeout(() => {
                      document.querySelector(anchor)?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                }}
              >
                {l.action}
              </button>
            </li>
          ))}
        </ul>
      )}
      {lines.length > SHOWN && (
        <button
          type="button"
          className="quiet"
          aria-expanded={expanded}
          onClick={() => {
            setExpanded(!expanded);
          }}
        >
          {expanded ? t('attention.less') : t('attention.more', { count: lines.length - SHOWN })}
        </button>
      )}
    </section>
  );
}

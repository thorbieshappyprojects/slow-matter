import { attentionList, finaleView, type AttentionRow, type PlanetId } from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { useUnread } from '../game/unread';
import { Capacitor } from '@capacitor/core';
import { exportDue } from '../game/exported';
import { alertState, isNativeAlerts } from '../game/alerts';
import { formatAmounts, formatCoords, formatNumber, formatWhen } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';
import { placeLabel, planetName } from './reportText';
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
  const when = (at: number) => formatWhen(state, at - state.time);
  const line = (r: AttentionRow, i: number): Line => {
    const key = `${r.kind}-${String(i)}`;
    switch (r.kind) {
      case 'choice':
        return { key, text: t('choice.open'), action: t('choice.openScreen'), hash: 'choice' };
      case 'operation': {
        const f = finaleView(state);
        return {
          key,
          text: t(`operation.${r.ending}`, {
            done: f.halves,
            coords: f.floor ? formatCoords(f.floor) : '',
          }),
          action: t(r.ending === 'sail' ? 'choice.openFloor' : 'choice.openScreen'),
          hash:
            r.ending === 'sail' && f.floor ? `system?system=${String(f.floor.system)}` : 'choice',
        };
      }
      case 'hostile':
        return {
          key,
          text: t(
            r.conquest ? 'attention.conquest' : r.cold ? 'attention.cold' : 'attention.hostile',
            { planet: planetName(state, r.planetId), when: when(r.at) },
          ),
          // Cold contact keys on the hulls gathered there: the answer starts in the Fleet form.
          action: t(r.cold && !r.operation ? 'attention.moveShips' : 'attention.openDefence'),
          hash: r.cold && !r.operation ? 'fleet' : 'shipyard',
          planetId: r.planetId,
          hostile: true,
        };
      case 'tribute':
        return {
          key,
          text: t('attention.tribute', { planet: planetName(state, r.planetId), when: when(r.at) }),
          action: t('attention.openConquest'),
          hash: 'home',
          anchor: '.hostile.conquest',
          planetId: r.planetId,
          hostile: true,
        };
      case 'exposed':
        return {
          key,
          text: t(`attention.exposed.${r.to}`, { planet: planetName(state, r.planetId) }),
          action: t('attention.openThreat'),
          hash: 'home',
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
          text: c?.special
            ? t('trade.meeting', { target: placeLabel(state, c.target) })
            : c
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
  const lines = attentionList(state, content).map(line);
  if (exportDue(content.settings.exportPromptHours))
    lines.push({
      key: 'export',
      text: t(Capacitor.isNativePlatform() ? 'attention.export.native' : 'attention.export', {
        hours: content.settings.exportPromptHours,
      }),
      action: t('attention.openSaves'),
      hash: 'settings',
    });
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
  const shown = lines.slice(0, SHOWN);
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
        <p className="hint">{t('attention.more', { count: lines.length - SHOWN })}</p>
      )}
    </section>
  );
}

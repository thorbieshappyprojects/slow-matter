import { CollectionCost, CollectionNotesCost } from '../components/CollectionCost';
import { AssayBoard } from '../components/AssayBoard';
import { useState } from 'react';
import { RESOURCES, type ResourceId } from '@slow-matter/content';
import {
  campaignOver,
  convoyRaidForecast,
  convoySwapAmount,
  countsValue,
  valueOf,
  contractView,
  deliveryUnderway,
  exportProceeds,
  exportQuote,
  valeRisk,
  forgeAt,
  houseSells,
  importPrice,
  quenchSells,
  readAccount,
  shipPrice,
  waitingOf,
  resourcesAt,
  type ConvoyOffer,
  type WarWreck,
  type Contract,
} from '@slow-matter/core';
import { DeliveryLink } from '../components/DeliveryLink';
import { SalvageLink } from '../components/SalvageLink';
import { Cost } from '../components/Cost';
import { Icon } from '../components/Icon';
import { planetName } from '../components/reportText';
import { useGame } from '../game/hooks';
import {
  formatAmounts,
  formatExact,
  formatCoords,
  formatDuration,
  formatUnits,
  formatWhen,
} from '../format';
import { content, t, unitName } from '../i18n';
import { hashFor } from './screens';
import { storyImage } from '../components/storyArt';
import { NumberInput } from '../components/NumberInput';
import { ShipNames } from '../components/ShipNames';

const resourceName = (r: ResourceId) => t(`resource.${r}`);
/** A cost's value at the signing prices: what it costs in notes (2.1). */
const costValue = (cost: Readonly<Record<ResourceId, number>>) => valueOf(cost, content);

/** Whether a consignment can be met, in one line and one state (USABILITY_PLAN.md 1.7). */
function Feasibility({ contract, v }: { contract: Contract; v: ReturnType<typeof contractView> }) {
  const { state } = useGame();
  const resource = resourceName(contract.resource).toLowerCase();
  return (
    <span className="feasibility">
      <span className={`tag state-${v.state}`}>{t(`trade.state.${v.state}`)}</span>{' '}
      {v.bestPlanet
        ? t('trade.feasible', {
            planet: planetName(state, v.bestPlanet),
            percent: Math.floor((v.held * 100) / Math.max(1, contract.amount)),
            resource,
            space: formatExact(v.cargoSpace),
            oneWay: v.oneWaySeconds === null ? '-' : formatDuration(v.oneWaySeconds),
          })
        : ''}{' '}
      {v.paysPercentOfExchange !== null &&
        t('trade.pays', { times: (v.paysPercentOfExchange / 100).toFixed(1) })}{' '}
      {t('trade.travelFuel', { fuel: formatExact(v.fuel) })} {v.blocker && t(`error.${v.blocker}`)}{' '}
      {v.held < contract.amount && v.heldEmpire >= contract.amount && t('trade.consolidate')}{' '}
      {t('trade.wholeOnly')}
    </span>
  );
}

function Offer({ offer, onChart }: { offer: ConvoyOffer; onChart: (wreck: WarWreck) => void }) {
  const { state, store } = useGame();
  const convoy = state.traders.convoy;
  const planet = convoy ? state.planets[convoy.planetId] : undefined;
  const [amount, setAmount] = useState(offer.kind === 'swap' ? offer.max : 0);
  const [message, setMessage] = useState<string | null>(null);
  if (!planet) return null;
  const have = resourcesAt(planet, state.time);
  const accept = (inNotes = false) => {
    const error = store.dispatch({ type: 'acceptOffer', offerId: offer.id, amount, inNotes });
    setMessage(error ? t(`error.${error}`) : null);
    if (!error && offer.kind === 'wreckChart') onChart(offer.wreck);
  };
  if (offer.kind === 'wreckChart') {
    const short = readAccount(state).notes < offer.notes;
    return (
      <li className="panel offer">
        <h4>{t('trade.offer.wreckChart')}</h4>
        <p className="description">
          {t('trade.offer.wreckChartText', { debris: formatAmounts(offer.wreck.debris) })}
        </p>
        {!short && <CollectionNotesCost price={offer.notes} />}
        {short && <p className="blocked">{t('error.insufficientNotes')}</p>}
        {message && <p className="blocked">{message}</p>}
        <button
          type="button"
          disabled={short}
          onClick={() => {
            accept(true);
          }}
        >
          {t('trade.offer.buyChart', { notes: formatExact(offer.notes) })}
        </button>
      </li>
    );
  }
  const notes = offer.kind === 'swap' ? 0 : costValue(offer.cost);
  return (
    <li className="panel offer">
      {offer.kind === 'swap' && (
        <>
          <h4>{t('trade.offer.swap')}</h4>
          {offer.sell === 'fuel' && valeRisk(state, planet, content) && (
            <p className="warning">{t('broker.vale')}</p>
          )}
          <p className="description">
            {t('trade.offer.swapText', {
              planet: planetName(state, planet.id),
              give: formatExact(amount),
              receive: formatExact(convoySwapAmount(offer, amount, content)),
              sell: resourceName(offer.sell).toLowerCase(),
              buy: resourceName(offer.buy).toLowerCase(),
              max: formatExact(offer.max),
            })}
          </p>
          <label className="inline-fields">
            {t('trade.amount')}
            <input
              type="number"
              min={1}
              max={offer.max}
              value={amount}
              onChange={(e) => {
                setAmount(
                  Math.min(offer.max, Math.max(0, Math.floor(Number(e.target.value) || 0))),
                );
              }}
            />
          </label>
        </>
      )}
      {offer.kind === 'batch' && (
        <>
          <h4>{t('trade.offer.batch')}</h4>
          <p className="description">
            {t('trade.offer.batchText', {
              planet: planetName(state, planet.id),
              count: formatExact(offer.count),
              unit: unitName(offer.unit, offer.count),
            })}
          </p>
          <Cost cost={offer.cost} have={have} />
        </>
      )}
      {offer.kind === 'mercenaries' && (
        <>
          <h4>{t('trade.offer.mercenaries')}</h4>
          <p className="description">
            {t('trade.offer.mercenariesText', {
              planet: planetName(state, planet.id),
              ships: formatUnits(offer.ships),
              hours: content.traders.mercenaryHours,
            })}
          </p>
          <Cost cost={offer.cost} have={have} />
        </>
      )}
      {message && <p className="blocked">{message}</p>}
      <CollectionCost
        cost={
          offer.kind === 'swap'
            ? { metal: 0, crystal: 0, fuel: 0, [offer.sell]: amount }
            : offer.cost
        }
      />
      {notes > 0 && <CollectionNotesCost price={notes} />}
      <button
        type="button"
        onClick={() => {
          accept();
        }}
      >
        <Icon name="ui/confirm" />
        {t('trade.accept')}
      </button>{' '}
      {notes > 0 && readAccount(state).notes >= notes && (
        <button
          type="button"
          className="quiet"
          onClick={() => {
            accept(true);
          }}
        >
          {t('trade.acceptNotes', { notes: formatExact(notes) })}
        </button>
      )}
    </li>
  );
}

function ConvoyPanel() {
  const { state, store } = useGame();
  const [message, setMessage] = useState<string | null>(null);
  const [chart, setChart] = useState<WarWreck | null>(null);
  const convoy = state.traders.convoy;
  if (!convoy) {
    const stopped = state.time < state.traders.convoysStoppedUntil;
    return (
      <p className="empty">
        {stopped
          ? t('trade.convoyStopped', {
              time: formatDuration(state.traders.convoysStoppedUntil - state.time),
            })
          : t('trade.noConvoy')}
      </p>
    );
  }
  const forecast = convoyRaidForecast(state, content);
  return (
    <>
      <p className="hint">
        <ShipNames
          text={t('trade.convoyAt', {
            convoy: t(convoy.nameKey),
            planet: planetName(state, convoy.planetId),
            time: formatDuration(convoy.leaveAt - state.time),
          })}
        />
      </p>
      {chart && (
        <div className="panel" role="status">
          <p>
            {t('report.warWreck', {
              target: formatCoords(chart.target),
              debris: formatAmounts(chart.debris),
            })}
          </p>
          <SalvageLink target={chart.target} />
        </div>
      )}
      {convoy.offers.length === 0 ? (
        <p className="empty">{t('trade.noOffers')}</p>
      ) : (
        <ul className="offers">
          {convoy.offers.map((o) => (
            <Offer key={o.id} offer={o} onChart={setChart} />
          ))}
        </ul>
      )}
      <div className="panel">
        <h4>{t('trade.raid')}</h4>
        <p className="description">
          {t('trade.escort', { ships: formatUnits(convoy.escort) })}{' '}
          {t('trade.raidWarning', {
            stop: content.traders.convoyRaidStopDays,
            fee: content.traders.convoyRaidFeeDays,
          })}
        </p>
        <p className="hint">
          <strong>{t('fleet.forecast')}: </strong>
          {forecast
            ? t('fleet.forecastResult', {
                outcome: t(`outcome.${forecast.outcome}`),
                ours: formatExact(countsValue(forecast.attackerLost, content)),
                theirs: formatExact(countsValue(forecast.defenderLost, content)),
              })
            : t('trade.raidNoShips', { planet: planetName(state, convoy.planetId) })}
        </p>
        {message && <p className="blocked">{message}</p>}
        <button
          type="button"
          className="danger"
          disabled={!forecast}
          onClick={() => {
            const error = store.dispatch({ type: 'raidConvoy' });
            setMessage(error ? t(`error.${error}`) : null);
          }}
        >
          <Icon name="mission/raid" />
          {t('trade.raidConfirm')}
        </button>
      </div>
    </>
  );
}

function Contracts() {
  const { state } = useGame();
  if (campaignOver(state)) return null;
  const contracts = state.traders.contracts;
  if (contracts.length === 0) return <p className="empty">{t('trade.noContracts')}</p>;
  return (
    <ul className="compact">
      {contracts.map((c) => {
        const route = contractView(state, c, content);
        return (
          <li key={c.id}>
            <span>
              {c.guarantee
                ? t('trade.guaranteed', {
                    amount: formatExact(c.amount),
                    target: formatCoords(c.target),
                  })
                : t('trade.contract', {
                    settlement: t(c.reward.inNotes ? 'trade.paidOnDelivery' : 'trade.paidOnReturn'),
                    amount: formatExact(c.amount),
                    resource: resourceName(c.resource).toLowerCase(),
                    target: formatCoords(c.target),
                    reward: formatExact(c.reward.amount),
                    rewardResource: c.reward.inNotes
                      ? t('notes.word')
                      : resourceName(c.reward.resource).toLowerCase(),
                  })}
            </span>
            <span className="queue-time">
              <Icon name="ui/timer" />
              {formatWhen(state, c.deadline - state.time)}
            </span>
            {!deliveryUnderway(state, c) && <Feasibility contract={c} v={route} />}
            <DeliveryLink contract={c} origin={route.bestPlanet} />
          </li>
        );
      })}
    </ul>
  );
}

/** A round cargo for comparing prices. */
const SAMPLE = 10_000;

/**
 * The export desk (2026-12-13, notes since 2.1): what an export pays in notes for a round cargo of
 * metal, what is on account, and a way into the Export mission. The mission itself is on Fleet.
 */
function Exports() {
  const { state, planet } = useGame();
  const broken = state.charter.standing === 'broken';
  const cargo = { metal: SAMPLE, crystal: 0, fuel: 0 };
  const hold = content.shipsById.courier?.cargo ?? 0;
  const quote = exportQuote(
    state,
    planet,
    cargo,
    'independent',
    { passage: true, lot: false, capacity: hold, fuel: 0 },
    content,
  );
  const lambda = exportProceeds(state, cargo, 'lambda', content);
  const independent = exportProceeds(state, cargo, 'independent', content);
  return (
    <section className="panel exports-desk">
      <h3>{t('trade.exports')}</h3>
      <p>{t(broken ? 'trade.exports.bodyBroken' : 'trade.exports.body')}</p>
      <dl className="facts">
        {!broken && (
          <>
            <dt>{t('trade.exports.lambda')}</dt>
            <dd>{t('trade.exports.notes', { notes: formatExact(lambda) })}</dd>
          </>
        )}
        <dt>{t('trade.exports.independent')}</dt>
        <dd>{t('trade.exports.notes', { notes: formatExact(independent) })}</dd>
        <dt>{t('notes.available')}</dt>
        <dd>{t('trade.exports.notes', { notes: formatExact(readAccount(state).notes) })}</dd>
      </dl>
      <p className="hint">
        {t('trade.exports.sample', {
          hold: formatExact(content.shipsById.courier?.cargo ?? 0),
          amount: formatExact(SAMPLE),
        })}{' '}
        {t(broken ? 'trade.exports.riskBroken' : 'trade.exports.risk')}
      </p>
      <p>
        {t('trade.exports.compare', {
          passage: formatExact(quote.passage),
          quench: formatExact(quote.quench),
          vale: formatExact(quote.vale),
          net: formatExact(quote.net),
          hold: formatExact(quote.room),
        })}
      </p>
      {state.campaign.milestones.includes('lead:lambda:standard') && (
        <p className="hint">{t('trade.exports.standard')}</p>
      )}
      <p className="hint">
        {t('trade.exports.count', {
          all: state.campaign.exports,
          independent: state.campaign.independentExports,
        })}
      </p>
      <div className="actions">
        <a className="button" href={hashFor('fleet', { mission: 'export' })}>
          {t('trade.exports.plan')}
        </a>
      </div>
    </section>
  );
}

/** Imports at Registry (2.1): bought in notes, collected at the exit by a Collect mission. */
function Imports() {
  const { state, store } = useGame();
  const [resource, setResource] = useState<ResourceId>('fuel');
  const [amount, setAmount] = useState(10_000);
  const [message, setMessage] = useState<string | null>(null);
  const waiting = waitingOf(state).imports;
  const price = importPrice(resource, Math.max(0, amount), content);
  const waits = RESOURCES.some((r) => waiting[r] > 0);
  return (
    <section className="panel imports">
      <img className="story-art panel-art" src={storyImage('registryImports') ?? ''} alt="" />
      <h3>{t('trade.imports')}</h3>
      <p>{t('trade.imports.body')}</p>
      <div className="inline-fields">
        <select
          value={resource}
          aria-label={t('trade.imports.resource')}
          onChange={(e) => {
            setResource(e.target.value as ResourceId);
          }}
        >
          {RESOURCES.map((r) => (
            <option key={r} value={r}>
              {resourceName(r)}
            </option>
          ))}
        </select>
        <NumberInput
          value={amount}
          aria-label={t('trade.amount')}
          onValue={(v) => {
            setAmount(v);
          }}
        />
        <button
          type="button"
          disabled={amount < 1 || readAccount(state).notes < price}
          onClick={() => {
            const error = store.dispatch({ type: 'buyImport', resource, amount });
            setMessage(error ? t(`error.${error}`) : t('trade.imports.bought'));
          }}
        >
          {t('trade.imports.buy', { notes: formatExact(price) })}
        </button>
      </div>
      {waits && (
        <p className="hint">
          {t('trade.imports.waiting', { goods: formatAmounts(waiting) })}{' '}
          <a href={hashFor('fleet', { mission: 'collect' })}>{t('trade.collect')}</a>
        </p>
      )}
      {message && <p className="hint">{message}</p>}
    </section>
  );
}

/** Ships from the Quench yards at Forge (2.1): bought in notes while Quench sells, collected there. */
function QuenchYards() {
  const { state, store } = useGame();
  const [message, setMessage] = useState<string | null>(null);
  const forge = forgeAt(state);
  const open = houseSells(state, 'quench') && forge !== null;
  const ships = content.ships.filter(
    (s) => s.id !== 'flagship' && quenchSells(state, s.id, content),
  );
  const waiting = waitingOf(state).ships;
  const waits = Object.values(waiting).some((n) => n > 0);
  if (ships.length === 0 && !waits) return null;
  return (
    <section className="panel quench-yards">
      <img className="story-art panel-art" src={storyImage('quenchYards') ?? ''} alt="" />
      <h3>{t('trade.quench')}</h3>
      <p>{t(open ? 'trade.quench.body' : 'trade.quench.closed')}</p>
      {open && (
        <ul className="compact">
          {ships.map((s) => {
            const price = shipPrice(s.id, 1, content);
            return (
              <li key={s.id}>
                <span>{unitName(s.id, 1)}</span>
                <button
                  type="button"
                  className="quiet"
                  disabled={readAccount(state).notes < price}
                  onClick={() => {
                    const error = store.dispatch({ type: 'buyShips', unit: s.id, count: 1 });
                    setMessage(error ? t(`error.${error}`) : t('trade.quench.bought'));
                  }}
                >
                  {t('trade.quench.buy', { notes: formatExact(price) })}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {waits && (
        <p className="hint">
          {t('trade.quench.waiting', { ships: formatUnits(waiting) })}{' '}
          <a href={hashFor('fleet', { mission: 'collect' })}>{t('trade.collect')}</a>
        </p>
      )}
      {message && <p className="hint">{message}</p>}
    </section>
  );
}

export function Trade() {
  const { state, planet } = useGame();
  if (campaignOver(state)) return <p>{t('error.campaignOver')}</p>;
  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('trade.title')}</h2>
        <p className="stats">{planetName(state, planet.id)}</p>
      </header>
      <AssayBoard key={planet.id} />
      <Exports />
      <Imports />
      <QuenchYards />
      <section>
        <h2 className="section-title">{t('trade.convoy')}</h2>
        <ConvoyPanel key={state.traders.convoy?.id} />
      </section>
      <section>
        <h2 className="section-title">{t('trade.contracts')}</h2>
        <Contracts />
      </section>
    </div>
  );
}

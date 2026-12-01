import { useState } from 'react';
import { RESOURCES, type ResourceId } from '@slow-matter/content';
import {
  convoyRaidForecast,
  countsValue,
  contractView,
  exchangeFor,
  exchangeQuote,
  feePercent,
  resourcesAt,
  shiftAt,
  type ConvoyOffer,
  type Contract,
} from '@slow-matter/core';
import { Cost } from '../components/Cost';
import { Icon } from '../components/Icon';
import { planetName } from '../components/reportText';
import { useGame } from '../game/hooks';
import { formatCoords, formatDuration, formatNumber, formatUnits, formatWhen } from '../format';
import { content, t, unitName } from '../i18n';
import { hashFor } from './screens';
import { NumberInput } from '../components/NumberInput';

const resourceName = (r: ResourceId) => t(`resource.${r}`);

/** Whether a consignment can be met, in one line and one state (USABILITY_PLAN.md 1.7). */
function Feasibility({ contract }: { contract: Contract }) {
  const { state } = useGame();
  const v = contractView(state, contract, content);
  const resource = resourceName(contract.resource).toLowerCase();
  return (
    <span className="feasibility">
      <span className={`tag state-${v.state}`}>{t(`trade.state.${v.state}`)}</span>{' '}
      {v.bestPlanet
        ? t('trade.feasible', {
            planet: planetName(state, v.bestPlanet),
            percent: Math.floor((v.held * 100) / Math.max(1, contract.amount)),
            resource,
            space: formatNumber(v.cargoSpace),
            oneWay: v.oneWaySeconds === null ? '-' : formatDuration(v.oneWaySeconds),
          })
        : ''}{' '}
      {v.paysPercentOfExchange !== null &&
        t('trade.pays', { times: (v.paysPercentOfExchange / 100).toFixed(1) })}{' '}
      {t('trade.wholeOnly')}
    </span>
  );
}

function Exchange() {
  const { state, planet, store } = useGame();
  const [sell, setSell] = useState<ResourceId>('metal');
  const [buy, setBuy] = useState<ResourceId>('crystal');
  const [amount, setAmount] = useState(1000);
  const [message, setMessage] = useState<string | null>(null);
  const have = resourcesAt(planet, state.time);
  const same = sell === buy;
  const quote = same ? null : exchangeQuote(state, planet, sell, buy, amount, content);
  const [want, setWant] = useState(0);
  // The rate in words: what a round thousand buys here, fee included.
  const rate = same ? null : exchangeQuote(state, planet, sell, buy, 1000, content);

  return (
    <section className="panel">
      <h3>{t('trade.exchange')}</h3>
      <p className="hint">
        {t('trade.fee', { percent: feePercent(state, planet, content) })}
        {state.time < state.traders.feeRaisedUntil &&
          ` ${t('trade.feeRaised', { time: formatDuration(state.traders.feeRaisedUntil - state.time) })}`}
      </p>
      <dl className="threat">
        {RESOURCES.map((r) => (
          <div key={r}>
            <dt>
              <Icon name={`resource/${r}`} /> {resourceName(r)}
            </dt>
            <dd>
              {t('trade.price', {
                percent: (1000 + shiftAt(state.traders.shifts[r], state.time, content)) / 10,
              })}
            </dd>
          </div>
        ))}
      </dl>
      <div className="inline-fields">
        <label>
          {t('trade.sell')}
          <select
            value={sell}
            onChange={(e) => {
              setSell(e.target.value as ResourceId);
            }}
          >
            {RESOURCES.map((r) => (
              <option key={r} value={r}>
                {resourceName(r)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('trade.amount')}
          <NumberInput max={have[sell]} value={amount} onValue={setAmount} />
        </label>
        <label>
          {t('trade.need', { resource: resourceName(buy).toLowerCase() })}
          <NumberInput
            value={want}
            onValue={(v) => {
              setWant(v);
              const n = same ? null : exchangeFor(state, planet, sell, buy, v, content);
              if (n !== null) setAmount(n);
            }}
          />
        </label>
        <label>
          {t('trade.buy')}
          <select
            value={buy}
            onChange={(e) => {
              setBuy(e.target.value as ResourceId);
            }}
          >
            {RESOURCES.map((r) => (
              <option key={r} value={r}>
                {resourceName(r)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="chips">
        {[25, 50, 100].map((pct) => (
          <button
            key={pct}
            type="button"
            className="quiet"
            onClick={() => {
              setAmount(Math.floor((have[sell] * pct) / 100));
            }}
          >
            {pct === 100 ? t('shipyard.max') : `${String(pct)}%`}
          </button>
        ))}
      </div>
      {rate && (
        <p className="hint">
          {t('trade.rate', {
            buys: formatNumber(rate.receive),
            buy: resourceName(buy).toLowerCase(),
            sell: resourceName(sell).toLowerCase(),
            fee: rate.feePercent,
          })}
        </p>
      )}
      {quote && (
        <p className="hint">
          {t('trade.after', {
            left: formatNumber(Math.max(0, have[sell] - amount)),
            sell: resourceName(sell).toLowerCase(),
            sellPrice: (1000 + quote.shiftsAfter[sell]) / 10,
            buyPrice: (1000 + quote.shiftsAfter[buy]) / 10,
            buy: resourceName(buy).toLowerCase(),
          })}
        </p>
      )}
      {want > 0 && !same && exchangeFor(state, planet, sell, buy, want, content) === null && (
        <p className="blocked">{t('trade.cannotBuy', { amount: formatNumber(want) })}</p>
      )}
      {quote && (
        <p className="hint">
          {t('trade.quote', {
            amount: formatNumber(amount),
            sell: resourceName(sell).toLowerCase(),
            receive: formatNumber(quote.receive),
            buy: resourceName(buy).toLowerCase(),
          })}
        </p>
      )}
      {message && <p className="blocked">{message}</p>}
      <button
        type="button"
        className="primary"
        disabled={same || amount < 1 || amount > have[sell]}
        onClick={() => {
          const error = store.dispatch({
            type: 'exchange',
            planetId: planet.id,
            sell,
            buy,
            amount,
          });
          setMessage(error ? t(`error.${error}`) : null);
        }}
      >
        <Icon name="nav/trade" />
        {t('trade.confirm')}
      </button>
    </section>
  );
}

function Offer({ offer }: { offer: ConvoyOffer }) {
  const { state, store } = useGame();
  const convoy = state.traders.convoy;
  const planet = convoy ? state.planets[convoy.planetId] : undefined;
  const [amount, setAmount] = useState(offer.kind === 'swap' ? offer.max : 0);
  const [message, setMessage] = useState<string | null>(null);
  if (!planet) return null;
  const have = resourcesAt(planet, state.time);
  const accept = () => {
    const error = store.dispatch({ type: 'acceptOffer', offerId: offer.id, amount });
    setMessage(error ? t(`error.${error}`) : null);
  };
  return (
    <li className="panel offer">
      {offer.kind === 'swap' && (
        <>
          <h4>{t('trade.offer.swap')}</h4>
          <p className="description">
            {t('trade.offer.swapText', {
              sell: resourceName(offer.sell).toLowerCase(),
              buy: resourceName(offer.buy).toLowerCase(),
              max: formatNumber(offer.max),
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
              count: formatNumber(offer.count),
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
              ships: formatUnits(offer.ships),
              hours: content.traders.mercenaryHours,
            })}
          </p>
          <Cost cost={offer.cost} have={have} />
        </>
      )}
      {message && <p className="blocked">{message}</p>}
      <button type="button" onClick={accept}>
        <Icon name="ui/confirm" />
        {t('trade.accept')}
      </button>
    </li>
  );
}

function ConvoyPanel() {
  const { state, store } = useGame();
  const [message, setMessage] = useState<string | null>(null);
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
        {t('trade.convoyAt', {
          convoy: t(convoy.nameKey),
          planet: planetName(state, convoy.planetId),
          time: formatDuration(convoy.leaveAt - state.time),
        })}
      </p>
      {convoy.offers.length === 0 ? (
        <p className="empty">{t('trade.noOffers')}</p>
      ) : (
        <ul className="offers">
          {convoy.offers.map((o) => (
            <Offer key={o.id} offer={o} />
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
                ours: formatNumber(countsValue(forecast.attackerLost, content)),
                theirs: formatNumber(countsValue(forecast.defenderLost, content)),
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
  const contracts = state.traders.contracts;
  if (contracts.length === 0) return <p className="empty">{t('trade.noContracts')}</p>;
  return (
    <ul className="compact">
      {contracts.map((c) => (
        <li key={c.id}>
          <span>
            {c.special
              ? `${t('trade.meeting', { target: formatCoords(c.target) })} ${formatNumber(c.amount)} ${resourceName(c.resource).toLowerCase()}.`
              : t('trade.contract', {
                  amount: formatNumber(c.amount),
                  resource: resourceName(c.resource).toLowerCase(),
                  target: formatCoords(c.target),
                  reward: formatNumber(c.reward.amount),
                  rewardResource: resourceName(c.reward.resource).toLowerCase(),
                })}
          </span>
          <span className="queue-time">
            <Icon name="ui/timer" />
            {c.special ? '-' : formatWhen(state, c.deadline - state.time)}
          </span>
          {!c.special && <Feasibility contract={c} />}
          <a
            className="button quiet"
            href={hashFor('fleet', {
              mission: 'deliver',
              system: c.target.system,
              slot: c.target.slot,
            })}
          >
            {t('galaxy.deliver')}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Trade() {
  const { state, planet } = useGame();
  return (
    <div className="screen">
      <header className="screen-header">
        <h2>{t('trade.title')}</h2>
        <p className="stats">{planetName(state, planet.id)}</p>
      </header>
      <Exchange />
      <section>
        <h2 className="section-title">{t('trade.convoy')}</h2>
        <ConvoyPanel />
      </section>
      <section>
        <h2 className="section-title">{t('trade.contracts')}</h2>
        <Contracts />
      </section>
    </div>
  );
}

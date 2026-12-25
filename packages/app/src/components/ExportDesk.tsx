import {
  type exportQuote,
  exportProceeds,
  forgeByTreaty,
  freightFee,
  pactSupport,
  lotReady,
  passageNotes,
  readAccount,
  type ResourceAmounts,
} from '@slow-matter/core';
import { useGame } from '../game/hooks';
import { formatExact, formatUnits } from '../format';
import { content, t } from '../i18n';
import { storyImage } from './storyArt';

/**
 * The export desk in the Fleet form: who buys, what they pay and in what, the risk, and what the
 * founder gives up by selling outside Lambda's list (docs/story wave 6).
 */
export function ExportDesk(props: {
  quote: ReturnType<typeof exportQuote>;
  buyer: 'lambda' | 'independent';
  setBuyer: (b: 'lambda' | 'independent') => void;
  passage: boolean;
  setPassage: (v: boolean) => void;
  carryLot: boolean;
  setCarryLot: (v: boolean) => void;
  cargo: ResourceAmounts;
}) {
  const { state } = useGame();
  const q = props.quote;
  const broken = state.charter.standing === 'broken';
  const proceeds = (b: 'lambda' | 'independent') =>
    formatExact(exportProceeds(state, props.cargo, b, content));
  const passage = passageNotes(props.cargo, content, state);
  const saving = passageNotes(props.cargo, content) - passage;
  const notes = readAccount(state).notes;
  // Before the break, selling outside the list is what Lambda's impound order answers.
  const art = storyImage(
    props.buyer === 'independent' && !broken ? 'impoundOrder' : 'registryExit',
  );
  return (
    <div className="export-desk">
      {art && <img className="story-art desk-art" src={art} alt="" />}
      <div className="mission-choices">
        {(['lambda', 'independent'] as const).map((b) => (
          <button
            key={b}
            type="button"
            className={props.buyer === b ? 'selected' : undefined}
            aria-pressed={props.buyer === b}
            disabled={b === 'lambda' && broken}
            onClick={() => {
              props.setBuyer(b);
            }}
          >
            {t(`export.buyer.${b}`)}
          </button>
        ))}
      </div>
      <p className="hint">
        {t(`export.terms.${props.buyer}`, {
          proceeds: proceeds(props.buyer),
        })}
      </p>
      <p className="hint">
        {t('export.quote', {
          gross: formatExact(q.gross),
          fee: formatExact(q.fee),
          passage: formatExact(q.passage),
          quench: formatExact(q.quench),
          vale: formatExact(q.vale),
          lot: formatExact(q.lot),
        })}
      </p>
      <p>
        <strong>{t('export.net', { net: formatExact(q.net) })}</strong>{' '}
        {t('export.room', {
          room: formatExact(q.room),
          reserved: formatExact(q.reserved),
          fuel: formatExact(q.fuel),
        })}
      </p>
      {props.buyer === 'independent' && (
        <>
          <p className="hint">
            {q.orrel && t('export.risk')} {q.lambda ? t('export.lambdaStop') : t('export.local')}
          </p>
          {q.qualifies && <p className="hint">{t('export.qualifies')}</p>}
          {q.canPay && (
            <label>
              <input
                type="checkbox"
                checked={props.passage}
                disabled={!props.passage && notes < passage}
                onChange={(e) => {
                  props.setPassage(e.target.checked);
                }}
              />{' '}
              {saving > 0 && t('export.anik', { saved: formatExact(saving) })}{' '}
              {t('export.passage', {
                notes: formatExact(passage),
                have: formatExact(notes),
              })}
            </label>
          )}
        </>
      )}
      {props.buyer === 'independent' && <PactLines />}
      {lotReady(state) && (
        <label>
          <input
            type="checkbox"
            checked={props.carryLot}
            onChange={(e) => {
              props.setCarryLot(e.target.checked);
            }}
          />{' '}
          {t('export.carryLot', {
            amount: formatExact(content.leads.lotMetal),
            fee: formatExact(freightFee(content)),
          })}
        </label>
      )}
    </div>
  );
}

/** Kit's forecast of what the pacts in force add to an independent run (3.0). */
function PactLines() {
  const { state } = useGame();
  const support = pactSupport(state, content);
  const parts = [
    ...(Object.keys(support.escort).length > 0
      ? [t('export.pacts.escort', { ships: formatUnits(support.escort) })]
      : []),
    ...(support.convoy ? [t('export.pacts.convoy')] : []),
    ...(support.fuelBack ? [t('export.pacts.fuel')] : []),
  ];
  return (
    <>
      {parts.length > 0 && <p className="hint">{t('export.pacts', { list: parts.join('; ') })}</p>}
      {forgeByTreaty(state) && <p className="hint">{t('export.pacts.treaty')}</p>}
    </>
  );
}

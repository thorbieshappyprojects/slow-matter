import { RESOURCES, type Content, type Ratio } from '@slow-matter/content';
import { cloneState } from './clone';
import { difficultyOf, recompute, settle } from './economy';
import { fail, type CommandResult } from './errors';
import { schedule, unschedule } from './events';
import { floorToNumber, product } from './fraction';
import { equipColony } from './houses';
import { compose, discover, houseColonyAt, mapSlot, planetAt, baseAt, regionOf } from './map';
import { createHostileArrival, empireDayValue, pirateCombatLevel, playerPlanets } from './pirates';
import { closeItem, storyBeat } from './story';
import { stillComposition, vigilStrength } from './vigil';
import {
  seatOf,
  type Ending,
  type EventOf,
  type GameState,
  type HostileFleet,
  type HouseColony,
  type Planet,
} from './state';

/**
 * The finale (CAMPAIGN.md sections 8 and 9, step 7c): the Commitment rises a step a day, the seats
 * wear down, the player chooses one entry, and its last operation is played out. There is no
 * deadline and nothing can be failed for good.
 */

const HOUR = 3600;

const ENDINGS: readonly Ending[] = ['cap', 'raise', 'sail'];
const EPILOGUE_SENDERS = ['Log', 'Quench', 'Assay', 'Note', 'Chair'] as const;

/** The player's seat at Forge, if held. */
function forgeHeld(state: GameState): Planet | undefined {
  return Object.values(state.planets).find((p) => seatOf(p.nameKey) === 'forge' && !p.occupation);
}

function charterWorld(state: GameState): Planet | undefined {
  return Object.values(state.planets).find((p) => p.homeworld);
}

/** The choice opens with the Registry record and Forge held, until an entry is chosen. */
export function choiceOpen(state: GameState): boolean {
  return (
    state.vigil.ending === null &&
    state.story.records.includes('registry') &&
    forgeHeld(state) !== undefined
  );
}

/** The share of their original defence the seats keep at a step: down evenly to the floor at 5. */
function seatShare(state: GameState, content: Content, step: number): Ratio {
  const floor = difficultyOf(state, content).seatsAtStep5;
  const steps = content.vigil.commitment.steps;
  return {
    num: steps * floor.den - step * (floor.den - floor.num),
    den: steps * floor.den,
  };
}

/** Wears both seats down to their share for this step, forces and stock alike. Losses stay. */
function wearSeats(draft: GameState, content: Content, step: number): number {
  const share = seatShare(draft, content, step);
  for (const colony of Object.values(draft.houses.colonies)) {
    if (seatOf(colony.nameKey) === null) continue;
    const full: HouseColony = {
      ...colony,
      ships: {},
      defences: {},
      stock: { metal: 0, crystal: 0, fuel: 0 },
    };
    equipColony(full, content);
    for (const [id, n] of Object.entries(full.ships)) {
      const keep = floorToNumber(product(n, share));
      const now = colony.ships[id] ?? 0;
      if (Math.min(now, keep) > 0) colony.ships[id] = Math.min(now, keep);
      else Reflect.deleteProperty(colony.ships, id);
    }
    for (const [id, n] of Object.entries(full.defences)) {
      const keep = floorToNumber(product(n, share));
      const now = colony.defences[id] ?? 0;
      if (Math.min(now, keep) > 0) colony.defences[id] = Math.min(now, keep);
      else Reflect.deleteProperty(colony.defences, id);
    }
    for (const r of RESOURCES)
      colony.stock[r] = Math.min(colony.stock[r], floorToNumber(product(full.stock[r], share)));
    Reflect.deleteProperty(draft.intel, `${String(colony.system)}:${String(colony.slot)}`);
  }
  return Math.floor((share.num * 100) / share.den);
}

function applyStep(draft: GameState, content: Content, step: number): void {
  draft.vigil.commitmentStep = step;
  const percent = wearSeats(draft, content, step);
  storyBeat(draft, content, `rising${String(step)}`, { figure: percent });
}

function startCommitment(draft: GameState, content: Content): void {
  for (const id of ['commitmentQuench', 'commitmentLambda', 'commitmentAssay', 'commitmentLog'])
    storyBeat(draft, content, id);
  applyStep(draft, content, 1);
  schedule(draft, {
    kind: 'commitmentStep',
    time: draft.time + content.vigil.commitment.stepHours * HOUR,
  });
}

/** Every 24 hours: one step more, up to five. It holds while the choice is open. */
export function commitmentStep(
  draft: GameState,
  _event: EventOf<'commitmentStep'>,
  content: Content,
): void {
  const c = content.vigil.commitment;
  if (draft.vigil.operationDone || draft.vigil.ending !== null) return;
  if (!choiceOpen(draft) && draft.vigil.commitmentStep < c.steps)
    applyStep(draft, content, draft.vigil.commitmentStep + 1);
  if (draft.vigil.commitmentStep < c.steps || choiceOpen(draft))
    schedule(draft, { kind: 'commitmentStep', time: draft.time + c.stepHours * HOUR });
}

/** Whether finaleCheck would change anything: commands clone before it runs. */
export function finaleDue(state: GameState): boolean {
  const v = state.vigil;
  const sent = state.story.sent;
  return (
    (state.story.act >= 6 && v.commitmentStep === 0 && !v.operationDone && v.ending === null) ||
    (state.story.records.includes('registry') && !state.story.records.includes('notebook2')) ||
    (forgeHeld(state) !== undefined && !sent.includes('forge')) ||
    (choiceOpen(state) && !sent.includes('beforeChoice'))
  );
}

/**
 * After every event and command: the Commitment begins with act 6, Registry and Forge send what
 * they send, and the previous holder writes once the choice opens. Mutates.
 */
export function finaleCheck(draft: GameState, content: Content): void {
  const v = draft.vigil;
  if (draft.story.act >= 6 && v.commitmentStep === 0 && !v.operationDone && v.ending === null)
    startCommitment(draft, content);
  if (draft.story.records.includes('registry') && !draft.story.records.includes('notebook2')) {
    draft.story.records = [...draft.story.records, 'notebook2'];
    storyBeat(draft, content, 'registryAssay');
    storyBeat(draft, content, 'registryLog');
  }
  const forge = forgeHeld(draft);
  if (forge) storyBeat(draft, content, 'forge', { planetId: forge.id });
  if (choiceOpen(draft)) storyBeat(draft, content, 'beforeChoice');
}

// --- The last operation -------------------------------------------------------------------------

function strikeAt(draft: GameState, content: Content, target: Planet, share: Ratio): void {
  const d = difficultyOf(draft, content);
  const value = floorToNumber(product(vigilStrength(draft, content), share));
  const ships = compose(stillComposition(draft, content, value), value, content);
  if (Object.keys(ships).length === 0) ships[content.vigil.units[0]?.id ?? 'lesserStill'] = 1;
  const hours = Math.max(content.vigil.operations.warningHours, d.strikeWarningHours);
  createHostileArrival(
    draft,
    content,
    {
      kind: 'vigil',
      house: null,
      region: regionOf(target.system, content),
      target: target.id,
      ships,
      value,
      combatResearch: pirateCombatLevel(draft, content),
      launchStockValue: 0,
      operation: true,
    },
    hours * HOUR,
  );
}

const ONE: Ratio = { num: 1, den: 1 };

/** Launches the strike the operation needs now: Cap it at Forge, Raise the anchors at home. */
function launchOperationStrike(draft: GameState, content: Content): void {
  const op = draft.vigil.operation;
  const o = content.vigil.operations;
  if (!op) return;
  if (draft.vigil.ending === 'cap') {
    const forge = forgeHeld(draft);
    if (!forge) return;
    strikeAt(draft, content, forge, op.halves === 0 ? ONE : o.capSecondShare);
  } else if (draft.vigil.ending === 'raise') {
    const home = charterWorld(draft);
    const share = o.raiseShares[Math.min(op.attempt - 1, o.raiseShares.length - 1)] ?? ONE;
    if (home) strikeAt(draft, content, home, share);
  }
}

/** Where the Floor surfaces: the outermost empty slot of the last system. */
function floorSite(state: GameState, content: Content): { system: number; slot: number } {
  const system = content.planets.systems;
  for (let slot = content.planets.slotsPerSystem; slot >= 1; slot--) {
    const c = { system, slot };
    if (mapSlot(state, content, c).kind !== 'empty') continue;
    if (planetAt(state, c) || houseColonyAt(state, c) || baseAt(state, c)) continue;
    return c;
  }
  return { system, slot: content.planets.slotsPerSystem };
}

/** The player chooses an entry, once. Its last operation starts at once. */
export function chooseEnding(state: GameState, ending: Ending, content: Content): CommandResult {
  if (!ENDINGS.includes(ending)) return fail('unknownEnding');
  if (state.vigil.ending !== null) return fail('choiceMade');
  if (!choiceOpen(state)) return fail('choiceNotOpen');
  const draft = cloneState(state);
  draft.vigil.ending = ending;
  draft.vigil.operation = { attempt: 1, halves: 0 };
  unschedule(draft, (e) => e.kind === 'commitmentStep');
  if (ending === 'sail') {
    const o = content.vigil.operations;
    const value = floorToNumber(product(vigilStrength(draft, content), o.floorValue));
    const site = floorSite(draft, content);
    draft.vigil.floor = {
      ...site,
      ships: compose(stillComposition(draft, content, value, true), value, content),
    };
    discover(draft, site.system);
    // Strikes go on by the rules of the last step until the Floor falls.
    draft.vigil.commitmentStep = content.vigil.commitment.steps;
  } else {
    launchOperationStrike(draft, content);
  }
  return { ok: true, state: draft };
}

/** A strike of the operation has been met. A draw counts for the player. */
export function operationResult(
  draft: GameState,
  hostile: HostileFleet,
  outcome: 'attacker' | 'defender' | 'draw' | null,
  content: Content,
): void {
  const op = draft.vigil.operation;
  if (!hostile.operation || !op || draft.vigil.operationDone) return;
  const held = outcome !== null && outcome !== 'attacker';
  const retry = () => {
    op.attempt += 1;
    schedule(draft, {
      kind: 'operationStrike',
      time: draft.time + content.vigil.operations.retryHours * HOUR,
    });
  };
  if (draft.vigil.ending === 'cap') {
    if (!held) {
      retry();
      return;
    }
    op.halves += 1;
    if (op.halves >= 2) finishOperation(draft, content);
    else launchOperationStrike(draft, content);
    return;
  }
  if (draft.vigil.ending === 'raise') {
    if (held) finishOperation(draft, content);
    else retry();
  }
}

export function operationStrike(
  draft: GameState,
  _event: EventOf<'operationStrike'>,
  content: Content,
): void {
  if (draft.vigil.operationDone) return;
  launchOperationStrike(draft, content);
}

/** A player fleet has won at the Floor: Sail it is done. */
export function floorBroken(draft: GameState, content: Content): void {
  draft.vigil.floor = null;
  finishOperation(draft, content);
}

/** The ending is played out: epilogues, the last chapter, and the sandbox rules. Mutates. */
function finishOperation(draft: GameState, content: Content): void {
  const v = draft.vigil;
  const ending = v.ending;
  if (!ending || v.operationDone) return;
  v.operationDone = true;
  v.operation = null;
  v.commitmentStep = 0;
  // No stills, ever, in any of the three.
  unschedule(
    draft,
    (e) =>
      e.kind === 'vigilCheck' ||
      e.kind === 'vigilWorld' ||
      e.kind === 'commitmentStep' ||
      e.kind === 'operationStrike',
  );
  for (const h of Object.values(draft.hostiles).filter((x) => x.kind === 'vigil')) {
    Reflect.deleteProperty(draft.hostiles, h.id);
    unschedule(
      draft,
      (e) => (e.kind === 'hostileArrive' || e.kind === 'hostileReview') && e.hostileId === h.id,
    );
  }
  const name = ending.charAt(0).toUpperCase() + ending.slice(1);
  const worlds = playerPlanets(draft).length;
  for (const sender of EPILOGUE_SENDERS)
    storyBeat(draft, content, `epilogue${name}${sender}`, { figure: worlds });
  for (const n of Object.keys(draft.story.openItems)) closeItem(draft, Number(n), 'ending');
  draft.story.act = 7;
  draft.story.actBegan = {
    ...draft.story.actBegan,
    7: { time: draft.time, cause: 'ending', target: null },
  };
  // Each ending shows in the next ordinary report (S17). The Open Seam: the first instrument
  // entry after it says the log is whole.
  if (ending === 'raise')
    storyBeat(draft, content, 'entriesComplete', { figure: 201, figure2: draft.story.entry + 1 });

  const s = content.vigil.sandbox;
  if (ending === 'sail') {
    // Three days of the empire's production, as value, delivered home beyond capacity.
    const home = charterWorld(draft);
    if (home) {
      settle(home, draft.time);
      const value = empireDayValue(draft, content) * s.sailPayoutDays;
      const w = content.economy.valueWeights;
      for (const r of RESOURCES)
        home.stocks[r].amount += floorToNumber(
          product(value, s.sailPayoutSplit[r], { num: w[r].den, den: w[r].num }),
        );
      recompute(draft, home, content);
    }
  }
  if (ending === 'cap') {
    // Quench withdraws: its conquests end.
    for (const h of Object.values(draft.hostiles).filter(
      (x) => x.kind === 'conquest' && x.house === 'quench',
    )) {
      Reflect.deleteProperty(draft.hostiles, h.id);
      unschedule(
        draft,
        (e) => (e.kind === 'conquestStage' || e.kind === 'hostileArrive') && e.hostileId === h.id,
      );
    }
  }
}

import {
  collectionReserve,
  pairValue,
  planetList,
  resourcesAt,
  charterView,
  readAccount,
  type Command,
  type Content,
  type GameState,
  type Planet,
  type ReserveLine,
} from '@slow-matter/core';

const ORE = ['metal', 'crystal'] as const;
const HOUR = 3600;

function output(p: Planet, seconds: number) {
  const produced = (r: 'metal' | 'crystal') =>
    Math.floor((Math.max(0, p.stocks[r].ratePerHour) * seconds) / HOUR);
  return { metal: produced('metal'), crystal: produced('crystal') };
}

/** Only move an estimated bill when another port can cover more of it. The
 * current port can use its existing savings, which cannot travel with the bill. */
function betterPort(state: GameState, content: Content, row: ReserveLine, seconds: number) {
  function coverage(p: Planet) {
    const future = output(p, seconds);
    const stock = resourcesAt(p, state.time);
    const ore = (r: 'metal' | 'crystal') =>
      Math.min(row.required[r], stock[r] + future[r] + (p.id === row.planetId ? row.saved[r] : 0));
    return pairValue({ metal: ore('metal'), crystal: ore('crystal') }, content);
  }
  const port = state.planets[row.planetId];
  const current = port && !port.occupation ? coverage(port) : 0;
  if (current >= pairValue(row.required, content)) return;
  let best = current;
  let candidate: string | undefined;
  for (const p of planetList(state)) {
    if (p.occupation || p.id === row.planetId) continue;
    const score = coverage(p);
    if (score > best) {
      best = score;
      candidate = p.id;
    }
  }
  return candidate;
}

/** One decision at a time. Re-read stock after changing ports or reserving ore. */
export function manageCollections(
  read: () => GameState,
  content: Content,
  apply: (command: Command) => boolean,
) {
  let s = read();
  if (s.charter.standing === 'broken' || s.charter.refusePickup || s.campaign.ending) return;
  const view = charterView(s, content);
  if (view.arrears && readAccount(s).notes > 0) apply({ type: 'payArrearsNotes' });
  s = read();
  let plan = collectionReserve(s, content);
  const remaining = plan.pickupAt - s.time;
  let line = plan.rows[0];
  if (line && !view.manifestOpen && !line.onTrack) {
    const id = betterPort(s, content, line, remaining);
    if (id && apply({ type: 'setPickupPlanet', planetId: id })) {
      s = read();
      plan = collectionReserve(s, content);
      line = plan.rows[0];
    }
  }
  const port = line && s.planets[line.planetId];
  if (line && port && !port.occupation) {
    if (view.manifestOpen) {
      const stock = resourcesAt(port, s.time);
      if (ORE.some((r) => line.required[r] > line.saved[r] && stock[r] > 0))
        apply({ type: 'makeUpDelivery', planetId: port.id });
    }
    const refreshed = collectionReserve(read(), content);
    const bill = refreshed.rows[0];
    if (bill && !read().charter.fillReserve) {
      const future = output(port, remaining);
      // Allow a 10% margin for production changes. If even full production would fall
      // short, commit the stores too. fillReserve ends automatically at pickup.
      const percent = Math.max(
        plan.safe,
        ...ORE.map((r) =>
          Math.ceil((110 * Math.max(0, bill.required[r] - bill.saved[r])) / Math.max(1, future[r])),
        ),
      );
      if (percent > 100) apply({ type: 'fillReserve' });
      else if (percent > plan.percent || (percent === plan.safe && plan.percent > plan.safe))
        apply({ type: 'setReserve', percent: percent === plan.safe ? null : percent });
    }
  }
  // Arrears can be repaid locally at other working worlds, even when the
  // manifest can only be loaded at the named port. Protect the current bill.
  if (view.arrears) {
    for (const p of planetList(read())) {
      const state = read();
      const ch = charterView(state, content);
      if (!ch.arrears) break;
      if (
        p.occupation ||
        (p.id === plan.port && collectionReserve(state, content).secured < plan.bill)
      )
        continue;
      const owing = state.charter.arrears;
      const have = resourcesAt(p, state.time);
      if (ORE.some((r) => have[r] > 0 && owing.royalty[r] + owing.loan[r] > 0))
        apply({ type: 'makeUpDelivery', planetId: p.id });
    }
  }
}

/** Additional ore needed beyond current stores, inbound cargo and even
 * 100% of local production. Incoming cargo must arrive before collection. */
export function collectionShortage(s: GameState, content: Content) {
  if (s.charter.standing === 'broken' || s.charter.refusePickup || s.campaign.ending) return;
  const plan = collectionReserve(s, content);
  const row = plan.rows[0];
  if (!row || row.onTrack) return;
  const port = s.planets[row.planetId];
  if (!port || port.occupation) return;
  const future = output(port, plan.pickupAt - s.time);
  const need = { metal: row.gap.metal - future.metal, crystal: row.gap.crystal - future.crystal };
  for (const f of Object.values(s.fleets)) {
    if (
      f.phase !== 'outbound' ||
      f.arriveAt >= plan.pickupAt ||
      f.target.system !== port.system ||
      f.target.slot !== port.slot ||
      (f.mission !== 'transport' && f.mission !== 'station')
    )
      continue;
    for (const r of ORE) need[r] -= f.cargo[r];
  }
  if (need.metal <= 0 && need.crystal <= 0) return;
  return {
    port,
    deadline: plan.pickupAt,
    metal: Math.max(0, need.metal),
    crystal: Math.max(0, need.crystal),
  };
}

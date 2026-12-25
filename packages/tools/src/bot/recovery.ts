import type { Content } from '@slow-matter/content';
import { openingRaidRecord, campaignOver } from '@slow-matter/core';
import { Bot, SESSIONS } from './model';

const DAY = 86400;

/** Counterfactual for the balance tools only. The game and other runs share no mutable settings. */
export class RecoveryBot extends Bot {
  constructor(
    seed: number,
    difficulty: string,
    content: Content,
    policy: 'expansion' | 'freight' | 'fleet',
    extraHours: number,
    activeCollections = true,
  ) {
    // Override the live bonus rather than stacking a second pause on Brutal.
    const variant = {
      ...content,
      settings: {
        ...content.settings,
        difficulties: content.settings.difficulties.map((d) =>
          d.id === difficulty ? { ...d, openingRaidRecoveryHours: extraHours } : d,
        ),
      },
    };
    super(seed, difficulty, variant, policy, false, activeCollections);
  }
}

/** A follow-up can resume at the previous end-of-day observation. Taking a
 * weekly reading never adds a session or advances a finished campaign. */
export function recoveryRun(bot: RecoveryBot, days: number, followUp = false) {
  for (let day = bot.state.time / DAY; day < days && !campaignOver(bot.state); day++) {
    for (const offset of SESSIONS) {
      bot.advanceTo(day * DAY + offset);
      bot.session();
    }
    bot.advanceTo((day + 1) * DAY);
    bot.scanInbox();
    if (!followUp && bot.tally.firstColonyAt !== null) break;
  }
  const { losses, triggers } = openingRaidRecord(bot.state);
  const last = followUp ? bot.row(days) : null;
  const receipt =
    last && bot.state.inbox.find((r) => r.kind === 'collectionReceipt' && r.time === days * DAY);
  const pickup = receipt?.kind === 'collectionReceipt' ? receipt : null;
  return {
    first: bot.tally.firstColonyAt === null ? null : bot.tally.firstColonyAt / DAY,
    triggers,
    losses,
    second: followUp ? (bot.campaignTimes.secondColony ?? null) : null,
    military: last?.militaryValue ?? null,
    fleet: last?.fleetValue ?? null,
    defences: last?.defenceValue ?? null,
    playable: last?.playable ?? null,
    worlds: last?.planets ?? null,
    production: last?.productionPerDay ?? null,
    defaults: last?.collectionDefaults ?? null,
    paid: last?.collectionPaid ?? null,
    arrears: last?.collectionArrears ?? null,
    pickupPaid: pickup ? pickup.royaltyValue + pickup.loanValue : null,
    carried: pickup?.carried ?? null,
    pickupArrears: pickup?.arrears ?? null,
    ending: bot.state.campaign.ending?.kind ?? null,
    endingDay: bot.state.campaign.ending ? bot.state.campaign.ending.at / DAY : null,
  };
}

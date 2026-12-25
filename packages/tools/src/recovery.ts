import { loadContent } from '@slow-matter/content';
import { RecoveryBot, recoveryRun } from './bot/recovery';

const content = loadContent();
const args = process.argv.slice(2);
const weekly = args.at(-1) === '--weekly';
if (weekly) args.pop();
const [start = 151, count = 100, horizon = 20, difficulty, strategy, collections = 'active'] = args;
const followUp = weekly || Number(horizon) > 20;
if (
  args.length > 6 ||
  ![start, count, horizon].every((n) => Number.isSafeInteger(Number(n))) ||
  Number(count) < 1 ||
  Number(horizon) < 1 ||
  (difficulty &&
    difficulty !== 'all' &&
    !content.settings.difficulties.some((d) => d.id === difficulty)) ||
  !['active', 'passive'].includes(collections) ||
  (strategy && !['expansion', 'freight', 'fleet', 'all'].includes(strategy))
) {
  throw new Error(
    'Expected start seed, number of seeds, days, optional difficulty (id or all), policy (expansion, freight, fleet or all) and collections (active or passive), optionally followed by --weekly',
  );
}
const checkpoints: number[] = [];
if (weekly) for (let d = 7; d < Number(horizon); d += 7) checkpoints.push(d);
checkpoints.push(Number(horizon));
console.log(
  'policy,difficulty,seed,horizon,extra_hours,first_day,losses,triggers,second_day,military_at_horizon,collections,playable,ending,ending_day,worlds,production,fleet,defences,defaults,paid,arrears,pickup_paid,carried,arrears_at_pickup',
);
for (const { id } of content.settings.difficulties) {
  if (difficulty && difficulty !== 'all' && difficulty !== id) continue;
  for (const policy of ['expansion', 'freight', 'fleet'] as const) {
    if (strategy && strategy !== 'all' && strategy !== policy) continue;
    for (let seed = Number(start); seed < Number(start) + Number(count); seed++) {
      for (const extra of [0, 8]) {
        const bot = new RecoveryBot(seed, id, content, policy, extra, collections === 'active');
        for (const day of checkpoints) {
          const run = recoveryRun(bot, day, followUp);
          console.log(
            [
              policy,
              id,
              seed,
              day,
              extra,
              run.first,
              run.losses,
              run.triggers,
              run.second,
              run.military,
              collections,
              run.playable,
              run.ending,
              run.endingDay,
              run.worlds,
              run.production,
              run.fleet,
              run.defences,
              run.defaults,
              run.paid,
              run.arrears,
              run.pickupPaid,
              run.carried,
              run.pickupArrears,
            ].join(','),
          );
        }
      }
    }
  }
}

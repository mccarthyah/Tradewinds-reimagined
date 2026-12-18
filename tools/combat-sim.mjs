// Reproducible comparison of opening decisions against the same opponents.
import { newGame } from '../src/core/state.js';
import { battleSetup, battleAction } from '../src/core/actions.js';

const trials = 1000;
const policies = {
  repeat: () => 'broadside',
  manoeuvre: b => b.round % 2 ? 'broadside' : 'manoeuvre',
  repair: b => b.player.hull < 30 && b.player.repairs ? 'repair' : 'broadside',
  board: b => b.enemy.hull < b.enemy.maxHull * 0.7 ? 'board' : 'broadside',
};
for (const captain of ['mara', 'idris', 'seraphine']) {
  for (const [name, decide] of Object.entries(policies)) {
    let wins = 0;
    let draws = 0;
    for (let seed = 1; seed <= trials; seed++) {
      const state = newGame(captain);
      state.rng = seed;
      const battle = battleSetup(state, 'pirate', 1);
      for (let turn = 0; state.battle && turn < 20; turn++) battleAction(state, decide(battle));
      if (state.battle) throw new Error('Battle did not finish');
      if (battle.result === 'victory') wins++;
      if (battle.result === 'drawn') draws++;
    }
    console.log(`${captain} • ${name} • ${wins} wins, ${draws} draws in ${trials} trials`);
  }
}

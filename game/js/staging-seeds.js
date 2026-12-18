// staging-seeds.js — deterministic screenshot staging. Each stage drives
// the real engine with legal greedy-bot actions from a fixed seed, so every
// photographed state is one a player can actually reach. Seeds were picked
// by scanning the engine for states that show the game at its best.

import { CARD_BY_ID } from './cards-data.js';
import { beginTurn, endTurn, isPlayable, playCardWithResonance } from './duel-rules.js';
import { DIFFICULTY_NOISE, takeGreedyTurn, telegraphQueenIntent } from './queen-ai.js';

// Cover seed 59: both dealt hands are five distinct creatures across both
// suits. Mid seed 1199: round 4, HP 17-14, six creatures on the lanes,
// Queen holding three distinct creatures plus a spell.
export const STAGE_SEEDS = { cover: 59, mid: 1199, victory: 7, defeat: 7 };

function botRound(state, playerNoise, queenNoise) {
  takeGreedyTurn(state, 'player', playerNoise);
  if (!state.winner) endTurn(state, 'player');
  if (!state.winner) {
    takeGreedyTurn(state, 'queen', queenNoise);
    if (!state.winner) {
      telegraphQueenIntent(state);
      endTurn(state, 'queen');
    }
  }
}

/** Mid-duel: three full rounds, then the player strikes a resonance pair. */
export function stageMidDuel(state) {
  beginTurn(state, 'player');
  for (let r = 0; r < 3 && !state.winner; r++) botRound(state, 0, DIFFICULTY_NOISE.storm);
  // Find a same-suit pair the player can afford and play both cards.
  const hand = state.player.hand;
  outer:
  for (let i = 0; i < hand.length; i++) {
    for (let j = 0; j < hand.length; j++) {
      if (i === j) continue;
      const a = CARD_BY_ID[hand[i]];
      const b = CARD_BY_ID[hand[j]];
      if (a.suit !== b.suit || a.cost + b.cost > state.player.energy) continue;
      if (a.kind !== 'creature' || b.kind !== 'creature') continue;
      const empty = [0, 1, 2].filter((l) => !state.board.player[l]);
      if (empty.length < 2) break outer;
      playCardWithResonance(state, 'player', i, empty[0]);
      const jNow = state.player.hand.indexOf(hand[j - (j > i ? 1 : 0)] ?? b.id);
      const secondIndex = state.player.hand.findIndex((id) => CARD_BY_ID[id].suit === a.suit && isPlayable(state, 'player', state.player.hand.indexOf(id)));
      if (secondIndex >= 0) {
        const lane2 = [0, 1, 2].find((l) => !state.board.player[l]) ?? empty[0];
        return playCardWithResonance(state, 'player', secondIndex, lane2);
      }
      break outer;
    }
  }
  return [];
}

/** Play a whole match out with bots of given strength (victory / defeat). */
export function stageFullMatch(state, playerNoise, queenNoise) {
  beginTurn(state, 'player');
  for (let guard = 0; guard < 60 && !state.winner; guard++) {
    botRound(state, playerNoise, queenNoise);
  }
  return state;
}

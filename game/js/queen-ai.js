// queen-ai.js — the Drowned Queen's brain, and the greedy bot the balance
// simulator plays on both sides. She reads the open hand (yours and hers),
// values each lane, and telegraphs her next intent honestly: the banner
// text and the execution come from the same intent object.

import { CARD_BY_ID } from './cards-data.js';
import { LANE_NAMES, cloneState, otherSide, rngAi } from './duel-state.js';
import {
  effectivePower, isPlayable, laneHomeSuit, playCardWithResonance,
  spellNeedsLane, tideModifier,
} from './duel-rules.js';

export const DIFFICULTY_NOISE = { calm: 3.0, storm: 1.6, tempest: 0.0 };

function creatureValue(state, side, lane, card, bonus = 0) {
  const power = Math.max(0, card.power + bonus + tideModifier(state, lane, card.suit, card.keyword));
  let value = power * 1.15 + card.hp * 0.5 - card.cost * 0.35;
  const foe = otherSide(side);
  const defender = state.board[foe][lane];
  if (!defender) {
    const guardUp = [0, 1, 2].some((l) => {
      const c = state.board[foe][l];
      return c && CARD_BY_ID[c.cardId].keyword === 'guard';
    });
    value += guardUp ? power * 0.25 : power * 0.75; // open lane = face damage
  } else {
    if (power >= defender.hp) value += 2.2 + effectivePower(state, foe, lane) * 0.45; // kill
    else value += power * 0.3;
    if (defender.hp > 0 && effectivePower(state, foe, lane) >= card.hp) value -= 0.8; // dies back
  }
  if (card.keyword === 'guard') value += state[side].hp < 14 ? 1.6 : 0.7;
  if (card.keyword === 'swift') value += 1.0;
  if (card.keyword === 'surge') value += card.surge === 'draw1' ? 1.1 : 0.8;
  return value;
}

function spellValue(state, side, lane, card) {
  const foe = otherSide(side);
  if (card.effect === 'laneDamage') {
    const target = state.board[foe][lane];
    if (!target) return (card.amount - 1) * 0.9 - card.cost * 0.3;
    let value = Math.min(card.amount, target.hp) * 0.8 - card.cost * 0.3;
    if (card.amount >= target.hp) value += 2.0 + effectivePower(state, foe, lane) * 0.45;
    return value;
  }
  if (card.effect === 'healDraw') {
    const missing = state[side].maxHp - state[side].hp;
    return Math.min(card.amount, missing) * 0.55 + 1.2 - card.cost * 0.3;
  }
  if (card.effect === 'floodAll') {
    let value = -card.cost * 0.3;
    for (let l = 0; l < 3; l++) {
      const target = state.board[foe][l];
      if (target) {
        value += Math.min(card.amount, target.hp) * 0.75;
        if (card.amount >= target.hp) value += 1.8 + effectivePower(state, foe, l) * 0.4;
      }
    }
    return value;
  }
  if (card.effect === 'buffAll') {
    const count = state.board[side].filter(Boolean).length;
    return count * 1.15 - card.cost * 0.3;
  }
  return 0;
}

/** Every legal play this turn with its greedy value (before noise). */
export function evaluatePlays(state, side) {
  const plays = [];
  const s = state[side];
  for (let i = 0; i < s.hand.length; i++) {
    if (!isPlayable(state, side, i)) continue;
    const card = CARD_BY_ID[s.hand[i]];
    // Combo value: second card same suit (resonance) or different (bank).
    let comboBonus = 0;
    if (state.playedThisTurn.length === 1 && !state.comboUsed) {
      const first = CARD_BY_ID[state.playedThisTurn[0]];
      comboBonus = first.suit === card.suit ? 1.5 : 0.8;
    }
    if (card.kind === 'creature') {
      for (let lane = 0; lane < 3; lane++) {
        let value = creatureValue(state, side, lane, card, comboBonus > 1 ? 2 : 0) + comboBonus;
        const existing = state.board[side][lane];
        if (existing) {
          const old = CARD_BY_ID[existing.cardId];
          value -= (effectivePower(state, side, lane) * 1.15 + existing.hp * 0.5);
          if (old.keyword === 'guard') value -= 0.7;
        }
        plays.push({ handIndex: i, lane, value, cardId: card.id });
      }
    } else if (spellNeedsLane(card)) {
      for (let lane = 0; lane < 3; lane++) {
        plays.push({ handIndex: i, lane, value: spellValue(state, side, lane, card) + comboBonus, cardId: card.id });
      }
    } else {
      plays.push({ handIndex: i, lane: -1, value: spellValue(state, side, -1, card) + comboBonus, cardId: card.id });
    }
  }
  return plays;
}

function gaussian(state) {
  // Box-Muller on the AI stream: difficulty noise that looks like judgement,
  // not random flailing.
  const u = Math.max(1e-9, rngAi(state));
  const v = rngAi(state);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Choose one play (or null to stop). Noise sigma by difficulty. */
export function chooseGreedyPlay(state, side, noiseSigma = 0) {
  const plays = evaluatePlays(state, side);
  let best = null;
  for (const play of plays) {
    const scored = play.value + (noiseSigma > 0 ? gaussian(state) * noiseSigma : 0);
    if (!best || scored > best.scored) best = { ...play, scored };
  }
  if (!best || best.value <= 0.25) return null;
  return best;
}

/** Play a whole turn greedily (simulator + staging). Returns events. */
export function takeGreedyTurn(state, side, noiseSigma = 0) {
  const events = [];
  for (let guard = 0; guard < 12 && !state.winner; guard++) {
    const play = chooseGreedyPlay(state, side, noiseSigma);
    if (!play) break;
    events.push(...playCardWithResonance(state, side, play.handIndex, play.lane));
  }
  return events;
}

/**
 * Telegraph the Queen's next intent. Chosen from the board she can see:
 * flood a lane where +2 kills or breaks through, wall when hurt, else surge.
 * The banner is written from this same object, so it never lies.
 */
export function telegraphQueenIntent(state) {
  let bestLane = -1;
  let bestGain = 0;
  for (let lane = 0; lane < 3; lane++) {
    const mine = state.board.queen[lane];
    if (!mine) continue;
    const foe = state.board.player[lane];
    let gain = 1;
    if (foe && effectivePower(state, 'queen', lane) + 1 >= foe.hp) gain = 3;
    if (!foe) gain = 2.4;
    if (gain > bestGain) { bestGain = gain; bestLane = lane; }
  }
  if (bestLane >= 0 && bestGain >= 2.4) {
    state.intent = {
      kind: 'flood', lane: bestLane,
      text: `QUEEN WILL FLOOD THE ${LANE_NAMES[bestLane].toUpperCase()} +1`,
    };
  } else if (state.queen.hp <= 16) {
    state.intent = { kind: 'wall', lane: -1, text: 'QUEEN WILL RAISE A STONE WALL +2 HP' };
  } else if (bestLane >= 0) {
    state.intent = {
      kind: 'flood', lane: bestLane,
      text: `QUEEN WILL FLOOD THE ${LANE_NAMES[bestLane].toUpperCase()} +1`,
    };
  } else {
    state.intent = { kind: 'surge', lane: -1, text: 'QUEEN WILL SURGE +1 ENERGY' };
  }
  return state.intent;
}

/** One-line read of the board for the log / staging checks. */
export function describeBoard(state) {
  const lanes = [0, 1, 2].map((l) =>
    `${LANE_NAMES[l]}[${laneHomeSuit(state, l)}] ` +
    `${state.board.player[l] ? effectivePower(state, 'player', l) : '-'}v` +
    `${state.board.queen[l] ? effectivePower(state, 'queen', l) : '-'}`);
  return `R${state.round} HP ${state.player.hp}-${state.queen.hp} ${lanes.join(' ')}`;
}

export { cloneState };

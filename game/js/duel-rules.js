// duel-rules.js — the rules of Tideborne Duel: tide lanes, resonance and
// crosscurrent combos, playing cards, lane combat and turn flow.
// Pure functions over duel-state; the UI, the Queen AI and the headless
// balance simulator all call these same functions.

import { CARD_BY_ID, SUIT_ORDER } from './cards-data.js';
import {
  LANE_NAMES, damageHero, drawCard, energyForRound, healHero, logEvent, otherSide,
} from './duel-state.js';

/** The suit a lane favours this round; the opposite suit is penalised.
 *  Homes rotate every round, so the same card is worth more or less
 *  depending on lane and round — that is the decision each hand. */
export function laneHomeSuit(state, lane) {
  return SUIT_ORDER[(state.round - 1 + lane) % 4];
}
export function laneOppositeSuit(state, lane) {
  return SUIT_ORDER[(state.round - 1 + lane + 2) % 4];
}

/** Tide modifier for a suit in a lane: +1 home, -1 opposite, else 0. */
export function tideModifier(state, lane, suit, keyword = null) {
  if (suit === laneHomeSuit(state, lane)) return 1;
  if (suit === laneOppositeSuit(state, lane)) return keyword === 'anchor' ? 0 : -1;
  return 0;
}

/** A creature's effective power right now: base + bonuses + tide (+ flood). */
export function effectivePower(state, side, lane) {
  const c = state.board[side][lane];
  if (!c) return 0;
  const card = CARD_BY_ID[c.cardId];
  let power = card.power + c.bonus + tideModifier(state, lane, card.suit, card.keyword);
  if (side === 'queen' && state.floodLane === lane) power += 1;
  return Math.max(0, power);
}

export function isPlayable(state, side, handIndex) {
  if (state.winner || state.turn !== side) return false;
  const card = CARD_BY_ID[state[side].hand[handIndex]];
  return !!card && card.cost <= state[side].energy;
}

/** Does this spell need a lane click, or does it resolve at once? */
export const spellNeedsLane = (card) => card.kind === 'spell' && card.effect === 'laneDamage';

/**
 * Play a card from hand. Creatures go to a lane (replacing your own creature
 * there if you choose); laneDamage spells target a lane; other spells
 * resolve immediately (lane = -1). Returns an events list for animation:
 * [{type:'resonance'|'crosscurrent'|'damage'|'heal'|'draw'|'play', ...}]
 */
export function playCardWithResonance(state, side, handIndex, lane) {
  const events = [];
  if (!isPlayable(state, side, handIndex)) return events;
  const s = state[side];
  const foe = otherSide(side);
  const cardId = s.hand[handIndex];
  const card = CARD_BY_ID[cardId];
  if (card.kind === 'creature' && (lane < 0 || lane > 2)) return events;
  if (spellNeedsLane(card) && (lane < 0 || lane > 2)) return events;

  s.hand.splice(handIndex, 1);
  s.energy -= card.cost;

  // Combo: the second card of a turn. Same suit = Resonance (+2 power,
  // draw at end of turn). Different suit = Crosscurrent (bank +1 energy).
  let combo = null;
  if (state.playedThisTurn.length === 1 && !state.comboUsed) {
    const first = CARD_BY_ID[state.playedThisTurn[0]];
    combo = first.suit === card.suit ? 'resonance' : 'crosscurrent';
    state.comboUsed = true;
    if (combo === 'resonance') {
      s.resonances += 1;
      state.drawAtEndOfTurn += 1;
      logEvent(state, `${s.name} strikes RESONANCE — +2 power, draw at end of turn.`);
    } else {
      s.bankedEnergy += 1;
      logEvent(state, `${s.name} rides the CROSSCURRENT — +1 energy banked.`);
    }
    events.push({ type: combo, side, lane });
  }
  state.playedThisTurn.push(cardId);

  if (card.kind === 'creature') {
    const replaced = state.board[side][lane];
    if (replaced) logEvent(state, `${CARD_BY_ID[replaced.cardId].name} yields its lane.`);
    const creature = {
      uid: state.uid++, cardId, hp: card.hp,
      bonus: combo === 'resonance' ? 2 : 0,
      sick: card.keyword !== 'swift', resonated: combo === 'resonance',
    };
    state.board[side][lane] = creature;
    logEvent(state, `${s.name} plays ${card.name} to the ${LANE_NAMES[lane]}.`);
    events.push({ type: 'play', side, lane, cardId });
    if (card.keyword === 'surge') applySurge(state, side, card, events);
    if (card.keyword === 'swift' && !state.winner) {
      strikeLane(state, side, lane, events); // swift strikes at once
    }
  } else {
    logEvent(state, `${s.name} casts ${card.name}.`);
    events.push({ type: 'play', side, lane, cardId });
    applySpell(state, side, card, lane, combo, events);
  }
  return events;
}

function applySurge(state, side, card, events) {
  const foe = otherSide(side);
  if (card.surge === 'ping') {
    damageHero(state, foe, 1);
    events.push({ type: 'damage', side: foe, amount: 1 });
  } else if (card.surge === 'heal2') {
    healHero(state, side, 2);
    events.push({ type: 'heal', side, amount: 2 });
  } else if (card.surge === 'draw1') {
    drawCard(state, side);
    events.push({ type: 'draw', side });
  }
}

function applySpell(state, side, card, lane, combo, events) {
  const foe = otherSide(side);
  const boost = combo === 'resonance' ? 1 : 0;
  if (card.effect === 'laneDamage') {
    const target = state.board[foe][lane];
    const amount = card.amount + boost;
    if (target) {
      target.hp -= amount;
      events.push({ type: 'damage', side: foe, lane, amount });
      if (target.hp <= 0) {
        logEvent(state, `${CARD_BY_ID[target.cardId].name} is swept away.`);
        state.board[foe][lane] = null;
      }
    } else {
      damageHero(state, foe, Math.max(1, amount - 1));
      events.push({ type: 'damage', side: foe, amount: Math.max(1, amount - 1) });
    }
  } else if (card.effect === 'healDraw') {
    healHero(state, side, card.amount + boost);
    drawCard(state, side);
    events.push({ type: 'heal', side, amount: card.amount + boost });
  } else if (card.effect === 'floodAll') {
    for (let l = 0; l < 3; l++) {
      const target = state.board[foe][l];
      if (target) {
        target.hp -= card.amount + boost;
        events.push({ type: 'damage', side: foe, lane: l, amount: card.amount + boost });
        if (target.hp <= 0) state.board[foe][l] = null;
      }
    }
  } else if (card.effect === 'buffAll') {
    for (let l = 0; l < 3; l++) {
      if (state.board[side][l]) state.board[side][l].bonus += card.amount + boost;
    }
    events.push({ type: 'buff', side });
  }
}

/** One creature strikes across its lane (used by Swift and by combat). */
export function strikeLane(state, side, lane, events = []) {
  const foe = otherSide(side);
  const attacker = state.board[side][lane];
  if (!attacker || state.winner) return events;
  const power = effectivePower(state, side, lane);
  if (power <= 0) return events;
  const defender = state.board[foe][lane];
  if (defender) {
    defender.hp -= power;
    events.push({ type: 'strike', side, lane, amount: power, targetLane: lane });
    if (defender.hp <= 0) {
      logEvent(state, `${CARD_BY_ID[attacker.cardId].name} destroys ${CARD_BY_ID[defender.cardId].name}.`);
      state.board[foe][lane] = null;
    }
    return events;
  }
  // Open lane: a Guard elsewhere steps in front of the hero.
  const guardLane = [0, 1, 2].find((l) => {
    const c = state.board[foe][l];
    return c && CARD_BY_ID[c.cardId].keyword === 'guard';
  });
  if (guardLane !== undefined) {
    const guard = state.board[foe][guardLane];
    guard.hp -= power;
    events.push({ type: 'strike', side, lane, amount: power, targetLane: guardLane, guarded: true });
    logEvent(state, `${CARD_BY_ID[guard.cardId].name} guards the ${LANE_NAMES[lane]} blow.`);
    if (guard.hp <= 0) state.board[foe][guardLane] = null;
    return events;
  }
  damageHero(state, foe, power);
  events.push({ type: 'strike', side, lane, amount: power, targetLane: -1 });
  logEvent(state, `${CARD_BY_ID[attacker.cardId].name} hits ${state[foe].name} for ${power}.`);
  return events;
}

/** End-of-turn combat: every ready creature strikes its lane, in order. */
export function resolveLaneCombat(state, side) {
  const events = [];
  for (let lane = 0; lane < 3; lane++) {
    const c = state.board[side][lane];
    if (c && !c.sick) strikeLane(state, side, lane, events);
    if (state.winner) break;
  }
  for (let lane = 0; lane < 3; lane++) {
    if (state.board[side][lane]) state.board[side][lane].sick = false;
  }
  return events;
}

/** Start a side's turn: energy, banked crosscurrent, draw, queen intent. */
export function beginTurn(state, side) {
  const s = state[side];
  state.turn = side;
  state.playedThisTurn = [];
  state.comboUsed = false;
  state.drawAtEndOfTurn = 0;
  state.floodLane = -1;
  s.energy = energyForRound(state.round) + s.bankedEnergy;
  s.bankedEnergy = 0;
  if (s.turnsTaken > 0) drawCard(state, side);
  s.turnsTaken += 1;
  if (side === 'queen' && state.intent && !state.winner) {
    executeQueenIntent(state);
  }
}

/** The telegraphed intent executes exactly as the banner promised. */
export function executeQueenIntent(state) {
  const intent = state.intent;
  if (!intent) return;
  if (intent.kind === 'flood') {
    state.floodLane = intent.lane;
    logEvent(state, `The Queen floods the ${LANE_NAMES[intent.lane]} — +1 power there.`);
  } else if (intent.kind === 'wall') {
    healHero(state, 'queen', 2);
    logEvent(state, 'The Queen raises a stone wall — heals 2.');
  } else if (intent.kind === 'surge') {
    state.queen.energy += 1;
    logEvent(state, 'The Queen surges — +1 energy.');
  }
}

/** Finish a turn: combat, resonance draw, hand over, advance the round. */
export function endTurn(state, side) {
  if (state.winner) return [];
  const events = resolveLaneCombat(state, side);
  if (!state.winner) {
    while (state.drawAtEndOfTurn > 0) {
      state.drawAtEndOfTurn -= 1;
      drawCard(state, side);
    }
  }
  if (state.winner) return events;
  if (side === 'queen') state.round += 1;
  beginTurn(state, otherSide(side));
  return events;
}

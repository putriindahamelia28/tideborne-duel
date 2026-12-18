// duel-state.js — pure game state for Tideborne Duel: seeded RNG streams,
// deck building, dealing and drawing. No DOM, no rendering: the headless
// balance simulator and the browser UI drive the exact same state.

import { PLAYER_DESIGNS, QUEEN_DESIGNS } from './cards-data.js';

export const START_HP = 22;
export const HAND_SIZE = 5;
export const HAND_CAP = 6;
export const LANE_NAMES = ['Shallows', 'Channel', 'Deep'];

// Three named RNG substreams (deck / ai / fx) so cosmetic randomness can
// never shift the shuffle or the AI. State is plain numbers: cloneable.
function nextRandom(state, stream) {
  let x = state.rng[stream] >>> 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  state.rng[stream] = x >>> 0;
  return (x >>> 0) / 4294967296;
}
export const rngDeck = (state) => nextRandom(state, 'deck');
export const rngAi = (state) => nextRandom(state, 'ai');
export const rngFx = (state) => nextRandom(state, 'fx');

function shuffledDeck(state, designs) {
  const deck = designs.flatMap((id) => [id, id]); // 12 designs x2 = 24 cards
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rngDeck(state) * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeSide(name, deck) {
  return {
    name, hp: START_HP, maxHp: START_HP, deck, hand: [],
    energy: 0, bankedEnergy: 0, fatigue: 0, turnsTaken: 0,
    damageDealt: 0, resonances: 0,
  };
}

/** Create a fresh duel. Both hands are dealt face-up: open-hand duel. */
export function createDuel(seed = 1, difficulty = 'storm') {
  const s = seed >>> 0 || 1;
  const state = {
    seed: s, difficulty, round: 1, turn: 'player', phase: 'title',
    rng: { deck: s ^ 0x9e3779b9, ai: s ^ 0x85ebca6b, fx: s ^ 0xc2b2ae35 },
    player: null, queen: null,
    board: { player: [null, null, null], queen: [null, null, null] },
    playedThisTurn: [], comboUsed: false, drawAtEndOfTurn: 0,
    floodLane: -1, // queen intent buff, active on her turn only
    intent: { kind: 'flood', lane: 1, text: 'QUEEN WILL FLOOD THE CHANNEL +1' },
    log: [], winner: null, loseReason: '', uid: 1,
  };
  state.player = makeSide('You', shuffledDeck(state, PLAYER_DESIGNS));
  state.queen = makeSide('The Drowned Queen', shuffledDeck(state, QUEEN_DESIGNS));
  for (let i = 0; i < HAND_SIZE; i++) {
    state.player.hand.push(state.player.deck.pop());
    state.queen.hand.push(state.queen.deck.pop());
  }
  state.player.energy = energyForRound(1);
  logEvent(state, 'Both hands lie open on the drowned table.');
  return state;
}

/** Energy curve: 3, +1 every two rounds, cap 5. */
export function energyForRound(round) {
  return Math.min(5, 3 + Math.floor((round - 1) / 2));
}

export function logEvent(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

/** Draw one card; an empty deck means rising fatigue damage instead. */
export function drawCard(state, side) {
  const s = state[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    damageHero(state, side, s.fatigue, 'fatigue');
    logEvent(state, `${s.name} has no cards left — fatigue ${s.fatigue}.`);
    return null;
  }
  const card = s.deck.pop();
  if (s.hand.length < HAND_CAP) s.hand.push(card);
  else logEvent(state, `${s.name}'s hand is full — a card washes away.`);
  return card;
}

export function damageHero(state, side, amount, source = '') {
  if (amount <= 0 || state.winner) return;
  const s = state[side];
  s.hp -= amount;
  const other = side === 'player' ? 'queen' : 'player';
  if (source !== 'fatigue') state[other].damageDealt += amount;
  if (s.hp <= 0) {
    s.hp = Math.min(s.hp, 0);
    state.winner = other;
    state.phase = 'over';
    state.loseReason = source === 'fatigue'
      ? 'The deck ran dry and the tide took its due.'
      : 'The final blow landed through an open lane.';
  }
}

export function healHero(state, side, amount) {
  const s = state[side];
  s.hp = Math.min(s.maxHp, s.hp + amount);
}

export const otherSide = (side) => (side === 'player' ? 'queen' : 'player');
export const cloneState = (state) => structuredClone(state);

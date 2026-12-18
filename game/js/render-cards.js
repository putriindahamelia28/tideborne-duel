// render-cards.js — builds card and creature-tile DOM from card data.
// Every number and word on a card is generated from cards-data.js.

import { CARD_BY_ID, SUITS, cardRulesText } from './cards-data.js';
import { effectivePower, tideModifier } from './duel-rules.js';

/** Original procedural SVG art per suit: flame, wave, spiral, peaks. */
export function suitArtSvg(suit) {
  const { color, deep } = SUITS[suit];
  const bg = `<rect width="120" height="70" fill="${deep}"/>` +
    `<circle cx="60" cy="38" r="30" fill="${color}" opacity="0.35"/>`;
  const art = {
    ember: `<path d="M60 6 C72 24 84 32 82 48 C80 62 70 68 60 68 C48 68 38 60 39 46 C40 34 50 28 53 16 C57 24 61 27 64 28 C62 20 60 13 60 6 Z" fill="${color}"/>` +
      `<path d="M60 34 C66 42 70 46 68 54 C66 61 61 64 57 62 C51 60 49 53 53 46 C56 41 59 38 60 34 Z" fill="#ffd75e"/>`,
    tide: `<path d="M4 46 Q24 28 44 44 T84 44 T124 44 L124 70 L4 70 Z" fill="${color}"/>` +
      `<path d="M4 34 Q24 18 44 32 T84 32 T124 32" stroke="#bff0ff" stroke-width="5" fill="none" stroke-linecap="round"/>` +
      `<circle cx="88" cy="16" r="8" fill="#e8fbff"/>`,
    gale: `<path d="M18 24 Q58 6 88 20 Q108 30 96 44 Q86 55 72 46 Q62 39 70 30" stroke="${color}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
      `<path d="M10 52 Q44 40 76 50" stroke="#e2d2ff" stroke-width="5" fill="none" stroke-linecap="round"/>` +
      `<path d="M96 12 l14 8 -15 4 z" fill="#e2d2ff"/>`,
    stone: `<path d="M6 68 L42 22 L62 44 L80 16 L114 68 Z" fill="${color}"/>` +
      `<path d="M42 22 L52 34 L42 38 L34 32 Z M80 16 L90 28 L80 33 L72 27 Z" fill="#fff3d6"/>` +
      `<rect x="52" y="50" width="16" height="18" fill="${deep}"/>`,
  }[suit];
  return `<svg viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bg}${art}</svg>`;
}

/** A full hand card: cost orb, suit badge, art, big power, rules text. */
export function renderHandCard(cardId, options = {}) {
  const card = CARD_BY_ID[cardId];
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card' + (options.className ? ` ${options.className}` : '');
  el.dataset.cardId = cardId;
  const stats = card.kind === 'creature'
    ? `<span class="power-number" style="color:${suit.deep}">${card.power}</span>` +
      `<span class="power-word">POWER</span><span class="hp-shield">♥${card.hp}</span>`
    : `<span class="spell-amount" style="color:${suit.deep}">${card.amount}</span>` +
      `<span class="power-word">SPELL</span>`;
  el.innerHTML =
    `<div class="cost-orb" title="Energy cost">${card.cost}</div>` +
    `<div class="suit-badge" style="background:${suit.color}" title="${suit.name}">${suit.shape}</div>` +
    `<div class="card-name">${card.name}</div>` +
    `<div class="card-art">${suitArtSvg(card.suit)}</div>` +
    `<div class="card-stats">${stats}</div>` +
    `<div class="card-text">${cardRulesText(card)}</div>` +
    `<div class="card-suit-line" style="color:${suit.deep}">${suit.shape} ${suit.name}</div>` +
    (options.keyHint ? `<div class="key-hint">${options.keyHint}</div>` : '');
  return el;
}

/** A creature on the board: name, keyword chip, effective power, hp shield. */
export function renderCreatureTile(state, side, lane) {
  const creature = state.board[side][lane];
  const card = CARD_BY_ID[creature.cardId];
  const suit = SUITS[card.suit];
  const power = effectivePower(state, side, lane);
  const tide = tideModifier(state, lane, card.suit, card.keyword);
  const el = document.createElement('div');
  el.className = 'creature-tile' + (side === 'queen' ? ' queen-tile' : '') +
    (creature.sick ? ' sick' : '') + (creature.resonated ? ' resonated' : '');
  el.dataset.side = side;
  el.dataset.lane = lane;
  const notes = [];
  if (creature.bonus > 0) notes.push(`+${creature.bonus} bonus`);
  if (tide > 0) notes.push('tide +1');
  if (tide < 0) notes.push('tide −1');
  if (creature.sick) notes.push('just played');
  el.innerHTML =
    `<div class="tile-top"><span class="tile-suit" style="color:${suit.color}">${suit.shape}</span>` +
    `<span class="tile-name">${card.name}</span>` +
    (card.keyword ? `<span class="tile-keyword" style="background:${suit.deep}">${card.keyword.toUpperCase()}</span>` : '') +
    `</div><div class="tile-stats">` +
    `<span class="tile-power ${tide > 0 ? 'tide-up' : tide < 0 ? 'tide-down' : ''}">${power}</span>` +
    `<span class="tile-power-word">POWER</span>` +
    (notes.length ? `<span class="tile-note">${notes.join(' · ')}</span>` : '') +
    `<span class="tile-hp ${creature.hp < card.hp ? 'hurt' : ''}">♥${creature.hp}</span></div>`;
  return el;
}

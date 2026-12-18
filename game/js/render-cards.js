// render-cards.js — builds card and creature-tile DOM from card data.
// Every number and word on a card is generated from cards-data.js, and
// every illustration is the card's own scene from card-art.js.

import { CARD_BY_ID, KEYWORDS, SUITS, cardRulesText } from './cards-data.js';
import { cardArtSvg } from './card-art.js';
import { effectivePower, tideModifier } from './duel-rules.js';

/** Rarity from cost: 4+ is a gilded rare, 5 a legend with a star. */
function rarityClass(card) {
  return card.cost >= 5 ? ' legend' : card.cost >= 4 ? ' rare' : '';
}

/** A full hand card: cost orb, suit badge, unique art, keyword chip,
 *  big power, rules text. Frame tinted by suit. */
export function renderHandCard(cardId, options = {}) {
  const card = CARD_BY_ID[cardId];
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card' + rarityClass(card) + (options.className ? ` ${options.className}` : '');
  el.dataset.cardId = cardId;
  el.style.setProperty('--suit', suit.color);
  el.style.setProperty('--deep', suit.deep);
  const stats = card.kind === 'creature'
    ? `<span class="power-number" style="color:${suit.deep}">${card.power}</span>` +
      `<span class="power-word">POWER</span><span class="hp-shield">♥${card.hp}</span>`
    : `<span class="spell-amount" style="color:${suit.deep}">${card.amount}</span>` +
      `<span class="power-word">SPELL</span>`;
  const chip = card.keyword
    ? `<span class="keyword-chip" style="background:${suit.deep}">${KEYWORDS[card.keyword].label}</span>` : '';
  el.innerHTML =
    `<div class="cost-orb" title="Energy cost">${card.cost}</div>` +
    `<div class="suit-badge" style="background:${suit.color}" title="${suit.name}">${suit.shape}</div>` +
    `<div class="card-name">${card.name}${card.cost >= 5 ? ' <span class="legend-star">★</span>' : ''}</div>` +
    `<div class="card-art">${cardArtSvg(card)}${chip}</div>` +
    `<div class="card-stats">${stats}</div>` +
    `<div class="card-text">${cardRulesText(card)}</div>` +
    `<div class="card-suit-line" style="color:${suit.deep}">${suit.shape} ${suit.name}</div>` +
    (options.keyHint ? `<div class="key-hint">${options.keyHint}</div>` : '');
  return el;
}

/** A creature on the board: art portrait, name, keyword chip, effective
 *  power, tide note, hp shield. */
export function renderCreatureTile(state, side, lane) {
  const creature = state.board[side][lane];
  const card = CARD_BY_ID[creature.cardId];
  const suit = SUITS[card.suit];
  const power = effectivePower(state, side, lane);
  const tide = tideModifier(state, lane, card.suit, card.keyword);
  const el = document.createElement('div');
  el.className = 'creature-tile' + (side === 'queen' ? ' queen-tile' : '') +
    (creature.sick ? ' sick' : '') + (creature.resonated ? ' resonated' : '') +
    (tide > 0 ? ' tide-blessed' : '');
  el.dataset.side = side;
  el.dataset.lane = lane;
  el.style.setProperty('--suit', suit.color);
  const notes = [];
  if (creature.bonus > 0) notes.push(`+${creature.bonus}`);
  if (tide > 0) notes.push('tide+1');
  if (tide < 0) notes.push('tide−1');
  if (creature.sick) notes.push('new');
  el.innerHTML =
    `<div class="tile-art">${cardArtSvg(card)}</div><div class="tile-body">` +
    `<div class="tile-top"><span class="tile-suit" style="color:${suit.color}">${suit.shape}</span>` +
    `<span class="tile-name">${card.name}</span>` +
    (card.keyword ? `<span class="tile-keyword" style="background:${suit.deep}">${card.keyword.toUpperCase()}</span>` : '') +
    `</div><div class="tile-stats">` +
    `<span class="tile-power ${tide > 0 ? 'tide-up' : tide < 0 ? 'tide-down' : ''}">${power}</span>` +
    `<span class="tile-power-word">POWER</span>` +
    (notes.length ? `<span class="tile-note">${notes.join(' · ')}</span>` : '') +
    `<span class="tile-hp ${creature.hp < card.hp ? 'hurt' : ''}">♥${creature.hp}</span></div></div>`;
  return el;
}

// render-table.js — renders the whole table from state: both open hands,
// the three tide lanes, HP bars, energy pips, intent banner and court log.

import { CARD_BY_ID, SUITS, SUIT_ORDER } from './cards-data.js';
import { LANE_NAMES } from './duel-state.js';
import { isPlayable, laneHomeSuit, laneOppositeSuit } from './duel-rules.js';
import { renderCreatureTile, renderHandCard } from './render-cards.js';

const $ = (id) => document.getElementById(id);

/** The opponent's hand, face-up and readable: counterplay is the game. */
export function renderOpponentHand(state, ui) {
  const wrap = $('queen-hand');
  wrap.innerHTML = '';
  state.queen.hand.forEach((cardId) => {
    const card = CARD_BY_ID[cardId];
    const threat = card.kind === 'creature' && card.power >= 5;
    wrap.appendChild(renderHandCard(cardId, { className: threat ? 'threat' : '' }));
  });
}

export function renderPlayerHand(state, ui) {
  const wrap = $('player-hand');
  wrap.innerHTML = '';
  state.player.hand.forEach((cardId, i) => {
    const classes = [];
    if (!isPlayable(state, 'player', i) && ui.phase === 'duel') classes.push('unaffordable');
    if (ui.selected === i) classes.push('selected');
    const el = renderHandCard(cardId, { className: classes.join(' '), keyHint: String(i + 1) });
    el.addEventListener('click', () => ui.onCardClick(i));
    wrap.appendChild(el);
  });
}

export function renderLanes(state, ui) {
  const wrap = $('lanes');
  wrap.innerHTML = '';
  for (let lane = 0; lane < 3; lane++) {
    const home = SUITS[laneHomeSuit(state, lane)];
    const opposite = SUITS[laneOppositeSuit(state, lane)];
    const el = document.createElement('div');
    el.className = 'lane' +
      (ui.targetableLanes.includes(lane) ? ' targetable' : '') +
      (state.floodLane === lane ? ' flooded' : '');
    el.dataset.lane = lane;
    el.style.boxShadow = `inset 0 0 44px ${home.color}33`;
    const nextHome = SUITS[SUIT_ORDER[(state.round + lane) % 4]];
    el.innerHTML =
      `<span class="lane-key">${'QWE'[lane]}</span>` +
      `<div class="lane-header"><div class="lane-name">${home.shape} ${LANE_NAMES[lane].toUpperCase()} ${home.shape}</div>` +
      `<div class="lane-tide"><span style="color:${home.color}">${home.shape} ${home.name} +1</span>` +
      ` · <span style="color:${opposite.color}">${opposite.shape} ${opposite.name} −1</span></div>` +
      `<div class="lane-next-tide">next tide → <b style="color:${nextHome.color}">${nextHome.shape} ${nextHome.name} +1</b></div></div>`;
    const queenSlot = document.createElement('div');
    queenSlot.className = 'lane-slot';
    queenSlot.appendChild(state.board.queen[lane]
      ? renderCreatureTile(state, 'queen', lane)
      : emptySlot('QUEEN LANE OPEN', home.shape));
    const vs = document.createElement('div');
    vs.className = 'lane-vs';
    vs.textContent = '⚔ VS ⚔';
    const playerSlot = document.createElement('div');
    playerSlot.className = 'lane-slot';
    playerSlot.appendChild(state.board.player[lane]
      ? renderCreatureTile(state, 'player', lane)
      : emptySlot('YOUR LANE — PLAY HERE', home.shape));
    el.append(queenSlot, vs, playerSlot);
    el.addEventListener('click', () => ui.onLaneClick(lane));
    wrap.appendChild(el);
  }
}

function emptySlot(text, glyph) {
  const el = document.createElement('div');
  el.className = 'empty-slot';
  el.innerHTML = `<span><span class="empty-glyph">≈ ${glyph} ≈</span>${text}</span>`;
  return el;
}

/** Visible combo state: what the second card this turn will trigger.
 *  Display only — reads the same playedThisTurn the rules use. */
export function renderComboTracker(state, ui) {
  const el = $('combo-tracker');
  if (!el) return;
  const played = state.playedThisTurn.map((id) => CARD_BY_ID[id]);
  const icons = played.map((c) => `<span style="color:${SUITS[c.suit].color}">${SUITS[c.suit].shape}</span>`).join(' ');
  if (state.winner) { el.innerHTML = '♛ The duel is decided.'; return; }
  if (ui.phase === 'title') {
    el.innerHTML = 'Combo: <span class="armed">same suit = RESONANCE</span><br>new suit = CROSSCURRENT';
  } else if (state.comboUsed && played.length >= 2) {
    const kind = played[0].suit === played[1].suit ? 'RESONANCE ✓ +2 & draw' : 'CROSSCURRENT ✓ +1 banked';
    el.innerHTML = `${icons} <span class="struck">${kind}</span>`;
  } else if (played.length === 1) {
    const suit = SUITS[played[0].suit];
    el.innerHTML = `${icons} <span class="armed">RESONANCE armed:</span><br>another ${suit.shape} ${suit.name} = +2 &amp; draw`;
  } else {
    el.innerHTML = 'Combo: <span class="armed">same suit = RESONANCE</span><br>new suit = CROSSCURRENT';
  }
}

export function renderHud(state, ui) {
  $('queen-hp').textContent = Math.max(0, state.queen.hp);
  $('player-hp').textContent = Math.max(0, state.player.hp);
  $('queen-hp-fill').style.width = `${Math.max(0, state.queen.hp / state.queen.maxHp * 100)}%`;
  $('player-hp-fill').style.width = `${Math.max(0, state.player.hp / state.player.maxHp * 100)}%`;
  $('queen-deck').textContent = `🂠 ${state.queen.deck.length} in deck`;
  $('player-deck').textContent = `🂠 ${state.player.deck.length} in your deck`;
  $('intent-banner').textContent = state.winner ? 'THE DUEL IS DECIDED'
    : state.intent ? state.intent.text : 'THE QUEEN WAITS…';
  $('round-label').textContent = `ROUND ${state.round}`;
  const maxPips = Math.max(state.player.energy, 3);
  $('energy-pips').innerHTML =
    '◆'.repeat(state.player.energy) + `<span class="spent">${'◆'.repeat(Math.max(0, maxPips - state.player.energy))}</span>`;
  $('banked-label').textContent = state.player.bankedEnergy > 0
    ? `+${state.player.bankedEnergy} banked` : '';
  $('turn-label').textContent = state.winner
    ? (state.winner === 'player' ? 'Victory!' : 'Defeat')
    : ui.phase === 'title' ? 'The court awaits'
    : state.turn === 'player' ? 'Your turn — counter her intent' : 'The Queen is playing…';
  $('end-turn-button').disabled = !(ui.phase === 'duel' && state.turn === 'player' && !state.winner && !ui.busy);
  $('undo-button').disabled = !(ui.phase === 'duel' && state.turn === 'player' && ui.undoStack.length > 0 && !ui.busy);
  renderComboTracker(state, ui);
  const log = $('log-lines');
  log.innerHTML = state.log.slice(-3).map((line) => `<div>${line}</div>`).join('');
}

/** Full table render from state. Cheap enough to call after every action. */
export function renderTable(state, ui) {
  renderOpponentHand(state, ui);
  renderLanes(state, ui);
  renderPlayerHand(state, ui);
  renderHud(state, ui);
}

/** Victory / defeat panel: big verdict, card fan, final score line. */
export function renderEndScreen(state) {
  const won = state.winner === 'player';
  const screen = $('end-screen');
  screen.classList.toggle('defeat', !won);
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-subtitle').textContent = won ? 'THE COURT IS YOURS' : 'THE TIDE TAKES YOU';
  const fan = $('end-fan');
  fan.innerHTML = '';
  const fanCards = (won ? state.player.hand : state.queen.hand).slice(0, 5);
  const fallback = won ? ['pyre-colossus', 'deepwater-leviathan', 'flood', 'wave-caller', 'cinder-sprite']
    : ['mountain-herald', 'cyclone-djinn', 'coronation', 'granite-warden', 'zephyr-sprite'];
  (fanCards.length >= 3 ? fanCards : fallback).forEach((id) => fan.appendChild(renderHandCard(id)));
  $('end-stats').innerHTML =
    `Final score — <b>YOU ${Math.max(0, state.player.hp)} HP</b> vs <b>QUEEN ${Math.max(0, state.queen.hp)} HP</b><br>` +
    `<span class="stat-chip">Rounds <b>${state.round}</b></span>` +
    `<span class="stat-chip">Damage dealt <b>${state.player.damageDealt}</b></span>` +
    `<span class="stat-chip">Resonances <b>${state.player.resonances}</b></span>` +
    (won ? '' : `<br>${state.loseReason}`);
  screen.classList.remove('hidden');
}

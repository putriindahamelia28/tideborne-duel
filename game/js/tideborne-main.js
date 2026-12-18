// tideborne-main.js — Tideborne Duel bootstrap and turn orchestration:
// title over the dealt table, player plays, the Queen answers card by card,
// victory / defeat. Rules live in duel-rules.js; this file only conducts.

import { CARD_BY_ID } from './cards-data.js';
import { cloneState, createDuel, logEvent, rngFx } from './duel-state.js';
import {
  beginTurn, endTurn, isPlayable, playCardWithResonance, spellNeedsLane,
} from './duel-rules.js';
import { DIFFICULTY_NOISE, chooseGreedyPlay, telegraphQueenIntent } from './queen-ai.js';
import { renderEndScreen, renderTable } from './render-table.js';
import { animateEvents, clearPopups, startBubbles } from './animations.js';
import {
  isMuted, soundDeal, soundDefeat, soundForEvents, soundSplash, soundVictory, toggleMute,
} from './audio-synth.js';
import { bindControls, fitStageToWindow } from './input-controls.js';
import { STAGE_SEEDS, stageFullMatch, stageMidDuel } from './staging-seeds.js';

const params = new URLSearchParams(location.search);
const stage = params.get('stage');
let seed = Number(params.get('seed')) || (stage ? STAGE_SEEDS[stage] || 7 : Math.floor(Math.random() * 1e9));
let state = createDuel(seed, 'calm');

const ui = {
  phase: 'title', selected: -1, targetableLanes: [], undoStack: [], busy: false,
  difficulty: 'calm', concedeArmed: false,
  onCardClick, onLaneClick, deselect, startDuel, endPlayerTurn, undoPlay,
  concede, rematch, backToTitle, setDifficulty, showHow, toggleSound,
  chooseLadderNode: (index) => chooseLadderNode(index),
};

function render() { renderTable(state, ui); }

function deselect() {
  ui.selected = -1;
  ui.targetableLanes = [];
  render();
}

function onCardClick(index) {
  if (ui.phase !== 'duel' || ui.busy || state.turn !== 'player' || state.winner) return;
  if (index >= state.player.hand.length) return;
  if (!isPlayable(state, 'player', index)) {
    setHint('Not enough energy for that card yet.');
    return;
  }
  const card = CARD_BY_ID[state.player.hand[index]];
  if (ui.selected === index) { deselect(); return; }
  if (card.kind === 'spell' && !spellNeedsLane(card)) {
    playFromHand(index, -1); // instant spell resolves at once (undo can rewind)
    return;
  }
  ui.selected = index;
  ui.targetableLanes = [0, 1, 2];
  setHint(card.kind === 'creature'
    ? `Choose a lane for ${card.name} (Q / W / E). Playing onto your creature replaces it.`
    : `Choose the lane ${card.name} strikes (Q / W / E).`);
  render();
}

function onLaneClick(lane) {
  if (ui.phase !== 'duel' || ui.busy || state.turn !== 'player' || ui.selected < 0) return;
  playFromHand(ui.selected, lane);
}

function playFromHand(index, lane) {
  ui.undoStack.push(cloneState(state));
  const events = playCardWithResonance(state, 'player', index, lane);
  if (events.length === 0) { ui.undoStack.pop(); return; }
  // Drawing new cards closes the undo window (no rerolling draws).
  if (events.some((e) => e.type === 'draw')) ui.undoStack = [];
  ui.selected = -1;
  ui.targetableLanes = [];
  render();
  animateEvents(events);
  soundForEvents(events);
  if (state.winner) finishDuel();
}

function undoPlay() {
  if (ui.phase !== 'duel' || ui.busy || state.turn !== 'player' || ui.undoStack.length === 0) return;
  state = ui.undoStack.pop();
  ui.selected = -1;
  ui.targetableLanes = [];
  clearPopups();
  setHint('Rewound. Choose again.');
  render();
}

async function endPlayerTurn() {
  if (ui.phase !== 'duel' || ui.busy || state.turn !== 'player' || state.winner) return;
  ui.busy = true;
  ui.selected = -1;
  ui.targetableLanes = [];
  ui.undoStack = [];
  const events = endTurn(state, 'player');
  render();
  animateEvents(events);
  soundForEvents(events);
  if (state.winner) { ui.busy = false; finishDuel(); return; }
  await wait(650);
  await queenTurn();
  ui.busy = false;
  if (state.winner) finishDuel();
  else {
    setHint('Your turn. Her intent is on the banner — counter it.');
    render();
  }
}

/** The Queen plays one card at a time so her choices can be read. */
async function queenTurn() {
  const noise = DIFFICULTY_NOISE[ui.difficulty];
  for (let guard = 0; guard < 12 && !state.winner; guard++) {
    const play = chooseGreedyPlay(state, 'queen', noise);
    if (!play) break;
    const events = playCardWithResonance(state, 'queen', play.handIndex, play.lane);
    render();
    animateEvents(events);
    soundForEvents(events);
    await wait(520);
  }
  if (!state.winner) {
    telegraphQueenIntent(state);
    const events = endTurn(state, 'queen');
    render();
    animateEvents(events);
    soundForEvents(events);
    soundSplash();
    await wait(550);
  }
}

function finishDuel() {
  ui.phase = 'over';
  if (state.winner === 'player') advanceCourtLadder();
  render();
  renderEndScreen(state);
  if (state.winner === 'player') soundVictory(); else soundDefeat();
}

function startDuel() {
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  ui.phase = 'duel';
  ui.undoStack = [];
  ui.concedeArmed = false;
  beginTurn(state, 'player');
  soundDeal();
  setHint('Your turn. Click a card, then a lane. Same-suit pair = RESONANCE.');
  render();
}

function rematch() {
  seed = Math.floor(Math.random() * 1e9);
  state = createDuel(seed, ui.difficulty);
  clearPopups();
  startDuel();
}

function backToTitle() {
  seed = Math.floor(Math.random() * 1e9);
  state = createDuel(seed, ui.difficulty);
  ui.phase = 'title';
  clearPopups();
  document.getElementById('end-screen').classList.add('hidden');
  document.getElementById('title-screen').classList.remove('hidden');
  render();
}

function concede() {
  if (ui.phase !== 'duel' || state.winner) return;
  const button = document.getElementById('concede-button');
  if (!ui.concedeArmed) {
    ui.concedeArmed = true;
    button.textContent = 'Sure? Concede';
    button.classList.add('armed');
    setTimeout(() => {
      ui.concedeArmed = false;
      button.textContent = 'Concede';
      button.classList.remove('armed');
    }, 3000);
    return;
  }
  state.winner = 'queen';
  state.phase = 'over';
  state.loseReason = 'You lowered your banner to the tide.';
  logEvent(state, 'You concede the court.');
  finishDuel();
}

function setDifficulty(difficulty) {
  ui.difficulty = difficulty;
  document.querySelectorAll('.difficulty').forEach((button) => {
    button.classList.toggle('selected', button.dataset.difficulty === difficulty);
  });
}

// Court ladder: four campaign steps (Shallows → Channel → Deep → Throne).
// Each node duels at its own difficulty; winning lights the next node.
// Progress persists locally; the duel rules themselves never change.
const LADDER_DIFFICULTY = ['calm', 'storm', 'tempest', 'tempest'];
let ladderProgress = 0;
try { ladderProgress = Math.min(3, Math.max(0, Number(localStorage.getItem('tideborne-ladder')) || 0)); } catch { /* private mode */ }
ui.ladderNode = ladderProgress;

function renderCourtLadder() {
  document.querySelectorAll('.ladder-node').forEach((node) => {
    const index = Number(node.dataset.node);
    node.classList.toggle('done', index < ladderProgress);
    node.classList.toggle('current', index === ui.ladderNode);
  });
}

function chooseLadderNode(index) {
  if (index > ladderProgress) return; // locked until the previous step falls
  ui.ladderNode = index;
  setDifficulty(LADDER_DIFFICULTY[index]);
  renderCourtLadder();
}

function advanceCourtLadder() {
  if (ui.ladderNode >= ladderProgress && ladderProgress < 3) {
    ladderProgress += 1;
    try { localStorage.setItem('tideborne-ladder', String(ladderProgress)); } catch { /* private mode */ }
  }
  ui.ladderNode = ladderProgress;
  renderCourtLadder();
}

function showHow(show) {
  document.getElementById('how-screen').classList.toggle('hidden', !show);
}

function toggleSound() {
  const nowMuted = toggleMute();
  document.getElementById('mute-button').textContent = nowMuted ? '✕' : '♪';
  document.getElementById('mute-button').title = nowMuted ? 'Sound off (M)' : 'Sound on (M)';
}

function setHint(text) {
  document.getElementById('hint-line').textContent = text;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Screenshot staging: ?stage=cover|mid|victory|defeat (legal bot actions). */
function applyStaging() {
  if (!stage) return;
  if (stage === 'mid') {
    ui.phase = 'duel';
    document.getElementById('title-screen').classList.add('hidden');
    const events = stageMidDuel(state);
    render();
    animateEvents(events, true); // resonance popup stays for the still
    setHint('RESONANCE struck — her intent is on the banner.');
  } else if (stage === 'victory' || stage === 'defeat') {
    ui.phase = 'duel';
    document.getElementById('title-screen').classList.add('hidden');
    if (stage === 'victory') stageFullMatch(state, 0, DIFFICULTY_NOISE.calm);
    else stageFullMatch(state, 3, 0);
    render();
    renderEndScreen(state);
    ui.phase = 'over';
  }
}

fitStageToWindow();
window.addEventListener('resize', fitStageToWindow);
bindControls(ui);
renderCourtLadder();
startBubbles(() => rngFx(state));
render();
applyStaging();

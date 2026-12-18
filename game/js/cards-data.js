// cards-data.js — the 24 original card designs of Tideborne Duel, as data.
// Text on every card is generated from this data, so a card never lies.
// Suits are told apart by shape AND colour: Ember triangle, Tide circle,
// Gale diamond, Stone square. Player deck: Ember + Tide. Queen: Gale + Stone.

export const SUITS = {
  ember: { name: 'Ember', shape: '▲', color: '#e4572e', deep: '#7a2410' },
  tide:  { name: 'Tide',  shape: '●', color: '#12a5c4', deep: '#075a70' },
  gale:  { name: 'Gale',  shape: '◆', color: '#9b6dd6', deep: '#4a2a7a' },
  stone: { name: 'Stone', shape: '■', color: '#d9a441', deep: '#7a5510' },
};
export const SUIT_ORDER = ['ember', 'tide', 'gale', 'stone'];

export const KEYWORDS = {
  guard:  { label: 'GUARD',  text: 'Face damage hits this first.' },
  swift:  { label: 'SWIFT',  text: 'Attacks the turn it is played.' },
  anchor: { label: 'ANCHOR', text: 'Ignores the tide penalty.' },
  surge:  { label: 'SURGE',  text: 'Effect when played.' },
};

// kind: 'creature' (power/hp, keyword) or 'spell' (effect).
// spell effects: laneDamage, healDraw, floodAll, buffAll.
// surge effects: ping (1 to enemy hero), heal2, draw1.
const creature = (id, name, cost, power, hp, suit, keyword = null, surge = null) =>
  ({ id, name, cost, power, hp, suit, keyword, surge, kind: 'creature' });
const spell = (id, name, cost, suit, effect, amount) =>
  ({ id, name, cost, suit, effect, amount, kind: 'spell' });

export const CARD_POOL = [
  // --- Player: Ember ---
  creature('cinder-sprite', 'Cinder Sprite', 1, 2, 1, 'ember', 'swift'),
  creature('kiln-hound', 'Kiln Hound', 2, 3, 3, 'ember'),
  creature('magma-herald', 'Magma Herald', 3, 4, 3, 'ember', 'surge', 'ping'),
  creature('pyre-colossus', 'Pyre Colossus', 5, 8, 6, 'ember'),
  // --- Player: Tide ---
  creature('tidepool-acolyte', 'Tidepool Acolyte', 1, 1, 3, 'tide', 'surge', 'heal2'),
  creature('reef-guardian', 'Reef Guardian', 2, 3, 5, 'tide', 'guard'),
  creature('current-dancer', 'Current Dancer', 2, 3, 3, 'tide', 'anchor'),
  creature('wave-caller', 'Wave Caller', 3, 4, 4, 'tide', 'surge', 'draw1'),
  creature('deepwater-leviathan', 'Deep Leviathan', 5, 7, 7, 'tide', 'guard'),
  // --- Player spells ---
  spell('emberfall', 'Emberfall', 2, 'ember', 'laneDamage', 3),
  spell('second-wind', 'Second Wind', 2, 'tide', 'healDraw', 5),
  spell('flood', 'Flood', 3, 'tide', 'floodAll', 2),
  // --- Queen: Gale ---
  creature('zephyr-sprite', 'Zephyr Sprite', 1, 2, 1, 'gale', 'swift'),
  creature('gale-oracle', 'Gale Oracle', 2, 2, 3, 'gale', 'surge', 'draw1'),
  creature('storm-harrier', 'Storm Harrier', 3, 4, 2, 'gale', 'swift'),
  creature('cyclone-djinn', 'Cyclone Djinn', 4, 4, 4, 'gale', 'anchor'),
  // --- Queen: Stone ---
  creature('pebble-golem', 'Pebble Golem', 1, 1, 4, 'stone', 'guard'),
  creature('obsidian-anchorite', 'Obsidian Anchorite', 2, 3, 3, 'stone', 'anchor'),
  creature('granite-warden', 'Granite Warden', 3, 3, 6, 'stone', 'guard'),
  creature('quarry-brute', 'Quarry Brute', 4, 5, 5, 'stone'),
  creature('mountain-herald', 'Mountain Herald', 5, 6, 6, 'stone', 'surge', 'ping'),
  // --- Queen spells ---
  spell('undertow', 'Undertow', 2, 'stone', 'laneDamage', 3),
  spell('breakwater', 'Breakwall', 2, 'stone', 'healDraw', 5),
  spell('coronation', 'Crowning', 3, 'gale', 'buffAll', 1),
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));
export const PLAYER_DESIGNS = CARD_POOL.slice(0, 12).map((c) => c.id);
export const QUEEN_DESIGNS = CARD_POOL.slice(12).map((c) => c.id);

/** One-line rules text for a card, generated from its data. */
export function cardRulesText(card) {
  if (card.kind === 'spell') {
    if (card.effect === 'laneDamage') return `Deal ${card.amount} to a lane: creature, else hero.`;
    if (card.effect === 'healDraw') return `Heal ${card.amount}. Draw 1.`;
    if (card.effect === 'floodAll') return `Deal ${card.amount} to ALL enemy creatures.`;
    if (card.effect === 'buffAll') return `Your creatures get +${card.amount} power.`;
  }
  if (card.keyword === 'surge') {
    if (card.surge === 'ping') return 'SURGE: deal 1 to enemy hero.';
    if (card.surge === 'heal2') return 'SURGE: heal your hero 2.';
    if (card.surge === 'draw1') return 'SURGE: draw 1 card.';
  }
  if (card.keyword) return `${KEYWORDS[card.keyword].label}: ${KEYWORDS[card.keyword].text}`;
  return 'Strikes the lane across from it.';
}

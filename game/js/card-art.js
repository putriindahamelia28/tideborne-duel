// card-art.js — original procedural illustration for every one of the 24
// card designs. Each card gets its own scene: a gradient drowned-court sky,
// distant arches, a hand-drawn silhouette creature or spell effect with
// glowing accents, and seeded particles (embers, bubbles, feathers, grit)
// derived from the card id, so the same card always renders identically.
// No external assets; pure inline SVG generated from card data.

import { SUITS } from './cards-data.js';

/** Deterministic pseudo-random stream from a card id (stable art). */
function seededParticles(id, count, color) {
  let h = 2166136261;
  for (const ch of id) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = (4 + next() * 112).toFixed(1), y = (4 + next() * 66).toFixed(1);
    const r = (0.7 + next() * 1.7).toFixed(1), o = (0.35 + next() * 0.6).toFixed(2);
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${o}"/>`;
  }
  return out;
}

const eye = (x, y, c = '#ffe9a8') =>
  `<circle cx="${x}" cy="${y}" r="2.1" fill="${c}"/><circle cx="${x}" cy="${y}" r="4" fill="${c}" opacity=".25"/>`;

/** Scene painters: (silhouette, accent, glow) -> SVG body for viewBox 120x80. */
const SCENES = {
  'cinder-sprite': (s, a, g) =>
    `<path d="M60 14 C70 30 80 38 77 54 C74 68 66 74 58 73 C47 72 40 63 43 50 C45 40 52 35 54 25 C58 32 62 34 65 34 C63 26 61 20 60 14Z" fill="${s}"/>` +
    `<path d="M44 44 Q26 36 20 22 Q34 26 40 34 Q30 32 24 36 Q36 44 44 50Z" fill="${a}"/>` +
    `<path d="M76 44 Q94 36 100 22 Q86 26 80 34 Q90 32 96 36 Q84 44 76 50Z" fill="${a}"/>` +
    `<path d="M60 44 C65 51 68 55 66 62 C64 68 58 69 55 65 C51 61 54 53 58 49Z" fill="${g}"/>${eye(53, 42)}${eye(67, 42)}`,
  'kiln-hound': (s, a, g) =>
    `<path d="M18 58 Q14 40 28 34 L44 30 Q52 20 66 21 L82 24 Q96 20 102 30 L98 38 Q90 36 84 40 L80 58 L72 58 L70 46 L40 48 L36 58 L28 58 L26 48 Q18 52 18 58Z" fill="${s}"/>` +
    `<path d="M20 40 Q6 34 8 18 Q16 28 24 30 Q14 26 12 20 Q22 30 26 38Z" fill="${a}"/>` +
    `<path d="M84 22 L90 8 L96 20Z" fill="${s}"/><path d="M70 20 L74 8 L80 19Z" fill="${s}"/>` +
    `<path d="M34 44 Q48 38 64 42" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>${eye(92, 30)}`,
  'magma-herald': (s, a, g) =>
    `<path d="M48 78 L54 34 Q60 26 66 34 L72 78 Q60 72 48 78Z" fill="${s}"/>` +
    `<circle cx="60" cy="26" r="8" fill="${s}"/><path d="M50 22 L60 6 L70 22 L64 18 L60 24 L56 18Z" fill="${a}"/>` +
    `<rect x="80" y="10" width="3" height="62" fill="${s}"/><path d="M83 10 L106 16 L83 26Z" fill="${a}"/>` +
    `<path d="M54 78 L58 56 L62 66 L66 50" stroke="${g}" stroke-width="2.5" fill="none"/>${eye(57, 26)}${eye(63, 26)}`,
  'pyre-colossus': (s, a, g) =>
    `<path d="M34 78 L38 34 Q40 22 52 20 L68 20 Q80 22 82 34 L86 78 L72 78 L70 52 L50 52 L48 78Z" fill="${s}"/>` +
    `<path d="M38 36 Q18 40 16 62 L28 64 Q30 50 38 46Z" fill="${s}"/><path d="M82 36 Q102 40 104 62 L92 64 Q90 50 82 46Z" fill="${s}"/>` +
    `<rect x="50" y="8" width="20" height="14" rx="3" fill="${s}"/>` +
    `<path d="M60 26 C66 34 70 38 67 46 C64 51 56 51 53 45 C50 38 56 33 60 26Z" fill="${g}"/>` +
    `<path d="M42 30 L50 40 M78 30 L70 40" stroke="${a}" stroke-width="3" stroke-linecap="round"/>${eye(55, 15)}${eye(65, 15)}`,
  'tidepool-acolyte': (s, a, g) =>
    `<ellipse cx="60" cy="68" rx="42" ry="8" fill="${a}" opacity=".45"/><ellipse cx="60" cy="68" rx="28" ry="5" fill="none" stroke="${g}" stroke-width="2"/>` +
    `<path d="M46 68 Q48 40 60 34 Q72 40 74 68 Q60 62 46 68Z" fill="${s}"/>` +
    `<path d="M50 38 Q60 24 70 38 Q60 32 50 38Z" fill="${a}"/><circle cx="60" cy="50" r="7" fill="${g}"/><circle cx="60" cy="50" r="12" fill="${g}" opacity=".25"/>${eye(56, 40, '#bff0ff')}${eye(64, 40, '#bff0ff')}`,
  'reef-guardian': (s, a, g) =>
    `<path d="M22 62 Q24 34 58 30 Q94 34 98 62 Q60 72 22 62Z" fill="${s}"/>` +
    `<path d="M38 44 Q50 36 60 44 Q50 52 38 44Z M62 42 Q74 34 84 42 Q74 50 62 42Z M50 56 Q60 49 70 56 Q60 63 50 56Z" fill="${a}" opacity=".8"/>` +
    `<circle cx="104" cy="52" r="8" fill="${s}"/><path d="M30 64 L22 74 L38 72Z M86 64 L94 74 L78 72Z" fill="${s}"/>` +
    `<path d="M46 30 Q44 18 36 14 M60 28 Q60 14 52 8 M74 30 Q78 18 70 12" stroke="${g}" stroke-width="4" fill="none" stroke-linecap="round"/>${eye(106, 50, '#bff0ff')}`,
  'current-dancer': (s, a, g) =>
    `<path d="M60 16 Q70 30 64 44 Q80 52 92 44 Q84 62 64 60 Q50 72 34 66 Q50 58 48 46 Q38 34 48 22 Q54 14 60 16Z" fill="${s}"/>` +
    `<circle cx="58" cy="12" r="6" fill="${s}"/><path d="M52 8 Q44 0 36 4 Q46 10 50 14Z" fill="${a}"/>` +
    `<path d="M20 62 Q40 50 60 62 T100 62" stroke="${g}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` +
    `<path d="M14 72 Q36 62 58 72 T106 72" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>${eye(60, 12, '#bff0ff')}`,
  'wave-caller': (s, a, g) =>
    `<path d="M8 80 L8 52 Q30 20 62 18 Q96 20 100 44 Q88 34 74 40 Q90 48 88 62 L112 62 L112 80Z" fill="${a}"/>` +
    `<path d="M8 52 Q30 20 62 18 Q96 20 100 44" stroke="${g}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    `<path d="M50 80 L54 52 Q60 46 66 52 L70 80Z" fill="${s}"/><circle cx="60" cy="44" r="6" fill="${s}"/>` +
    `<path d="M54 54 L38 40 M66 54 L82 40" stroke="${s}" stroke-width="6" stroke-linecap="round"/>${eye(58, 44, '#bff0ff')}${eye(63, 44, '#bff0ff')}`,
  'deepwater-leviathan': (s, a, g) =>
    `<path d="M6 66 Q30 48 52 62 Q74 76 96 60 Q108 52 114 58 L114 80 L6 80Z" fill="${a}" opacity=".55"/>` +
    `<path d="M30 80 Q26 44 48 30 Q72 16 92 28 L106 20 L100 34 Q108 44 96 52 Q78 62 62 50 Q44 38 44 80Z" fill="${s}"/>` +
    `<path d="M52 28 Q58 12 72 8 Q66 20 68 30Z" fill="${a}"/><path d="M96 40 L104 44 L95 48Z" fill="#e8fbff"/>` +
    `<path d="M60 44 Q72 52 86 48" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>${eye(90, 34, '#bff0ff')}`,
  'emberfall': (s, a, g) =>
    `<path d="M0 80 L0 64 Q30 54 60 64 T120 64 L120 80Z" fill="${s}"/>` +
    [18, 42, 66, 92].map((x, i) => `<path d="M${x} ${6 + i * 4} L${x - 12} ${38 + i * 3}" stroke="${a}" stroke-width="4" stroke-linecap="round"/>` +
      `<circle cx="${x - 13}" cy="${41 + i * 3}" r="5" fill="${g}"/>`).join('') +
    `<path d="M30 70 Q44 62 58 70 M70 74 Q86 66 100 74" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  'second-wind': (s, a, g) =>
    `<path d="M14 30 Q52 12 84 24 Q104 32 94 46 Q86 56 74 48 Q66 41 74 34" stroke="${a}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    `<path d="M8 58 Q44 44 78 54" stroke="${g}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M60 52 l3.5 8 8 3.5 -8 3.5 -3.5 8 -3.5 -8 -8 -3.5 8 -3.5Z" fill="${g}"/>` +
    `<circle cx="30" cy="66" r="4" fill="none" stroke="${g}" stroke-width="2"/><circle cx="92" cy="64" r="3" fill="none" stroke="${g}" stroke-width="2"/>`,
  'flood': (s, a, g) =>
    `<path d="M0 80 L0 44 Q26 8 66 8 Q104 10 108 38 Q94 24 76 30 Q96 40 92 58 L120 58 L120 80Z" fill="${a}"/>` +
    `<path d="M0 44 Q26 8 66 8 Q104 10 108 38" stroke="${g}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<rect x="18" y="52" width="8" height="28" fill="${s}"/><rect x="48" y="56" width="8" height="24" fill="${s}"/><rect x="82" y="54" width="8" height="26" fill="${s}"/>` +
    `<path d="M10 72 Q34 62 58 72 T110 72" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  'zephyr-sprite': (s, a, g) =>
    `<path d="M60 26 Q72 40 66 58 Q60 70 52 58 Q46 42 54 28Z" fill="${s}"/><circle cx="59" cy="20" r="8" fill="${s}"/>` +
    `<path d="M52 36 Q30 24 16 30 Q32 42 48 46Z" fill="${a}"/><path d="M66 36 Q88 24 102 30 Q86 42 70 46Z" fill="${a}"/>` +
    `<path d="M40 68 Q60 58 82 68" stroke="${g}" stroke-width="3.5" fill="none" stroke-linecap="round"/>${eye(55, 20, '#e2d2ff')}${eye(63, 20, '#e2d2ff')}`,
  'gale-oracle': (s, a, g) =>
    `<ellipse cx="60" cy="40" rx="44" ry="24" fill="${s}"/><ellipse cx="60" cy="40" rx="30" ry="16" fill="#e2d2ff"/>` +
    `<circle cx="60" cy="40" r="11" fill="${a}"/><circle cx="60" cy="40" r="5" fill="#1c0f33"/><circle cx="63" cy="36" r="2" fill="#fff"/>` +
    `<path d="M22 66 Q44 56 66 66 M56 72 Q80 62 102 72" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    `<path d="M30 16 l6 8 M90 16 l-6 8" stroke="${g}" stroke-width="3" stroke-linecap="round"/>`,
  'storm-harrier': (s, a, g) =>
    `<path d="M60 44 Q40 20 12 14 Q34 38 52 48 Q30 44 16 50 Q40 60 58 56 L52 72 L62 60 L72 72 L66 54 Q92 58 106 46 Q88 42 70 46 Q92 34 104 12 Q76 20 60 44Z" fill="${s}"/>` +
    `<path d="M58 50 L62 42 L68 50 L62 56Z" fill="${a}"/><path d="M88 58 L80 72 L90 70 L84 80 L98 64 L90 64Z" fill="${g}"/>${eye(60, 48, '#e2d2ff')}`,
  'cyclone-djinn': (s, a, g) =>
    `<path d="M34 26 Q60 12 86 26 Q78 36 66 34 Q82 44 70 54 Q80 64 60 78 Q44 64 52 54 Q38 44 52 34 Q40 36 34 26Z" fill="${s}"/>` +
    `<circle cx="60" cy="18" r="9" fill="${s}"/><path d="M52 12 Q60 2 70 10 Q62 12 58 16Z" fill="${a}"/>` +
    `<path d="M40 40 L18 32 M80 40 L102 32" stroke="${s}" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M44 46 Q60 52 76 46" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>${eye(56, 18, '#e2d2ff')}${eye(64, 18, '#e2d2ff')}`,
  'pebble-golem': (s, a, g) =>
    `<circle cx="60" cy="22" r="12" fill="${s}"/><ellipse cx="60" cy="48" rx="20" ry="17" fill="${s}"/>` +
    `<circle cx="36" cy="44" r="9" fill="${s}"/><circle cx="84" cy="44" r="9" fill="${s}"/>` +
    `<ellipse cx="48" cy="72" rx="10" ry="6" fill="${s}"/><ellipse cx="72" cy="72" rx="10" ry="6" fill="${s}"/>` +
    `<path d="M48 40 Q60 46 72 40 M50 56 Q60 61 70 56" stroke="${a}" stroke-width="3" fill="none"/>${eye(55, 21)}${eye(65, 21)}`,
  'obsidian-anchorite': (s, a, g) =>
    `<path d="M46 80 L52 36 Q60 28 68 36 L74 80 Q60 74 46 80Z" fill="${s}"/><circle cx="60" cy="28" r="8" fill="${s}"/>` +
    `<path d="M60 2 L66 14 L60 20 L54 14Z M36 8 L44 16 L38 22 L32 14Z M84 8 L76 16 L82 22 L88 14Z" fill="${a}"/>` +
    `<path d="M84 30 v34 M72 52 Q84 66 96 52 M78 36 h12" stroke="${g}" stroke-width="4" fill="none" stroke-linecap="round"/>${eye(56, 28)}${eye(64, 28)}`,
  'granite-warden': (s, a, g) =>
    `<path d="M36 78 L40 30 Q60 20 80 30 L84 78Z" fill="${s}"/>` +
    `<path d="M44 34 L76 34 L74 62 Q60 72 46 62Z" fill="${a}"/><path d="M60 40 L66 50 L60 60 L54 50Z" fill="${g}"/>` +
    `<rect x="50" y="10" width="20" height="13" rx="3" fill="${s}"/><path d="M50 10 h20 M54 10 v-5 M60 10 v-6 M66 10 v-5" stroke="${s}" stroke-width="4"/>${eye(55, 17)}${eye(65, 17)}`,
  'quarry-brute': (s, a, g) =>
    `<path d="M34 80 L38 42 Q42 28 60 27 Q78 28 82 42 L86 80 L70 80 L68 58 L52 58 L50 80Z" fill="${s}"/>` +
    `<circle cx="60" cy="20" r="10" fill="${s}"/><path d="M38 44 Q18 48 14 66 L28 68 Q32 56 40 54Z" fill="${s}"/>` +
    `<path d="M82 44 Q100 36 104 22 L92 18 Q88 32 80 36Z" fill="${s}"/><circle cx="102" cy="16" r="9" fill="${a}"/>` +
    `<path d="M46 40 Q60 46 74 40" stroke="${g}" stroke-width="3" fill="none"/>${eye(55, 19)}${eye(65, 19)}`,
  'mountain-herald': (s, a, g) =>
    `<path d="M6 80 L44 26 L60 48 L78 18 L114 80Z" fill="${s}"/>` +
    `<path d="M44 26 L52 36 L44 40 L37 34Z M78 18 L87 29 L78 33 L70 27Z" fill="#fff3d6"/>` +
    `<path d="M52 80 L56 54 Q60 50 64 54 L68 80Z" fill="${a}"/><circle cx="60" cy="47" r="5" fill="${a}"/>` +
    `<path d="M64 50 L86 42 L88 50 L66 56Z" fill="${g}"/>${eye(58, 47)}${eye(63, 47)}`,
  'undertow': (s, a, g) =>
    `<path d="M60 78 Q18 70 16 46 Q14 20 44 14 Q76 8 92 28 Q104 44 90 56 Q78 66 64 58 Q52 51 58 40 Q63 32 72 36" stroke="${a}" stroke-width="9" fill="none" stroke-linecap="round"/>` +
    `<path d="M60 78 Q18 70 16 46 Q14 20 44 14" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M30 62 l-6 10 M92 62 l6 10" stroke="${g}" stroke-width="3" stroke-linecap="round"/>`,
  'breakwater': (s, a, g) =>
    `<path d="M14 80 L20 44 L44 36 L66 44 L92 36 L106 48 L110 80Z" fill="${s}"/>` +
    `<path d="M20 56 h84 M34 44 v16 M58 42 v18 M82 42 v16" stroke="${a}" stroke-width="3"/>` +
    `<path d="M4 40 Q24 24 44 38 Q30 34 24 42 Q40 40 48 48" stroke="${g}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M72 34 Q92 20 110 32" stroke="${g}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  'coronation': (s, a, g) =>
    [24, 44, 60, 76, 96].map((x) => `<path d="M60 44 L${x} 6" stroke="${g}" stroke-width="3" opacity=".55"/>`).join('') +
    `<path d="M30 58 L26 30 L44 44 L60 22 L76 44 L94 30 L90 58Z" fill="${a}"/>` +
    `<rect x="30" y="58" width="60" height="9" rx="3" fill="${g}"/>` +
    `<circle cx="44" cy="52" r="4" fill="${s}"/><circle cx="60" cy="50" r="4.5" fill="${s}"/><circle cx="76" cy="52" r="4" fill="${s}"/>` +
    `<path d="M18 80 Q60 68 102 80" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
};

/** Unique illustrated SVG scene for one card design. */
export function cardArtSvg(card) {
  const suit = SUITS[card.suit];
  const gid = `art-${card.id}`;
  const sky = {
    ember: ['#8a2c12', '#ffb37a'], tide: ['#086a84', '#7fe0f4'],
    gale: ['#56348c', '#cdb2ea'], stone: ['#8a6414', '#ffe9a8'],
  }[card.suit];
  const pale = { ember: '#ffd75e', tide: '#d8f6ff', gale: '#efe4fb', stone: '#fff3d6' }[card.suit];
  const silhouette = '#16262f';
  const backdrop =
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[0]}"/></linearGradient></defs>` +
    `<rect width="120" height="80" fill="url(#${gid})"/>` +
    `<circle cx="96" cy="16" r="17" fill="${suit.color}" opacity=".28"/>` +
    `<circle cx="96" cy="16" r="8" fill="#fffdf2" opacity=".9"/>` +
    `<path d="M6 80 L6 34 Q14 24 22 34 L22 80 M98 80 L98 34 Q106 24 114 34 L114 80" fill="#000" opacity=".28"/>` +
    `<circle cx="60" cy="44" r="34" fill="#fffdf2" opacity=".30"/>` +
    `<circle cx="60" cy="44" r="34" fill="none" stroke="#fffdf2" stroke-width="1.6" opacity=".4"/>` +
    seededParticles(card.id, 22, card.suit === 'ember' ? '#ffb37a' : '#cfeef7');
  // Scene scaled up so the creature fills its window at thumbnail size.
  const scene = `<g transform="translate(60 80) scale(1.14) translate(-60 -80)">` +
    `${(SCENES[card.id] || SCENES.flood)(silhouette, pale, suit.color)}</g>`;
  const foreground = `<path d="M0 80 L0 74 Q30 66 60 74 T120 74 L120 80Z" fill="#000" opacity=".3"/>` +
    `<path d="M0 76 Q30 68 60 76 T120 76" stroke="#fffdf2" stroke-width="1.6" fill="none" opacity=".45"/>`;
  return `<svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${backdrop}${scene}${foreground}</svg>`;
}

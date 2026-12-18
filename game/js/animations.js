// animations.js — peak-moment popups and hit shakes. CSS does the motion;
// this module places the words where the action happened.

const LANE_X = [455, 640, 825]; // lane centres in stage coordinates

export function showPopup(text, kind, x = 640, y = 350, sticky = false) {
  const layer = document.getElementById('popup-layer');
  const el = document.createElement('div');
  el.className = `popup ${kind}` + (sticky ? ' sticky' : '');
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  if (!sticky) setTimeout(() => el.remove(), 1650);
  return el;
}

export function clearPopups() {
  document.getElementById('popup-layer').innerHTML = '';
}

/** Spark burst + shockwave ring at a combo's peak moment. */
export function showBurst(x, y, kind, sticky = false) {
  const layer = document.getElementById('popup-layer');
  const el = document.createElement('div');
  el.className = 'burst' + (kind === 'crosscurrent' ? ' cross' : '');
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  let sparks = '<span class="burst-ring"></span>';
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * 360 + (i % 3) * 7;
    const dist = 110 + (i % 4) * 34;
    sparks += `<i style="--a:${angle}deg;--d:${dist}px;--s:${i % 3 === 0 ? 1.5 : 1}"></i>`;
  }
  el.innerHTML = sparks;
  layer.appendChild(el);
  if (!sticky) setTimeout(() => el.remove(), 900);
  return el;
}

/** Turn rule events into visible moments: resonance, damage, healing. */
export function animateEvents(events, stickyCombo = false) {
  for (const event of events) {
    if (event.type === 'resonance') {
      showBurst(640, 390, 'resonance', stickyCombo);
      showPopup('+2 RESONANCE!', 'resonance', 640, 390, stickyCombo); // VS row: clear of tile power
    } else if (event.type === 'crosscurrent') {
      showBurst(640, 390, 'crosscurrent', stickyCombo);
      showPopup('CROSSCURRENT +1 ENERGY', 'crosscurrent', 640, 390, stickyCombo);
    } else if (event.type === 'strike' || event.type === 'damage') {
      const lane = event.targetLane !== undefined ? event.targetLane : event.lane;
      const x = lane >= 0 ? LANE_X[lane] : 640;
      const y = event.side === 'queen' || event.targetLane === -1 ? 250 : 430;
      showPopup(`−${event.amount}`, 'damage', x, event.targetLane === -1 ? 120 : y);
      shakeTile(event.side === 'player' ? 'queen' : 'player', lane);
    } else if (event.type === 'heal') {
      showPopup(`+${event.amount} HP`, 'heal', event.side === 'player' ? 1050 : 230, event.side === 'player' ? 300 : 110);
    }
  }
}

function shakeTile(side, lane) {
  if (lane === undefined || lane < 0) return;
  const tile = document.querySelector(`.creature-tile[data-side="${side}"][data-lane="${lane}"]`);
  if (tile) {
    tile.classList.remove('shake');
    void tile.offsetWidth; // restart the animation
    tile.classList.add('shake');
  }
}

/** Slow bubbles rising through the drowned court (cosmetic only). */
export function startBubbles(rngFx) {
  const wrap = document.getElementById('bubbles');
  for (let i = 0; i < 26; i++) {
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    const size = 4 + rngFx() * 13;
    bubble.style.width = `${size}px`;
    bubble.style.height = `${size}px`;
    bubble.style.left = `${rngFx() * 1260}px`;
    bubble.style.top = `${700 + rngFx() * 40}px`;
    bubble.style.animationDuration = `${9 + rngFx() * 14}s`;
    bubble.style.animationDelay = `${-rngFx() * 16}s`;
    wrap.appendChild(bubble);
  }
}

// input-controls.js — mouse + keyboard: click card then lane, keys 1-6
// select a card, Q/W/E choose a lane, Space ends turn, U undo, M mute.

export function bindControls(ui) {
  const $ = (id) => document.getElementById(id);
  $('play-button').addEventListener('click', () => ui.startDuel());
  $('how-button').addEventListener('click', () => ui.showHow(true));
  $('help-button').addEventListener('click', () => ui.showHow(true));
  $('how-close-button').addEventListener('click', () => ui.showHow(false));
  $('end-turn-button').addEventListener('click', () => ui.endPlayerTurn());
  $('undo-button').addEventListener('click', () => ui.undoPlay());
  $('concede-button').addEventListener('click', () => ui.concede());
  $('rematch-button').addEventListener('click', () => ui.rematch());
  $('title-button').addEventListener('click', () => ui.backToTitle());
  $('mute-button').addEventListener('click', () => ui.toggleSound());
  document.querySelectorAll('.difficulty').forEach((button) => {
    button.addEventListener('click', () => ui.setDifficulty(button.dataset.difficulty));
  });
  document.querySelectorAll('.ladder-node').forEach((node) => {
    node.addEventListener('click', () => ui.chooseLadderNode(Number(node.dataset.node)));
  });

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'escape') { ui.showHow(false); ui.deselect(); return; }
    if (key === 'm') { ui.toggleSound(); return; }
    if (key === '?') { ui.showHow(true); return; }
    if (ui.phase === 'title' && (key === 'enter' || key === ' ')) {
      event.preventDefault();
      ui.startDuel();
      return;
    }
    if (ui.phase !== 'duel') return;
    if (key >= '1' && key <= '6') ui.onCardClick(Number(key) - 1);
    else if (key === 'q') ui.onLaneClick(0);
    else if (key === 'w') ui.onLaneClick(1);
    else if (key === 'e') ui.onLaneClick(2);
    else if (key === ' ' || key === 'enter') { event.preventDefault(); ui.endPlayerTurn(); }
    else if (key === 'u') ui.undoPlay();
  });
}

/** Fit the fixed 1280x720 stage into any desktop window, centred. */
export function fitStageToWindow() {
  const stage = document.getElementById('stage');
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

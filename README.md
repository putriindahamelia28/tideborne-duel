# tideborne-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/putriindahamelia28/tideborne-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/putriindahamelia28/tideborne-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Tideborne Duel — an open-hand card duel in three tide lanes against the Drowned Queen. Both hands lie face-up, her next intent is telegraphed on a banner, and the rotating tide makes the same card worth more or less depending on lane and round. Same-suit pairs strike Resonance (+2 power, draw); new-suit pairs ride the Crosscurrent (bank +1 energy). Climb the Court Ladder — Shallows, Channel, Deep, Throne — each step a harder duel, progress saved on your device.

## Run it

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080 in desktop Chrome
```

Mouse: click a card, then a lane. Keyboard: 1–6 select, Q/W/E lane, Space end turn, U undo, M mute, ? help. No network, no build step, no libraries — plain DOM/CSS/ES modules with synthesized WebAudio sound.

---

<sub>Entered on [make.fun](https://make.fun/?ref=th2a97eh&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

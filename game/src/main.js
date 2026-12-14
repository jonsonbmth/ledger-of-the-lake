// Ledger of the Lake — entry point: wires world, HUD, logic, input and the frame loop.
// Seven days on a mountain lake to beat Old Marta's ledger total of 2,900 coins.
import { buildWorld } from './world.js';
import { createHud } from './hud.js';
import { createGame } from './logic.js';
import { stageShot } from './shots.js';
import { ensureAudio, toggleMute } from './audio.js';
import { LURES, RODS } from './config.js';

const canvas = document.getElementById('scene');
const world = buildWorld(canvas);
const params = new URLSearchParams(location.search);
const shot = parseInt(params.get('shot') || '0', 10);

let game;
const hud = createHud(() => game, (kind, id) => game.buy(kind, id));
game = createGame(world, hud, shot ? 20261214 : undefined);
hud.render();

if (shot >= 1 && shot <= 4) stageShot(shot, game, world, hud);
else if (params.get('help') === '1') showHelp();

function showHelp() {
  game.paused = true;
  hud.help(`
    <div class="stamp">HOW THE LEDGER WORKS</div>
    <h1 style="font-size:30px">Seven days. One lake.<br>Old Marta's total: 2,900.</h1>
    <p style="text-align:left;line-height:1.55;font-size:14.5px">
    <b>Aim</b> with the mouse — the golden ring is your cast. <b>Hold SPACE</b> to charge,
    release in the gold zone to reach the <b>deep hole</b>, where the rare fish sleep.
    Reed shallows bite fast and small; open water holds trout and bass.<br><br>
    When the bobber dives, <b>press SPACE to strike</b>. Then <b>hold to reel</b> and
    <b>release when tension nears the break point</b> — fish run in surges, and a snapped
    line writes nothing in the ledger.<br><br>
    Every landed fish is <b>counted in the ledger</b> at its coin value and paid into your
    purse. Spend it in the <b>tackle shop</b> (keys 1–7): better lures wake rarer species,
    stronger rods land them. Dawn, dusk and rain favour the epics.
    Beat 2,900 before the ice comes on the evening of day seven.</p>
    <div class="hint">Press <kbd>H</kbd> or <kbd>SPACE</kbd> to fish · <kbd>B</kbd> species book · <kbd>P</kbd> pause · <kbd>M</kbd> mute · <kbd>R</kbd> restart</div>`);
}

let spaceDown = false;
addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (game.paused) { game.paused = false; hud.hideHelp(); return; }
    if (!spaceDown) { spaceDown = true; game.press(); }
  }
  else if (k === 'h') { if (game.paused) { game.paused = false; hud.hideHelp(); } else showHelp(); }
  else if (k === 'p') { game.paused = !game.paused; hud.toast(game.paused ? 'Paused — the lake waits' : 'Fishing again'); }
  else if (k === 'm') { ensureAudio(); hud.toast(toggleMute() ? 'Sound off' : 'Sound on'); }
  else if (k === 'b') hud.toggleBook();
  else if (k === 'r') game.reset();
  else if (k >= '1' && k <= '4') game.buy('lure', LURES[+k - 1].id);
  else if (k >= '5' && k <= '7') game.buy('rod', RODS[+k - 5].id);
});
addEventListener('keyup', e => {
  if (e.key === ' ' || e.key === 'Enter') { spaceDown = false; game.release(); }
});
let mouseDown = false;
canvas.addEventListener('pointermove', e => {
  game.setTarget((e.clientX / innerWidth) * 2 - 1, 1 - e.clientY / innerHeight);
});
canvas.addEventListener('pointerdown', e => {
  ensureAudio();
  if (game.paused) { game.paused = false; hud.hideHelp(); return; }
  mouseDown = true; game.press();
});
addEventListener('pointerup', () => { if (mouseDown) { mouseDown = false; game.release(); } });

document.getElementById('status').textContent =
  'Ledger of the Lake. Aim with the mouse, hold space to cast, strike when the bobber dives, reel against the tension meter. Beat 2,900 coins in seven days.';

let last = performance.now(), elapsed = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  elapsed += dt;
  if (!game.paused) {
    game.update(dt);
    world.update(dt, elapsed);
    // gentle camera breathing; keeps the dock, angler and lake framed
    world.camera.position.x = 6.6 + Math.sin(elapsed * 0.11) * 0.35;
    world.camera.position.y = 6.2 + Math.sin(elapsed * 0.16) * 0.14;
    world.camera.lookAt(-0.9, 0.7, -7);
  }
  world.renderer.render(world.scene, world.camera);
}
requestAnimationFrame(frame);
window.__game = game; // handy for local smoke tests

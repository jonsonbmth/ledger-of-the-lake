// Deterministic screenshot staging (?shot=1..4): the real scene and HUD, posed at
// the four moments that tell the story — cast, fight, counted catch, shop at dusk.
import { SPECIES, WEATHERS, LURES, RODS } from './config.js';
import { fishSVG } from './hud.js';

const ENTRIES = [
  ['Ember Perch', 0.6, 25], ['Rainbow Trout', 1.4, 109], ['Silver Roach', 0.4, 14],
  ['Bronze Bass', 1.9, 160], ['Reed Pike', 2.6, 239], ['Lantern Bluegill', 0.5, 24],
  ['King Salmon', 3.1, 403], ['Ember Perch', 0.8, 34], ['Mud Catfish', 4.2, 370],
  ['Rainbow Trout', 1.1, 86], ['Gilded Koi', 1.6, 416], ['Bronze Bass', 2.2, 185],
  ['Stone Sturgeon', 5.4, 637],
];
function seedLedger(game, upto) {
  game.ledger = ENTRIES.slice(0, upto).map(([name, weight, value], i) => ({ no: i + 1, name, weight, value, day: i >= upto - 3 ? game.day : 1 + (i / 5 | 0) }));
  game.total = game.ledger.reduce((a, e) => a + e.value, 0);
  game.todayTotal = game.ledger.filter(e => e.day === game.day).reduce((a, e) => a + e.value, 0);
  game.caught = {}; game.bestOf = {};
  for (const e of game.ledger) {
    const s = SPECIES.find(x => x.name === e.name);
    if (s) { game.caught[s.id] = (game.caught[s.id] || 0) + 1; game.bestOf[s.id] = Math.max(game.bestOf[s.id] || 0, e.weight); }
  }
  game.bestFish = { name: 'Stone Sturgeon', weight: 5.4 };
}

export function stageShot(n, game, world, hud) {
  game.frozen = true;
  game.day = 3; game.hour = 7.35; game.weather = WEATHERS[0];
  game.coins = 386; game.lure = LURES[1]; game.ownedLures = new Set(['worm', 'spinner']);
  game.note = 'Rain on the ledger page never stopped her.';

  if (n === 1) { // the cast, mid-flight over golden water
    seedLedger(game, 9); game.state = 'castfly'; game.power = 0.8;
    game.target = { x: -1.4, z: -12.5 }; game.depth = 2;
    game.bobberPos.set(0.7, 2.7, -3.1);
    hud.prompt('Charging the cast…', 'Gold zone = the deep hole, where the Ledger Fish sleeps');
    hud.meter('CAST POWER — GOLD ZONE = THE DEEP HOLE', 0.8, [0.68, 0.92]);
    game.stageFrame = t => {
      game.bobberPos.y = 2.7 + Math.sin(t * 1.6) * 0.12;
      if ((t * 2 | 0) !== ((t - 0.016) * 2 | 0)) world.ripple(-4.5 + Math.sin(t) * 3, -7.5, false);
    };
  } else if (n === 2) { // fish on, leaping at the end of the line
    seedLedger(game, 11); game.state = 'fight'; game.hour = 9.2; game.weather = WEATHERS[2];
    game.tension = 74; game.distance = 6.8;
    const s = SPECIES.find(x => x.id === 'salmon');
    game.fish = { species: s, weight: 3.4, length: 71, value: 442 };
    world.setHeroFish(s.color, s.belly, 1.5); world.heroFish.visible = true;
    hud.prompt('It runs! Ease off!', 'Rare on the line · tension breaks at 100');
    hud.meter('LINE TENSION — 6.8 m TO THE DOCK', 0.74);
    let lastSplash = 0;
    game.stageFrame = t => {
      const leap = Math.abs(Math.sin(t * 1.5));
      world.heroFish.position.set(0.55, 0.3 + leap * 1.15, -2.5);
      world.heroFish.rotation.set(0, 2.5, 0.6 - leap * 0.55);
      game.bobberPos.set(-0.35, 1.15 + leap * 1.0, -2.35);
      if (t - lastSplash > 0.32) { lastSplash = t; world.splash(0.55, 0.12, -2.5, 40, 1.7); world.ripple(0.55, -2.5, true); }
    };
  } else if (n === 3) { // the catch, counted and entered
    seedLedger(game, 13); game.state = 'card'; game.hour = 11.1; game.flashEntry = true;
    game.coins = 1023;
    const s = SPECIES.find(x => x.id === 'sturgeon');
    world.setHeroFish(s.color, s.belly, 1.6);
    hud.card(`
      <div class="stamp">ENTERED IN THE LEDGER · No. 13</div>
      <h1>Stone Sturgeon</h1><div class="latin">Acipenser saxum · Rare</div>
      ${fishSVG(s.color, s.belly)}
      <div class="grid">
        <div class="cell"><div class="k">WEIGHT</div><div class="v">5.40 kg</div></div>
        <div class="cell"><div class="k">LENGTH</div><div class="v">86 cm</div></div>
        <div class="cell"><div class="k">CAUGHT</div><div class="v">Day 3</div></div>
      </div>
      <div class="worth">The lake counts it at <b>637 coins</b></div>
      <div class="hint">198 coins behind Old Marta · 4 day(s) after today<br>Press <kbd>SPACE</kbd> to cast again</div>`);
    hud.prompt('', '');
  } else if (n === 4) { // dusk: shop + species book, the day's worth on paper
    seedLedger(game, 13); game.state = 'aim'; game.day = 3; game.hour = 18.45;
    game.weather = WEATHERS[0]; game.coins = 1023;
    game.ownedLures = new Set(['worm', 'spinner', 'minnow']); game.lure = LURES[2];
    game.ownedRods = new Set(['willow', 'ash']); game.rod = RODS[1];
    game.target = { x: 1.6, z: -11.5 }; game.depth = 2;
    hud.toggleBook(true);
    hud.prompt('Dusk on day three', 'Spend the day\'s catch wisely — Marta\'s lure is almost in reach');
    hud.meter(null);
    let lastRipple = 0;
    game.stageFrame = t => {
      if (t - lastRipple > 0.9) { lastRipple = t; world.ripple(-3 + Math.sin(t * 0.7) * 4, -8.5, false); }
    };
  }
  hud.render();
}

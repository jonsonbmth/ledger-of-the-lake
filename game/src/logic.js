// Game logic: cast, wait, strike, fight, ledger, shop, seven days against Marta's total.
import { CONTEST, WEATHERS, SPECIES, RARITY_WEIGHT, LURES, RODS, MARTA_NOTES } from './config.js';
import { mulberry } from './world.js';
import { fishSVG } from './hud.js';
import { sfx, ensureAudio } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function createGame(world, hud, seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry(seed);
  const game = {
    day: 1, hour: 6.15, weather: WEATHERS[0], coins: CONTEST.startCoins,
    total: 0, todayTotal: 0, ledger: [], caught: {}, bestOf: {}, bestFish: null,
    lure: LURES[0], rod: RODS[0], ownedLures: new Set(['worm']), ownedRods: new Set(['willow']),
    state: 'aim', note: MARTA_NOTES[0], flashEntry: false, paused: false, frozen: false,
    target: { x: -0.6, z: -8.5 }, power: 0, chargeDir: 1,
    bobberPos: new THREE.Vector3(-0.7, 2.6, 0.4), castFrom: new THREE.Vector3(), castTo: new THREE.Vector3(), castT: 0,
    waitT: 0, biteAt: 0, nibbleAt: 0, biteWindow: 0, depth: 1,
    fish: null, distance: 0, tension: 0, slackT: 0, surgeT: 0, reeling: false, holding: false,
    rodBend: 0.06, rodLift: 0.25, time: 0, dayFish: 0, stageFrame: null,
  };
  const dockPoint = new THREE.Vector3(-1.0, 0, 1.6);

  function depthOf(x, z) { if (Math.abs(x) > 5.2 || z > -5.5) return 0; if (z > -10.5) return 1; return 2; }
  function rollSpecies() {
    const duskBoost = (game.hour < 7.5 || game.hour > 17.5) ? 1.6 : 1;
    let sum = 0; const weights = SPECIES.map(s => {
      let w = RARITY_WEIGHT[s.rarity];
      w *= s.depth === game.depth ? 3.2 : s.depth === 1 ? 0.7 : 0.28;
      if (s.rarity === 'Rare' || s.rarity === 'Epic' || s.rarity === 'Legendary')
        w *= game.weather.rare * game.lure.rare * duskBoost;
      w *= game.depth === 0 ? game.lure.shallow : game.depth === 2 ? game.lure.deep : 1;
      sum += w; return w;
    });
    let r = rng() * sum;
    for (let i = 0; i < SPECIES.length; i++) { r -= weights[i]; if (r <= 0) return SPECIES[i]; }
    return SPECIES[0];
  }
  function makeCatch(species) {
    const t = Math.pow(rng(), 1.6); // most fish modest, a few whoppers
    const weight = lerp(species.weight[0], species.weight[1], t);
    const length = Math.round(16 + Math.pow(weight, 0.42) * 30);
    const value = Math.max(6, Math.round(weight * species.value));
    return { species, weight, length, value };
  }

  function setPromptForState() {
    if (game.state === 'aim') hud.prompt('Aim your cast', 'Mouse aims the golden ring · hold SPACE to charge · deep water (far ring) hides the rare ones');
    else if (game.state === 'wait') hud.prompt('Watch the bobber…', `${['Reed shallows', 'Open water', 'The deep hole'][game.depth]} · ${game.lure.name} · ${game.weather.note}`);
  }

  function startCast() {
    const p = game.power;
    const distScale = 0.5 + p * 0.72;
    const tx = clamp(game.target.x * (0.6 + p * 0.5) + (rng() - 0.5) * (p > 0.92 ? 2.2 : 0.5), -8.5, 8.5);
    const tz = clamp(1.6 + (game.target.z - 1.6) * distScale, -16, -2.6);
    game.castFrom.copy(world.rodTip); game.castTo.set(tx, 0.02, tz); game.castT = 0;
    game.depth = depthOf(tx, tz); game.state = 'castfly'; sfx.cast();
    hud.meter(null); hud.prompt('', '');
  }
  function landCast() {
    game.state = 'wait'; game.waitT = 0;
    const base = 2.6 + rng() * 4.5;
    game.biteAt = base / (game.weather.bite * (game.depth === 0 ? game.lure.shallow : game.depth === 2 ? game.lure.deep : 1));
    game.nibbleAt = 0.8 + rng() * 1.6;
    world.splash(game.castTo.x, 0.1, game.castTo.z, 22, 0.8);
    world.ripple(game.castTo.x, game.castTo.z); sfx.splash(false);
    setPromptForState();
  }
  function startFight() {
    game.state = 'fight';
    game.distance = Math.max(4, game.bobberPos.distanceTo(dockPoint));
    game.tension = 18; game.slackT = 0; game.surgeT = 0;
    const s = game.fish.species;
    world.setHeroFish(s.color, s.belly, 0.75 + Math.min(1.1, game.fish.weight * 0.22));
    world.heroFish.visible = true;
    world.splash(game.bobberPos.x, 0.15, game.bobberPos.z, 42, 1.5); sfx.splash(true);
    hud.prompt('FISH ON!', 'Hold SPACE to reel · release when tension climbs into the red');
  }
  function loseFish(reason) {
    game.state = 'aim'; world.heroFish.visible = false; hud.meter(null);
    hud.toast(reason); hud.render(); setPromptForState();
  }
  function landFish() {
    const f = game.fish, s = f.species;
    const entry = { no: game.ledger.length + 1, name: s.name, weight: f.weight, value: f.value, day: game.day };
    game.ledger.push(entry); game.flashEntry = true;
    game.coins += f.value; game.total += f.value; game.todayTotal += f.value; game.dayFish++;
    game.caught[s.id] = (game.caught[s.id] || 0) + 1;
    game.bestOf[s.id] = Math.max(game.bestOf[s.id] || 0, f.weight);
    if (!game.bestFish || f.weight > game.bestFish.weight) game.bestFish = { name: s.name, weight: f.weight };
    game.state = 'card'; hud.meter(null);
    world.splash(-1, 0.2, 0.6, 50, 1.6); sfx.splash(true); sfx.fanfare(s.rarity === 'Epic' || s.rarity === 'Legendary'); sfx.coin();
    const left = CONTEST.martaTotal - game.total;
    hud.card(`
      <div class="stamp">ENTERED IN THE LEDGER · No. ${entry.no}</div>
      <h1>${s.name}</h1><div class="latin">${s.latin} · ${s.rarity}</div>
      ${fishSVG(s.color, s.belly)}
      <div class="grid">
        <div class="cell"><div class="k">WEIGHT</div><div class="v">${f.weight.toFixed(2)} kg</div></div>
        <div class="cell"><div class="k">LENGTH</div><div class="v">${f.length} cm</div></div>
        <div class="cell"><div class="k">CAUGHT</div><div class="v">Day ${game.day}</div></div>
      </div>
      <div class="worth">The lake counts it at <b>${hud.fmt(f.value)} coins</b></div>
      <div class="hint">${left > 0 ? `${hud.fmt(left)} coins behind Old Marta · ${CONTEST.days - game.day} day(s) after today` : 'Ahead of Old Marta — her book is beaten, keep writing!'}<br>Press <kbd>SPACE</kbd> to cast again</div>`);
    hud.prompt('', ''); hud.render();
  }
  function endDay() {
    if (game.day >= CONTEST.days) return gameOver();
    game.state = 'dayend'; hud.meter(null); sfx.bell();
    hud.card(`
      <div class="stamp">DUSK · DAY ${game.day} CLOSED</div>
      <h1>${hud.fmt(game.todayTotal)} coins today</h1>
      <div class="latin">${game.dayFish} fish entered · seven-day total ${hud.fmt(game.total)} of ${hud.fmt(CONTEST.martaTotal)}</div>
      <div class="grid">
        <div class="cell"><div class="k">LEDGER</div><div class="v">${game.ledger.length}</div></div>
        <div class="cell"><div class="k">SPECIES</div><div class="v">${Object.keys(game.caught).length}/12</div></div>
        <div class="cell"><div class="k">TO BEAT MARTA</div><div class="v">${hud.fmt(Math.max(0, CONTEST.martaTotal - game.total))}</div></div>
      </div>
      <div class="hint">Tomorrow's weather is already gathering over the peaks.<br>Press <kbd>SPACE</kbd> for dawn of day ${game.day + 1}</div>`);
    hud.prompt('', '');
  }
  function nextDay() {
    game.day++; game.hour = 6.15; game.todayTotal = 0; game.dayFish = 0;
    game.weather = WEATHERS[(rng() * WEATHERS.length) | 0];
    game.note = MARTA_NOTES[game.day - 1];
    game.state = 'aim'; hud.hideCard(); world.heroFish.visible = false;
    hud.toast(`Day ${game.day} — ${game.weather.name}`); hud.render(); setPromptForState();
  }
  function gameOver() {
    game.state = 'gameover'; hud.meter(null);
    const won = game.total > CONTEST.martaTotal;
    hud.card(`
      <div class="stamp">${won ? 'THE LEDGER IS YOURS' : 'MARTA KEEPS HER BOOK'}</div>
      <h1>${won ? 'You beat Old Marta!' : 'The ice comes first'}</h1>
      <div class="latin">Seven days · ${game.ledger.length} fish · ${Object.keys(game.caught).length} of 12 species</div>
      <div class="grid">
        <div class="cell"><div class="k">YOUR TOTAL</div><div class="v">${hud.fmt(game.total)}</div></div>
        <div class="cell"><div class="k">MARTA</div><div class="v">${hud.fmt(CONTEST.martaTotal)}</div></div>
        <div class="cell"><div class="k">BEST FISH</div><div class="v">${game.bestFish ? game.bestFish.weight.toFixed(1) + ' kg' : '—'}</div></div>
      </div>
      <div class="worth">${won ? 'The lake writes your name on the last page.' : `${hud.fmt(CONTEST.martaTotal - game.total)} coins short. Marta nods, once, from the far shore.`}</div>
      <div class="hint">Press <kbd>R</kbd> to fish another seven days</div>`);
    hud.prompt('', ''); sfx.fanfare(won);
  }

  game.buy = (kind, id) => {
    ensureAudio();
    const items = kind === 'lure' ? LURES : RODS;
    const item = items.find(i => i.id === id); if (!item) return;
    const owned = kind === 'lure' ? game.ownedLures : game.ownedRods;
    if (!owned.has(id)) {
      if (game.coins < item.price) { sfx.denied(); hud.toast(`Not enough coins — ${item.name} costs ${hud.fmt(item.price)}`); return; }
      game.coins -= item.price; owned.add(id); sfx.buy();
      hud.toast(`Bought ${item.name} for ${hud.fmt(item.price)} coins`);
    } else sfx.coin();
    if (kind === 'lure') game.lure = item; else game.rod = item;
    hud.render();
  };

  game.press = () => {
    ensureAudio();
    if (game.paused || game.frozen) return;
    game.holding = true;
    if (game.state === 'aim') { game.state = 'charge'; game.power = 0; game.chargeDir = 1; }
    else if (game.state === 'bite') { game.fish = makeCatch(rollSpecies()); startFight(); }
    else if (game.state === 'card') { hud.hideCard(); game.flashEntry = false; world.heroFish.visible = false; game.state = 'aim'; hud.render(); setPromptForState(); }
    else if (game.state === 'dayend') nextDay();
  };
  game.release = () => {
    game.holding = false;
    if (game.state === 'charge') startCast();
  };

  game.update = dt => {
    game.time += dt;
    if (!game.frozen && !game.paused && ['aim', 'charge', 'castfly', 'wait', 'bite', 'fight'].includes(game.state)) {
      game.hour += dt * CONTEST.hoursPerSecond;
      if (game.hour >= CONTEST.dusk && (game.state === 'aim' || game.state === 'wait')) { game.hour = CONTEST.dusk; endDay(); }
      game.hour = Math.min(game.hour, CONTEST.dusk);
    }
    world.setMood(game.hour, game.weather);

    // rod pose by state
    let bendT = 0.06, liftT = 0.25;
    if (game.state === 'charge') { bendT = 0.1 + game.power * 0.35; liftT = 0.75; }
    if (game.state === 'castfly') { bendT = 0.2; liftT = 0.6; }
    if (game.state === 'wait' || game.state === 'bite') { bendT = game.state === 'bite' ? 0.55 : 0.16; liftT = 0.4; }
    if (game.state === 'fight') { bendT = 0.35 + (game.tension / 100) * 0.75; liftT = 0.65; }
    if (game.state === 'card') { bendT = 0.2; liftT = 0.8; }
    game.rodBend = lerp(game.rodBend, bendT, Math.min(1, dt * 7));
    game.rodLift = lerp(game.rodLift, liftT, Math.min(1, dt * 7));
    world.setRod(game.rodBend, game.rodLift);

    if (!game.frozen && !game.paused) {
      if (game.state === 'charge') {
        game.power += game.chargeDir * dt * 0.85;
        if (game.power > 1) { game.power = 1; game.chargeDir = -1; }
        if (game.power < 0) { game.power = 0; game.chargeDir = 1; }
        hud.meter('CAST POWER — GOLD ZONE = THE DEEP HOLE', game.power, [0.68, 0.92]);
        hud.prompt('Charging the cast…', 'Gold zone = the deep hole, where the Ledger Fish sleeps');
      } else if (game.state === 'castfly') {
        game.castT += dt / 0.95;
        const t = Math.min(1, game.castT);
        game.bobberPos.lerpVectors(game.castFrom, game.castTo, t);
        game.bobberPos.y += Math.sin(t * Math.PI) * 3.4;
        if (t >= 1) { game.bobberPos.copy(game.castTo); landCast(); }
      } else if (game.state === 'wait') {
        game.waitT += dt;
        game.bobberPos.y = 0.02 + Math.sin(game.time * 2.2) * 0.045;
        if (game.waitT > game.nibbleAt && game.waitT < game.biteAt) {
          game.nibbleAt = game.waitT + 0.9 + rng() * 1.8;
          world.ripple(game.bobberPos.x, game.bobberPos.z); sfx.nibble();
          game.bobberPos.y -= 0.06;
        }
        if (game.waitT >= game.biteAt) {
          game.state = 'bite'; game.biteWindow = 0.95;
          world.splash(game.bobberPos.x, 0.1, game.bobberPos.z, 30, 1.1);
          world.ripple(game.bobberPos.x, game.bobberPos.z, true); sfx.bite();
          hud.prompt('STRIKE! Press SPACE!', 'Something has the lure — set the hook before it lets go');
        }
      } else if (game.state === 'bite') {
        game.biteWindow -= dt;
        game.bobberPos.y = -0.14 + Math.sin(game.time * 14) * 0.04;
        if (game.biteWindow <= 0) { game.state = 'aim'; hud.toast('It let go. The ledger stays blank on that one.'); setPromptForState(); }
      } else if (game.state === 'fight') {
        const s = game.fish.species;
        game.surgeT += dt;
        const surge = Math.max(0, Math.sin(game.surgeT * (1.1 + s.fight * 0.7))) ** 2; // fish runs in pulses
        game.reeling = game.holding;
        if (game.reeling) {
          game.distance -= dt * game.rod.reel * (1.55 - surge * 0.9) * (1.15 - s.fight * 0.35);
          game.tension += dt * (16 + surge * 46 * s.fight) / game.rod.strength;
          game.slackT = 0;
          if ((game.time * 9 | 0) !== ((game.time - dt) * 9 | 0)) sfx.reel();
        } else {
          game.tension -= dt * 34;
          game.slackT += dt;
          game.distance += dt * surge * 0.55 * s.fight;
        }
        game.tension = clamp(game.tension, 0, 130);
        game.distance = clamp(game.distance, 0, 19);
        const dir = game.bobberPos.clone().sub(dockPoint); dir.y = 0; dir.normalize();
        const side = Math.sin(game.time * 1.7) * (0.5 + surge * 1.3);
        const pos = dockPoint.clone().addScaledVector(dir, game.distance);
        pos.x += -dir.z * side; pos.z += dir.x * side;
        const leap = surge > 0.82 ? Math.sin((surge - 0.82) / 0.18 * Math.PI) * 0.85 : 0;
        pos.y = -0.12 + leap + Math.sin(game.time * 5) * 0.05;
        world.heroFish.position.copy(pos);
        world.heroFish.rotation.set(0, Math.atan2(-dir.x, -dir.z) + Math.PI / 2 + Math.sin(game.time * 3) * 0.4, leap * 0.7);
        game.bobberPos.copy(pos).y += 0.25;
        if (leap > 0.5 && rng() > 0.6) world.splash(pos.x, 0.1, pos.z, 8, 1.1);
        hud.meter(`LINE TENSION — ${game.distance.toFixed(1)} m TO THE DOCK`, game.tension / (100 * game.rod.strength));
        hud.prompt(surge > 0.75 ? 'It runs! Ease off!' : 'Reel it in!', `${s.rarity} on the line · tension breaks at ${Math.round(100 * game.rod.strength)}`);
        if (game.tension >= 100 * game.rod.strength) { sfx.snap(); loseFish('SNAP — the line parted. A stronger rod would have held.'); }
        else if (game.distance > 18.5) loseFish('It reached the deep and shook the hook free.');
        else if (game.slackT > 5) loseFish('Too much slack — the hook slipped out.');
        else if (game.distance <= 1.25) landFish();
      }
    }

    // bobber + line + aim ring
    world.bobber.position.copy(game.bobberPos);
    world.bobber.rotation.z = Math.sin(game.time * 2.4) * 0.14;
    const showRing = game.state === 'aim' || game.state === 'charge';
    world.ring.visible = world.ringDot.visible = showRing;
    if (showRing) {
      const pulse = 1 + Math.sin(game.time * 4) * 0.1;
      world.ring.scale.setScalar(pulse * (game.depth === 2 ? 1.25 : 1));
      world.ring.position.x = world.ringDot.position.x = game.target.x;
      world.ring.position.z = world.ringDot.position.z = game.target.z;
      game.depth = depthOf(game.target.x, game.target.z);
    }
    if (game.state === 'aim' || game.state === 'charge') {
      game.bobberPos.lerp(new THREE.Vector3(world.rodTip.x + 0.15, world.rodTip.y - 1.15, world.rodTip.z + 0.35), Math.min(1, dt * 6));
    }
    if (game.state === 'card') { // hero fish held up beside the dock, dripping
      world.heroFish.visible = true;
      world.heroFish.position.set(-0.15, 2.5 + Math.sin(game.time * 2.2) * 0.08, 0.9);
      world.heroFish.rotation.set(0, 0.5 + Math.sin(game.time * 1.8) * 0.25, 0.35);
      game.bobberPos.set(world.heroFish.position.x - 0.7, world.heroFish.position.y + 0.25, world.heroFish.position.z);
    }
    const tip = world.rodTip, end = game.bobberPos;
    const sag = game.state === 'fight' || game.state === 'bite' ? 0.12 : clamp(tip.distanceTo(end) * 0.16, 0.25, 1.6);
    const pts = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4, p = tip.clone().lerp(end, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    world.setLine(pts);
    if (game.stageFrame) game.stageFrame(game.time);
    hud.tick();
  };

  game.setTarget = (nx, ny) => {
    game.target.x = clamp(nx * 8.2, -8.2, 8.2);
    game.target.z = clamp(-3.2 - ny * 12.3, -15.5, -3.2);
  };
  game.reset = () => location.reload();
  setPromptForState();
  return game;
}

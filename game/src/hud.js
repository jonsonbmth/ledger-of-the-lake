// DOM HUD: top race bar, the ledger panel, tackle shop, species book, catch card.
// The HUD is the paper half of the game — every number the lake keeps is shown here.
import { SPECIES, LURES, RODS, CONTEST } from './config.js';

const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-US');

export function fishSVG(color, belly, w = 190) {
  const c = '#' + color.toString(16).padStart(6, '0'), b = '#' + belly.toString(16).padStart(6, '0');
  return `<svg class="fishart" width="${w}" height="${w * 0.42}" viewBox="0 0 200 84">
    <path d="M18 42 L52 16 Q60 42 52 68 Z" fill="${c}"/>
    <path d="M48 42 Q95 6 150 22 Q186 33 192 42 Q186 51 150 62 Q95 78 48 42 Z" fill="${c}"/>
    <path d="M58 52 Q105 74 150 60 Q105 80 58 52 Z" fill="${b}" opacity="0.9"/>
    <path d="M92 20 Q110 4 128 18 Q108 26 92 20 Z" fill="${c}"/>
    <circle cx="168" cy="36" r="6" fill="#fff"/><circle cx="170" cy="36" r="3" fill="#14202a"/>
    <path d="M84 26 Q92 42 84 58" stroke="#ffffff88" stroke-width="5" fill="none"/>
    <path d="M108 24 Q116 42 108 60" stroke="#ffffff55" stroke-width="5" fill="none"/></svg>`;
}

export function createHud(gameRef, onBuy) {
  // gameRef may be a getter so HUD can be built before the game object exists
  const game = new Proxy({}, { get: (_, p) => (typeof gameRef === 'function' ? gameRef() : gameRef)[p] });
  function renderShop() {
    const mk = (items, kind) => items.map((it, i) => {
      const owned = kind === 'lure' ? game.ownedLures.has(it.id) : game.ownedRods.has(it.id);
      const equipped = kind === 'lure' ? game.lure.id === it.id : game.rod.id === it.id;
      const key = kind === 'lure' ? i + 1 : i + 5;
      return `<div class="item ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}" data-kind="${kind}" data-id="${it.id}">
        <div><div class="nm">${it.name}</div><div class="ds">${it.desc}</div></div>
        <div class="pr">${equipped ? 'EQUIPPED' : owned ? 'OWNED' : fmt(it.price) + ' c'}<small>KEY ${key}</small></div></div>`;
    }).join('');
    $('shop-lures').innerHTML = mk(LURES, 'lure');
    $('shop-rods').innerHTML = mk(RODS, 'rod');
    document.querySelectorAll('#shop .item').forEach(el =>
      el.addEventListener('click', () => onBuy(el.dataset.kind, el.dataset.id)));
  }
  function renderBook() {
    const found = SPECIES.filter(s => game.caught[s.id]).length;
    $('book-count').textContent = `${found} / 12 found`;
    $('book-grid').innerHTML = SPECIES.map(s => {
      const n = game.caught[s.id] || 0, best = game.bestOf[s.id];
      const c = '#' + s.color.toString(16).padStart(6, '0');
      return `<div class="sp ${n ? '' : 'unknown'}"><div class="dot" style="background:${n ? c : '#9aa5a0'}"></div>
        <div><div class="nm">${n ? s.name : '???'}</div><div class="meta">${s.rarity} · ${['shallows', 'open water', 'deep hole'][s.depth]} · ${s.value}c/kg</div></div>
        <div class="ct">${n ? '×' + n : '—'}${best ? `<div class="meta">best ${best.toFixed(1)} kg</div>` : ''}</div></div>`;
    }).join('');
  }
  function render() {
    $('st-day').innerHTML = `${game.day} <small>OF 7</small>`;
    const hh = Math.floor(game.hour), mm = Math.floor((game.hour - hh) * 60);
    $('st-clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    $('st-weather').textContent = game.weather.name;
    $('st-coins').textContent = fmt(game.coins);
    $('shop-coins').textContent = fmt(game.coins) + ' coins';
    $('race-you').textContent = fmt(game.total);
    $('race-marta').textContent = fmt(CONTEST.martaTotal);
    $('racefill').style.width = Math.min(100, game.total / CONTEST.martaTotal * 100) + '%';
    $('ledger-count').textContent = `${game.ledger.length} entries`;
    const rows = game.ledger.slice(-7);
    $('ledger-rows').innerHTML = rows.length ? rows.map(e =>
      `<div class="row ${e === game.ledger[game.ledger.length - 1] && game.flashEntry ? 'new' : ''}">
        <span><span class="no">#${e.no}</span> ${e.name} <span style="color:#8a6a1f">${e.weight.toFixed(1)}kg</span></span><b>${fmt(e.value)} c</b></div>`).join('')
      : '<div class="row"><span>No fish yet. The page is blank.</span></div>';
    $('tot-today').textContent = fmt(game.todayTotal) + ' coins';
    $('tot-all').textContent = `${fmt(game.total)} / ${fmt(CONTEST.martaTotal)}`;
    $('tot-best').textContent = game.bestFish ? `${game.bestFish.name} ${game.bestFish.weight.toFixed(1)}kg` : '—';
    $('ledger-note').textContent = game.note;
    renderShop(); renderBook();
  }
  function tick() { // cheap per-frame refresh of clock + race bar only
    const hh = Math.floor(game.hour), mm = Math.floor((game.hour - hh) * 60);
    $('st-clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    $('racefill').style.width = Math.min(100, game.total / CONTEST.martaTotal * 100) + '%';
  }
  let toastTimer = 0;
  function toast(msg, ms = 2600) {
    const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }
  function prompt(main, sub = '') { $('prompt-main').textContent = main; $('prompt-sub').textContent = sub; }
  function meter(label, frac, sweet = null) {
    const w = $('meterwrap');
    if (label === null) { w.classList.add('hidden'); return; }
    w.classList.remove('hidden');
    $('meterlabel').textContent = label;
    $('meterfill').style.width = Math.max(0, Math.min(100, frac * 100)) + '%';
    const sz = $('sweetzone');
    if (sweet) { sz.style.display = 'block'; sz.style.left = sweet[0] * 100 + '%'; sz.style.width = (sweet[1] - sweet[0]) * 100 + '%'; }
    else sz.style.display = 'none';
  }
  function card(html) { $('card').innerHTML = html; $('cardwrap').classList.remove('hidden'); }
  function hideCard() { $('cardwrap').classList.add('hidden'); }
  function help(html) { $('help').innerHTML = html; $('helpwrap').classList.remove('hidden'); }
  function hideHelp() { $('helpwrap').classList.add('hidden'); }
  function toggleBook(force) { $('book').classList.toggle('hidden', force !== undefined ? !force : undefined); }
  return { render, tick, toast, prompt, meter, card, hideCard, help, hideHelp, toggleBook, fmt };
}

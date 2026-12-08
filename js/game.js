/* 綿頭農場 — 遊戲主邏輯 */
'use strict';

const SAVE_KEY = 'mentou-farm-v1';

/* 九個栽培格的位置：row 0 最靠近玩家。順序＝解鎖順序 */
const SLOT_POS = [
  { row: 0, x: 37.5 }, { row: 0, x: 62.5 }, { row: 1, x: 50 }, { row: 0, x: 12.5 }, { row: 0, x: 87.5 },
  { row: 1, x: 25 }, { row: 1, x: 75 }, { row: 2, x: 37.5 }, { row: 2, x: 62.5 },
];
const ROW_BOTTOM = [41, 87, 133];
const ROW_SCALE = [1, 0.93, 0.86];
const ROW_Z = [6, 4, 2];

const $ = sel => document.querySelector(sel);
const rand = (a, b) => a + Math.random() * (b - a);
const coinHTML = n => '<i class="coin sm"></i> ' + n;
const stars = r => '★'.repeat(r) + '☆'.repeat(5 - r);

let S = null;            // 存檔狀態
let tab = 'env';
let dragging = false;
const slotEls = [], slotKeys = [], lastCare = [];
const discoveryQueue = [];
let modalOpen = null;
let chipsHTML = '';
let resetting = false;

/* ================= 存檔 ================= */
function newState(now) {
  return {
    v: 1, coins: 0, harvests: 0, dex: {},
    slots: SLOT_POS.map(() => ({ st: 'empty', next: now + rand(400, 2600) })),
    nSlots: SLOT_STEPS[0].n, speedLv: 0,
    env: { hum: 1, light: 1, temp: 1 },
    gear: {}, scenes: ['sill'], scene: 'sill',
    fert: { id: null, left: 0 },
    tool: 'pet', music: { type: null, until: 0 },
    sound: true, fastStart: 5, seenHelp: false,
  };
}

function load() {
  const now = Date.now();
  const base = newState(now);
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const d = JSON.parse(raw);
    if (!d || d.v !== 1 || !Array.isArray(d.slots)) return base;
    const s = Object.assign(base, d);
    s.env = Object.assign({ hum: 1, light: 1, temp: 1 }, d.env);
    s.fert = Object.assign({ id: null, left: 0 }, d.fert);
    s.music = Object.assign({ type: null, until: 0 }, d.music);
    while (s.slots.length < SLOT_POS.length) s.slots.push({ st: 'empty', next: now + 1000 });
    s.slots.forEach(sl => { if (sl.st === 'mature' && !BREED_MAP[sl.breed]) sl.breed = 'white'; });
    if (!SCENES.some(x => x.id === s.scene)) s.scene = 'sill';
    return s;
  } catch (e) {
    return base;
  }
}

function save() {
  if (resetting) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 無痕模式等情況下存不了就算了 */ }
}

/* ================= 生長與定型 ================= */
function spawn(s, at) {
  let total = rand(50, 150) * 1000 * Math.pow(0.85, S.speedLv);
  if (S.fastStart > 0) { total = rand(7, 15) * 1000; S.fastStart--; }
  s.st = 'grow'; s.born = at; s.budEnd = at + total * 0.22; s.matureAt = at + total;
  s.pets = 0; s.tickles = 0;
  delete s.breed; delete s.next;
}

function matches(c, ctx) {
  if (c.scene && c.scene !== ctx.scene) return false;
  if (c.hum != null && c.hum !== ctx.hum) return false;
  if (c.light != null && c.light !== ctx.light) return false;
  if (c.temp != null && c.temp !== ctx.temp) return false;
  if (c.fert && c.fert !== ctx.fert) return false;
  if (c.pets && ctx.pets < c.pets) return false;
  if (c.tickles && ctx.tickles < c.tickles) return false;
  if (c.music && (c.music === 'any' ? !ctx.music : c.music !== ctx.music)) return false;
  if (c.night && !ctx.night) return false;
  return true;
}

function pickBreed(s, at) {
  const h = new Date(at).getHours();
  const ctx = {
    scene: S.scene, hum: S.env.hum, light: S.env.light, temp: S.env.temp,
    fert: S.fert.left > 0 ? S.fert.id : null,
    pets: s.pets || 0, tickles: s.tickles || 0,
    music: S.music.type && at < S.music.until ? S.music.type : null,
    night: h >= 21 || h < 5,
  };
  const found = Object.keys(S.dex).length;
  if (Math.random() < 0.004 + found * 0.0006) return 'gold';
  for (const b of BREED_ROLL_ORDER) {
    if (matches(b.cond, ctx) && Math.random() < b.chance) return b.id;
  }
  return 'white';
}

function mature(s, at, live) {
  s.breed = pickBreed(s, at);
  s.st = 'mature';
  if (live) s.fresh = true;
  if (S.fert.left > 0) {
    S.fert.left--;
    if (S.fert.left <= 0) {
      const f = FERTS.find(x => x.id === S.fert.id);
      S.fert = { id: null, left: 0 };
      if (live && f) toast(f.ico + ' ' + f.name + '用完了');
      if (tab === 'fert') renderPanel();
    }
  }
}

function tick(live) {
  const now = Date.now();
  let dirty = false;
  for (let i = 0; i < S.nSlots; i++) {
    const s = S.slots[i];
    if (s.st === 'empty' && now >= s.next) { spawn(s, s.next); dirty = true; }
    if (s.st === 'grow' && now >= s.matureAt) { mature(s, s.matureAt, live); dirty = true; }
    if (s.st === 'mature') {
      const age = now - s.matureAt;
      if (s.breed === 'white' && age >= NEGLECT_DUSTY) { s.breed = 'dusty'; dirty = true; }
      if (s.breed === 'dusty' && age >= NEGLECT_ANTIQUE) { s.breed = 'antique'; dirty = true; }
    }
  }
  if (S.music.type && now >= S.music.until) {
    S.music.type = null; dirty = true;
    Sound.stopMusic();
    if (live) toast('🎵 音樂盒停了');
    if (tab === 'care') renderPanel();
  }
  renderSlots(now);
  renderChips(now);
  if (dirty) save();
}

/* ================= 苗床畫面 ================= */
function buildBed() {
  const bed = $('#bed');
  const tones = ['#f6ece7', '#faf3ef', '#fdf8f5', '#ffffff'];
  const bottoms = [138, 92, 46, 0];
  let html = '';
  for (let k = 0; k < 4; k++) {
    html += '<div class="fluff" style="height:calc(var(--u) * ' + (bottoms[k] + 52) + ');--tone:' + tones[k] + ';z-index:' + (k * 2 + 1) + '">' +
      fluffSVG(9 + k * 2, tones[k]) + '</div>';
  }
  html += '<div class="tray"></div>';
  bed.innerHTML = html;
  SLOT_POS.forEach((p, i) => {
    const el = document.createElement('div');
    el.className = 'slot off';
    el.dataset.i = i;
    el.style.left = p.x + '%';
    el.style.bottom = 'calc(var(--u) * ' + ROW_BOTTOM[p.row] + ')';
    el.style.zIndex = ROW_Z[p.row];
    el.style.setProperty('--rs', ROW_SCALE[p.row]);
    bed.appendChild(el);
    slotEls[i] = el; slotKeys[i] = ''; lastCare[i] = 0;
  });
}

function badgeText(s) {
  const out = [];
  if (s.pets) out.push('♥' + s.pets);
  if (s.tickles) out.push('〰' + s.tickles);
  return out.join(' ');
}

function renderSlots(now) {
  for (let i = 0; i < SLOT_POS.length; i++) {
    const el = slotEls[i], s = S.slots[i];
    let key, stage = '';
    if (i >= S.nSlots) key = 'off';
    else if (s.st === 'empty') key = 'empty';
    else if (s.st === 'grow') { stage = now < s.budEnd ? 'bud' : 'baby'; key = stage; }
    else key = 'mature:' + s.breed;

    if (key !== slotKeys[i]) {
      slotKeys[i] = key;
      if (key === 'off' || key === 'empty') {
        el.className = 'slot ' + key;
        el.innerHTML = '';
      } else {
        const svg = stage === 'bud' ? budSVG() : stage === 'baby' ? babySVG() : mentouSVG(s.breed);
        el.className = 'slot ' + (stage || 'mature');
        el.innerHTML = '<div class="cr"><div class="sway" style="animation-delay:-' + (i * 0.47).toFixed(2) + 's">' + svg + '</div></div><div class="badge"></div>';
        if (s.fresh) {
          delete s.fresh;
          const p = document.createElement('div');
          p.className = 'poof';
          el.appendChild(p);
          setTimeout(() => p.remove(), 520);
          Sound.sfx.poof();
        }
      }
    }
    if (stage === 'baby') {
      const prog = Math.min(1, Math.max(0, (now - s.budEnd) / (s.matureAt - s.budEnd)));
      const g = 0.5 + 0.32 * prog;
      el.firstChild.style.setProperty('--g', g.toFixed(3));
      const badge = el.lastChild, txt = badgeText(s);
      badge.style.bottom = (g * 100 - 2).toFixed(1) + '%';
      if (badge.textContent !== txt) badge.textContent = txt;
    }
  }
}

function slotCenter(i, up) {
  const r = slotEls[i].getBoundingClientRect(), sr = $('#scene').getBoundingClientRect();
  return { x: r.left + r.width / 2 - sr.left, y: r.top + r.height * (up == null ? 0.3 : up) - sr.top };
}

function floater(text, x, y, cls) {
  const f = document.createElement('div');
  f.className = 'floater' + (cls ? ' ' + cls : '');
  f.innerHTML = text;
  f.style.left = x + 'px'; f.style.top = y + 'px';
  $('#floaters').appendChild(f);
  setTimeout(() => f.remove(), 920);
}

function replayAnim(el, cls) {
  el.classList.remove('squish', 'wiggle');
  void el.offsetWidth;
  el.classList.add(cls);
}

/* ================= 互動：收成與照顧 ================= */
function harvest(i) {
  const s = S.slots[i];
  if (i >= S.nSlots || s.st !== 'mature') return;
  const b = BREED_MAP[s.breed];
  const isNew = !S.dex[b.id];
  const gain = RARITY_COIN[b.r];
  const bonus = isNew ? gain * 4 : 0;
  S.coins += gain + bonus;
  S.dex[b.id] = (S.dex[b.id] || 0) + 1;
  S.harvests++;

  const el = slotEls[i];
  const ghost = el.cloneNode(true);
  ghost.classList.add('ghost');
  ghost.removeAttribute('data-i');
  el.parentNode.appendChild(ghost);
  setTimeout(() => ghost.remove(), 440);
  const c = slotCenter(i, 0.2);
  floater('+' + gain, c.x, c.y, 'coinf');

  s.st = 'empty'; s.next = Date.now() + rand(3000, 9000);
  delete s.breed; delete s.matureAt; delete s.born; delete s.budEnd; delete s.fresh;
  slotKeys[i] = 'empty'; el.className = 'slot empty'; el.innerHTML = '';

  Sound.sfx.pop();
  if (isNew) { discoveryQueue.push({ b, bonus }); setTimeout(showNextDiscovery, 380); }
  renderHUD(true);
  if (tab !== 'care') renderPanel();
  save();
}

function care(i) {
  const s = S.slots[i], now = Date.now();
  if (now - lastCare[i] < 220) return;
  lastCare[i] = now;
  const cr = slotEls[i].firstChild;
  if (now < s.budEnd) {
    replayAnim(cr, 'wiggle');
    const c = slotCenter(i, 0.62);
    floater('…', c.x, c.y);
    return;
  }
  const c = slotCenter(i, 0.3);
  if (S.tool === 'tickle' && S.gear.feather) {
    s.tickles = (s.tickles || 0) + 1;
    replayAnim(cr, 'wiggle');
    floater('呵呵', c.x + rand(-10, 10), c.y);
    Sound.sfx.tickle();
  } else {
    s.pets = (s.pets || 0) + 1;
    replayAnim(cr, 'squish');
    floater('♥', c.x + rand(-10, 10), c.y);
    Sound.sfx.pet();
  }
  slotEls[i].lastChild.textContent = badgeText(s);
}

function onSlotTap(i) {
  const s = S.slots[i];
  if (i >= S.nSlots) return;
  if (s.st === 'mature') harvest(i);
  else if (s.st === 'grow') care(i);
}

function bindScene() {
  const scene = $('#scene');
  let lastX = 0, lastY = 0;
  const harvestAt = (x, y) => {
    const hit = document.elementFromPoint(x, y);
    const el = hit && hit.closest && hit.closest('.slot');
    if (el && el.dataset.i != null && S.slots[+el.dataset.i].st === 'mature') harvest(+el.dataset.i);
  };
  scene.addEventListener('pointerdown', e => {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    const el = e.target.closest && e.target.closest('.slot');
    if (el && el.dataset.i != null) onSlotTap(+el.dataset.i);
  });
  scene.addEventListener('pointermove', e => {
    if (!dragging) return;
    // 手指滑很快時事件會跳格，所以沿著路徑每 10px 補一個取樣點
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
    for (let k = 1; k <= steps; k++) harvestAt(lastX + dx * k / steps, lastY + dy * k / steps);
    lastX = e.clientX; lastY = e.clientY;
  });
  const stop = () => { dragging = false; setTimeout(showNextDiscovery, 300); };
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
  scene.addEventListener('contextmenu', e => e.preventDefault());
}

/* ================= HUD、環境特效 ================= */
function renderHUD(bump) {
  $('#coins').textContent = S.coins;
  $('#dex-count').textContent = Object.keys(S.dex).length + '/' + BREEDS.length;
  if (bump) {
    const p = $('.pill.coins');
    p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump');
  }
}

function fmtTime(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}

function renderChips(now) {
  const e = S.env, out = [];
  out.push('<span class="chip">💧' + HUM_NAMES[e.hum] + '</span>');
  out.push('<span class="chip">💡' + LIGHT_NAMES[e.light] + '</span>');
  out.push('<span class="chip">🌡️' + TEMP_NAMES[e.temp] + '</span>');
  if (S.fert.left > 0) {
    const f = FERTS.find(x => x.id === S.fert.id);
    out.push('<span class="chip hl">' + f.ico + f.name + ' ×' + S.fert.left + '</span>');
  }
  if (S.music.type && now < S.music.until) {
    out.push('<span class="chip hl">🎵' + MUSIC_NAMES[S.music.type] + ' ' + fmtTime(S.music.until - now) + '</span>');
  }
  const html = out.join('');
  if (html !== chipsHTML) { chipsHTML = html; $('#chips').innerHTML = html; }
}

function particles(cls, n, minDur, maxDur) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const dur = rand(minDur, maxDur);
    s += '<i class="pt ' + cls + '" style="left:' + rand(2, 96).toFixed(1) + '%;animation-duration:' + dur.toFixed(2) +
      's;animation-delay:-' + rand(0, dur).toFixed(2) + 's"></i>';
  }
  return s;
}

function renderFx() {
  const e = S.env;
  // 底層：只幫背景上色；上層：粒子和很淡的色調，才不會把綿頭蓋到看不清楚
  let back = '', top = '';
  if (e.temp === 0) { back += '<div class="fx-cold"></div>'; top += '<div>' + particles('snow', 14, 5, 9) + '</div>'; }
  if (e.temp === 2) { back += '<div class="fx-heat"></div>'; top += '<div>' + particles('heat', 8, 2.6, 4.4) + '</div>'; }
  if (e.hum === 2) top += '<div class="fx-mist">' + particles('rain', 12, 1.1, 1.9) + '</div>';
  if (e.hum === 0) back += '<div class="fx-dry"></div>';
  if (e.light === 0) { back += '<div class="fx-dark"></div>'; top += '<div class="fx-dark-top"></div>'; }
  if (e.light === 2) { back += '<div class="fx-bright"></div>'; top += '<div class="fx-bright-top"></div>'; }
  $('#fx').innerHTML = back;
  $('#fx-top').innerHTML = top;
}

function renderScene() { $('#scene-bg').innerHTML = sceneSVG(S.scene); }

/* ================= 下方操作面板 ================= */
function pay(price) {
  if (S.coins < price) {
    toast('綿幣不夠，還差 ' + (price - S.coins));
    Sound.sfx.error();
    return false;
  }
  S.coins -= price;
  Sound.sfx.coin();
  renderHUD(true);
  return true;
}
const poor = price => (S.coins < price ? ' poor' : '');

function panelEnv() {
  const rows = [
    { key: 'hum', gear: 'humid', ico: '💧', label: '濕度', names: HUM_NAMES },
    { key: 'light', gear: 'lamp', ico: '💡', label: '光照', names: LIGHT_NAMES },
    { key: 'temp', gear: 'ac', ico: '🌡️', label: '溫度', names: TEMP_NAMES },
  ];
  return rows.map(r => {
    let ctl;
    if (S.gear[r.gear]) {
      ctl = '<div class="seg">' + r.names.map((n, v) =>
        '<button type="button" data-act="env" data-key="' + r.key + '" data-val="' + v + '"' +
        (S.env[r.key] === v ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>';
    } else {
      const g = GEAR[r.gear];
      ctl = '<button type="button" class="buy' + poor(g.price) + '" data-act="gear" data-id="' + r.gear + '">🔒 購買' + g.name + '　' + coinHTML(g.price) + '</button>';
    }
    return '<div class="row"><label>' + r.ico + ' ' + r.label + '</label>' + ctl + '</div>';
  }).join('');
}

function panelFert() {
  const cards = FERTS.map(f => {
    const on = S.fert.id === f.id && S.fert.left > 0;
    return '<button type="button" class="card' + (on ? ' on' : poor(f.price)) + '" data-act="fert" data-id="' + f.id + '">' +
      '<span class="ico">' + f.ico + '</span><span class="nm">' + f.name + '</span>' +
      '<span class="sub">' + f.desc + '</span>' +
      '<span class="price">' + (on ? '剩 ' + S.fert.left + ' 次' : coinHTML(f.price)) + '</span></button>';
  }).join('');
  return '<div class="hscroll">' + cards + '</div>' +
    '<p class="hint-line">一瓶可影響 10 隻綿頭的定型，一次只能用一種</p>';
}

function panelCare() {
  const now = Date.now();
  const tools = '<div class="row"><label>🤚 工具</label><div class="seg">' +
    '<button type="button" data-act="tool" data-id="pet"' + (S.tool === 'pet' ? ' class="on"' : '') + '>摸摸</button>' +
    (S.gear.feather
      ? '<button type="button" data-act="tool" data-id="tickle"' + (S.tool === 'tickle' ? ' class="on"' : '') + '>🪶 搔癢</button>'
      : '<button type="button" data-act="gear" data-id="feather" class="' + poor(GEAR.feather.price).trim() + '">🔒 羽毛 ' + coinHTML(GEAR.feather.price) + '</button>') +
    '</div></div>';
  let music;
  if (S.gear.musicbox) {
    const playing = S.music.type && now < S.music.until ? S.music.type : null;
    music = '<div class="seg">' + ['lull', 'rock'].map(t =>
      '<button type="button" data-act="music" data-id="' + t + '"' + (playing === t ? ' class="on"' : '') + '>' +
      (t === 'lull' ? '🌙 ' : '🎸 ') + MUSIC_NAMES[t] + (playing === t ? ' ■' : '') + '</button>').join('') + '</div>';
  } else {
    music = '<button type="button" class="buy' + poor(GEAR.musicbox.price) + '" data-act="gear" data-id="musicbox">🔒 購買音樂盒　' + coinHTML(GEAR.musicbox.price) + '</button>';
  }
  return tools + '<div class="row"><label>🎵 音樂</label>' + music + '</div>' +
    '<p class="hint-line">點還沒長大的幼綿來照顧牠；音樂盒上一次發條播 3 分鐘</p>';
}

function panelScene() {
  return '<div class="hscroll">' + SCENES.map(sc => {
    const owned = S.scenes.includes(sc.id), on = S.scene === sc.id;
    return '<button type="button" class="card wide' + (on ? ' on' : owned ? ' done' : poor(sc.price)) + '" data-act="scene" data-id="' + sc.id + '">' +
      '<span class="ico">' + sc.ico + '</span><span class="nm">' + sc.name + '</span><span class="sub">' + sc.desc + '</span>' +
      '<span class="price">' + (on ? '目前位置' : owned ? '搬過去' : '🔒 ' + coinHTML(sc.price)) + '</span></button>';
  }).join('') + '</div>';
}

function panelUp() {
  const si = SLOT_STEPS.findIndex(x => x.n === S.nSlots);
  const nextSlot = SLOT_STEPS[si + 1];
  const nextSpeed = SPEED_STEPS[S.speedLv + 1];
  const slotCard = '<button type="button" class="card wide' + (nextSlot ? poor(nextSlot.price) : ' done') + '" data-act="upslot">' +
    '<span class="ico">🧺</span><span class="nm">苗床擴充</span>' +
    '<span class="sub">' + (nextSlot ? '栽培格 ' + S.nSlots + ' → ' + nextSlot.n : '栽培格 ' + S.nSlots + '（已滿）') + '</span>' +
    '<span class="price">' + (nextSlot ? coinHTML(nextSlot.price) : '已最大') + '</span></button>';
  const speedCard = '<button type="button" class="card wide' + (nextSpeed ? poor(nextSpeed) : ' done') + '" data-act="upspeed">' +
    '<span class="ico">⏩</span><span class="nm">快長棉土 Lv.' + S.speedLv + '</span>' +
    '<span class="sub">' + (nextSpeed ? '生長時間再縮短 15%' : '已經長得飛快') + '</span>' +
    '<span class="price">' + (nextSpeed ? coinHTML(nextSpeed) : '已最大') + '</span></button>';
  const stat = '<div class="card wide done"><span class="ico">🧾</span><span class="nm">栽培紀錄</span>' +
    '<span class="sub">累計收成 ' + S.harvests + ' 隻<br>發現 ' + Object.keys(S.dex).length + ' 種</span><span class="price">加油</span></div>';
  return '<div class="hscroll">' + slotCard + speedCard + stat + '</div>';
}

const PANELS = { env: panelEnv, fert: panelFert, care: panelCare, scene: panelScene, up: panelUp };

function renderPanel() {
  const panel = $('#panel');
  const sc = panel.querySelector('.hscroll');
  const keep = sc ? sc.scrollLeft : 0;
  panel.innerHTML = PANELS[tab]();
  const sc2 = panel.querySelector('.hscroll');
  if (sc2 && keep) sc2.scrollLeft = keep;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
}

function onPanelClick(e) {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act, id = btn.dataset.id, now = Date.now();

  if (act === 'env') {
    S.env[btn.dataset.key] = +btn.dataset.val;
    Sound.sfx.click();
    renderFx(); renderChips(now);
  } else if (act === 'gear') {
    const g = GEAR[id];
    if (!pay(g.price)) return;
    S.gear[id] = true;
    if (id === 'feather') S.tool = 'tickle';
    toast('買了' + g.name + '！');
  } else if (act === 'fert') {
    const f = FERTS.find(x => x.id === id);
    if (S.fert.id === id && S.fert.left > 0) { toast(f.ico + ' ' + f.name + '還剩 ' + S.fert.left + ' 次'); return; }
    if (!pay(f.price)) return;
    S.fert = { id, left: f.uses };
    toast(f.ico + ' 灑上了' + f.name);
    renderChips(now);
  } else if (act === 'tool') {
    S.tool = id;
    Sound.sfx.click();
  } else if (act === 'music') {
    if (S.music.type === id && now < S.music.until) {
      S.music = { type: null, until: 0 };
    } else {
      S.music = { type: id, until: now + MUSIC_DURATION };
    }
    syncMusic(); renderChips(now);
  } else if (act === 'scene') {
    const sc = SCENES.find(x => x.id === id);
    if (S.scene === id) return;
    if (!S.scenes.includes(id)) {
      if (!pay(sc.price)) return;
      S.scenes.push(id);
    } else {
      Sound.sfx.click();
    }
    S.scene = id;
    renderScene();
    toast(sc.ico + ' 搬到' + sc.name + '了');
  } else if (act === 'upslot') {
    const si = SLOT_STEPS.findIndex(x => x.n === S.nSlots), nx = SLOT_STEPS[si + 1];
    if (!nx || !pay(nx.price)) return;
    for (let i = S.nSlots; i < nx.n; i++) S.slots[i] = { st: 'empty', next: now + rand(800, 3000) };
    S.nSlots = nx.n;
    toast('🧺 苗床變大了！');
    tick(true);
  } else if (act === 'upspeed') {
    const price = SPEED_STEPS[S.speedLv + 1];
    if (!price || !pay(price)) return;
    S.speedLv++;
    toast('⏩ 綿頭長得更快了');
  }
  renderPanel();
  save();
}

/* ================= 音樂 ================= */
function syncMusic() {
  const active = S.sound && !document.hidden && S.music.type && Date.now() < S.music.until;
  if (active) Sound.startMusic(S.music.type); else Sound.stopMusic();
}

/* ================= 彈出視窗 ================= */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
}

function openModal(name, html) {
  modalOpen = name;
  $('#modal-root').innerHTML = '<div class="modal" data-close="1">' + html + '</div>';
}
function closeModal() {
  modalOpen = null;
  $('#modal-root').innerHTML = '';
  showNextDiscovery();
}

function showNextDiscovery() {
  if (modalOpen || dragging || !discoveryQueue.length) return;
  const d = discoveryQueue.shift(), b = d.b;
  Sound.sfx.fanfare();
  openModal('discovery',
    '<div class="sheet"><div class="sheet-body center" style="padding-top:20px">' +
    '<span class="tag">✨ 發現新品種！</span>' +
    '<div class="reveal-art">' + mentouSVG(b.id) + '</div>' +
    '<div class="name-xl">' + b.name + '</div><div class="stars">' + stars(b.r) + '</div>' +
    '<p>' + b.desc + '</p>' +
    '<p><b>首次發現獎勵　' + coinHTML('+' + d.bonus) + '</b></p>' +
    '<button type="button" class="big-btn" data-close="1">太好了！</button></div></div>');
}

function openDex() {
  const found = Object.keys(S.dex).length;
  const cards = BREEDS.map(b => {
    const n = S.dex[b.id] || 0;
    return '<button type="button" class="dex-card' + (n ? '' : ' unk') + '" data-dex="' + b.id + '">' +
      '<span class="no">' + String(b.no).padStart(2, '0') + '</span>' + (n ? '<span class="cnt">×' + n + '</span>' : '') +
      '<span class="art">' + mentouSVG(b.id) + '</span>' +
      '<span class="nm">' + (n ? b.name : '？？？') + '</span><span class="stars">' + stars(b.r) + '</span></button>';
  }).join('');
  openModal('dex',
    '<div class="sheet full"><div class="sheet-head"><h2>📖 綿頭圖鑑　' + found + ' / ' + BREEDS.length + '</h2>' +
    '<button type="button" class="x" data-close="1">✕</button></div>' +
    '<div class="progress"><i style="width:' + (found / BREEDS.length * 100).toFixed(1) + '%"></i></div>' +
    '<div class="sheet-body"><div class="dex-grid">' + cards + '</div></div></div>');
}

function openDexDetail(id) {
  const b = BREED_MAP[id], n = S.dex[id] || 0;
  const body = n
    ? '<div class="reveal-art">' + mentouSVG(id) + '</div><div class="name-xl">' + b.name + '</div>' +
      '<div class="stars">' + stars(b.r) + '</div><p>' + b.desc + '</p>' +
      '<div class="note-box"><b>培育筆記</b>' + condNote(b) + '</div>' +
      '<div class="note-box"><b>收成紀錄</b>已收成 ' + n + ' 隻　每隻 ' + coinHTML(RARITY_COIN[b.r]) + '</div>'
    : '<div class="reveal-art unk">' + mentouSVG(id) + '</div><div class="name-xl">？？？</div>' +
      '<div class="stars">' + stars(b.r) + '</div>' +
      '<div class="note-box"><b>傳聞</b>' + b.hint + '</div>';
  openModal('detail',
    '<div class="sheet"><div class="sheet-body center" style="padding-top:18px">' +
    '<span class="tag">No.' + String(b.no).padStart(2, '0') + '</span>' + body +
    '<button type="button" class="big-btn ghosty" data-back="dex">回圖鑑</button></div></div>');
}

function openHelp() {
  S.seenHelp = true; save();
  openModal('help',
    '<div class="sheet"><div class="sheet-head"><h2>🌱 歡迎來到綿頭農場</h2></div><div class="sheet-body">' +
    '<div class="reveal-art" style="width:110px">' + mentouSVG('white') + '</div>' +
    '<p><b>綿頭</b>是一種頭長得像棉花棒的小生物，會從棉花苗床裡自己冒出來。</p>' +
    '<p>・長大的綿頭<b>點一下</b>（或用手指滑過去）就能收成，換成綿幣。<br>' +
    '・綿頭長大的那一刻，會依照<b>環境、養分、場景、被照顧的方式</b>定型成不同品種。<br>' +
    '・還沒長大的幼綿可以摸摸牠。<br>' +
    '・關掉遊戲牠們也會繼續長，有空再回來收就好。</p>' +
    '<p>圖鑑裡每個「？？？」都藏著一則傳聞，試著把 ' + BREEDS.length + ' 種綿頭全部找出來吧！</p>' +
    '<button type="button" class="big-btn" data-close="1">開始栽培</button></div></div>');
}

function openMenu() {
  openModal('menu',
    '<div class="sheet"><div class="sheet-head"><h2>⚙️ 選單</h2><button type="button" class="x" data-close="1">✕</button></div>' +
    '<div class="sheet-body">' +
    '<button type="button" class="big-btn ghosty" data-menu="sound">' + (S.sound ? '🔊 聲音：開' : '🔇 聲音：關') + '</button>' +
    '<button type="button" class="big-btn ghosty" data-menu="help">❓ 遊戲說明</button>' +
    '<button type="button" class="big-btn danger" data-menu="reset">🗑️ 刪除存檔重新開始</button>' +
    '</div></div>');
}

function openResetConfirm() {
  openModal('reset',
    '<div class="sheet"><div class="sheet-head"><h2>真的要重新開始嗎？</h2></div><div class="sheet-body">' +
    '<p>綿幣、圖鑑、設備和場景都會消失，而且無法復原。</p>' +
    '<button type="button" class="big-btn danger" data-menu="reset-yes">刪除存檔</button>' +
    '<button type="button" class="big-btn" data-close="1">還是算了</button></div></div>');
}

function onModalClick(e) {
  const t = e.target;
  const dex = t.closest('[data-dex]');
  if (dex) { Sound.sfx.click(); openDexDetail(dex.dataset.dex); return; }
  if (t.closest('[data-back]')) { openDex(); return; }
  const menu = t.closest('[data-menu]');
  if (menu) {
    const m = menu.dataset.menu;
    if (m === 'sound') {
      S.sound = !S.sound;
      Sound.setEnabled(S.sound);
      syncMusic(); save(); openMenu();
      if (S.sound) Sound.sfx.click();
    } else if (m === 'help') openHelp();
    else if (m === 'reset') openResetConfirm();
    else if (m === 'reset-yes') {
      resetting = true;
      try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* ignore */ }
      location.reload();
    }
    return;
  }
  const closer = t.closest('[data-close]');
  // 點背景關閉：只有點到背景本身才算，點到視窗內容不算
  if (closer && (closer !== e.currentTarget.firstChild || t === closer)) closeModal();
}

/* ================= 啟動 ================= */
function init() {
  S = load();
  Sound.setEnabled(S.sound);
  buildBed();
  renderScene(); renderFx(); renderHUD(); renderPanel();

  const before = S.slots.filter(s => s.st === 'mature').length;
  tick(false);
  const grown = S.slots.filter((s, i) => i < S.nSlots && s.st === 'mature').length - before;

  bindScene();
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    tab = b.dataset.tab; Sound.sfx.click(); renderPanel();
  });
  $('#panel').addEventListener('click', onPanelClick);
  $('#btn-dex').addEventListener('click', () => { Sound.sfx.click(); openDex(); });
  $('#btn-menu').addEventListener('click', () => { Sound.sfx.click(); openMenu(); });
  $('#modal-root').addEventListener('click', onModalClick);
  // 瀏覽器要等玩家碰過畫面才准播聲音
  window.addEventListener('pointerdown', () => { Sound.unlock(); syncMusic(); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { save(); Sound.stopMusic(); } else { tick(true); syncMusic(); }
  });
  window.addEventListener('pagehide', save);

  setInterval(() => tick(true), 300);

  if (!S.seenHelp) openHelp();
  else if (grown > 0) toast('你不在的時候，有 ' + grown + ' 隻綿頭長大了！');
}

init();

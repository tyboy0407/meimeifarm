/* 綿頭農場 — 美術：所有綿頭與場景都用 SVG 程式繪製 */
'use strict';

const INK = '#6b4f4a';
let _artUid = 0;

function E(tag, attrs, inner) {
  let s = '<' + tag;
  for (const k in attrs) s += ' ' + k + '="' + attrs[k] + '"';
  return inner == null ? s + '/>' : s + '>' + inner + '</' + tag + '>';
}

function hexMix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = sh => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}

/* ---------- 頭型 ---------- */
function frizzPath() {
  const n = 30, pts = [];
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 ? 0.95 : 1.14;
    pts.push((50 + Math.cos(ang) * 27 * k).toFixed(1) + ' ' + (38 + Math.sin(ang) * 31 * k).toFixed(1));
  }
  return 'M' + pts.join(' L') + 'Z';
}

function shapeDef(shape) {
  const bud = ['ellipse', { cx: 50, cy: 38, rx: 27, ry: 31 }];
  switch (shape) {
    case 'frizz':
      return { prims: [['path', { d: frizzPath() }]], fx: 50, fy: 42, fs: 1, hl: true };
    case 'popcorn':
      return { prims: [
        ['circle', { cx: 50, cy: 46, r: 23 }], ['circle', { cx: 31, cy: 38, r: 15 }],
        ['circle', { cx: 69, cy: 38, r: 15 }], ['circle', { cx: 40, cy: 20, r: 15 }],
        ['circle', { cx: 61, cy: 19, r: 15 }], ['circle', { cx: 50, cy: 30, r: 17 }],
      ], fx: 50, fy: 44, fs: 1, hl: false };
    case 'snowman':
      return { prims: [['circle', { cx: 50, cy: 47, r: 23 }], ['circle', { cx: 50, cy: 17, r: 16 }]],
        fx: 50, fy: 18, fs: 0.62, hl: false };
    case 'heart':
      return { prims: [['path', { d: 'M50 70 C16 48 14 20 32 12 C42 8 50 15 50 23 C50 15 58 8 68 12 C86 20 84 48 50 70Z' }]],
        fx: 50, fy: 37, fs: 0.92, hl: false };
    case 'crystal':
      return { prims: [['path', { d: 'M50 4 L75 20 L79 48 L50 71 L21 48 L25 20Z' }]], fx: 50, fy: 41, fs: 0.95, hl: false };
    case 'bubbles':
      return { prims: [bud,
        ['circle', { cx: 30, cy: 17, r: 10 }], ['circle', { cx: 45, cy: 7, r: 11 }],
        ['circle', { cx: 61, cy: 8, r: 10 }], ['circle', { cx: 73, cy: 20, r: 9 }],
        ['circle', { cx: 23, cy: 33, r: 7 }], ['circle', { cx: 78, cy: 35, r: 6 }],
      ], fx: 50, fy: 44, fs: 1, hl: false };
    default:
      return { prims: [bud], fx: 50, fy: 42, fs: 1, hl: true };
  }
}

/* ---------- 表情（以臉的中心為原點） ---------- */
function faceSVG(kind, ink, a) {
  const st = 'fill="none" stroke="' + ink + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const dot = (x, y, r) => {
    y = y || 0; r = r || 2.7;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + ink + '"/>' +
      '<circle cx="' + (x - 0.9) + '" cy="' + (y - 1) + '" r="' + (r * 0.33).toFixed(2) + '" fill="#fff"/>';
  };
  const blush = (op, col) => {
    op = op == null ? 0.55 : op; col = col || '#ff9fb0';
    return '<ellipse cx="-15.5" cy="6" rx="4.4" ry="2.7" fill="' + col + '" opacity="' + op + '"/>' +
      '<ellipse cx="15.5" cy="6" rx="4.4" ry="2.7" fill="' + col + '" opacity="' + op + '"/>';
  };
  const mouthOpen = '<path d="M-4.2 5 Q0 13.5 4.2 5Z" fill="#e8817f" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>';
  const smileMouth = '<path d="M-3.6 5.8 Q0 9.6 3.6 5.8" ' + st + '/>';
  const arcEyesUp = '<path d="M-12.5 1 Q-9 -4.5 -5.5 1" ' + st + '/><path d="M5.5 1 Q9 -4.5 12.5 1" ' + st + '/>';
  const arcEyesDown = '<path d="M-12.5 -1 Q-9 3 -5.5 -1" ' + st + '/><path d="M5.5 -1 Q9 3 12.5 -1" ' + st + '/>';
  const star4 = (x) => '<path transform="translate(' + x + ',0)" d="M0 -4.6 Q0.8 -0.8 4.6 0 Q0.8 0.8 0 4.6 Q-0.8 0.8 -4.6 0 Q-0.8 -0.8 0 -4.6Z" fill="' + ink + '"/>';
  const heart = (x) => '<path transform="translate(' + x + ',0)" d="M0 4.4 C-7 -0.6 -3.6 -6.4 0 -2.4 C3.6 -6.4 7 -0.6 0 4.4Z" fill="#e0445a"/>';

  switch (kind) {
    case 'happy': return blush() + arcEyesUp + mouthOpen;
    case 'laugh':
      return blush(0.7) +
        '<path d="M-13 -3.5 L-6 0 L-13 3.5" ' + st + '/><path d="M13 -3.5 L6 0 L13 3.5" ' + st + '/>' +
        '<path d="M-6 4.5 Q0 16 6 4.5Z" fill="#e8817f" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>';
    case 'sleepy':
      return blush(0.45) + arcEyesDown + '<circle cx="0" cy="7" r="1.7" fill="' + ink + '"/>';
    case 'baby':
      return blush(0.4) + '<circle cx="-8" cy="1" r="1.9" fill="' + ink + '"/><circle cx="8" cy="1" r="1.9" fill="' + ink + '"/>' +
        '<path d="M-2 6 Q0 7.8 2 6" ' + st + '/>';
    case 'shy':
      return blush(0.9, '#ff8fa3') + dot(-7.5, 0, 2.4) + dot(10.5, 0, 2.4) +
        '<path d="M-4 7 q2 -2.4 4 0 t4 0" ' + st + '/>';
    case 'drunk':
      return '<ellipse cx="0" cy="4" rx="17" ry="4.6" fill="#ff7d8f" opacity="0.5"/>' +
        '<circle cx="-9" cy="0" r="3.2" ' + st + '/><circle cx="-9" cy="0" r="0.9" fill="' + ink + '"/>' +
        '<path d="M5.5 -1 Q9 3 12.5 -1" ' + st + '/>' +
        '<path d="M-5 8 Q-2.5 11 0 8 Q2.5 5 5 8" ' + st + '/>';
    case 'cool': {
      const g = a.glass || '#3d3545';
      return blush(0.4) +
        '<rect x="-16" y="-5.5" width="13" height="9" rx="3.4" fill="' + g + '" stroke="' + ink + '" stroke-width="1.4"/>' +
        '<rect x="3" y="-5.5" width="13" height="9" rx="3.4" fill="' + g + '" stroke="' + ink + '" stroke-width="1.4"/>' +
        '<path d="M-3 -2 L3 -2" ' + st + '/>' +
        '<path d="M-13 -3 l3.5 0" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>' +
        '<path d="M6 -3 l3.5 0" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>' +
        '<path d="M-3 8 Q2 10.5 5.5 6.5" ' + st + '/>';
    }
    case 'kiss':
      return blush(0.6) + arcEyesDown +
        '<path d="M-13.5 -0.5 l-2 -2 M-5 -0.5 l2 -2 M13.5 -0.5 l2 -2 M5 -0.5 l-2 -2" ' + st + ' stroke-width="1.5"/>' +
        '<path d="M0 6 C-5.5 2.5 -6.5 8 -3 9.6 C-1.6 10.6 -0.6 11.8 0 12.6 C0.6 11.8 1.6 10.6 3 9.6 C6.5 8 5.5 2.5 0 6Z" fill="#e0445a"/>';
    case 'glam':
      return blush(0.6) +
        '<path d="M-12.5 0 Q-9 -4.5 -5.5 0" ' + st + '/>' +
        '<path d="M-13.5 -1 l-2.4 -1.8 M-11 -3.2 l-1 -2.6 M-7 -3.2 l1 -2.6" ' + st + ' stroke-width="1.5"/>' +
        dot(9, 0, 3.1) +
        '<path d="M12 -2.6 l2.6 -2 M9.6 -3.6 l0.6 -3 M6.4 -2.8 l-1.6 -2.4" ' + st + ' stroke-width="1.5"/>' +
        smileMouth;
    case 'cat':
      return blush(0.5) +
        '<ellipse cx="-9" cy="0" rx="2.4" ry="3.3" fill="#ffe27a"/><ellipse cx="9" cy="0" rx="2.4" ry="3.3" fill="#ffe27a"/>' +
        '<ellipse cx="-9" cy="0" rx="0.8" ry="2.6" fill="#3c3655"/><ellipse cx="9" cy="0" rx="0.8" ry="2.6" fill="#3c3655"/>' +
        '<path d="M-4.4 6 Q-2.2 9.4 0 6 Q2.2 9.4 4.4 6" ' + st + '/>' +
        '<path d="M-15 4 l-7 -1.5 M-15 7 l-7 1.5 M15 4 l7 -1.5 M15 7 l7 1.5" ' + st + ' stroke-width="1.2"/>';
    case 'cold':
      return blush(0.6, '#8fc7f5') +
        '<path d="M-12.5 -2 L-6.5 0.5 L-12.5 3" ' + st + '/><path d="M12.5 -2 L6.5 0.5 L12.5 3" ' + st + '/>' +
        '<path d="M-5.5 8 l2.2 -2.2 l2.2 2.2 l2.2 -2.2 l2.2 2.2 l2.2 -2.2" ' + st + '/>';
    case 'hot':
      return blush(0.85, '#ff7d6b') +
        '<path d="M-12.5 -1.5 L-6 0.5" ' + st + '/><path d="M12.5 -1.5 L6 0.5" ' + st + '/>' +
        '<ellipse cx="0" cy="8" rx="3.8" ry="3.4" fill="#b9504f" stroke="' + ink + '" stroke-width="1.6"/>' +
        '<ellipse cx="0" cy="10.4" rx="2.4" ry="2.8" fill="#ff9aa2"/>';
    case 'blank':
      return blush(0.35) + '<circle cx="-9" cy="0" r="2.2" fill="' + ink + '"/><circle cx="9" cy="0" r="2.2" fill="' + ink + '"/>' +
        '<path d="M-3 7 L3 7" ' + st + '/>';
    case 'old':
      return blush(0.35) + '<circle cx="-9" cy="0" r="2" fill="' + ink + '"/><circle cx="9" cy="0" r="2" fill="' + ink + '"/>' +
        '<circle cx="9" cy="0" r="5.4" fill="#fff" fill-opacity="0.35" stroke="' + ink + '" stroke-width="1.5"/>' +
        '<path d="M14 2.5 Q17 10 15 17" ' + st + ' stroke-width="1.1"/>' +
        '<path d="M0 5.5 C-4 2.5 -9 4 -11 8 C-7 9.5 -3 9 0 6.8 C3 9 7 9.5 11 8 C9 4 4 2.5 0 5.5Z" fill="#fffaf0" stroke="' + ink + '" stroke-width="1.5" stroke-linejoin="round"/>';
    case 'star': return blush() + star4(-9) + star4(9) + mouthOpen;
    case 'hearts': return blush(0.7) + heart(-9) + heart(9) + mouthOpen;
    case 'mask':
      return arcEyesUp +
        '<path d="M-11 4 Q-18 3 -19 -2 M11 4 Q18 3 19 -2" ' + st + ' stroke="#8fc9e8" stroke-width="1.3"/>' +
        '<rect x="-11" y="2.5" width="22" height="13" rx="4" fill="#fff" stroke="#8fc9e8" stroke-width="1.6"/>' +
        '<path d="M-7.5 7 L7.5 7 M-7.5 11 L7.5 11" stroke="#bfe3f3" stroke-width="1.3" stroke-linecap="round"/>';
    default: return blush() + dot(-9) + dot(9) + smileMouth;
  }
}

/* ---------- 頭上的花紋（會被頭的輪廓裁切） ---------- */
function patternSVG(p) {
  const name = Array.isArray(p) ? p[0] : p;
  const arg = Array.isArray(p) ? p[1] : null;
  switch (name) {
    case 'tip': return '<ellipse cx="50" cy="5" rx="36" ry="25" fill="' + arg + '" opacity="0.94"/>';
    case 'frost':
      return '<path d="M18 21 Q24 28 30 21 Q36 30 43 21 Q50 30 57 21 Q64 30 70 21 Q76 28 82 21 L82 -4 L18 -4Z" fill="#fff" opacity="0.96"/>';
    case 'spots':
      return [[33, 22, 5.5], [65, 17, 4.4], [71, 50, 4.8], [29, 52, 3.8], [50, 11, 3.2], [58, 62, 3]]
        .map(s => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="#a5cc84"/>' +
          '<circle cx="' + (s[0] - 1) + '" cy="' + (s[1] - 1) + '" r="' + (s[2] * 0.45).toFixed(1) + '" fill="#84b563"/>').join('');
    case 'stripes':
      return ['#ffadad', '#ffd6a5', '#fdf3a0', '#caffbf', '#a5e9ff', '#c9bbff']
        .map((c, i) => '<rect x="18" y="' + (5 + i * 11) + '" width="64" height="11.5" fill="' + c + '"/>').join('');
    case 'tiedye':
      return [[34, 20, 19, '#ff9fc0'], [68, 24, 19, '#8fd3ff'], [38, 56, 19, '#ffe27a'], [68, 56, 17, '#c3a6ff'], [51, 38, 12, '#9df0c4']]
        .map(s => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="' + s[3] + '" opacity="0.62"/>').join('');
    case 'pearls':
      return [[32, 56], [41, 62], [51, 65], [60, 62], [68, 55]]
        .map(s => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="3.6" fill="#4a3328"/>' +
          '<circle cx="' + (s[0] - 1.2) + '" cy="' + (s[1] - 1.2) + '" r="1" fill="#8a6a58"/>').join('');
    case 'glitter':
      return [[32, 20, '#ff9fc0'], [44, 12, '#8fd3ff'], [60, 14, '#ffd24d'], [70, 26, '#c3a6ff'], [28, 36, '#7fe3b0'],
        [73, 46, '#ff9fc0'], [33, 57, '#8fd3ff'], [50, 63, '#ffd24d'], [64, 58, '#7fe3b0'], [52, 23, '#c3a6ff']]
        .map(s => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="1.9" fill="' + s[2] + '"/>').join('');
    case 'dust':
      return '<ellipse cx="50" cy="8" rx="20" ry="7" fill="#aaa497" opacity="0.75"/>' +
        [[30, 26], [70, 30], [38, 58], [64, 60], [26, 44], [74, 46], [56, 20]]
          .map(s => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="1.5" fill="#958f83" opacity="0.7"/>').join('');
    case 'shineband': return '<path d="M18 66 L44 0 L58 0 L32 72Z" fill="#fff" opacity="0.5"/>';
    default: return '';
  }
}

/* ---------- 配件 ---------- */
const sparkle = (x, y, s) => '<path transform="translate(' + x + ',' + y + ') scale(' + s + ')" d="M0 -7 Q1.2 -1.2 7 0 Q1.2 1.2 0 7 Q-1.2 1.2 -7 0 Q-1.2 -1.2 0 -7Z" fill="#ffe27a" stroke="#f0b429" stroke-width="1"/>';
const waterDrop = (x, y, s) => '<path transform="translate(' + x + ',' + y + ') scale(' + s + ')" d="M0 -6 C3.4 -1.4 4.6 2 0 5.4 C-4.6 2 -3.4 -1.4 0 -6Z" fill="#8fd0f5" stroke="' + INK + '" stroke-width="1.3"/>';

/* 畫在頭後面的配件 */
const ACC_BACK = {
  glow: (a, id) => '<circle cx="50" cy="38" r="52" fill="url(#gl' + id + ')"/>',
  catears: (a) =>
    '<path d="M27 25 L23 -3 L46 9Z" fill="' + a.c + '" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M73 25 L77 -3 L54 9Z" fill="' + a.c + '" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M29.5 16 L28 3.5 L38.5 9.5Z" fill="#ff9fb5"/><path d="M70.5 16 L72 3.5 L61.5 9.5Z" fill="#ff9fb5"/>',
  straw: () => '<g transform="rotate(18 62 6)"><rect x="59" y="-17" width="6.5" height="30" rx="2" fill="#ff9fb5" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<path d="M59 -10 l6.5 3 M59 -3 l6.5 3" stroke="#fff" stroke-width="1.6"/></g>',
  cape: () => '<path d="M39 64 Q22 96 25 122 L75 122 Q78 96 61 64Z" fill="#e0445a" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M25.5 115 L74.5 115" stroke="#fffaf0" stroke-width="7"/><path d="M34 115 v0.1 M46 115 v0.1 M58 115 v0.1 M68 115 v0.1" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>',
};

/* 畫在頭前面的配件 */
const ACC_FRONT = {
  drip: () => waterDrop(25, 58, 1) + waterDrop(75, 53, 0.8) + waterDrop(83, 76, 0.7),
  steam: () => [28, 50, 72].map((x, i) =>
    '<path d="M' + x + ' ' + (i === 1 ? -3 : 2) + ' q-5 -4 0 -8 q5 -4 0 -8" fill="none" stroke="#f4a38d" stroke-width="3" stroke-linecap="round" opacity="0.8"/>').join(''),
  sweat: () => waterDrop(81, 22, 0.85),
  snowflake: () => '<g transform="translate(84,8)" stroke="#6fbbe8" stroke-width="2" stroke-linecap="round">' +
    '<path d="M0 -6.5 V6.5 M-5.6 -3.3 L5.6 3.3 M-5.6 3.3 L5.6 -3.3"/></g>',
  flower: () => {
    let s = '<g transform="translate(72,11)">';
    for (let i = 0; i < 5; i++) {
      const ang = i / 5 * Math.PI * 2 - Math.PI / 2;
      s += '<circle cx="' + (Math.cos(ang) * 6).toFixed(1) + '" cy="' + (Math.sin(ang) * 6).toFixed(1) + '" r="4.6" fill="#b79cf0" stroke="' + INK + '" stroke-width="1.3"/>';
    }
    return s + '<circle r="3.2" fill="#ffe27a" stroke="' + INK + '" stroke-width="1.3"/></g>';
  },
  leaf: () =>
    '<path d="M50 9 Q38 -9 28 1 Q37 12 50 9Z" fill="#6fcf97" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M50 9 Q62 -11 73 -1 Q63 11 50 9Z" fill="#8fdcae" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M50 9 L36 2 M50 9 L65 1" stroke="' + INK + '" stroke-width="1" opacity="0.6"/>',
  towel: () => '<rect x="32" y="-1" width="36" height="12" rx="4.5" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
    '<path d="M38 3 h24 M38 7 h24" stroke="#9fd3ee" stroke-width="1.6" stroke-linecap="round"/>',
  nightcap: () =>
    '<path d="M24 23 Q32 -11 60 -2 Q82 5 91 33 L85 37 Q78 24 75 24 Q50 11 24 23Z" fill="#a9bdf5" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M23 24 Q50 10 76 25" fill="none" stroke="' + INK + '" stroke-width="9.4" stroke-linecap="round"/>' +
    '<path d="M23 24 Q50 10 76 25" fill="none" stroke="#fff" stroke-width="5.6" stroke-linecap="round"/>' +
    '<circle cx="89" cy="38" r="5.6" fill="#fff" stroke="' + INK + '" stroke-width="2"/>',
  zzz: () => '<text x="84" y="6" font-size="11" font-weight="800" font-family="sans-serif" fill="#8a9be0">z</text>' +
    '<text x="92" y="-5" font-size="8" font-weight="800" font-family="sans-serif" fill="#8a9be0">z</text>',
  crown: () =>
    '<path d="M33 13 L29 -9 L42 2 L50 -14 L58 2 L71 -9 L67 13 Q50 18 33 13Z" fill="#ffd34d" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<circle cx="50" cy="5" r="2.6" fill="#e0445a"/><circle cx="38.5" cy="7.5" r="1.8" fill="#6fb7e8"/><circle cx="61.5" cy="7.5" r="1.8" fill="#6fb7e8"/>',
  carrot: () => '<path d="M50 19.5 L65 22.5 L50 25.5Z" fill="#ff9a3d" stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"/>',
  scarf: () => '<path d="M59 33 l7 15 l-7.5 1 l-3.5 -14Z" fill="#e0445a" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<rect x="32" y="28" width="36" height="7.5" rx="3.7" fill="#e0445a" stroke="' + INK + '" stroke-width="1.6"/>',
  tubecap: () => '<rect x="42" y="98" width="16" height="21" rx="3.5" fill="#6fb7e8" stroke="' + INK + '" stroke-width="2"/>' +
    '<path d="M42 104 h16 M42 109 h16" stroke="' + INK + '" stroke-width="1" opacity="0.5"/>',
  cobweb: () =>
    '<g fill="none" stroke="#9d968a" stroke-width="1.1" stroke-linecap="round">' +
    '<path d="M30 18 L8 6 M30 18 L14 -4 M30 18 L30 -8 M30 18 L4 20"/>' +
    '<path d="M11 19 Q11 9 16.5 9.5 Q17 2 22 4 Q24 -3 30 -2"/><path d="M19 19 Q19 13 22.5 13 Q23 9 26 10 Q27 6 30 7"/>' +
    '<path d="M80 32 V50"/></g><circle cx="80" cy="52" r="2.6" fill="#6b6259"/>',
  sparkles: () => sparkle(11, 12, 1) + sparkle(91, 28, 0.8) + sparkle(84, -6, 0.6),
  cross: () => '<path d="M50 14 v12 M44 20 h12" stroke="#6fcf97" stroke-width="4.6" stroke-linecap="round"/>',
  bow: () =>
    '<path d="M50 7 L34 -3 L34 15Z" fill="#ff7fa8" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M50 7 L66 -3 L66 15Z" fill="#ff7fa8" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<circle cx="50" cy="7" r="3.6" fill="#ff9fc0" stroke="' + INK + '" stroke-width="1.8"/>',
  heartfloat: () => '<path transform="translate(86,4) scale(1.5)" d="M0 4.4 C-7 -0.6 -3.6 -6.4 0 -2.4 C3.6 -6.4 7 -0.6 0 4.4Z" fill="#ff7f9f" stroke="' + INK + '" stroke-width="0.9"/>',
  note: () => '<g fill="#ff6f9c" stroke="#ff6f9c"><ellipse cx="84" cy="10" rx="4" ry="3" transform="rotate(-20 84 10)"/>' +
    '<path d="M87.4 9 V-8 q7 1 7 8" fill="none" stroke-width="2.2" stroke-linecap="round"/></g>',
};

function headGroup(a, id) {
  const def = shapeDef(a.shape);
  const prims = def.prims;
  let s = '';
  if (a.shape === 'spiky') {
    s += '<path d="M29 24 L24 -4 L39 9 L43 -14 L51 5 L60 -14 L62 9 L77 -3 L71 24Z" fill="#ff6f9c" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>';
  }
  // 外框：先畫一層粗的描邊，再蓋上填色，讓多個圓組成的頭也只有一條外輪廓
  s += prims.map(p => E(p[0], Object.assign({}, p[1], { fill: INK, stroke: INK, 'stroke-width': 4.4, 'stroke-linejoin': 'round' }))).join('');
  s += prims.map(p => E(p[0], Object.assign({}, p[1], { fill: 'url(#g' + id + ')' }))).join('');
  if (a.pat && a.pat.length) {
    s += '<g clip-path="url(#c' + id + ')">' + a.pat.map(patternSVG).join('') + '</g>';
  }
  if (a.shape === 'crystal') {
    s += '<path d="M50 17 L64 27 L66 45 L50 59 L34 45 L36 27Z" fill="#fff" opacity="0.4"/>' +
      '<path d="M50 4 L50 17 M75 20 L64 27 M79 48 L66 45 M50 71 L50 59 M21 48 L34 45 M25 20 L36 27" stroke="#fff" stroke-width="1.6" opacity="0.8"/>';
  }
  if (a.shape === 'bubbles') {
    s += '<circle cx="91" cy="6" r="5" fill="#fff" fill-opacity="0.6" stroke="#9fd3ee" stroke-width="1.4"/>' +
      '<circle cx="9" cy="12" r="4" fill="#fff" fill-opacity="0.6" stroke="#9fd3ee" stroke-width="1.4"/>' +
      '<circle cx="95" cy="24" r="2.6" fill="#fff" fill-opacity="0.6" stroke="#9fd3ee" stroke-width="1.2"/>' +
      '<path d="M40 3 q3 -3 7 -1 M27 13 q2 -3 5 -2" fill="none" stroke="#bfe3f3" stroke-width="1.6" stroke-linecap="round"/>';
  }
  if (def.hl) s += '<ellipse cx="38" cy="20" rx="7.5" ry="4.6" transform="rotate(-28 38 20)" fill="#fff" opacity="0.75"/>';
  s += '<g transform="translate(' + def.fx + ',' + def.fy + ') scale(' + def.fs + ')">' + faceSVG(a.face, a.ink, a) + '</g>';
  return s;
}

function artDefs(a, id) {
  const def = shapeDef(a.shape);
  return '<defs>' +
    '<radialGradient id="g' + id + '" cx="0.36" cy="0.3" r="0.85"><stop offset="0" stop-color="' + a.c + '"/><stop offset="1" stop-color="' + a.c2 + '"/></radialGradient>' +
    '<clipPath id="c' + id + '">' + def.prims.map(p => E(p[0], p[1])).join('') + '</clipPath>' +
    '<radialGradient id="gl' + id + '"><stop offset="0.35" stop-color="#b9ff8f" stop-opacity="0.85"/><stop offset="1" stop-color="#b9ff8f" stop-opacity="0"/></radialGradient>' +
    '</defs>';
}

function resolveArt(art) {
  const a = Object.assign({ shape: 'bud', c: '#fffdf8', stick: '#fbf2e2', face: 'smile', ink: INK, pat: [], acc: [] }, art);
  if (!a.c2) a.c2 = hexMix(a.c, '#d6b9b4', 0.34);
  return a;
}

const SVG_OPEN = '<svg class="mt-svg" viewBox="-2 -22 104 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';

/* 看不見的觸控範圍：只包住頭和棒子，才不會擋到後排的綿頭 */
const HIT_HEAD = '<g class="hit" fill="#fff" fill-opacity="0"><ellipse cx="50" cy="38" rx="33" ry="37"/><rect x="38" y="62" width="24" height="68"/></g>';
const HIT_WIDE = '<g class="hit" fill="#fff" fill-opacity="0"><ellipse cx="50" cy="36" rx="46" ry="32"/><rect x="38" y="62" width="24" height="68"/></g>';
const HIT_BUD = '<g class="hit" fill="#fff" fill-opacity="0"><ellipse cx="50" cy="110" rx="26" ry="24"/></g>';

/* 依品種畫出一隻成熟的綿頭 */
function mentouSVG(breedId) {
  const a = resolveArt(BREED_MAP[breedId].art);
  const id = ++_artUid;
  const stickAttr = 'fill="' + a.stick + '" stroke="' + INK + '" stroke-width="2.2"';
  let s = SVG_OPEN + artDefs(a, id) + (a.shape === 'double' ? HIT_WIDE : HIT_HEAD);
  if (a.tilt) s += '<g transform="rotate(' + a.tilt + ' 50 128)">';
  a.acc.forEach(k => { if (ACC_BACK[k]) s += ACC_BACK[k](a, id); });

  if (a.shape === 'double') {
    const branch = 'M50 104 L31 58 M50 104 L69 58';
    s += '<rect x="46.5" y="98" width="7" height="32" rx="3.5" ' + stickAttr + '/>' +
      '<path d="' + branch + '" fill="none" stroke="' + INK + '" stroke-width="11.4" stroke-linecap="round"/>' +
      '<path d="' + branch + ' M50 104 V120" fill="none" stroke="' + a.stick + '" stroke-width="7" stroke-linecap="round"/>';
    const left = Object.assign({}, a, { shape: 'bud', face: 'happy' });
    const right = Object.assign({}, a, { shape: 'bud', face: 'blank' });
    s += '<g transform="translate(29,34) rotate(-16) scale(0.66) translate(-50,-38)">' + headGroup(left, id) + '</g>';
    s += '<g transform="translate(71,34) rotate(16) scale(0.66) translate(-50,-38)">' + headGroup(right, id) + '</g>';
  } else {
    s += '<rect x="46.5" y="58" width="7" height="72" rx="3.5" ' + stickAttr + '/>';
    s += '<path d="M46.5 93 q-9 0 -12 -8 M53.5 93 q9 0 12 -8" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>';
    s += headGroup(a, id);
  }
  a.acc.forEach(k => { if (ACC_FRONT[k]) s += ACC_FRONT[k](a, id); });
  if (a.tilt) s += '</g>';
  return s + '</svg>';
}

/* 還沒定型的幼綿 */
function babySVG() {
  const a = resolveArt({ face: 'baby' });
  const id = ++_artUid;
  return SVG_OPEN + artDefs(a, id) + HIT_HEAD +
    '<rect x="46.5" y="58" width="7" height="72" rx="3.5" fill="' + a.stick + '" stroke="' + INK + '" stroke-width="2.2"/>' +
    headGroup(a, id) + '</svg>';
}

/* 剛冒出頭的芽 */
function budSVG() {
  return SVG_OPEN + HIT_BUD +
    '<path d="M33 132 Q33 92 50 92 Q67 92 67 132Z" fill="#fffdf8" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<ellipse cx="43" cy="101" rx="3.8" ry="2.5" transform="rotate(-28 43 101)" fill="#fff"/>' +
    '<circle cx="44.5" cy="109" r="1.7" fill="' + INK + '"/><circle cx="55.5" cy="109" r="1.7" fill="' + INK + '"/>' +
    '<ellipse cx="39" cy="113" rx="3.2" ry="2" fill="#ff9fb0" opacity="0.45"/><ellipse cx="61" cy="113" rx="3.2" ry="2" fill="#ff9fb0" opacity="0.45"/></svg>';
}

/* ---------- 場景背景 ---------- */
function sceneSVG(id) {
  const open = '<svg viewBox="0 0 360 520" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
  const table = (top, face, edge) =>
    '<rect x="0" y="352" width="360" height="168" fill="' + face + '"/><rect x="0" y="346" width="360" height="12" rx="4" fill="' + top + '"/>' +
    '<rect x="0" y="358" width="360" height="5" fill="' + edge + '" opacity="0.35"/>';
  let s = open;

  if (id === 'bath') {
    s += '<defs><pattern id="tile" width="40" height="40" patternUnits="userSpaceOnUse">' +
      '<rect width="40" height="40" fill="#d9f2f1"/><rect x="1.5" y="1.5" width="37" height="37" rx="5" fill="#e6f8f6"/></pattern></defs>' +
      '<rect width="360" height="520" fill="url(#tile)"/>' +
      '<rect x="112" y="118" width="136" height="158" rx="26" fill="#f5fdff" stroke="#fff" stroke-width="9"/>' +
      '<path d="M134 196 L170 142 M150 230 L212 140" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.9"/>' +
      '<rect x="262" y="296" width="92" height="8" rx="4" fill="#fff"/>' +
      '<rect x="274" y="262" width="18" height="34" rx="5" fill="#ffb3c7"/><rect x="279" y="254" width="8" height="10" rx="2" fill="#ff8eae"/>' +
      '<rect x="298" y="270" width="16" height="26" rx="5" fill="#a9d8f5"/><rect x="320" y="258" width="20" height="38" rx="6" fill="#c9bbff"/>' +
      '<g transform="translate(44,318)"><ellipse cx="0" cy="12" rx="24" ry="17" fill="#ffd95e"/><circle cx="15" cy="-9" r="13" fill="#ffd95e"/>' +
      '<path d="M25 -9 l12 2 l-11 5Z" fill="#ff9a3d"/><circle cx="18" cy="-12" r="2" fill="#6b4f4a"/><path d="M-14 10 q8 8 18 0" fill="none" stroke="#f0b429" stroke-width="3" stroke-linecap="round"/></g>' +
      '<circle cx="60" cy="150" r="9" fill="#fff" opacity="0.7"/><circle cx="78" cy="128" r="5" fill="#fff" opacity="0.7"/><circle cx="300" cy="170" r="7" fill="#fff" opacity="0.7"/>' +
      table('#ffffff', '#cdebed', '#7fbfc4');
  } else if (id === 'vanity') {
    s += '<rect width="360" height="520" fill="#ffe4ec"/>';
    for (let x = 0; x < 360; x += 40) s += '<rect x="' + x + '" y="0" width="20" height="520" fill="#ffdbe6"/>';
    s += '<circle cx="180" cy="214" r="96" fill="#f7b6c9"/><circle cx="180" cy="214" r="84" fill="#fff8fb"/>' +
      '<path d="M132 236 L176 158 M160 268 L226 166" stroke="#fff" stroke-width="9" stroke-linecap="round"/>' +
      '<circle cx="180" cy="214" r="84" fill="none" stroke="#fff" stroke-width="3"/>';
    for (let i = 0; i < 10; i++) {
      const ang = i / 10 * Math.PI * 2 - Math.PI / 2;
      s += '<circle cx="' + (180 + Math.cos(ang) * 96).toFixed(1) + '" cy="' + (214 + Math.sin(ang) * 96).toFixed(1) + '" r="9" fill="#fff3b8" stroke="#ffd95e" stroke-width="3"/>';
    }
    s += '<g transform="translate(40,292)"><rect x="-17" y="10" width="34" height="44" rx="9" fill="#c9bbff"/><rect x="-7" y="-4" width="14" height="16" rx="3" fill="#a48df0"/>' +
      '<circle cx="0" cy="-10" r="8" fill="#ffd95e"/><rect x="-10" y="22" width="20" height="14" rx="3" fill="#fff" opacity="0.6"/></g>' +
      '<g transform="translate(318,300)"><rect x="-9" y="14" width="18" height="34" rx="3" fill="#6b4f4a"/><rect x="-7" y="-6" width="14" height="22" rx="3" fill="#ffd95e"/>' +
      '<path d="M-6 -6 L-6 -20 L6 -26 L6 -6Z" fill="#e0445a"/></g>' +
      table('#fff0f5', '#f8c6d4', '#e88aa6');
  } else if (id === 'lab') {
    s += '<rect width="360" height="520" fill="#e2f0ee"/>';
    for (let y = 40; y < 360; y += 40) s += '<rect x="0" y="' + y + '" width="360" height="1.5" fill="#d0e4e1"/>';
    for (let x = 40; x < 360; x += 40) s += '<rect x="' + x + '" y="0" width="1.5" height="360" fill="#d0e4e1"/>';
    s += '<rect x="24" y="128" width="104" height="92" rx="8" fill="#fff" stroke="#bcd6d2" stroke-width="3"/>' +
      '<path d="M36 200 L54 176 L70 188 L90 150 L114 164" fill="none" stroke="#ff8eae" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M36 142 h44 M36 152 h30" stroke="#d0e4e1" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="158" y="262" width="190" height="9" rx="4" fill="#9fb6c9"/>' +
      '<g transform="translate(192,262)"><path d="M-8 -66 h16 v24 l18 36 q3 6 -4 6 h-44 q-7 0 -4 -6 l18 -36Z" fill="#f5fdff" stroke="#9fb6c9" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M-16 -24 h32 l9 18 q2 4 -3 4 h-44 q-5 0 -3 -4Z" fill="#8fe3b0"/><circle cx="-4" cy="-14" r="3" fill="#fff" opacity="0.8"/><circle cx="7" cy="-9" r="2" fill="#fff" opacity="0.8"/></g>' +
      '<g transform="translate(252,262)"><rect x="-17" y="-50" width="34" height="50" rx="5" fill="#f5fdff" stroke="#9fb6c9" stroke-width="3"/>' +
      '<rect x="-14" y="-28" width="28" height="25" rx="3" fill="#8fd3ff"/><path d="M-17 -38 h8 M-17 -26 h8 M-17 -14 h8" stroke="#9fb6c9" stroke-width="2"/></g>' +
      '<g transform="translate(310,262)">' + [-16, 0, 16].map((x, i) =>
        '<rect x="' + (x - 5) + '" y="-56" width="10" height="50" rx="5" fill="#f5fdff" stroke="#9fb6c9" stroke-width="2.4"/>' +
        '<rect x="' + (x - 3.4) + '" y="' + (-34 + i * 6) + '" width="6.8" height="' + (26 - i * 6) + '" rx="3.4" fill="' + ['#ffb3c7', '#ffe27a', '#c9bbff'][i] + '"/>').join('') +
      '<rect x="-26" y="-22" width="52" height="7" rx="3" fill="#9fb6c9"/></g>' +
      '<g transform="translate(58,300)"><rect x="-26" y="42" width="52" height="8" rx="3" fill="#7f96ab"/><rect x="-5" y="-6" width="10" height="48" rx="3" fill="#9fb6c9"/>' +
      '<rect x="-16" y="-16" width="34" height="14" rx="5" fill="#7f96ab" transform="rotate(-24)"/><circle cx="0" cy="34" r="9" fill="#cfe0ea"/></g>' +
      table('#e9f0f6', '#c5d1dd', '#7f96ab');
  } else {
    s += '<rect width="360" height="520" fill="#fdeee2"/>';
    for (let i = 0; i < 24; i++) s += '<circle cx="' + (20 + (i % 6) * 64 + (Math.floor(i / 6) % 2) * 32) + '" cy="' + (30 + Math.floor(i / 6) * 86) + '" r="4" fill="#fbe0d0"/>';
    s += '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6e3fb"/><stop offset="1" stop-color="#eaf8ff"/></linearGradient></defs>' +
      '<rect x="76" y="112" width="208" height="206" rx="14" fill="url(#sky)"/>' +
      '<circle cx="236" cy="158" r="19" fill="#fff3b8"/><circle cx="236" cy="158" r="13" fill="#ffe27a"/>' +
      '<g fill="#fff"><ellipse cx="128" cy="184" rx="26" ry="11"/><ellipse cx="144" cy="175" rx="16" ry="11"/><ellipse cx="226" cy="246" rx="30" ry="11"/><ellipse cx="210" cy="238" rx="16" ry="10"/></g>' +
      '<path d="M76 290 Q130 262 180 286 Q236 310 284 278 V318 H76Z" fill="#b9e6a8"/>' +
      '<rect x="76" y="112" width="208" height="206" rx="14" fill="none" stroke="#fff" stroke-width="12"/>' +
      '<path d="M180 112 V318 M76 214 H284" stroke="#fff" stroke-width="8"/>' +
      '<rect x="62" y="316" width="236" height="14" rx="7" fill="#fff"/>' +
      '<path d="M56 100 Q92 190 64 320 L40 320 L40 100Z" fill="#ffc9d6"/><path d="M304 100 Q268 190 296 320 L320 320 L320 100Z" fill="#ffc9d6"/>' +
      '<path d="M56 100 Q92 190 64 320" fill="none" stroke="#ffaec2" stroke-width="3"/><path d="M304 100 Q268 190 296 320" fill="none" stroke="#ffaec2" stroke-width="3"/>' +
      '<rect x="30" y="92" width="300" height="12" rx="6" fill="#e6b98f"/>' +
      '<g transform="translate(332,318)"><path d="M0 4 Q-16 -18 -6 -34 Q4 -20 0 4Z" fill="#8fd9a0"/><path d="M0 4 Q16 -14 12 -32 Q0 -20 0 4Z" fill="#6fcf97"/>' +
      '<path d="M-13 2 h26 l-4 28 h-18Z" fill="#ff9f80"/><rect x="-15" y="-2" width="30" height="8" rx="3" fill="#ffb59c"/></g>' +
      table('#fbe3c8', '#f0cba6', '#c99667');
  }
  return s + '</svg>';
}

/* 棉花苗床的波浪上緣 */
function fluffSVG(bumps, tone) {
  const w = 360, step = w / bumps;
  let d = 'M0 60 L0 16';
  for (let i = 0; i < bumps; i++) {
    const x0 = i * step;
    d += ' Q' + (x0 + step / 2).toFixed(1) + ' ' + (i % 2 ? -6 : -10) + ' ' + (x0 + step).toFixed(1) + ' 16';
  }
  d += ' L360 60Z';
  return '<svg viewBox="0 -8 360 68" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<path d="' + d + '" fill="' + tone + '" stroke="#e9d6d2" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>';
}

import { moonPhase } from './moon.js';
import { THEMES } from './themes.js';

const W = 840;
const H = 400;

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function escapeXml(s) {
  return String(s).replace(/[<>&"']/g, (c) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
  })[c]);
}

export function findLongestStreak(days) {
  let best = { start: -1, length: 0 };
  let start = -1;
  let length = 0;
  for (let i = 0; i < days.length; i++) {
    if (days[i].count > 0) {
      if (length === 0) start = i;
      length++;
      if (length > best.length) best = { start, length };
    } else {
      length = 0;
    }
  }
  return best;
}

export function currentStreak(days) {
  let i = days.length - 1;
  // today may simply not have commits yet — don't break the streak for it
  if (i >= 0 && days[i].count === 0) i--;
  let n = 0;
  for (; i >= 0 && days[i].count > 0; i--) n++;
  return n;
}

function starRadius(count) {
  if (count === 0) return 0.9;
  return 1.6 + Math.min(count, 12) * 0.22;
}

function starColor(count, theme) {
  if (count === 0) return theme.starDim;
  if (count >= 5) return theme.starBright;
  return theme.starMid;
}

const MOON = { cx: 752, cy: 72, r: 26 };

function renderMoon(theme, now) {
  const { illumination, waxing } = moonPhase(now);
  const { cx, cy, r } = MOON;
  let svg = `<clipPath id="moonclip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`;
  svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${theme.moon}"/>`;
  if (illumination < 0.97) {
    const dir = waxing ? -1 : 1;
    const offset = illumination * 2 * r * dir;
    svg += `<circle cx="${(cx + offset).toFixed(1)}" cy="${cy}" r="${r}" fill="${theme.moonShadow}" clip-path="url(#moonclip)"/>`;
  }
  return svg;
}

function renderAurora(theme, streak) {
  if (streak <= 0) return '';
  const opacity = Math.min(0.06 + streak * 0.015, 0.22).toFixed(2);
  return (
    `<path d="M50 40 C170 95, 290 30, 430 80 C360 115, 200 135, 75 98 Z" fill="${theme.auroraA}" opacity="${opacity}"/>` +
    `<path d="M110 62 C230 110, 360 58, 500 100 C420 132, 250 148, 135 112 Z" fill="${theme.auroraB}" opacity="${opacity}"/>`
  );
}

function renderMountains(theme, languages, rng) {
  const backPts = [[0, 310]];
  for (let x = 120; x < W; x += 120) {
    backPts.push([x, 268 + rng() * 60]);
  }
  backPts.push([W, 300]);
  const backPath = `M0 ${H} L` + backPts.map(([x, y]) => `${x} ${y.toFixed(0)}`).join(' L') + ` L${W} ${H} Z`;

  const langs = (languages && languages.length > 0)
    ? languages.slice(0, 5)
    : [{ size: 1 }, { size: 1 }, { size: 1 }];
  const totalSize = langs.reduce((s, l) => s + l.size, 0) || 1;
  const peakXs = langs.map((_, i) => (W / (langs.length + 1)) * (i + 1));
  const frontPts = [[0, 348]];
  langs.forEach((lang, i) => {
    const share = lang.size / totalSize;
    const height = 30 + Math.min(share * 180, 110);
    if (i > 0) {
      frontPts.push([(peakXs[i - 1] + peakXs[i]) / 2, 352 + rng() * 6]);
    }
    frontPts.push([peakXs[i], 358 - height]);
  });
  frontPts.push([W, 344]);
  const frontPath = `M0 ${H} L` + frontPts.map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(0)}`).join(' L') + ` L${W} ${H} Z`;

  const named = langs.filter((l) => l.name);
  const label = named
    .map((l) => `${escapeXml(l.name)} ${((l.size / totalSize) * 100).toFixed(0)}%`)
    .join(' · ');
  const title = label ? `<title>peaks, left to right: ${label}</title>` : '';

  return `<path d="${backPath}" fill="${theme.mountainBack}"/><path d="${frontPath}" fill="${theme.mountainFront}">${title}</path>`;
}

function placeStars(days, streak, rng) {
  const positions = new Array(days.length);
  const inStreak = (i) => streak.length > 1 && i >= streak.start && i < streak.start + streak.length;

  if (streak.length > 1) {
    const n = streak.length;
    const spanW = Math.min(60 * (n - 1), 520);
    const startX = 90;
    for (let k = 0; k < n; k++) {
      const x = startX + (n === 1 ? 0 : (spanW / (n - 1)) * k);
      const y = 130 + (k % 2 === 0 ? 26 : -26) + (rng() - 0.5) * 18;
      positions[streak.start + k] = { x, y };
    }
  }

  for (let i = 0; i < days.length; i++) {
    if (inStreak(i)) continue;
    let x, y;
    let tries = 0;
    do {
      x = 40 + rng() * (W - 80);
      y = 45 + rng() * 190;
      tries++;
    } while (tries < 20 && Math.hypot(x - MOON.cx, y - MOON.cy) < MOON.r + 24);
    positions[i] = { x, y };
  }
  return positions;
}

function renderStars(days, positions, streak, theme, rng) {
  let svg = '';
  if (streak.length > 1) {
    const pts = [];
    for (let k = 0; k < streak.length; k++) {
      const p = positions[streak.start + k];
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    svg += `<polyline points="${pts.join(' ')}" fill="none" stroke="${theme.constellationLine}" stroke-width="0.8" opacity="0.55"/>`;
  }
  days.forEach((day, i) => {
    const p = positions[i];
    const r = starRadius(day.count);
    const inStreak = streak.length > 1 && i >= streak.start && i < streak.start + streak.length;
    const fill = inStreak ? theme.constellationStar : starColor(day.count, theme);
    const opacity = day.count === 0 ? ' opacity="0.35"' : '';
    let anim = '';
    if (day.count >= 3) {
      const dur = (2.2 + rng() * 2.5).toFixed(1);
      anim = `<animate attributeName="opacity" values="1;0.4;1" dur="${dur}s" repeatCount="indefinite"/>`;
    }
    svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}"${opacity}>${anim}</circle>`;
  });
  return svg;
}

function renderMeteor(theme, target) {
  // trail head starts up-sky and lands on the busiest day's star
  const dir = target.x > 180 ? 1 : -1;
  const x2 = target.x - dir * 80;
  const y2 = Math.max(26, target.y - 32);
  const x1 = x2 - dir * 70;
  const y1 = Math.max(8, y2 - 28);
  const tx = (target.x - x2).toFixed(0);
  const ty = (target.y - y2).toFixed(0);
  return (
    `<g>` +
    `<line x1="${x1.toFixed(0)}" y1="${y1.toFixed(0)}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}" ` +
    `stroke="${theme.meteor}" stroke-width="1.4" stroke-linecap="round" opacity="0">` +
    `<animate attributeName="opacity" values="0;0.9;0" dur="5s" begin="1.5s" repeatCount="indefinite"/>` +
    `</line>` +
    `<animateTransform attributeName="transform" type="translate" values="0 0; ${tx} ${ty}; ${tx} ${ty}" dur="5s" begin="1.5s" repeatCount="indefinite"/>` +
    `</g>`
  );
}

function renderCity(theme, languages, rng, litUp) {
  const langs = (languages && languages.length > 0)
    ? languages.slice(0, 5)
    : [{ size: 1 }, { size: 1 }, { size: 1 }];
  const totalSize = langs.reduce((s, l) => s + l.size, 0) || 1;

  let svg = '';
  let x = 10 + rng() * 20;
  while (x < W - 50) {
    const h = 40 + rng() * 70;
    const w = 34 + rng() * 26;
    svg += `<rect x="${x.toFixed(0)}" y="${(H - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${theme.cityBack}"/>`;
    x += w + 20 + rng() * 45;
  }

  const slot = W / (langs.length + 1);
  let buildings = '';
  let tallest = { h: 0, x: 0 };
  langs.forEach((lang, i) => {
    const share = lang.size / totalSize;
    const bh = 55 + Math.min(share * 280, 150);
    const bw = 58 + share * 40;
    const bx = slot * (i + 1) - bw / 2;
    const by = H - bh;
    if (bh > tallest.h) tallest = { h: bh, x: bx + bw / 2 };
    buildings += `<rect x="${bx.toFixed(0)}" y="${by.toFixed(0)}" width="${bw.toFixed(0)}" height="${bh.toFixed(0)}" fill="${theme.cityFront}"/>`;
    const cols = Math.max(2, Math.floor((bw - 14) / 16));
    const rows = Math.floor((bh - 20) / 17);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = rng() < (litUp ? 0.5 : 0.12);
        const wx = bx + 8 + c * 16;
        const wy = by + 12 + r * 17;
        const flicker = lit && rng() < 0.08
          ? `<animate attributeName="opacity" values="1;0.2;1" dur="${(2.5 + rng() * 2).toFixed(1)}s" repeatCount="indefinite"/>`
          : '';
        buildings += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="5" height="6" fill="${lit ? theme.windowLit : theme.windowDim}">${flicker}</rect>`;
      }
    }
  });

  const named = langs.filter((l) => l.name);
  const label = named
    .map((l) => `${escapeXml(l.name)} ${((l.size / totalSize) * 100).toFixed(0)}%`)
    .join(' · ');
  const title = label ? `<title>buildings, left to right: ${label}</title>` : '';

  const antennaTop = H - tallest.h - 16;
  const antenna =
    `<line x1="${tallest.x.toFixed(0)}" y1="${(H - tallest.h).toFixed(0)}" x2="${tallest.x.toFixed(0)}" y2="${antennaTop.toFixed(0)}" stroke="${theme.cityFront}" stroke-width="2"/>` +
    `<circle cx="${tallest.x.toFixed(0)}" cy="${antennaTop.toFixed(0)}" r="2" fill="#e24b4a">` +
    `<animate attributeName="opacity" values="1;0.15;1" dur="2s" repeatCount="indefinite"/></circle>`;

  return svg + `<g>${title}${buildings}</g>` + antenna;
}

function renderFireflies(theme, rng) {
  let svg = '';
  for (let i = 0; i < 3; i++) {
    const x = 150 + rng() * 550;
    const y = 340 + rng() * 25;
    const dur = (2 + rng() * 1.5).toFixed(1);
    svg += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="1.4" fill="${theme.firefly}">` +
      `<animate attributeName="opacity" values="0.2;1;0.2" dur="${dur}s" repeatCount="indefinite"/></circle>`;
  }
  return svg;
}

export function render(data, opts = {}) {
  const themeName = opts.theme ?? 'night';
  const theme = THEMES[themeName] ?? THEMES.night;
  const now = opts.now ?? new Date();
  const days = data.days;
  const username = data.username ?? '';

  const total = days.reduce((s, d) => s + d.count, 0);
  const streak = findLongestStreak(days);
  const current = currentStreak(days);
  const lastDayActive = days.length > 0 && days[days.length - 1].count > 0;
  const maxCount = Math.max(0, ...days.map((d) => d.count));

  const rng = mulberry32(hashString(username + ':' + themeName));
  const positions = placeStars(days, streak, rng);

  const footer = `@${escapeXml(username)} · last 30 days · ${total} commits · streak ${current}d`;

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" xmlns="http://www.w3.org/2000/svg">` +
    `<title>${escapeXml(username)}'s night sky</title>` +
    `<desc>GitHub contributions of the last 30 days drawn as a night sky. Each star is a day, the constellation is the longest streak, the moon shows its real phase.</desc>` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${theme.skyTop}"/>` +
    `<stop offset="0.6" stop-color="${theme.skyMid}"/>` +
    `<stop offset="1" stop-color="${theme.skyBottom}"/>` +
    `</linearGradient>` +
    `<clipPath id="frame"><rect x="0" y="0" width="${W}" height="${H}" rx="12"/></clipPath>` +
    `</defs>` +
    `<rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="url(#sky)"/>` +
    renderAurora(theme, current) +
    renderStars(days, positions, streak, theme, rng) +
    renderMoon(theme, now) +
    (maxCount > 0 ? renderMeteor(theme, positions[days.findIndex((d) => d.count === maxCount)]) : '') +
    `<g clip-path="url(#frame)">` +
    (theme.scene === 'city'
      ? renderCity(theme, data.languages, rng, lastDayActive)
      : renderMountains(theme, data.languages, rng) + (lastDayActive ? renderFireflies(theme, rng) : '')) +
    `</g>` +
    `<text x="26" y="380" font-size="13" font-family="Segoe UI, Helvetica, Arial, sans-serif" fill="${theme.text}">${footer}</text>` +
    `<text x="${W - 26}" y="380" font-size="12" font-family="Segoe UI, Helvetica, Arial, sans-serif" fill="${theme.textDim}" text-anchor="end">night-sky-contrib</text>` +
    `</svg>`;
}

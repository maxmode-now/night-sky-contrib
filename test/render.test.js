import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { render, findLongestStreak, currentStreak } from '../src/render.js';
import { moonPhase } from '../src/moon.js';

const fixture = JSON.parse(await readFile(new URL('../fixtures/sample-data.json', import.meta.url), 'utf8'));

test('renders one star per day', () => {
  const svg = render(fixture);
  const stars = svg.split('night-sky-contrib')[0];
  const dayStars = (stars.match(/<circle /g) || []).length;
  // 30 day stars + moon (2 circles: base + shadow) + 3 fireflies
  assert.ok(dayStars >= 30, `expected at least 30 circles, got ${dayStars}`);
});

test('draws constellation line for the longest streak', () => {
  const svg = render(fixture);
  const streak = findLongestStreak(fixture.days);
  assert.equal(streak.length, 12);
  const polyline = svg.match(/<polyline points="([^"]+)"/);
  assert.ok(polyline, 'constellation polyline missing');
  assert.equal(polyline[1].split(' ').length, 12);
});

test('footer shows total commits and current streak', () => {
  const svg = render(fixture);
  assert.ok(svg.includes('77 commits'));
  assert.ok(svg.includes('streak 3d'));
  assert.ok(svg.includes('@your-username'));
});

test('no aurora when current streak is zero', () => {
  const days = fixture.days.map((d, i) =>
    i >= fixture.days.length - 2 ? { ...d, count: 0 } : d
  );
  const svg = render({ ...fixture, days });
  assert.equal(currentStreak(days), 0);
  assert.ok(!svg.includes(`fill="#2dd4a0"`), 'aurora should be absent');
});

test('no fireflies when last day has no commits', () => {
  const days = fixture.days.map((d, i) =>
    i === fixture.days.length - 1 ? { ...d, count: 0 } : d
  );
  const svg = render({ ...fixture, days });
  assert.ok(!svg.includes('#f5c26b'), 'fireflies should be absent');
});

test('escapes markup in username', () => {
  const svg = render({ ...fixture, username: 'a<b>"c' });
  assert.ok(!svg.includes('a<b>'));
  assert.ok(svg.includes('a&lt;b&gt;&quot;c'));
});

test('same input renders identical output (deterministic)', () => {
  assert.equal(render(fixture), render(fixture));
});

test('dawn theme uses its own palette', () => {
  const svg = render(fixture, { theme: 'dawn' });
  assert.ok(svg.includes('#33406e'));
  assert.ok(!svg.includes('#060a1e'));
});

test('moon phase matches known full and new moons', () => {
  assert.ok(moonPhase(new Date('2026-01-03T12:00:00Z')).illumination > 0.98);
  assert.ok(moonPhase(new Date('2026-01-18T12:00:00Z')).illumination < 0.02);
  const waxing = moonPhase(new Date('2026-01-25T12:00:00Z'));
  assert.ok(waxing.waxing, 'week after new moon should be waxing');
});

test('a quiet today does not break the current streak', () => {
  const days = fixture.days.map((d, i) =>
    i === fixture.days.length - 1 ? { ...d, count: 0 } : d
  );
  assert.equal(currentStreak(days), 2);
  const svg = render({ ...fixture, days });
  assert.ok(svg.includes('streak 2d'));
  assert.ok(svg.includes(`fill="#2dd4a0"`), 'aurora should stay on');
});

test('meteor lands on the busiest day star', () => {
  const svg = render(fixture);
  const maxIdx = fixture.days.findIndex((d) => d.count === 14);
  assert.ok(maxIdx >= 0);
  const meteor = svg.match(/<line x1="(\d+)" y1="(\d+)" x2="(\d+)" y2="(\d+)" stroke="#ffffff"[\s\S]*?type="translate" values="0 0; (-?\d+) (-?\d+);/);
  assert.ok(meteor, 'meteor group missing');
  const [, , , x2, y2, tx, ty] = meteor.map(Number);
  const brightest = svg.match(/r="4\.2"/);
  assert.ok(brightest, 'busiest day should have the largest star');
  const landX = x2 + tx;
  const landY = y2 + ty;
  const starPos = svg.match(new RegExp(`<circle cx="(\\d+\\.\\d)" cy="(\\d+\\.\\d)" r="4\\.2"`));
  assert.ok(Math.abs(landX - Number(starPos[1])) <= 1, `meteor lands at x=${landX}, star at ${starPos[1]}`);
  assert.ok(Math.abs(landY - Number(starPos[2])) <= 1, `meteor lands at y=${landY}, star at ${starPos[2]}`);
});

test('mountain tooltip names the top languages', () => {
  const svg = render(fixture);
  assert.ok(svg.includes('<title>peaks, left to right: TypeScript 45%'));
});

test('city theme draws buildings instead of mountains', () => {
  const svg = render(fixture, { theme: 'city' });
  assert.ok(svg.includes('<title>buildings, left to right: TypeScript 45%'));
  assert.ok(!svg.includes('peaks, left to right'), 'mountains should be absent');
  assert.ok(svg.includes('#f5c26b'), 'lit windows expected when last day is active');
});

test('city windows stay mostly dark without recent activity', () => {
  const days = fixture.days.map((d, i) =>
    i === fixture.days.length - 1 ? { ...d, count: 0 } : d
  );
  const litActive = (render(fixture, { theme: 'city' }).match(/#f5c26b/g) || []).length;
  const litQuiet = (render({ ...fixture, days }, { theme: 'city' }).match(/#f5c26b/g) || []).length;
  assert.ok(litQuiet < litActive, `expected fewer lit windows (${litQuiet}) than active (${litActive})`);
});

test('ground layers are clipped to the rounded frame', () => {
  for (const theme of ['night', 'city']) {
    const svg = render(fixture, { theme });
    assert.ok(svg.includes('<g clip-path="url(#frame)">'), `${theme}: frame clip missing`);
  }
});

test('handles a month with zero contributions', () => {
  const days = fixture.days.map((d) => ({ ...d, count: 0 }));
  const svg = render({ ...fixture, days });
  assert.ok(svg.includes('0 commits'));
  assert.ok(!svg.includes('<polyline'), 'no constellation without a streak');
});

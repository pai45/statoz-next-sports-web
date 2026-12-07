// Readability floor: no text in Sports Web may be set below 10px.
// Scans src for font sizes (CSS, Tailwind arbitrary/named sizes, inline styles,
// SVG attributes, design-system tokens) and fails on anything smaller.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIN_PX = 10;
const src = fileURLToPath(new URL('../../src/', import.meta.url));

const tokenPx = (token) => {
  const m = /^p(\d+)(?:_(\d+))?$/.exec(token);
  return m ? parseFloat(m[1] + (m[2] ? '.' + m[2] : '')) : null;
};

/** Resolves one size expression to px, or null when it cannot be known statically. */
function resolvePx(raw) {
  const v = raw.trim().replace(/^["'`]|["'`]$/g, '');
  let m;
  if ((m = /^var\(--ds-size-(p[\d_]+)\)$/.exec(v))) return tokenPx(m[1]);
  if ((m = /^typography\.size(?:Rem|Px)\.(p[\d_]+)$/.exec(v))) return tokenPx(m[1]);
  if ((m = /^(-?\d*\.?\d+)(px|rem)?(?:\s*!important)?$/.exec(v))) return m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
  if ((m = /^(?:clamp|max)\(\s*([^,]+),/.exec(v))) return resolvePx(m[1]);
  return null;
}

const patterns = [
  /font-size\s*:\s*([^;}"]+)/g,
  /\btext-\[(?:length:)?([^\]]+)\]/g,
  /fontSize\s*:\s*(typography\.size(?:Rem|Px)\.[\w]+|["'`][^"'`]+["'`]|-?\d*\.?\d+)/g,
  /\bfont-?[sS]ize\s*=\s*\{?\s*(["']?[\d.]+(?:px|rem)?["']?)/g,
];
// CSS font shorthand: the size precedes an optional /line-height and the family.
const shorthand = /\bfont\s*:\s*[^;}]*?(?:^|[\s:])(var\(--ds-size-p[\d_]+\)|\d*\.?\d+(?:px|rem))(?=\s*\/|\s+[\w"'-])/g;
// The 8px/9px design-system text steps (pinned to 10px in globals.css, but don't reach for them).
const tinyNamed = /(?<![-\w])text-(?:nano|micro)\b|--ds-text-(?:nano|micro)\b|typography\.size\.(?:nano|micro)\b/g;

function* sourceFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(full);
    else if (/\.(css|tsx?|jsx?|mjs)$/.test(entry.name)) yield full;
  }
}

test('no text is set below 10px in src', () => {
  const offenders = [];
  for (const file of sourceFiles(src)) {
    const rel = path.relative(src, file).split(path.sep).join('/');
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      const where = `src/${rel}:${i + 1}`;
      for (const re of [...patterns, shorthand]) {
        for (const m of line.matchAll(re)) {
          const px = resolvePx(m[1]);
          if (px !== null && px > 0 && px < MIN_PX) offenders.push(`${where} ${px}px  ${m[0].trim()}`);
        }
      }
      // globals.css defines the pin itself.
      if (rel !== 'app/globals.css') for (const m of line.matchAll(tinyNamed)) offenders.push(`${where} ${m[0]}`);
    });
  }
  assert.deepEqual(offenders, [], `Text under ${MIN_PX}px:\n${offenders.join('\n')}`);
});

'use strict';
const MAX_MS = 100 * 60 * 60 * 1000 - 1;
const TIMESTAMP = /^(\d{2}):([0-5]\d):([0-5]\d),(\d{3})$/;

function parseTime(value) {
  const m = TIMESTAMP.exec(value);
  if (!m) throw new Error('Invalid timestamp: ' + value);
  return (+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000 + +m[4];
}

function formatTime(ms) {
  if (!Number.isSafeInteger(ms) || ms < 0 || ms > MAX_MS) {
    throw new Error('Timestamp outside supported range');
  }
  const pad = (x, n) => String(x).padStart(n, '0');
  return pad(Math.floor(ms / 3600000), 2) + ':' +
    pad(Math.floor(ms / 60000) % 60, 2) + ':' +
    pad(Math.floor(ms / 1000) % 60, 2) + ',' + pad(ms % 1000, 3);
}

// Intentional bug: only shifts the start; the end remains at its old timestamp.
function shiftCue(start, end, deltaMs) {
  return [formatTime(start + deltaMs), formatTime(end)];
}

function shiftSrt(source, deltaMs) {
  if (!Number.isSafeInteger(deltaMs)) throw new Error('Offset must be integer milliseconds');
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (!normalized.trim()) throw new Error('No subtitle cues found');
  const blocks = normalized.replace(/\n+$/, '').split(/\n{2,}/);
  const shifted = blocks.map(block => {
    const [index, timeLine, ...textLines] = block.split('\n');
    const times = /^(\S+) --> (\S+)$/.exec(timeLine || '');
    if (!/^\d+$/.test(index) || !times || !textLines.length || !textLines.some(x => x.trim())) {
      throw new Error('Malformed SRT block');
    }
    const start = parseTime(times[1]), end = parseTime(times[2]);
    if (end <= start) throw new Error('Cue end must be later than start');
    const [a, b] = shiftCue(start, end, deltaMs);
    return [index, a + ' --> ' + b, ...textLines].join('\n');
  });
  return shifted.join('\n\n') + '\n';
}

module.exports = {shiftSrt, parseTime, formatTime};

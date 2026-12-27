import { isRecord, load, save, STORAGE_KEYS } from './storage';
import { everyMinute, setTooltip } from './utils';

const MAX_STARS = 12;
const MIN_DISTANCE = 18;

interface Sessions {
  day: string;
  count: number;
}

type Point = [number, number];

function isSessions(data: unknown): data is Sessions {
  return (
    isRecord(data) &&
    typeof data.day === 'string' &&
    typeof data.count === 'number'
  );
}

function loadToday(): Sessions {
  const day = new Date().toDateString();
  const sessions = load(STORAGE_KEYS.SESSIONS, isSessions, { day, count: 0 });
  return sessions.day === day ? sessions : { day, count: 0 };
}

function createRandom(text: string): () => number {
  let seed = [...text].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), 7);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function getStars(day: string, count: number): Point[] {
  const random = createRandom(day);
  const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const stars: Point[] = [[30 + random() * 40, 30 + random() * 40]];

  while (stars.length < count) {
    const last = stars[stars.length - 1];
    const candidates = Array.from(
      { length: 60 },
      (): Point => [random() * 100, random() * 100],
    );
    const free = candidates.filter((point) =>
      stars.every((star) => distance(star, point) >= MIN_DISTANCE),
    );
    if (free.length === 0) break;
    free.sort((a, b) => distance(a, last) - distance(b, last));
    stars.push(free[0]);
  }
  return stars;
}

let renderedKey = '';

function render(isNewStar = false) {
  const container = document.getElementById('constellation');
  if (!container) return;

  const { day, count } = loadToday();
  const key = `${day} ${count}`;
  if (key === renderedKey) return;
  renderedKey = key;

  container.hidden = count === 0;
  if (count === 0) return;

  const label = `${count} focus session${count > 1 ? 's' : ''} today`;
  setTooltip(container, label);

  const stars = getStars(day, Math.min(count, MAX_STARS));
  const isNew = (i: number) =>
    isNewStar && count <= MAX_STARS && i === stars.length - 1;
  const lines = stars
    .slice(1)
    .map(
      ([x, y], i) =>
        `<line x1="${stars[i][0]}" y1="${stars[i][1]}" x2="${x}" y2="${y}" ${isNew(i + 1) ? 'class="new"' : ''} />`,
    );
  const dots = stars.map(
    ([x, y], i) =>
      `<span style="left:${x}%;top:${y}%" ${isNew(i) ? 'class="new"' : ''}></span>`,
  );
  container.innerHTML = `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>
    ${dots.join('')}`;
}

export function addSession() {
  const { day, count } = loadToday();
  save(STORAGE_KEYS.SESSIONS, { day, count: count + 1 });
  render(true);
}

export function initConstellation() {
  everyMinute(render);
}

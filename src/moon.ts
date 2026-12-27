import { everyMinute, setTooltip } from './utils';

const RADIUS = 50;
const DAY = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const DEGREES_PER_DAY = 12.190749;

const PHASES = [
  'New moon',
  'Waxing crescent',
  'First quarter',
  'Waxing gibbous',
  'Full moon',
  'Waning gibbous',
  'Last quarter',
  'Waning crescent',
];

// Moon-sun angle in degrees, from Meeus, "Astronomical Algorithms", ch. 48.
export function getElongation(time: number): number {
  const days = (time - J2000) / DAY;
  const rad = Math.PI / 180;
  const d = (297.8502 + DEGREES_PER_DAY * days) * rad;
  const sun = (357.5291 + 0.98560028 * days) * rad;
  const moon = (134.9634 + 13.06499295 * days) * rad;

  const elongation =
    d / rad +
    6.289 * Math.sin(moon) -
    2.1 * Math.sin(sun) +
    1.274 * Math.sin(2 * d - moon) +
    0.658 * Math.sin(2 * d) +
    0.214 * Math.sin(2 * moon) +
    0.11 * Math.sin(d);
  return ((elongation % 360) + 360) % 360;
}

export function getNextFullMoon(from: number): number {
  const remaining = (540 - getElongation(from)) % 360;
  let time = from + (remaining / DEGREES_PER_DAY) * DAY;
  for (let i = 0; i < 5; i++) {
    time += ((180 - getElongation(time)) / DEGREES_PER_DAY) * DAY;
  }
  return time;
}

export function moonPath(lit: number, r: number): string {
  const terminator = r * Math.abs(1 - 2 * lit);
  const sweep = lit < 0.5 ? 0 : 1;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${terminator} ${r} 0 0 ${sweep} 0 ${-r}`;
}

function getPhaseName(elongation: number): string {
  const quarter = Math.round(elongation / 90);
  if (Math.abs(elongation - quarter * 90) < 6) return PHASES[(quarter * 2) % 8];
  return PHASES[Math.floor(elongation / 90) * 2 + 1];
}

function describeNextFullMoon(): string {
  const today = new Date().setHours(0, 0, 0, 0);
  const fullMoonDay = new Date(getNextFullMoon(today)).setHours(0, 0, 0, 0);
  const days = Math.round((fullMoonDay - today) / DAY);
  if (days === 0) return 'full moon today';
  if (days === 1) return 'full moon tomorrow';
  return `full moon in ${days} days`;
}

function update() {
  const container = document.getElementById('moon');
  if (!container) return;

  const elongation = getElongation(Date.now());
  const lit = (1 - Math.cos((elongation * Math.PI) / 180)) / 2;
  const phase = getPhaseName(elongation);
  const label =
    phase === 'Full moon' ? phase : `${phase}, ${describeNextFullMoon()}`;

  setTooltip(container, label);
  container.innerHTML = `
    <svg viewBox="${-RADIUS} ${-RADIUS} ${RADIUS * 2} ${RADIUS * 2}" aria-hidden="true">
      <circle class="moon-shadow" r="${RADIUS}" />
      <path class="moon-light" d="${moonPath(lit, RADIUS)}" ${elongation > 180 ? 'transform="scale(-1 1)"' : ''} />
      <g class="moon-craters">
        <circle cx="-16" cy="-18" r="12" />
        <circle cx="14" cy="-24" r="6" />
        <circle cx="20" cy="8" r="10" />
        <circle cx="-22" cy="16" r="7" />
        <circle cx="0" cy="28" r="8" />
        <circle cx="-2" cy="2" r="4" />
      </g>
    </svg>`;
}

export function initMoon() {
  everyMinute(update);
}

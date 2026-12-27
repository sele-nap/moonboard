import { isRecord, load, save, STORAGE_KEYS } from './storage';

type Mode = 'work' | 'break';

interface PomoSettings {
  minutes: number;
}

const MAX_MINUTES = 120;
const BREAK_MINUTES = 5;

function isPomoSettings(data: unknown): data is PomoSettings {
  return (
    isRecord(data) &&
    typeof data.minutes === 'number' &&
    data.minutes > 0 &&
    data.minutes <= MAX_MINUTES
  );
}

function loadWorkMinutes(): number {
  return load(STORAGE_KEYS.POMODORO, isPomoSettings, { minutes: 25 }).minutes;
}

let pomoMode: Mode = 'work';
let pomoMinutes = loadWorkMinutes();
let pomoSeconds = pomoMinutes * 60;
let pomoRunning = false;
let pomoEndsAt = 0;
let pomoTicker: Worker | null = null;

function formatPomo(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function playNotificationSound() {
  const audioCtx = new AudioContext();
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.frequency.value = 800;
  oscillator.type = 'sine';
  gainNode.gain.value = 0.3;

  oscillator.start();
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
  oscillator.stop(audioCtx.currentTime + 0.5);
  oscillator.onended = () => audioCtx.close();
}

function flashNotification() {
  const container = document.getElementById('pomodoro');
  if (!container) return;
  container.classList.add('pomo-flash');
  setTimeout(() => container.classList.remove('pomo-flash'), 2000);
}

const NOTIFICATION_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 100 100"><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="80">🍅</text></svg>',
)}`;

function notifySessionReady(mode: Mode) {
  playNotificationSound();
  flashNotification();

  if ('Notification' in window && Notification.permission === 'granted') {
    const message =
      mode === 'break' ? 'Time for a break!' : 'Break over, back to work!';
    new Notification('Pomodoro', { body: message, icon: NOTIFICATION_ICON });
  }
}

function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

const MOON_RADIUS = 11;

const ICONS = {
  play: '<path d="M4 2.5v11l9-5.500z" fill="currentColor" />',
  pause: '<path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" />',
  reset:
    '<path d="M3 8a5 5 0 1 0 1.700-3.750M4.700 1.750v2.500h2.500" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" />',
};

function icon(name: keyof typeof ICONS): string {
  return `<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">${ICONS[name]}</svg>`;
}

// Outline of the lit part of the moon, from 0 (new) to 1 (full), lit from the right.
function moonPath(lit: number): string {
  const r = MOON_RADIUS;
  const terminator = r * Math.abs(1 - 2 * lit);
  const sweep = lit < 0.5 ? 0 : 1;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${terminator} ${r} 0 0 ${sweep} 0 ${-r}`;
}

function setMinutes(minutes: number) {
  pomoMinutes = Math.min(MAX_MINUTES, Math.max(1, minutes));
  pomoSeconds = pomoMinutes * 60;
  if (pomoMode === 'work')
    save(STORAGE_KEYS.POMODORO, { minutes: pomoMinutes });
  renderPomodoro();
}

function buildPomodoro(container: HTMLElement) {
  const size = MOON_RADIUS * 2;
  container.innerHTML = `
    <svg class="pomo-moon" width="${size}" height="${size}" viewBox="${-MOON_RADIUS} ${-MOON_RADIUS} ${size} ${size}" aria-hidden="true">
      <circle r="${MOON_RADIUS}" />
      <path />
    </svg>
    <div class="pomo-body">
      <div class="pomo-duration">
        <button class="pomo-less" aria-label="Decrease duration">−</button>
        <input class="pomo-input" type="number" min="1" max="${MAX_MINUTES}" aria-label="Pomodoro duration in minutes" />
        <button class="pomo-more" aria-label="Increase duration">+</button>
      </div>
      <span class="pomo-time" role="timer"></span>
      <span class="pomo-label"></span>
    </div>
    <button class="pomo-toggle"></button>
    <button class="pomo-reset" aria-label="Reset pomodoro" title="Reset">${icon('reset')}</button>
  `;

  const on = (selector: string, event: string, handler: () => void) =>
    container.querySelector(selector)?.addEventListener(event, handler);

  on('.pomo-less', 'click', () =>
    setMinutes(Math.ceil(pomoMinutes / 5) * 5 - 5),
  );
  on('.pomo-more', 'click', () =>
    setMinutes(Math.floor(pomoMinutes / 5) * 5 + 5),
  );
  on('.pomo-input', 'change', () => {
    const input = container.querySelector<HTMLInputElement>('.pomo-input');
    setMinutes(parseInt(input?.value ?? '') || pomoMinutes);
  });
  on('.pomo-toggle', 'click', togglePomo);
  on('.pomo-reset', 'click', () => {
    resetPomo();
    // The reset button is now hidden, so move keyboard focus elsewhere.
    container.querySelector<HTMLElement>('.pomo-toggle')?.focus();
  });
}

function renderPomodoro() {
  const container = document.getElementById('pomodoro');
  if (!container) return;
  if (!container.firstElementChild) buildPomodoro(container);

  const find = <T extends Element>(selector: string) =>
    container.querySelector<T>(selector)!;

  const total = pomoMinutes * 60;
  const idle = !pomoRunning && pomoSeconds === total;
  const isWork = pomoMode === 'work';

  // The moon waxes while focusing and wanes during the break. It is mirrored
  // while focusing so that both light and shadow move from left to right.
  const progress = 1 - pomoSeconds / total;
  const lit = isWork ? progress : 1 - progress;
  const moon = find<SVGElement>('.pomo-moon');
  moon.style.setProperty('--lit', lit.toFixed(3));
  moon.classList.toggle('pomo-mirrored', isWork);
  find('.pomo-moon path').setAttribute('d', moonPath(lit));

  find<HTMLElement>('.pomo-duration').hidden = !idle;
  find<HTMLInputElement>('.pomo-input').value = String(pomoMinutes);

  const time = find<HTMLElement>('.pomo-time');
  time.hidden = idle;
  time.textContent = formatPomo(pomoSeconds);

  const mode = isWork ? 'focus' : 'break';
  find('.pomo-label').textContent = idle
    ? `min ${mode}`
    : pomoRunning
      ? mode
      : 'paused';

  const action = pomoRunning ? 'Pause' : idle ? 'Start' : 'Resume';
  const toggle = find<HTMLElement>('.pomo-toggle');
  if (toggle.title !== action) {
    toggle.title = action;
    toggle.setAttribute('aria-label', `${action} pomodoro`);
    toggle.innerHTML = icon(pomoRunning ? 'pause' : 'play');
  }

  find<HTMLElement>('.pomo-reset').hidden = idle && isWork;
}

function remainingSeconds(): number {
  return Math.max(0, Math.ceil((pomoEndsAt - Date.now()) / 1000));
}

function stopTicker() {
  pomoTicker?.terminate();
  pomoTicker = null;
}

function prepareSession(mode: Mode) {
  stopTicker();
  pomoRunning = false;
  pomoMode = mode;
  pomoMinutes = mode === 'work' ? loadWorkMinutes() : BREAK_MINUTES;
  pomoSeconds = pomoMinutes * 60;
}

function handleTick() {
  if (!pomoRunning) return;
  pomoSeconds = remainingSeconds();
  if (pomoSeconds === 0) {
    prepareSession(pomoMode === 'work' ? 'break' : 'work');
    notifySessionReady(pomoMode);
  }
  renderPomodoro();
}

function startPomo() {
  requestNotificationPermission();
  pomoRunning = true;
  pomoEndsAt = Date.now() + pomoSeconds * 1000;
  pomoTicker = new Worker(new URL('./tick.worker.ts', import.meta.url), {
    type: 'module',
  });
  pomoTicker.onmessage = handleTick;
}

function pausePomo() {
  stopTicker();
  pomoSeconds = remainingSeconds();
  pomoRunning = false;
}

function togglePomo() {
  if (pomoRunning) pausePomo();
  else startPomo();
  renderPomodoro();
}

function resetPomo() {
  prepareSession('work');
  renderPomodoro();
}

export function initPomodoro() {
  renderPomodoro();
}

import { STORAGE_KEYS } from './constants';

interface PomoSettings {
  minutes: number;
}

function loadPomoSettings(): PomoSettings {
  const saved = localStorage.getItem(STORAGE_KEYS.POMODORO);
  if (saved) {
    try {
      const parsed: unknown = JSON.parse(saved);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        typeof (parsed as Record<string, unknown>).minutes === 'number'
      ) {
        const minutes = (parsed as PomoSettings).minutes;
        if (minutes > 0 && minutes <= 120) {
          return { minutes };
        }
      }
    } catch {
      /* fall through */
    }
  }
  return { minutes: 25 };
}

function savePomoSettings(settings: PomoSettings) {
  localStorage.setItem(STORAGE_KEYS.POMODORO, JSON.stringify(settings));
}

let pomoMinutes = loadPomoSettings().minutes;
let pomoSeconds = pomoMinutes * 60;
let pomoRunning = false;
let pomoInterval: ReturnType<typeof setInterval> | null = null;
let pomoMode: 'work' | 'break' = 'work';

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
}

function flashNotification() {
  const container = document.getElementById('pomodoro');
  if (!container) return;
  container.classList.add('pomo-flash');
  setTimeout(() => container.classList.remove('pomo-flash'), 2000);
}

function notifyPomodoroEnd(nextMode: 'work' | 'break') {
  playNotificationSound();
  flashNotification();

  if ('Notification' in window && Notification.permission === 'granted') {
    const message =
      nextMode === 'break' ? 'Time for a break!' : 'Break over, back to work!';
    new Notification('Pomodoro', { body: message, icon: '🍅' });
  }
}

function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

let timeDisplay: HTMLElement | null = null;

function renderPomodoro() {
  const container = document.getElementById('pomodoro');
  if (!container) return;

  const label = pomoMode === 'work' ? '🍅' : '☕';

  if (!pomoRunning && pomoSeconds === pomoMinutes * 60) {
    container.innerHTML = `
      <span>${label}</span>
      <input id="pomo-input" type="number" min="1" max="120" value="${pomoMinutes}" aria-label="Pomodoro duration in minutes" />
      <span class="pomo-label">min</span>
      <button id="pomo-toggle">Start</button>
    `;
    const input = document.getElementById('pomo-input');
    if (input) {
      input.addEventListener('change', (e) => {
        const val = parseInt((e.target as HTMLInputElement).value);
        if (val > 0 && val <= 120) {
          pomoMinutes = val;
          pomoSeconds = pomoMinutes * 60;
          savePomoSettings({ minutes: pomoMinutes });
        }
      });
    }
    timeDisplay = null;
  } else {
    if (!timeDisplay) {
      container.innerHTML = `
        <span>${label}</span>
        <span class="pomo-time" id="pomo-time-display">${formatPomo(pomoSeconds)}</span>
        <button id="pomo-toggle">${pomoRunning ? 'Pause' : 'Resume'}</button>
        <button id="pomo-reset" aria-label="Reset pomodoro timer">Reset</button>
      `;
      timeDisplay = document.getElementById('pomo-time-display');
      const resetBtn = document.getElementById('pomo-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', resetPomo);
      }
    } else {
      timeDisplay.textContent = formatPomo(pomoSeconds);
      const toggleBtn = document.getElementById('pomo-toggle');
      if (toggleBtn) {
        toggleBtn.textContent = pomoRunning ? 'Pause' : 'Resume';
      }
    }
  }

  const toggleBtn = document.getElementById('pomo-toggle');
  if (toggleBtn && !toggleBtn.dataset.bound) {
    toggleBtn.addEventListener('click', togglePomo);
    toggleBtn.dataset.bound = 'true';
  }
}

function togglePomo() {
  if (pomoRunning) {
    if (pomoInterval) clearInterval(pomoInterval);
    pomoRunning = false;
    renderPomodoro();
  } else {
    requestNotificationPermission();
    pomoRunning = true;
    renderPomodoro();
    pomoInterval = setInterval(() => {
      pomoSeconds--;
      if (pomoSeconds <= 0) {
        if (pomoInterval) clearInterval(pomoInterval);
        pomoRunning = false;
        const nextMode = pomoMode === 'work' ? 'break' : 'work';
        notifyPomodoroEnd(nextMode);
        pomoMode = nextMode;
        pomoMinutes = pomoMode === 'work' ? loadPomoSettings().minutes : 5;
        pomoSeconds = pomoMinutes * 60;
        timeDisplay = null;
      }
      renderPomodoro();
    }, 1000);
  }
}

function resetPomo() {
  if (pomoInterval) clearInterval(pomoInterval);
  pomoRunning = false;
  pomoMode = 'work';
  pomoMinutes = loadPomoSettings().minutes;
  pomoSeconds = pomoMinutes * 60;
  timeDisplay = null;
  renderPomodoro();
}

export function initPomodoro() {
  renderPomodoro();
}

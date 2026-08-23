let pomoMinutes = 25;
let pomoSeconds = pomoMinutes * 60;
let pomoRunning = false;
let pomoInterval: ReturnType<typeof setInterval> | null = null;
let pomoMode: 'work' | 'break' = 'work';

function formatPomo(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function renderPomodoro() {
  const container = document.getElementById('pomodoro')!;
  const label = pomoMode === 'work' ? '🍅' : '☕';

  if (!pomoRunning && pomoSeconds === pomoMinutes * 60) {
    container.innerHTML = `
      <span>${label}</span>
      <input id="pomo-input" type="number" min="1" max="120" value="${pomoMinutes}" />
      <span class="pomo-label">min</span>
      <button id="pomo-toggle">Start</button>
    `;
    document.getElementById('pomo-input')!.addEventListener('change', (e) => {
      const val = parseInt((e.target as HTMLInputElement).value);
      if (val > 0 && val <= 120) {
        pomoMinutes = val;
        pomoSeconds = pomoMinutes * 60;
      }
    });
  } else {
    container.innerHTML = `
      <span>${label}</span>
      <span class="pomo-time">${formatPomo(pomoSeconds)}</span>
      <button id="pomo-toggle">${pomoRunning ? 'Pause' : 'Resume'}</button>
      <button id="pomo-reset">Reset</button>
    `;
    document.getElementById('pomo-reset')!.addEventListener('click', resetPomo);
  }
  document.getElementById('pomo-toggle')!.addEventListener('click', togglePomo);
}

function togglePomo() {
  if (pomoRunning) {
    if (pomoInterval) clearInterval(pomoInterval);
    pomoRunning = false;
  } else {
    pomoRunning = true;
    pomoInterval = setInterval(() => {
      pomoSeconds--;
      if (pomoSeconds <= 0) {
        if (pomoInterval) clearInterval(pomoInterval);
        pomoRunning = false;
        pomoMode = pomoMode === 'work' ? 'break' : 'work';
        pomoMinutes = pomoMode === 'work' ? 25 : 5;
        pomoSeconds = pomoMinutes * 60;
      }
      renderPomodoro();
    }, 1000);
  }
  renderPomodoro();
}

function resetPomo() {
  if (pomoInterval) clearInterval(pomoInterval);
  pomoRunning = false;
  pomoMode = 'work';
  pomoSeconds = pomoMinutes * 60;
  renderPomodoro();
}

export function initPomodoro() {
  renderPomodoro();
}

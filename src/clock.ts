function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return 'Good night 🌙';
  if (hour < 12) return 'Good morning ☀️';
  if (hour < 18) return 'Good afternoon 🌤️';
  return 'Good evening 🌙';
}

function updateGreeting() {
  const greetingEl = document.getElementById('greeting');
  if (greetingEl) {
    greetingEl.textContent = getGreeting();
  }
}

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const clockEl = document.getElementById('clock');
  if (clockEl) {
    clockEl.textContent = `${h}:${m}`;
  }
}

function updateDate() {
  const now = new Date();
  const formatted = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  const dateEl = document.getElementById('date');
  if (dateEl) {
    dateEl.textContent = formatted;
  }
}

function scheduleNextMinuteUpdate() {
  const now = new Date();
  const msUntilNextMinute =
    (60 - now.getSeconds()) * 1000 - now.getMilliseconds();

  setTimeout(() => {
    updateClock();
    updateGreeting();
    setInterval(() => {
      updateClock();
      updateGreeting();
    }, 60_000);
  }, msUntilNextMinute);
}

export function initClock() {
  updateGreeting();
  updateClock();
  updateDate();
  scheduleNextMinuteUpdate();
}

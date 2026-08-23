function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return 'Good night 🌙';
  if (hour < 12) return 'Good morning ☀️';
  if (hour < 18) return 'Good afternoon 🌤️';
  return 'Good evening 🌙';
}

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  document.getElementById('clock')!.textContent = `${h}:${m}`;
}

function updateDate() {
  const now = new Date();
  const formatted = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  document.getElementById('date')!.textContent = formatted;
}

export function initClock() {
  document.getElementById('greeting')!.textContent = getGreeting();
  updateClock();
  updateDate();
  setInterval(updateClock, 10_000);
}

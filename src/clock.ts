function getGreeting(hour: number): string {
  if (hour < 6) return 'Good night 🌙';
  if (hour < 12) return 'Good morning ☀️';
  if (hour < 18) return 'Good afternoon 🌤️';
  return 'Good evening 🌙';
}

function setText(id: string, text: string) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function update() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');

  setText('greeting', getGreeting(now.getHours()));
  setText('clock', `${hours}:${minutes}`);
  setText(
    'date',
    now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }),
  );
}

export function initClock() {
  update();

  const now = new Date();
  const msUntilNextMinute =
    (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
  setTimeout(() => {
    update();
    setInterval(update, 60_000);
  }, msUntilNextMinute);
}

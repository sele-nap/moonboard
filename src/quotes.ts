const quotes = [
  'My code works, I have no idea why.',
  'It works on my machine. Ship it.',
  "There are only 10 types of people: those who understand binary and those who don't.",
  'A cat has absolute emotional honesty. Unlike humans, a cat never lies about its feelings.',
  'Cats are connoisseurs of comfort.',
  'In ancient times cats were worshipped as gods; they have not forgotten this.',
  'I had to stop my cat from debugging my code. They kept finding bugs and eating them.',
  "A programmer's cat walks across the keyboard: git push --force. Done.",
  "Schrödinger's code: it works and doesn't work until you run it.",
  '404: motivation not found.',
  "Coffee and code: the two C's of productivity.",
  "I don't always test my code, but when I do, I do it in production.",
  'The Internet is just a series of cats.',
  'My cat could write better CSS than this.',
  "There is no cloud, it's just someone else's cat sitting on a server.",
  'The best things in life are cats and Wi-Fi.',
  'sudo make me a sandwich.',
  'Cats do what they want. Developers do what the cat wants.',
  'Sleep is just a preview of death that cats have mastered.',
  'I speak fluent sarcasm and semicolons.',
];

async function fetchCatFact(): Promise<string | undefined> {
  try {
    const res = await fetch('https://meowfacts.herokuapp.com/', {
      signal: AbortSignal.timeout(5000),
    });
    const { data } = await res.json();
    return data?.[0];
  } catch {
    return undefined;
  }
}

export async function initQuotes() {
  const container = document.getElementById('quote');
  if (!container) return;

  const dayIndex = Math.floor(Date.now() / 86_400_000) % quotes.length;
  container.textContent = (await fetchCatFact()) || quotes[dayIndex];
}

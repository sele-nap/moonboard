import { getBookmarkLinks } from './bookmarks';
import { esc, normalizeUrl } from './utils';

const SHORTCUTS: Record<string, { site: string; url: string }> = {
  gh: { site: 'GitHub', url: 'https://github.com/search?q=' },
  mdn: { site: 'MDN', url: 'https://developer.mozilla.org/en-US/search?q=' },
  npm: { site: 'npm', url: 'https://www.npmjs.com/search?q=' },
  r: { site: 'Reddit', url: 'https://www.reddit.com/search/?q=' },
  w: {
    site: 'Wikipedia',
    url: 'https://en.wikipedia.org/w/index.php?search=',
  },
  yt: {
    site: 'YouTube',
    url: 'https://www.youtube.com/results?search_query=',
  },
};
const MAX_BOOKMARKS = 5;

interface Suggestion {
  label: string;
  hint: string;
  url?: string;
  completion?: string;
}

function matchShortcut(text: string): Suggestion | undefined {
  const [, key, query] = /^\s*(\S+)(?:\s+(.*))?$/.exec(text) ?? [];
  if (!key || !Object.hasOwn(SHORTCUTS, key.toLowerCase())) return undefined;

  const { site, url } = SHORTCUTS[key.toLowerCase()];
  const terms = query?.trim();
  return terms
    ? {
        label: terms,
        hint: `Search ${site}`,
        url: url + encodeURIComponent(terms),
      }
    : { label: `${key} …`, hint: `Search ${site}`, completion: `${key} ` };
}

function matchBookmarks(text: string): Suggestion[] {
  const query = text.trim().toLowerCase();
  if (!query) return [];

  const rank = (name: string, host: string) => {
    if (name.startsWith(query)) return 0;
    if (name.includes(` ${query}`)) return 1;
    return name.includes(query) || host.includes(query) ? 2 : -1;
  };

  return getBookmarkLinks()
    .filter(({ url }) => url.trim())
    .map(({ name, url }) => {
      const href = normalizeUrl(url);
      const host = href.replace(/^[a-z]+:\/\/(www\.)?/i, '').split('/')[0];
      return {
        label: name || host,
        hint: host,
        url: href,
        rank: rank(name.toLowerCase(), host.toLowerCase()),
      };
    })
    .filter((match) => match.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, MAX_BOOKMARKS);
}

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches('input, select, textarea'))
  );
}

export function initSearch() {
  const form = document.querySelector<HTMLFormElement>('#search');
  const input = form?.querySelector('input');
  const list = document.getElementById('suggestions');
  if (!form || !input || !list) return;

  let suggestions: Suggestion[] = [];
  let active = -1;

  const setActive = (index: number) => {
    active = index;
    [...list.children].forEach((option, i) =>
      option.setAttribute('aria-selected', String(i === active)),
    );
    if (active < 0) input.removeAttribute('aria-activedescendant');
    else input.setAttribute('aria-activedescendant', `suggestion-${active}`);
  };

  const show = (items: Suggestion[]) => {
    suggestions = items;
    list.innerHTML = items
      .map(
        ({ label, hint, url }, i) => `
        <a id="suggestion-${i}" role="option" tabindex="-1" ${url ? `href="${esc(url)}"` : ''}>
          <span>${esc(label)}</span>
          <small>${esc(hint)}</small>
        </a>`,
      )
      .join('');
    list.hidden = items.length === 0;
    input.setAttribute('aria-expanded', String(!list.hidden));
    setActive(-1);
  };

  const update = () => {
    const shortcut = matchShortcut(input.value);
    show([...(shortcut ? [shortcut] : []), ...matchBookmarks(input.value)]);
    // Enter runs a complete shortcut; anything else stays a normal search.
    if (shortcut?.url) setActive(0);
  };

  const complete = (text: string) => {
    input.value = text;
    update();
  };

  input.addEventListener('input', update);
  input.addEventListener('focus', update);
  input.addEventListener('blur', () => show([]));

  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      if (list.hidden) input.blur();
      else show([]);
    } else if (
      (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
      suggestions.length > 0
    ) {
      e.preventDefault();
      // One extra slot stands for "nothing selected".
      const slots = suggestions.length + 1;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive(((active + 1 + step + slots) % slots) - 1);
    }
  });

  form.addEventListener('submit', (e) => {
    const suggestion = suggestions[active];
    if (!suggestion) return;
    e.preventDefault();
    if (suggestion.url) location.assign(suggestion.url);
    else if (suggestion.completion) complete(suggestion.completion);
  });

  // Keep the focus in the input, otherwise blur closes the list before the click.
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => {
    const option = (e.target as Element).closest('a');
    const completion =
      option && suggestions[[...list.children].indexOf(option)]?.completion;
    if (completion) complete(completion);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditable(e.target)) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
}

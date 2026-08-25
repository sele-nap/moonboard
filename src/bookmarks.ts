import { STORAGE_KEYS } from './constants';
import { esc } from './utils';

interface BookmarkLink {
  name: string;
  url: string;
}
interface BookmarkGroup {
  title: string;
  links: BookmarkLink[];
}

const DEFAULT_BOOKMARKS: BookmarkGroup[] = [
  {
    title: 'daily',
    links: [
      { name: 'YouTube', url: 'https://youtube.com' },
      { name: 'Reddit', url: 'https://reddit.com' },
      { name: 'Twitter', url: 'https://x.com' },
    ],
  },
  {
    title: 'dev',
    links: [
      { name: 'GitHub', url: 'https://github.com' },
      { name: 'MDN', url: 'https://developer.mozilla.org' },
      { name: 'npm', url: 'https://npmjs.com' },
    ],
  },
  {
    title: 'tools',
    links: [
      { name: 'Cat Ipsum', url: 'http://www.catipsum.com/' },
      {
        name: 'These Cats Do Not Exist',
        url: 'https://thesecatsdonotexist.com/',
      },
      { name: 'HTTP Cat', url: 'https://http.cat/' },
    ],
  },
];

function isValidBookmarkGroup(data: unknown): data is BookmarkGroup {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.title !== 'string') return false;
  if (!Array.isArray(obj.links)) return false;
  return obj.links.every(
    (link: unknown) =>
      typeof link === 'object' &&
      link !== null &&
      typeof (link as Record<string, unknown>).name === 'string' &&
      typeof (link as Record<string, unknown>).url === 'string',
  );
}

function loadBookmarks(): BookmarkGroup[] {
  const saved = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
  if (saved) {
    try {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.every(isValidBookmarkGroup)) {
        return parsed;
      }
    } catch {
      /* fall through */
    }
  }
  return structuredClone(DEFAULT_BOOKMARKS);
}

function saveBookmarks(groups: BookmarkGroup[]) {
  localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(groups));
}

let bookmarks = loadBookmarks();
let editMode = false;

function renderBookmarks() {
  const container = document.getElementById('bookmarks');
  if (!container) return;

  if (!editMode) {
    container.innerHTML =
      bookmarks
        .map(
          (group) => `
      <div class="bookmark-group">
        <h3>${esc(group.title)}</h3>
        ${group.links.map((link) => `<a href="${esc(link.url)}">${esc(link.name)}</a>`).join('')}
      </div>
    `,
        )
        .join('') +
      `<button class="bm-edit-toggle" title="Edit bookmarks" aria-label="Edit bookmarks">✎</button>`;

    const editBtn = container.querySelector('.bm-edit-toggle');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        editMode = true;
        renderBookmarks();
      });
    }
    return;
  }

  container.innerHTML =
    `<div class="bm-editor">
      <div class="bm-groups">` +
    bookmarks
      .map(
        (group, gi) => `
        <div class="bm-edit-group" data-gi="${gi}">
          <div class="bm-group-header">
            <input class="bm-group-title" value="${esc(group.title)}" placeholder="Category" data-gi="${gi}" />
            <button class="bm-del-group" data-gi="${gi}" title="Delete category" aria-label="Delete category">✕</button>
          </div>
          ${group.links
            .map(
              (link, li) => `
            <div class="bm-edit-link">
              <input class="bm-link-name" value="${esc(link.name)}" placeholder="Name" data-gi="${gi}" data-li="${li}" />
              <input class="bm-link-url" value="${esc(link.url)}" placeholder="https://..." data-gi="${gi}" data-li="${li}" />
              <button class="bm-del-link" data-gi="${gi}" data-li="${li}" title="Remove" aria-label="Remove link">✕</button>
            </div>
          `,
            )
            .join('')}
          <button class="bm-add-link" data-gi="${gi}">+ link</button>
        </div>
    `,
      )
      .join('') +
    `</div>
      <div class="bm-actions">
        <button class="bm-add-group">+ category</button>
        <button class="bm-done">Done</button>
      </div>
    </div>`;

  container.querySelectorAll('.bm-group-title').forEach((el) => {
    el.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      const gi = Number(input.dataset.gi);
      bookmarks[gi].title = input.value;
      saveBookmarks(bookmarks);
    });
  });

  container.querySelectorAll('.bm-link-name').forEach((el) => {
    el.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      const gi = Number(input.dataset.gi);
      const li = Number(input.dataset.li);
      bookmarks[gi].links[li].name = input.value;
      saveBookmarks(bookmarks);
    });
  });

  container.querySelectorAll('.bm-link-url').forEach((el) => {
    el.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      const gi = Number(input.dataset.gi);
      const li = Number(input.dataset.li);
      bookmarks[gi].links[li].url = input.value;
      saveBookmarks(bookmarks);
    });
  });

  container.querySelectorAll('.bm-del-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      const gi = Number(btn.dataset.gi);
      const li = Number(btn.dataset.li);
      bookmarks[gi].links.splice(li, 1);
      saveBookmarks(bookmarks);
      renderBookmarks();
    });
  });

  container.querySelectorAll('.bm-add-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      const gi = Number(btn.dataset.gi);
      bookmarks[gi].links.push({ name: '', url: '' });
      saveBookmarks(bookmarks);
      renderBookmarks();
    });
  });

  container.querySelectorAll('.bm-del-group').forEach((el) => {
    el.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      const gi = Number(btn.dataset.gi);
      bookmarks.splice(gi, 1);
      saveBookmarks(bookmarks);
      renderBookmarks();
    });
  });

  const addGroupBtn = container.querySelector('.bm-add-group');
  if (addGroupBtn) {
    addGroupBtn.addEventListener('click', () => {
      bookmarks.push({ title: '', links: [{ name: '', url: '' }] });
      saveBookmarks(bookmarks);
      renderBookmarks();
    });
  }

  const doneBtn = container.querySelector('.bm-done');
  if (doneBtn) {
    doneBtn.addEventListener('click', () => {
      bookmarks = bookmarks.filter(
        (g) => g.title || g.links.some((l) => l.name || l.url),
      );
      saveBookmarks(bookmarks);
      editMode = false;
      renderBookmarks();
    });
  }
}

export function initBookmarks() {
  renderBookmarks();
}

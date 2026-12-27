import { isRecord, load, save, STORAGE_KEYS } from './storage';
import { esc, normalizeUrl } from './utils';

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

function isBookmarkLink(data: unknown): data is BookmarkLink {
  return (
    isRecord(data) &&
    typeof data.name === 'string' &&
    typeof data.url === 'string'
  );
}

function isBookmarkGroup(data: unknown): data is BookmarkGroup {
  return (
    isRecord(data) &&
    typeof data.title === 'string' &&
    Array.isArray(data.links) &&
    data.links.every(isBookmarkLink)
  );
}

function isBookmarkGroups(data: unknown): data is BookmarkGroup[] {
  return Array.isArray(data) && data.every(isBookmarkGroup);
}

let bookmarks = load(
  STORAGE_KEYS.BOOKMARKS,
  isBookmarkGroups,
  DEFAULT_BOOKMARKS,
);
let editMode = false;

export function getBookmarkLinks(): BookmarkLink[] {
  return bookmarks.flatMap(({ links }) => links);
}

function viewTemplate(): string {
  const groups = bookmarks.map(
    ({ title, links }) => `
      <div class="bookmark-group">
        <h3>${esc(title)}</h3>
        ${links.map(({ name, url }) => `<a href="${esc(normalizeUrl(url))}">${esc(name)}</a>`).join('')}
      </div>`,
  );
  return `${groups.join('')}
    <button class="edit-btn" data-action="edit" title="Edit bookmarks" aria-label="Edit bookmarks">✎</button>`;
}

function editorLinkTemplate(link: BookmarkLink, gi: number, li: number) {
  return `
    <div class="bm-edit-link">
      <input class="field bm-link-name" value="${esc(link.name)}" placeholder="Name" data-field="name" data-gi="${gi}" data-li="${li}" />
      <input class="field bm-link-url" value="${esc(link.url)}" placeholder="https://..." data-field="url" data-gi="${gi}" data-li="${li}" />
      <button class="del-btn" data-action="delete-link" data-gi="${gi}" data-li="${li}" title="Remove" aria-label="Remove link">✕</button>
    </div>`;
}

function editorTemplate(): string {
  const groups = bookmarks.map(
    ({ title, links }, gi) => `
      <div class="bm-edit-group">
        <div class="bm-group-header">
          <input class="bm-group-title" value="${esc(title)}" placeholder="Category" data-field="title" data-gi="${gi}" />
          <button class="del-btn" data-action="delete-group" data-gi="${gi}" title="Delete category" aria-label="Delete category">✕</button>
        </div>
        ${links.map((link, li) => editorLinkTemplate(link, gi, li)).join('')}
        <button class="text-btn bm-add-link" data-action="add-link" data-gi="${gi}">+ link</button>
      </div>`,
  );
  return `
    <div class="bm-editor">
      <div class="bm-groups">${groups.join('')}</div>
      <div class="bm-actions">
        <button class="text-btn" data-action="add-group">+ category</button>
        <button class="text-btn done-btn" data-action="done">Done</button>
      </div>
    </div>`;
}

function render(container: HTMLElement) {
  container.innerHTML = editMode ? editorTemplate() : viewTemplate();
}

function runAction(action: string | undefined, gi: number, li: number) {
  switch (action) {
    case 'edit':
      editMode = true;
      break;
    case 'add-link':
      bookmarks[gi].links.push({ name: '', url: '' });
      break;
    case 'delete-link':
      bookmarks[gi].links.splice(li, 1);
      break;
    case 'add-group':
      bookmarks.push({ title: '', links: [{ name: '', url: '' }] });
      break;
    case 'delete-group':
      bookmarks.splice(gi, 1);
      break;
    case 'done':
      bookmarks = bookmarks.filter(
        ({ title, links }) =>
          title || links.some(({ name, url }) => name || url),
      );
      editMode = false;
      break;
  }
}

function updateField({ dataset, value }: HTMLInputElement) {
  const group = bookmarks[Number(dataset.gi)];
  if (dataset.field === 'title') {
    group.title = value;
  } else {
    group.links[Number(dataset.li)][dataset.field as keyof BookmarkLink] =
      value;
  }
}

export function initBookmarks() {
  const container = document.getElementById('bookmarks');
  if (!container) return;

  container.addEventListener('click', (e) => {
    const button = (e.target as Element).closest('button');
    if (!button) return;
    const { action, gi, li } = button.dataset;
    runAction(action, Number(gi), Number(li));
    if (action !== 'edit') save(STORAGE_KEYS.BOOKMARKS, bookmarks);
    render(container);
  });

  container.addEventListener('input', (e) => {
    updateField(e.target as HTMLInputElement);
    save(STORAGE_KEYS.BOOKMARKS, bookmarks);
  });

  render(container);
}

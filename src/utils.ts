export function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Only `scheme://`, mailto: and tel: links are kept as is. Anything else gets a
// protocol, which also neutralises `javascript:` URLs.
export function normalizeUrl(raw: string): string {
  const url = raw.trim();
  if (!url) return '';
  const hasScheme = /^([a-z][a-z\d+.-]*:\/\/|mailto:|tel:)/i.test(url);
  if (hasScheme && !/^javascript:/i.test(url)) return url;
  const isLocal = /^(localhost|127\.0\.0\.1)(?=[:/]|$)/i.test(url);
  return `${isLocal ? 'http' : 'https'}://${url}`;
}

export function everyMinute(callback: () => void) {
  callback();
  setTimeout(
    () => {
      callback();
      setInterval(callback, 60_000);
    },
    60_000 - (Date.now() % 60_000),
  );
}

export function setTooltip(element: HTMLElement, text: string) {
  element.dataset.tooltip = text;
  element.setAttribute('aria-label', text);
}

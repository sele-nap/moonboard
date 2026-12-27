import { setSky } from '../sky';
import { isRecord, load, save, STORAGE_KEYS } from '../storage';
import { esc } from '../utils';
import { fetchReport, type WeatherLocation, type WeatherReport } from './api';
import { getWeatherCode } from './codes';

const REFRESH_INTERVAL_MS = 30 * 60_000;
const MAX_LOCATIONS = 3;

function isWeatherLocation(data: unknown): data is WeatherLocation {
  return (
    isRecord(data) &&
    (data.type === 'auto' ||
      (data.type === 'city' && typeof data.name === 'string'))
  );
}

function isWeatherLocations(data: unknown): data is WeatherLocation[] {
  return Array.isArray(data) && data.every(isWeatherLocation);
}

let locations = load(STORAGE_KEYS.WEATHER, isWeatherLocations, [
  { type: 'auto' },
]);
let editMode = false;
let latestFetchId = 0;
const lastReports = new Map<string, WeatherReport>();

function reportTemplate({ city, temperature, weatherCode }: WeatherReport) {
  const { icon, desc } = getWeatherCode(weatherCode);
  return `
    <div class="weather-item">
      <span class="weather-icon">${icon}</span>
      <span class="weather-temp">${temperature}°</span>
      <span class="weather-desc">${desc}</span>
      <span class="weather-location">· ${esc(city)}</span>
    </div>`;
}

async function refresh(wrap: HTMLElement) {
  if (editMode) return;

  const fetchId = ++latestFetchId;
  const reports = await Promise.all(
    locations.map(async (location) => {
      const key = `${location.type}:${location.name ?? ''}`;
      const report = await fetchReport(location);
      if (report) lastReports.set(key, report);
      return report ?? lastReports.get(key);
    }),
  );
  // The editor was opened, or a newer fetch started, while we were waiting.
  if (editMode || fetchId !== latestFetchId) return;

  const home = locations.findIndex(({ type }) => type === 'auto');
  const homeReport = reports[Math.max(0, home)];
  if (homeReport) setSky(homeReport);

  const items = reports
    .map((report) => (report ? reportTemplate(report) : ''))
    .join('');
  wrap.innerHTML = `<div id="weather">${items}<button class="edit-btn" data-action="edit" title="Edit locations" aria-label="Edit weather locations">✎</button></div>`;
}

function editorRowTemplate({ type, name = '' }: WeatherLocation, i: number) {
  const isCity = type === 'city';
  return `
    <div class="weather-loc-row">
      <select class="field weather-type" data-i="${i}">
        <option value="auto" ${isCity ? '' : 'selected'}>Geolocation</option>
        <option value="city" ${isCity ? 'selected' : ''}>City</option>
      </select>
      ${isCity ? `<input class="field weather-city-input" value="${esc(name)}" placeholder="City name" data-i="${i}" />` : ''}
      ${locations.length > 1 ? `<button class="del-btn" data-action="delete" data-i="${i}" title="Remove" aria-label="Remove location">✕</button>` : ''}
    </div>`;
}

function renderEditor(wrap: HTMLElement) {
  wrap.innerHTML = `
    <div id="weather">
      <div class="weather-editor">
        ${locations.map(editorRowTemplate).join('')}
        <div class="weather-editor-actions">
          ${locations.length < MAX_LOCATIONS ? '<button class="text-btn" data-action="add">+ location</button>' : ''}
          <button class="text-btn done-btn" data-action="done">Done</button>
        </div>
      </div>
    </div>`;
}

function runAction(action: string | undefined, i: number) {
  switch (action) {
    case 'edit':
      editMode = true;
      break;
    case 'add':
      locations.push({ type: 'city', name: '' });
      break;
    case 'delete':
      locations.splice(i, 1);
      break;
    case 'done':
      locations = locations.filter(
        ({ type, name }) => type === 'auto' || name?.trim(),
      );
      if (locations.length === 0) locations = [{ type: 'auto' }];
      editMode = false;
      break;
  }
}

export function initWeather() {
  const wrap = document.getElementById('weather-wrap');
  if (!wrap) return;

  wrap.addEventListener('click', (e) => {
    const button = (e.target as Element).closest('button');
    if (!button) return;
    const { action, i } = button.dataset;
    runAction(action, Number(i));
    if (action !== 'edit') save(STORAGE_KEYS.WEATHER, locations);
    if (editMode) renderEditor(wrap);
    else refresh(wrap);
  });

  wrap.addEventListener('change', (e) => {
    if (!(e.target instanceof HTMLSelectElement)) return;
    const { dataset, value } = e.target;
    locations[Number(dataset.i)] =
      value === 'auto' ? { type: 'auto' } : { type: 'city', name: '' };
    save(STORAGE_KEYS.WEATHER, locations);
    renderEditor(wrap);
  });

  wrap.addEventListener('input', (e) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    locations[Number(e.target.dataset.i)].name = e.target.value;
    save(STORAGE_KEYS.WEATHER, locations);
  });

  refresh(wrap);
  setInterval(() => refresh(wrap), REFRESH_INTERVAL_MS);
}

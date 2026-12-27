import { isRecord, load, save, STORAGE_KEYS } from './storage';
import { esc } from './utils';

const weatherCodes: Record<number, { icon: string; desc: string }> = {
  0: { icon: '☀️', desc: 'Clear' },
  1: { icon: '🌤️', desc: 'Mostly clear' },
  2: { icon: '⛅', desc: 'Partly cloudy' },
  3: { icon: '☁️', desc: 'Overcast' },
  45: { icon: '🌫️', desc: 'Fog' },
  48: { icon: '🌫️', desc: 'Icy fog' },
  51: { icon: '🌦️', desc: 'Light drizzle' },
  53: { icon: '🌦️', desc: 'Drizzle' },
  55: { icon: '🌧️', desc: 'Heavy drizzle' },
  61: { icon: '🌧️', desc: 'Light rain' },
  63: { icon: '🌧️', desc: 'Rain' },
  65: { icon: '🌧️', desc: 'Heavy rain' },
  71: { icon: '🌨️', desc: 'Light snow' },
  73: { icon: '🌨️', desc: 'Snow' },
  75: { icon: '❄️', desc: 'Heavy snow' },
  80: { icon: '🌦️', desc: 'Showers' },
  81: { icon: '🌧️', desc: 'Heavy showers' },
  82: { icon: '⛈️', desc: 'Violent showers' },
  95: { icon: '⛈️', desc: 'Thunderstorm' },
  96: { icon: '⛈️', desc: 'Hail storm' },
  99: { icon: '⛈️', desc: 'Heavy hail' },
};

const REFRESH_INTERVAL_MS = 30 * 60_000;
const MAX_LOCATIONS = 3;

interface WeatherLocation {
  type: 'auto' | 'city';
  name?: string;
}

interface Coords {
  lat: number;
  lon: number;
}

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
const lastResults = new Map<string, string>();
const cityCoords = new Map<string, Coords>();

async function fetchJson(url: string) {
  const res = await fetch(url);
  return res.json();
}

async function getAutoCoords(): Promise<Coords> {
  try {
    const { coords } = await new Promise<GeolocationPosition>(
      (resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 5000,
        }),
    );
    return { lat: coords.latitude, lon: coords.longitude };
  } catch {
    const data = await fetchJson('https://ipapi.co/json/');
    return { lat: data.latitude, lon: data.longitude };
  }
}

async function getCityCoords(name: string): Promise<Coords> {
  const cached = cityCoords.get(name);
  if (cached) return cached;

  const [result] = await fetchJson(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(name)}&format=json&limit=1`,
  );
  const coords = { lat: Number(result.lat), lon: Number(result.lon) };
  cityCoords.set(name, coords);
  return coords;
}

async function getCityName({ lat, lon }: Coords): Promise<string> {
  try {
    const { address } = await fetchJson(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=10`,
    );
    return address?.city || address?.town || address?.village || '';
  } catch {
    return '';
  }
}

async function fetchLocation({ type, name = '' }: WeatherLocation) {
  try {
    const isAuto = type === 'auto';
    const coords = await (isAuto ? getAutoCoords() : getCityCoords(name));
    const [city, { current }] = await Promise.all([
      isAuto ? getCityName(coords) : name,
      fetchJson(
        `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code&timezone=auto`,
      ),
    ]);
    const { icon, desc } = weatherCodes[current.weather_code] ?? {
      icon: '🌡️',
      desc: 'Unknown',
    };

    return `<div class="weather-item">
      <span class="weather-icon">${icon}</span>
      <span class="weather-temp">${Math.round(current.temperature_2m)}°</span>
      <span class="weather-desc">${desc}</span>
      <span class="weather-location">· ${esc(city)}</span>
    </div>`;
  } catch {
    return '';
  }
}

async function refresh(wrap: HTMLElement) {
  if (editMode) return;

  const fetchId = ++latestFetchId;
  const results = await Promise.all(
    locations.map(async (location) => {
      const key = `${location.type}:${location.name ?? ''}`;
      const result = await fetchLocation(location);
      if (result) lastResults.set(key, result);
      // A failed refresh keeps the last known weather on screen.
      return result || lastResults.get(key) || '';
    }),
  );
  // The editor was opened, or a newer fetch started, while we were waiting.
  if (editMode || fetchId !== latestFetchId) return;

  wrap.innerHTML = `<div id="weather">${results.join('')}<button class="edit-btn" data-action="edit" title="Edit locations" aria-label="Edit weather locations">✎</button></div>`;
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

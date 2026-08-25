import { STORAGE_KEYS } from './constants';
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

interface WeatherLocation {
  type: 'auto' | 'city';
  name?: string;
}

function isValidWeatherLocation(data: unknown): data is WeatherLocation {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as Record<string, unknown>;
  if (obj.type !== 'auto' && obj.type !== 'city') return false;
  if (obj.type === 'city' && typeof obj.name !== 'string') return false;
  return true;
}

function loadWeatherLocations(): WeatherLocation[] {
  const saved = localStorage.getItem(STORAGE_KEYS.WEATHER);
  if (saved) {
    try {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.every(isValidWeatherLocation)) {
        return parsed;
      }
    } catch {
      /* fall through */
    }
  }
  return [{ type: 'auto' }];
}

function saveWeatherLocations(locs: WeatherLocation[]) {
  localStorage.setItem(STORAGE_KEYS.WEATHER, JSON.stringify(locs));
}

let weatherLocations = loadWeatherLocations();
let weatherEditMode = false;

async function getAutoLocation(): Promise<{ lat: number; lon: number }> {
  try {
    const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        timeout: 5000,
      }),
    );
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  } catch {
    const res = await fetch('https://ipapi.co/json/');
    const data = await res.json();
    return { lat: data.latitude, lon: data.longitude };
  }
}

async function geocodeCity(
  name: string,
): Promise<{ lat: number; lon: number } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(name)}&format=json&limit=1`,
    );
    const results = await res.json();
    if (results.length > 0)
      return { lat: +results[0].lat, lon: +results[0].lon };
  } catch {
    /* fall through */
  }
  return null;
}

async function getCityName(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=10`,
    );
    const data = await res.json();
    return (
      data.address?.city || data.address?.town || data.address?.village || ''
    );
  } catch {
    return '';
  }
}

async function fetchWeatherForLocation(loc: WeatherLocation): Promise<string> {
  try {
    let lat: number, lon: number, city: string;

    if (loc.type === 'auto') {
      const coords = await getAutoLocation();
      lat = coords.lat;
      lon = coords.lon;
      city = await getCityName(lat, lon);
    } else {
      const coords = await geocodeCity(loc.name ?? '');
      if (!coords) return '';
      lat = coords.lat;
      lon = coords.lon;
      city = loc.name ?? '';
    }

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`,
    );
    const data = await weatherRes.json();
    const temp = Math.round(data.current.temperature_2m);
    const code = data.current.weather_code;
    const w = weatherCodes[code] ?? { icon: '🌡️', desc: 'Unknown' };

    return `<div class="weather-item">
      <span class="weather-icon">${w.icon}</span>
      <span class="weather-temp">${temp}°</span>
      <span class="weather-desc">${esc(w.desc)}</span>
      <span class="weather-location">· ${esc(city)}</span>
    </div>`;
  } catch {
    return '';
  }
}

async function fetchWeather() {
  const wrap = document.getElementById('weather-wrap');
  if (!wrap || weatherEditMode) return;

  const results = await Promise.all(
    weatherLocations.map(fetchWeatherForLocation),
  );
  const html = results.filter(Boolean).join('');

  wrap.innerHTML = `<div id="weather">${html}<button class="weather-edit-btn" title="Edit locations" aria-label="Edit weather locations">✎</button></div>`;

  const editBtn = wrap.querySelector('.weather-edit-btn');
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      weatherEditMode = true;
      renderWeatherEditor();
    });
  }
}

function renderWeatherEditor() {
  const wrap = document.getElementById('weather-wrap');
  if (!wrap) return;

  wrap.innerHTML = `<div id="weather" class="weather-editing">
    <div class="weather-editor">
      ${weatherLocations
        .map(
          (loc, i) => `
        <div class="weather-loc-row">
          <select class="weather-type" data-i="${i}">
            <option value="auto" ${loc.type === 'auto' ? 'selected' : ''}>Geolocation</option>
            <option value="city" ${loc.type === 'city' ? 'selected' : ''}>City</option>
          </select>
          ${loc.type === 'city' ? `<input class="weather-city-input" value="${esc(loc.name ?? '')}" placeholder="City name" data-i="${i}" />` : ''}
          ${weatherLocations.length > 1 ? `<button class="weather-del" data-i="${i}" title="Remove" aria-label="Remove location">✕</button>` : ''}
        </div>
      `,
        )
        .join('')}
      <div class="weather-editor-actions">
        ${weatherLocations.length < 3 ? `<button class="weather-add">+ location</button>` : ''}
        <button class="weather-done">Done</button>
      </div>
    </div>
  </div>`;

  wrap.querySelectorAll('.weather-type').forEach((el) => {
    el.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      const i = Number(sel.dataset.i);
      if (sel.value === 'auto') {
        weatherLocations[i] = { type: 'auto' };
      } else {
        weatherLocations[i] = { type: 'city', name: '' };
      }
      saveWeatherLocations(weatherLocations);
      renderWeatherEditor();
    });
  });

  wrap.querySelectorAll('.weather-city-input').forEach((el) => {
    el.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      const i = Number(input.dataset.i);
      weatherLocations[i].name = input.value;
      saveWeatherLocations(weatherLocations);
    });
  });

  wrap.querySelectorAll('.weather-del').forEach((el) => {
    el.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      const i = Number(btn.dataset.i);
      weatherLocations.splice(i, 1);
      saveWeatherLocations(weatherLocations);
      renderWeatherEditor();
    });
  });

  const addBtn = wrap.querySelector('.weather-add');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      weatherLocations.push({ type: 'city', name: '' });
      saveWeatherLocations(weatherLocations);
      renderWeatherEditor();
    });
  }

  const doneBtn = wrap.querySelector('.weather-done');
  if (doneBtn) {
    doneBtn.addEventListener('click', () => {
      weatherLocations = weatherLocations.filter(
        (l) => l.type === 'auto' || (l.name && l.name.trim()),
      );
      if (weatherLocations.length === 0) weatherLocations = [{ type: 'auto' }];
      saveWeatherLocations(weatherLocations);
      weatherEditMode = false;
      fetchWeather();
    });
  }
}

export function initWeather() {
  fetchWeather();
}

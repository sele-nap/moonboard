export interface WeatherLocation {
  type: 'auto' | 'city';
  name?: string;
}

export interface WeatherReport {
  city: string;
  temperature: number;
  weatherCode: number;
  sunrise: number;
  sunset: number;
}

interface Coords {
  lat: number;
  lon: number;
}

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

export async function fetchReport({
  type,
  name = '',
}: WeatherLocation): Promise<WeatherReport | undefined> {
  try {
    const isAuto = type === 'auto';
    const coords = await (isAuto ? getAutoCoords() : getCityCoords(name));
    const [city, { current, daily }] = await Promise.all([
      isAuto ? getCityName(coords) : name,
      fetchJson(
        `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code&daily=sunrise,sunset&forecast_days=1&timeformat=unixtime&timezone=auto`,
      ),
    ]);
    return {
      city,
      temperature: Math.round(current.temperature_2m),
      weatherCode: current.weather_code,
      sunrise: daily.sunrise[0] * 1000,
      sunset: daily.sunset[0] * 1000,
    };
  } catch {
    return undefined;
  }
}

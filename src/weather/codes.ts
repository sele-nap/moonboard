export interface SkyEffects {
  clouds: number;
  fog: number;
  rain: number;
  snow: number;
}

interface WeatherCode {
  icon: string;
  desc: string;
  effects?: Partial<SkyEffects>;
}

const WEATHER_CODES: Record<number, WeatherCode> = {
  0: { icon: '☀️', desc: 'Clear' },
  1: { icon: '🌤️', desc: 'Mostly clear' },
  2: { icon: '⛅', desc: 'Partly cloudy', effects: { clouds: 0.4 } },
  3: { icon: '☁️', desc: 'Overcast', effects: { clouds: 1 } },
  45: { icon: '🌫️', desc: 'Fog', effects: { clouds: 1, fog: 1 } },
  48: { icon: '🌫️', desc: 'Icy fog', effects: { clouds: 1, fog: 1 } },
  51: { icon: '🌦️', desc: 'Light drizzle', effects: { clouds: 1, rain: 0.4 } },
  53: { icon: '🌦️', desc: 'Drizzle', effects: { clouds: 1, rain: 0.4 } },
  55: { icon: '🌧️', desc: 'Heavy drizzle', effects: { clouds: 1, rain: 0.7 } },
  56: {
    icon: '🌧️',
    desc: 'Freezing drizzle',
    effects: { clouds: 1, rain: 0.4 },
  },
  57: {
    icon: '🌧️',
    desc: 'Freezing drizzle',
    effects: { clouds: 1, rain: 0.7 },
  },
  61: { icon: '🌧️', desc: 'Light rain', effects: { clouds: 1, rain: 0.4 } },
  63: { icon: '🌧️', desc: 'Rain', effects: { clouds: 1, rain: 0.7 } },
  65: { icon: '🌧️', desc: 'Heavy rain', effects: { clouds: 1, rain: 1 } },
  66: { icon: '🌧️', desc: 'Freezing rain', effects: { clouds: 1, rain: 0.4 } },
  67: { icon: '🌧️', desc: 'Freezing rain', effects: { clouds: 1, rain: 1 } },
  71: { icon: '🌨️', desc: 'Light snow', effects: { clouds: 1, snow: 0.4 } },
  73: { icon: '🌨️', desc: 'Snow', effects: { clouds: 1, snow: 0.7 } },
  75: { icon: '❄️', desc: 'Heavy snow', effects: { clouds: 1, snow: 1 } },
  77: { icon: '🌨️', desc: 'Snow grains', effects: { clouds: 1, snow: 0.4 } },
  80: { icon: '🌦️', desc: 'Showers', effects: { clouds: 1, rain: 0.4 } },
  81: { icon: '🌧️', desc: 'Heavy showers', effects: { clouds: 1, rain: 0.7 } },
  82: { icon: '⛈️', desc: 'Violent showers', effects: { clouds: 1, rain: 1 } },
  85: { icon: '🌨️', desc: 'Snow showers', effects: { clouds: 1, snow: 0.4 } },
  86: {
    icon: '❄️',
    desc: 'Heavy snow showers',
    effects: { clouds: 1, snow: 1 },
  },
  95: { icon: '⛈️', desc: 'Thunderstorm', effects: { clouds: 1, rain: 0.7 } },
  96: { icon: '⛈️', desc: 'Hail storm', effects: { clouds: 1, rain: 1 } },
  99: { icon: '⛈️', desc: 'Heavy hail', effects: { clouds: 1, rain: 1 } },
};

export function getWeatherCode(code: number): WeatherCode {
  return WEATHER_CODES[code] ?? { icon: '🌡️', desc: 'Unknown' };
}

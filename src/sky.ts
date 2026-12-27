import { isRecord, load, save, STORAGE_KEYS } from './storage';
import { everyMinute } from './utils';
import { getWeatherCode, type SkyEffects } from './weather/codes';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

type Color = [number, number, number];

interface SkyData {
  sunrise: number;
  sunset: number;
  weatherCode: number;
}

interface Ambiance {
  top: Color;
  bottom: Color;
  daylight: number;
  tone: number;
}

const NIGHT: Ambiance = {
  top: [24, 24, 38],
  bottom: [30, 30, 46],
  daylight: 0,
  tone: 0,
};
const DAWN: Ambiance = {
  top: [38, 38, 74],
  bottom: [98, 58, 84],
  daylight: 0.5,
  tone: 1,
};
const NOON: Ambiance = {
  top: [30, 54, 98],
  bottom: [40, 74, 112],
  daylight: 1,
  tone: 1,
};
const DUSK: Ambiance = {
  top: [42, 32, 72],
  bottom: [106, 58, 64],
  daylight: 0.5,
  tone: 1,
};

const NO_EFFECTS: SkyEffects = { clouds: 0, fog: 0, rain: 0, snow: 0 };

export const sky = { daylight: 0, ...NO_EFFECTS };

const listeners: (() => void)[] = [];

export function onSkyChange(listener: () => void) {
  listeners.push(listener);
}

function isSkyData(data: unknown): data is SkyData {
  return (
    isRecord(data) &&
    typeof data.sunrise === 'number' &&
    typeof data.sunset === 'number' &&
    typeof data.weatherCode === 'number' &&
    data.sunset > data.sunrise
  );
}

function getDefaultSky(): SkyData {
  return {
    sunrise: new Date().setHours(7, 0, 0, 0),
    sunset: new Date().setHours(19, 0, 0, 0),
    weatherCode: 0,
  };
}

let data = load(STORAGE_KEYS.SKY, isSkyData, getDefaultSky());

function mix(a: number, b: number, amount: number): number {
  return a + (b - a) * amount;
}

function mixColor(a: Color, b: Color, amount: number): Color {
  return [0, 1, 2].map((i) => mix(a[i], b[i], amount)) as Color;
}

function getAmbiance(now: number): Ambiance {
  const noon = (data.sunrise + data.sunset) / 2;
  const shift = Math.round((now - noon) / DAY) * DAY;
  const sunrise = data.sunrise + shift;
  const sunset = data.sunset + shift;
  const glow = Math.min(90 * MINUTE, (sunset - sunrise) / 2);

  const steps: [number, Ambiance][] = [
    [sunrise - 60 * MINUTE, NIGHT],
    [sunrise, DAWN],
    [sunrise + glow, NOON],
    [sunset - glow, NOON],
    [sunset, DUSK],
    [sunset + 60 * MINUTE, NIGHT],
  ];
  const next = steps.findIndex(([time]) => now < time);
  if (next <= 0) return NIGHT;

  const [fromTime, from] = steps[next - 1];
  const [toTime, to] = steps[next];
  const amount = (now - fromTime) / (toTime - fromTime);
  return {
    top: mixColor(from.top, to.top, amount),
    bottom: mixColor(from.bottom, to.bottom, amount),
    daylight: mix(from.daylight, to.daylight, amount),
    tone: mix(from.tone, to.tone, amount),
  };
}

function toGrey(color: Color, amount: number): Color {
  const grey = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
  return mixColor(color, [grey, grey, grey * 1.15], amount);
}

function update() {
  const { top, bottom, daylight, tone } = getAmbiance(Date.now());
  const { effects } = getWeatherCode(data.weatherCode);
  Object.assign(sky, NO_EFFECTS, effects, { daylight });

  const { style } = document.documentElement;
  const greyness = sky.clouds * mix(0.1, 0.5, daylight);
  const css = (color: Color) =>
    `rgb(${toGrey(color, greyness).map(Math.round).join(' ')})`;
  style.setProperty('--sky-top', css(top));
  style.setProperty('--sky-bottom', css(bottom));
  const textTone = Math.max(tone, sky.fog * 0.6);
  style.setProperty('--tone', `${Math.round(textTone * 100)}%`);
  listeners.forEach((listener) => listener());
}

export function setSky({ sunrise, sunset, weatherCode }: SkyData) {
  const sunTimes = sunset > sunrise ? { sunrise, sunset } : {};
  data = { ...getDefaultSky(), ...sunTimes, weatherCode };
  save(STORAGE_KEYS.SKY, data);
  update();
}

export function initSky() {
  everyMinute(update);
}

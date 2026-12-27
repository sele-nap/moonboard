# 🌙 moonboard

A minimal browser startpage built with Vite, TypeScript, and Three.js.

![Catppuccin Mocha](https://img.shields.io/badge/theme-catppuccin%20mocha-cba6f7)

## Features

- **Living sky** - colors follow the real sunrise and sunset, with rain, snow and fog when the weather calls for it
- **Tonight's moon** - real phase, hover it to see when the next full moon is
- **Focus constellation** - each finished pomodoro lights up a star for the day
- **Clock & date** - updates every minute
- **Weather** - auto geolocation or manual city, up to 3 locations
- **DuckDuckGo search bar** - press `/` to focus, suggests your bookmarks
- **Search shortcuts** - `gh`, `mdn`, `npm`, `r`, `w` and `yt`, e.g. `gh three` searches GitHub
- **Editable bookmarks** - categories with links, saved to localStorage
- **Pomodoro timer** - custom duration (1-120 min), work/break modes, with a moon that fills as you focus
- **Cat fact quotes** - from MeowFacts API with local fallback
- **Responsive** - mobile-friendly layout

## Setup

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Stack

- [Vite](https://vite.dev)
- [Three.js](https://threejs.org)
- [Catppuccin Mocha](https://catppuccin.com)
- [Outfit](https://fonts.google.com/specimen/Outfit)
- [Open-Meteo](https://open-meteo.com) (weather, no API key)
- [MeowFacts](https://github.com/wh-iterabb-it/meowfacts)

import { initBookmarks } from './bookmarks';
import { initClock } from './clock';
import { initConstellation } from './constellation';
import { initMoon } from './moon';
import { initPomodoro } from './pomodoro';
import { initQuotes } from './quotes';
import { initSearch } from './search';
import { initSky } from './sky';
import './style.css';
import { initWeather } from './weather';

initSky();
initClock();
initMoon();
initConstellation();
initBookmarks();
initSearch();
initWeather();
initQuotes();
initPomodoro();

import('./scene').then(({ initScene }) => initScene());

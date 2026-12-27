import { initBookmarks } from './bookmarks';
import { initClock } from './clock';
import { initPomodoro } from './pomodoro';
import { initQuotes } from './quotes';
import { initSearch } from './search';
import './style.css';
import { initWeather } from './weather';

initClock();
initBookmarks();
initSearch();
initWeather();
initQuotes();
initPomodoro();

// Three.js is heavy, so the page shows up without waiting for it.
import('./scene').then(({ initScene }) => initScene());

// Worker timers keep their pace when the tab is in the background.
setInterval(() => postMessage(null), 1000);

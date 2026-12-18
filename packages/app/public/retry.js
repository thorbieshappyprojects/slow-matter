// If the app has not started after a few seconds (a module failed to load, for example while
// the dev server was mid-update), reload once. main.tsx clears the flag when it starts.
globalThis.setTimeout(function () {
  if (globalThis.window.slowMatterStarted) return;
  const key = 'slow-matter.startRetry';
  try {
    if (globalThis.sessionStorage.getItem(key)) return;
    globalThis.sessionStorage.setItem(key, '1');
  } catch {
    return;
  }
  globalThis.location.reload();
}, 4000);

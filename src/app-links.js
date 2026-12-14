// The public routes here mirror the Android manifest. Never navigate the WebView to the supplied origin.
function gameLink(url, site) {
  if (typeof url !== 'string') return;
  try {
    const u = new URL(url);
    if (u.origin !== site || u.protocol !== 'https:' || u.username || u.password) return;
    if (!/^\/(?:(?:ru|he|fr)-)?play-with-simba$/.test(u.pathname)) return;
    return {path: u.pathname + '.html', hash: u.hash};
  } catch { return; }
}

// Bind warm links first. The launch intent stays on the native Activity, even across page and language changes.
export async function watchGameLinks(App, site, fromHash, page = window) {
  if (!App) return;
  const {location, history} = page;
  const initial = location.href;
  let skipLaunch = false;
  const open = event => {
    const link = gameLink(event?.url, site);
    if (!link) return;
    skipLaunch = true;
    const target = link.path + link.hash;
    if (link.path !== location.pathname) {
      location.replace(target);
    } else if (link.hash !== location.hash) {
      // Avoid both popstate and a second controller reset when the same intent arrives twice.
      history.replaceState(null, '', target);
      fromHash();
    }
  };
  try { App.addListener?.('appUrlOpen', open)?.catch?.(() => {}); } catch {}
  if (!App.getLaunchUrl) return;
  try {
    // Just a flag: never keep a homework code or progress URL in storage.
    const key = 'simba-launch-checked';
    if (page.sessionStorage.getItem(key)) return;
    page.sessionStorage.setItem(key, '1');
    if (skipLaunch || location.hash) return;
    page.addEventListener('pagehide', () => { skipLaunch = true; }, {once: true});
    const launch = await App.getLaunchUrl();
    if (!skipLaunch && location.href === initial) open(launch);
  } catch {} // Storage or the native bridge may be unavailable. Warm links still work.
}

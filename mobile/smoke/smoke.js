// The phone check: runs inside the real app (iPhone simulator, Android emulator) only in the build made with
// SIMBA_SMOKE=1 by .github/workflows/apps.yml and android.yml, never in the app people install. It walks through the main screens
// and writes one line per check to the console, which the app passes to the phone's log:
//   SIMBA-SMOKE PASS <name> | SIMBA-SMOKE FAIL <name> <detail> | SIMBA-SMOKE SHOT <n> <name> | SIMBA-SMOKE HELD <n> <name>
//   | SIMBA-SMOKE DONE <pass>/<all>   (each line ends with ' @<the phone's own time in ms>')
// A SHOT is written only when the screen is in its real, finished state; the screen then stays as it is until HELD.
// The workflow reads these lines, takes a screenshot at each SHOT and fails the run on any FAIL or no DONE.
(function () {
  window.__simbaSmoke = true;
  if (!/play-with-simba\.html$/.test(location.pathname)) return;
  var errors = [];
  addEventListener('error', function (e) { errors.push(String(e.message || e.error)); });
  addEventListener('unhandledrejection', function (e) { errors.push('promise: ' + String(e.reason && e.reason.message || e.reason)); });
  // every line goes to the console and also into the app's own settings (key "smoke-log"), which the workflow reads
  // from the simulator or emulator directly: the phones' system logs hide what the page writes
  var lines = [], saving = Promise.resolve(), P0 = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
  var pass = 0, all = 0, out = function (s) {
    s = s + ' @' + Date.now(); console.log('SIMBA-SMOKE ' + s); lines.push('SIMBA-SMOKE ' + s);
    if (P0) saving = saving.then(function () { return P0.set({key: 'smoke-log', value: lines.join(' ;; ')}); }).catch(function () {});
  };
  var check = function (name, ok, detail) { all++; if (ok) pass++; out((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : ' ' + (detail || ''))); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var until = async function (fn, ms) { var t = Date.now(); while (Date.now() - t < ms) { try { if (fn()) return true; } catch (e) {} await wait(250); } return false; };
  var q = function (s) { return document.querySelector(s); };
  var X = function () { return window.__simba && window.__simba.controller; };
  var mode = function () { var a = q('#simba-app'); return a ? a.dataset.mode : ''; };
  var go = function (hash) { history.pushState(null, '', location.pathname + hash); dispatchEvent(new PopStateEvent('popstate')); };
  var tap = function (sq) { var e = q('#board-host .square[data-square="' + sq + '"]'); if (e) e.click(); return !!e; };
  var moves = function () { return X().chess.history().length; };
  var ANDROID = !!(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android');
  // the screen is still: no view transition and no finite animation running (palms and sun loop forever and are allowed)
  var settled = function () {
    if (document.documentElement.dataset.vt) return false;
    var anims = document.getAnimations ? document.getAnimations() : [];
    return !anims.some(function (a) {
      if (a.playState === 'finished' || a.playState === 'idle' || a.playState === 'paused') return false;
      var t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
      return !t || isFinite(t.endTime);
    });
  };
  var frames = function () { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); };
  // the host's answer: on Android scripts/ci-phone-check.sh writes the number of the last screenshot taken into the
  // app's own files (files/smoke-ack, through run-as), which the page reads from Capacitor's local server
  var ACK = location.origin + '/_capacitor_file_/data/user/0/com.tsamerethashivyon.simba/files/smoke-ack';
  var acked = async function () { try { var r = await fetch(ACK + '?t=' + Date.now(), {cache: 'no-store'}); return r.ok ? parseInt(await r.text(), 10) || 0 : 0; } catch (e) { return 0; } };
  // iOS: the simulator launches this build with a one-run argument in UserDefaults. Read the host's
  // reply from the app's own tmp/ via Capacitor. Neither the bundle nor the saved preferences is edited.
  var IOS = !!(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios');
  var iosAckURL, iosRun;
  async function iosHandshake() {
    var arg = await P0.get({key: 'smoke-ack-file'}), path = arg && arg.value;
    var match = path && path.match(/\/tmp\/smoke-ack-([0-9a-f]{16})\.txt$/);
    if (!match) throw new Error('missing iOS smoke-ack-file launch argument');
    iosRun = match[1];
    iosAckURL = window.Capacitor.convertFileSrc('file://' + path);
    out('IOS-RUN ' + iosRun);
  }
  async function iosAcked(n, name) {
    var end = performance.now() + 180000, attempt = 0;
    while (performance.now() < end) {
      try {
        var request = fetch(iosAckURL + '?step=' + n + '&poll=' + (++attempt), {cache: 'no-store'})
          .then(function (r) { return r.ok ? r.text() : ''; });
        var value = await Promise.race([request, wait(3000)]);
        if (value && value.trim() === iosRun + ' ' + n + ' ' + name) return true;
      } catch (e) {}
      await wait(350);
    }
    return false;
  }
  // a screenshot step: wait for the screen's real state, let it finish animating and paint, then mark SHOT and hold
  // the screen until the host confirms that it has taken the matching frame.
  var shots = 0;
  async function shot(name, ready, why) {
    var ok = await until(ready, 45000), still = ok && await until(settled, 15000);
    if (ok && !still) {
      var pending = (document.getAnimations ? document.getAnimations() : []).filter(function (a) {
        return a.playState === 'running' && a.effect && a.effect.getComputedTiming && isFinite(a.effect.getComputedTiming().endTime);
      }).map(function (a) { return (a.animationName || a.transitionProperty || 'WAAPI') + '/' + Math.round(a.effect.getComputedTiming().endTime); });
      out('WAIT ' + name + ' lite=' + (document.documentElement.dataset.lite || 'no') + ' finite=' + pending.slice(0, 8).join(','));
    }
    check('the ' + name + ' screen is ready', ok && still, ok ? 'animations still running' : 'mode=' + mode() + ' hash=' + location.hash + ' ' + (why ? why() : ''));
    await frames(); await wait(700); await frames();
    if (IOS && !iosAckURL) await iosHandshake();
    var n = ++shots; out('SHOT ' + n + ' ' + name); await saving;
    if (ANDROID) {
      var got = false, t0 = Date.now();
      while (!got && Date.now() - t0 < 40000) { got = (await acked()) >= n; if (!got) await wait(200); }
      check('screenshot ' + n + ' ' + name + ' taken while held', got, 'no answer from the host');
    } else if (IOS) {
      var captured = await iosAcked(n, name);
      check('screenshot ' + n + ' ' + name + ' taken while held', captured && !!ready(), captured ? 'screen changed' : 'no matching iOS answer');
      if (!captured) throw new Error('iOS screenshot timeout at ' + n + ' ' + name);
    } else await wait(5000);
    out('HELD ' + n + ' ' + name); await saving;
  }
  async function play(level, label) {
    go('#play');
    if (!await until(function () { return q('label.choice input[value=' + level + ']'); }, 15000)) return check(label + ': level choice', false, 'no form');
    q('label.choice input[value=' + level + ']').click(); q('#simba-app button.primary.big[type=submit]').click();
    await until(function () { return mode() === 'play' && q('#simba-app').dataset.level === level && X() && X().chess; }, 10000);
    // Two real openings: 1.e4 e5 can otherwise give identical images at both levels.
    var master = level === 'gm';
    await wait(1200);
    var face = q('.hud.top .s193'), tracked = 0;
    var watch = new MutationObserver(function (changes) {
      changes.forEach(function (c) { if (c.oldValue === null) tracked++; });
    });
    if (face) watch.observe(face, {attributes:true, attributeOldValue:true, attributeFilter:['data-tracking']});
    tap(master ? 'd2' : 'e2'); await wait(300); tap(master ? 'd4' : 'e4');
    check(label + ': Simba answers the first move', await until(function () { return moves() >= 2; }, 45000), 'moves ' + (X() ? moves() : '?'));
    check(label + ': first move on the board', X().chess.history()[0] === (master ? 'd4' : 'e4'));
    watch.disconnect();
    check(label + ': one live companion stays mounted', face && face === q('.hud.top .s193') &&
      face.querySelector('.s193-pupils') && face.querySelector('.s193-ear-r') && face.querySelector('.s193-tail') &&
      face.getBoundingClientRect().width >= 26 && document.querySelectorAll('.hud.top .s193').length === 1);
    if (!document.documentElement.dataset.lite && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      check(label + ': gaze follows the opening', tracked > 0, 'flights=' + tracked);
    if (master) {
      // 2.Nf3 is legal after every legal reply to 1.d4. Exercise the second turn too.
      await until(function () { return !q('#simba-app').hasAttribute('data-thinking'); }, 10000);
      await wait(650); tap('g1'); await wait(300); tap('f3');
      check('Stockfish: answers 2.Nf3 without fallback', await until(function () {
        return moves() >= 4 && X().chess.history()[2] === 'Nf3' && !X().gmDown;
      }, 45000));
    }
  }
  var playing = function (level) { return function () { var a = q('#simba-app'); return mode() === 'play' && a.dataset.level === level && X() && X().chess && moves() >= 2 && !a.hasAttribute('data-thinking'); }; };
  function offlinePage() {
    var meta = q('head meta[http-equiv="Content-Security-Policy"]');
    var rules = meta ? meta.content.split(';').map(function (s) { return s.trim().split(/\s+/); }) : [];
    check('offline connections and images only', ['connect-src', 'img-src'].every(function (name) {
      var rule = rules.find(function (r) { return r[0] === name; });
      return rule && rule.includes("'self'") && rule.slice(1).every(function (token) { return ["'self'", 'data:', 'blob:'].includes(token); });
    }) && q('head meta[http-equiv="x-dns-prefetch-control"][content="off"]'));
    // Hidden carousel images may still be lazy. Inspect their sources without starting a load.
    var art = document.querySelectorAll('#stories .story-media img');
    check('story illustrations use packaged assets', art.length >= 4 && Array.prototype.every.call(art, function (img) {
      var url = new URL(img.getAttribute('src') || '', location.href);
      return !img.hasAttribute('data-photo') && url.protocol === location.protocol && url.host === location.host && url.pathname.startsWith('/play-with-simba/');
    }));
    check('the two illustrated puzzle stories have complete boards', ['sarana', 'erigaisi'].every(function (id) {
      var board = q('#story-' + id + ' .story-media .mini-board');
      return board && board.getAttribute('aria-label') && board.querySelectorAll('.sq').length === 64 && board.querySelector('.sq svg');
    }));
  }
  async function privacyNotice() {
    var settings = q('#style-toggle');
    if (settings) settings.click();
    var open = q('button#privacy-open');
    if (open) open.click();
    var dialog = q('.privacy-dialog[open]'), body = dialog && dialog.querySelector('.privacy-body');
    var local = body && body.textContent.includes('nbezman@tsamerethashivyon.com') && !body.textContent.includes('lichess.org') && !dialog.querySelector('a');
    var close = dialog && dialog.querySelector('button');
    if (close) close.click();
    check('mobile privacy notice opens locally and closes', local && close && await until(function () { return !q('.privacy-dialog'); }, 3000));
  }
  async function run() {
    out('START ' + navigator.userAgent + ' wasm=' + (typeof WebAssembly) + ' platform=' + (ANDROID ? 'android' : 'other'));
    check('the game page is drawn', await until(function () { return q('#simba-app') && q('#simba-app').dataset.mode; }, 20000));
    check('the app knows it is the app', !!document.documentElement.dataset.app, document.documentElement.dataset.app);
    // the launch screen goes first (it hides itself after 2.5 s; hiding it again is harmless), then its fade
    var S = window.Capacitor.Plugins.SplashScreen; if (S && S.hide) { try { await S.hide(); } catch (e) {} } await wait(800);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await shot('home', function () { var hero = q('#simba-app .hero'); return mode() === 'home' && hero && hero.offsetHeight > 0 && (q('.start-buttons:not([hidden])') || q('.first-run')); });
    offlinePage();
    var cat = q('.sunset188 img.champ188');
    var pet = q('.sunset188 .s193-home svg');
    check('home portrait is loaded locally', cat && await until(function () {
      return cat.naturalWidth > 0 && (cat.getBoundingClientRect().width > 60 ||
        (pet && pet.querySelector('.s193-pupils') && pet.getBoundingClientRect().width > 60));
    }, 3500));
    var cinema = q('.hero-text .cine-launch');
    if (cinema) cinema.click();
    check('cinema and twelve films', q('.cine190[open]') && document.querySelectorAll('.cine190 select option').length === 12);
    var seek = q('.cine190 input[type=range]');
    if (seek) {
      seek.value = '2'; seek.dispatchEvent(new Event('input'));
      check('cinema stops with three answers on the board', document.querySelectorAll('.cine190 [data-candidate]').length === 3 &&
        document.querySelectorAll('.cine190 .cine-option').length === 3);
      var answer = q('.cine190 [data-candidate="B"]');
      if (answer) answer.click();
      check('cinema plays the legal fork capture', seek.value === '3' && q('.cine190 .cine-another') && q('.cine190 .cine-legend').textContent.includes('Nxd7'));
      q('.cine-practice').click();
      check('cinema practice opens on a fresh board', q('.cine190[data-part="practice"]') &&
        q('.cine190 .cine-cat .s193-pupils') && seek.value === '0' && seek.max === '1' &&
        document.querySelectorAll('.cine190 [data-candidate]').length === 3);
      q('.cine190 [data-candidate="A"]').click();
      check('wrong answer keeps the exercise open', seek.value === '0' && q('.cine190 .cine-miss'));
      q('.cine190 [data-candidate="C"]').click();
      check('practice solves black knight capture', seek.value === '1' && q('.cine-legend').textContent.includes('Nxd2'));
      var films = q('.cine190 select');
      films.value = '7'; films.dispatchEvent(new Event('change'));
      seek.value = '2'; seek.dispatchEvent(new Event('input'));
      q('.cine190 [data-candidate="C"]').click();
      check('new film: castling mate', q('.cine-legend').textContent.includes('O-O-O#'));
      q('.cine-practice').click();
      q('.cine190 [data-candidate="B"]').click();
      check('practice: short castling mate', q('.cine-legend').textContent.includes('O-O#') &&
        q('.cine-score').textContent.includes('4 / 24'));
      q('.cine-close').click();
      check('cinema returns to home', mode() === 'home' && await until(function () { return !q('.cine190'); }, 2500));
    }
    var chest = q('.st189-open');
    if (chest) chest.click();
    check('Simba wardrobe and trophies', q('.st189-dialog[open]') && document.querySelectorAll('.st189-outfits [data-look]').length === 4 && document.querySelectorAll('.st189-shelf [data-figure]').length === 6);
    var exitChest = q('.st189-close');
    if (exitChest) exitChest.click();
    var styleMenu = q('#style-toggle');
    if (styleMenu) styleMenu.click();
    var castle = q('.td-world [data-td=castle]'), auto = q('.td-world [data-td=auto]');
    if (castle) castle.click();
    check('Castle lighting and twelve enamel pieces', q('.world-rail svg') && document.documentElement.dataset.world === 'castle' && q('.pieces-enamel') && document.querySelectorAll('symbol .ps-enamel').length === 12);
    if (auto) auto.click();
    if (styleMenu) styleMenu.click();
    check('Automatic world and club signature', document.documentElement.dataset.world === 'coast' && q('#board-host .td-name') && q('#board-host .td-name').textContent.trim().length > 4 && !q('.tool-pop'));
    var album = q('.rw188-home');
    if (album) album.click();
    check('daily collection: three sets of six pins', !!q('.rw188-gallery[open]') && document.querySelectorAll('.rw188-gallery .rw188-pin').length === 6 && /[/]18/.test(q('.rw188-gallery header bdi').textContent));
    var leave = q('.rw188-gallery .rw188-close');
    if (leave) leave.click();
    check('daily collection closes without leaving home', !!leave && mode() === 'home' && !q('.rw188-gallery[open]'));
    var P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
    if (P) { try { await P.set({key: 'smoke', value: 'ok'}); var r = await P.get({key: 'smoke'}); check('the app keeps its own copy of the progress', r && r.value === 'ok', JSON.stringify(r)); } catch (e) { check('the app keeps its own copy of the progress', false, String(e)); } }
    else check('the app keeps its own copy of the progress', false, 'no Preferences plugin');
    check('the phone tap is there', !!(window.Capacitor.Plugins.Haptics), 'no Haptics');
    await play('novice', 'beginner level'); await shot('game', playing('novice'));
    await play('gm', 'Stockfish level'); await shot('stockfish', playing('gm'));
    // the puzzle of the day: its puzzle loaded and the opponent's first move made, the board waiting for the player
    go('#daily');
    var daily = function () { var c = X(); return mode() === 'daily' && c && c.p && c.chess && c.chess.history().length >= 1 && q('#panel-head .question') && q('#panel-head .question').textContent.length > 3; };
    var dok = await until(daily, 45000);
    check('the puzzle of the day', dok, dok ? '' : 'mode=' + mode() + ' hash=' + location.hash + ' head=' + ((q('#panel-head') || {}).textContent || '').slice(0, 60) + ' errors=' + errors.slice(0, 2).join(' | '));
    await shot('daily', daily);
    check('coach replaces game companion in daily puzzle', q('.simba-face .s193-blink') && !window.__simba.board.companion193);
    var demo = q('#panel .learn-entry .td-launch'), beforeDemo = dok && X().chess.fen();
    if (demo) demo.click();
    check('Fork lesson marks the king and queen', !!q('.td-film[open] .td-rays') && document.querySelectorAll('.td-rays g').length === 2 && document.querySelectorAll('.td-film .sq').length === 64);
    var leaveLesson = q('.td-close');
    if (leaveLesson) leaveLesson.click();
    check('Watching a combination leaves the live puzzle untouched', leaveLesson && dok && X().chess.fen() === beforeDemo && !q('.td-film'));
    // a lesson: the knight's lesson card open, its controller the page's own and its short demonstration over
    go('#learn-knight');
    var lesson = function () { var c = X(); return mode() === 'learn' && c && c.L && c.L.id === 'knight' && !c.busy && q('#panel .learn-card') && q('#board-host .square'); };
    check('a lesson', await until(lesson, 20000), 'mode=' + mode());
    await shot('lesson', lesson);
    // «Город на доске»: the first level, solved with its own answer, on the phone's engine
    go('#city-L1');
    if (await until(function () { return mode() === 'city' && q('.city-svg') && X() && X().level; }, 20000)) {
      var c = X(); c.level.answer.forEach(function (a) { c.pick(a[1]); c.press(a[0]); });
      var won = function () { return mode() === 'city' && X() === c && c.done && !q('.mission-banner'); };
      check('City on the Board: a level is won', await until(function () { return c.done; }, 5000));
      check('City waterfront has seven districts and 28 lots', !!q('.city-svg .port189-sea') && document.querySelectorAll('.city-svg [data-port-lot]').length === 28);
      await shot('city', won);
    } else check('City on the Board: a level is won', false, 'the city did not open');
    // Open the actual menu and play with the main board buttons, including a failed landing.
    q('[data-mode-tab=arcade]').click();
    var menuReady = function () { return document.querySelectorAll('.mini-dialog [data-mini] .start-icon svg').length === 7; };
    check('seven illustrated mini games', await until(menuReady, 5000));
    await shot('arcade', menuReady);
    var cards = document.querySelectorAll('.mini-dialog [data-mini]');
    var hit = Array.prototype.every.call(cards, function (card) {
      card.scrollIntoView({block:'nearest', behavior:'instant'});
      var box = card.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
      return box.width >= 44 && box.height >= 44 && card.contains(document.elementFromPoint(x, y));
    });
    check('seven tappable mini games on the test phone', hit && cards.length === 7);
    var btn = q('.mini-dialog [data-mini=stars]'); if (btn) btn.click();
    var sky = function () { return mode() === 'arcade' && X() && X().route && q('.sk-sky .sk-knight') && q('.square[data-sk-move]'); };
    if (await until(sky, 15000)) {
      var k = X(), path = k.route.path;
      await frames(); await wait(450);
      check('Star Knight: drawn on the 64 squares', document.querySelectorAll('#board-host .square').length === 64 && q('.sk-star svg').getBoundingClientRect().width > 5);
      tap(path[0]); check('Star Knight: no jump in place', k.trail.length === 1);
      q('button.sk-hint').click();
      check('Star Knight: shortest path hint', !!q('.square[data-sk-hint]'));
      tap(path[1]); await wait(280); q('button.sk-undo').click(); await wait(280);
      check('Star Knight: take back a jump', k.trail.length === 1 && k.remaining.length === k.route.stars.length);
      tap(path[1]); await wait(300);
      q('.sk-daily').click();
      check('Star Knight: daily constellation', !!k.day && k.route.blocked.length > 0);
      await shot('stars', function () { return sky() && k.day && k.remaining.length > 0; });
      q('.sk-daily').click();
      check('Star Knight: resume a level', !k.day && k.trail.length === 2 && k.trail[1] === path[1]);
      for (var step = 2; step < path.length; step++) { await wait(280); tap(path[step]); }
      check('Star Knight: solve by tapping, save progress', k.done && JSON.parse(localStorage.getItem('simba-arcade')).stars.best === k.level);
      var atlas = q('.sk-atlas');
      if (atlas) atlas.click();
      check('Star Knight: saved route and five skies', q('.sk-collection[open] .sk-preview[data-earned=true] svg') && document.querySelectorAll('.sk-choices button').length === 5 && JSON.parse(localStorage.getItem('simba-arcade')).stars.charts.length > 0);
      var leaveAtlas = q('.sk-collection .sk-close');
      if (leaveAtlas) leaveAtlas.click();
      q('.sk-next').click();
      check('Star Knight: fresh route', !k.done && k.trail.length === 1 && k.route.path !== path);
      var beforeTrip = k.route, normalBest = k.best;
      q('.sk195-enter').click();
      await frames();
      var skyTrip = q('.sk195-dialog[open] .sk195-go');
      check('Expeditions: chart, four skies, three missions', !!skyTrip && document.querySelectorAll('.sk195-island').length === 4 && document.querySelectorAll('.sk195-step').length === 3);
      if (skyTrip) {
        q('.sk195-step[data-access=locked]').click();
        check('Expeditions: preview does not skip a locked mission', skyTrip.disabled && k.trip === -1);
        q('.sk195-step').click(); skyTrip.click();
        check('Expeditions: first beacon and legal destinations', k.trip === 0 && !!q('.sk195-marker') && k.moves.indexOf('c3') !== -1);
        tap('c3'); await wait(265);
        q('.sk195-exit').click();
        check('Expeditions: old board retained', k.route === beforeTrip && k.trip === -1);
        q('.sk195-enter').click(); q('.sk195-go').click();
        check('Expeditions: unfinished board retained', k.trip === 0 && k.trail.join('') === 'b1c3');
        tap('d5'); await wait(260); tap('f6'); await wait(295);
        check('Expeditions: completed flight', k.done && k.book.count() === 1 && !!q('.sk195-prize'));
        q('.sk-reset').click();
        tap('c3'); tap('e4'); tap('f6');
        check('Expeditions: second route saved without second award', k.done && !k.reward && k.book.rows(0).length === 2);
        q('.sk195-see').click();
        check('Expeditions: replay of two routes', document.querySelectorAll('.sk195-route').length === 2 && !!q('.sk195-track svg'));
        q('.sk195-close').click(); q('.sk-next').click();
        check('Expeditions: next mission', k.trip === 1 && k.route.budget === 4 && k.best === normalBest);
        q('.sk195-exit').click();
      }
      q('.sk-all').click();
      check('Star Knight: return to hub', await until(function () { return !q('.sk-sky') && q('.arc-hub [data-arc=coord]'); }, 3000));
    } else check('Star Knight opens', false, 'mode=' + mode() + ' hash=' + location.hash);
    var echoButton = q('.arc-hub [data-arc=echo]');
    if (echoButton) echoButton.click();
    var watching = await until(function () { return X() && X().sub === 'echo' && q('.echo-surface') && X().phase === 'watch'; }, 4500);
    check('Echo Moves: introduction', watching);
    if (watching) {
      var echo = X(), route = echo.route.path;
      var turn = await until(function () { return echo.phase === 'play'; }, 14000);
      check('Echo Moves: demonstration finishes', turn && route.length >= 3 && echo.index === 0);
      if (turn) {
        for (var i = 1; i < route.length; i++) { tap(route[i]); await wait(190); }
        var progress = JSON.parse(localStorage.getItem('simba-arcade') || '{}');
        check('Echo Moves: replay with taps and keep both records', echo.phase === 'won' && progress.echo && progress.echo.best >= echo.level && progress.stars && progress.stars.best > 0);
        var advance = q('button.echo-next'); if (advance) advance.click();
        check('Echo Moves: new pattern', echo.phase === 'watch' && echo.route.path !== route);
      }
      var leaveEcho = q('button.echo-all'); if (leaveEcho) leaveEcho.click();
      check('Echo Moves: leaving cancels the demonstration', await until(function () { return !q('.echo-surface') && q('.arc-hub [data-arc=stars]') && !q('[data-echo]'); }, 3500));
    }
    // the board's styles reached the squares (whether the phone really paints them, the screenshots show)
    var dark = q('#board-host .square.dark'), cs = dark ? getComputedStyle(dark) : null;
    check('the board squares have their colours', cs && (cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|rgb\(0, 0, 0\)/.test(cs.backgroundColor)), cs ? cs.backgroundImage.slice(0, 60) : 'no dark square');
    await privacyNotice(); // after all screenshot handshakes and gameplay checks
    check('no script errors', errors.length === 0, errors.slice(0, 3).join(' | '));
    out('DONE ' + pass + '/' + all);
  }
  addEventListener('load', function () { setTimeout(function () { run().catch(function (e) { out('FAIL the check itself ' + e); out('DONE ' + pass + '/' + (all + 1)); }); }, 1500); });
})();

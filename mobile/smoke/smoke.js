// The phone check: runs inside the real app (iPhone simulator, Android emulator) only in the build made with
// SIMBA_SMOKE=1 by .github/workflows/apps.yml, never in the app people install. It walks through the main screens
// and writes one line per check to the console, which the app passes to the phone's log:
//   SIMBA-SMOKE PASS <name> | SIMBA-SMOKE FAIL <name> <detail> | SIMBA-SMOKE SHOT <n> <name> | SIMBA-SMOKE DONE <pass>/<all>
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
  var shots = 0, shot = async function (name) { shots++; out('SHOT ' + shots + ' ' + name); await wait(5000); };
  var go = function (hash) { history.pushState(null, '', location.pathname + hash); dispatchEvent(new PopStateEvent('popstate')); };
  var q = function (s) { return document.querySelector(s); };
  var tap = function (sq) { var e = q('#board-host .square[data-square="' + sq + '"]'); if (e) e.click(); return !!e; };
  var moves = function () { return window.__simba.controller.chess.history().length; };
  async function play(level, label) {
    go('#play');
    if (!await until(function () { return q('label.choice input[value=' + level + ']'); }, 15000)) return check(label + ': level choice', false, 'no form');
    q('label.choice input[value=' + level + ']').click(); q('#simba-app button.primary.big[type=submit]').click();
    await until(function () { return window.__simba.controller && window.__simba.controller.chess; }, 10000);
    await wait(1200); tap('e2'); await wait(300); tap('e4');
    check(label + ': Simba answers the first move', await until(function () { return moves() >= 2; }, 45000), 'moves ' + (window.__simba.controller ? moves() : '?'));
  }
  async function run() {
    out('START ' + navigator.userAgent + ' wasm=' + (typeof WebAssembly));
    check('the game page is drawn', await until(function () { return q('#simba-app') && q('#simba-app').dataset.mode; }, 20000));
    check('the app knows it is the app', !!document.documentElement.dataset.app, document.documentElement.dataset.app);
    await shot('home');
    var P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
    if (P) { try { await P.set({key: 'smoke', value: 'ok'}); var r = await P.get({key: 'smoke'}); check('the app keeps its own copy of the progress', r && r.value === 'ok', JSON.stringify(r)); } catch (e) { check('the app keeps its own copy of the progress', false, String(e)); } }
    else check('the app keeps its own copy of the progress', false, 'no Preferences plugin');
    check('the phone tap is there', !!(window.Capacitor.Plugins.Haptics), 'no Haptics');
    await play('novice', 'beginner level'); await shot('game');
    await play('gm', 'Stockfish level'); await shot('stockfish');
    go('#daily'); var dok = await until(function () { return q('.question') && q('.question').textContent.length > 3; }, 45000);
    check('the puzzle of the day', dok, dok ? '' : 'mode=' + q('#simba-app').dataset.mode + ' hash=' + location.hash + ' head=' + ((q('#panel-head') || {}).textContent || '').slice(0, 60) + ' errors=' + errors.slice(0, 2).join(' | '));
    await shot('daily');
    go('#learn-knight'); check('a lesson', await until(function () { return q('#board-host .square'); }, 20000)); await shot('lesson');
    // «Город на доске»: the first level, solved with its own answer, on the phone's engine
    go('#city-L1');
    if (await until(function () { return q('.city-svg') && window.__simba.controller && window.__simba.controller.level; }, 20000)) {
      var c = window.__simba.controller; c.level.answer.forEach(function (a) { c.pick(a[1]); c.press(a[0]); });
      check('City on the Board: a level is won', await until(function () { return c.done; }, 5000));
      await shot('city');
    } else check('City on the Board: a level is won', false, 'the city did not open');
        // the board's styles reached the squares (whether the phone really paints them, the screenshots show)
    var dark = q('#board-host .square.dark'), cs = dark ? getComputedStyle(dark) : null;
    check('the board squares have their colours', cs && (cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|rgb\(0, 0, 0\)/.test(cs.backgroundColor)), cs ? cs.backgroundImage.slice(0, 60) : 'no dark square');
    check('no script errors', errors.length === 0, errors.slice(0, 3).join(' | '));
    out('DONE ' + pass + '/' + all);
  }
  addEventListener('load', function () { setTimeout(function () { run().catch(function (e) { out('FAIL the check itself ' + e); out('DONE ' + pass + '/' + (all + 1)); }); }, 1500); });
})();

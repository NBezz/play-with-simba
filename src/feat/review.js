// Part of the game loaded on demand: review (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
export default X => {
const {loadStockfish, $, CAP, Chess, MARK, POSE, announce, app, board, bot, clampEval, clearResult, encodeSet, explainBadText, explainText, gameId, h, head, ic, iso, lang, logStore, longDate, makeWorker, openingInfo, ownPositions, ownStore, panel, playWin, sanOf, setMode, severity, stockfishReviewer, stopReview, t, today, winKey, winStore, trainThemes, loadThemes, pick} = X;
function openReview(game) {
  stopReview(); clearResult(); board.clearArrows(); board.setTension(null);
  const moves = game.chess.history({verbose: true});
  if (!moves.length) return;
  const colour = game.colour;
  const fens = moves.map(m => m.before).concat(moves.at(-1).after);
  const N = fens.length;
  let revealNext = false;
  const evals = new Array(N).fill(null), best = new Array(N).fill(null);
  // the final position is judged by the rules, not the engine
  const end = new Chess(fens[N - 1]);
  if (end.isCheckmate()) evals[N - 1] = end.turn() === 'w' ? -CAP : CAP;
  else if (end.isGameOver()) evals[N - 1] = 0;
  const firstNo = +fens[0].split(' ')[5] || 1, firstWhite = fens[0].split(' ')[1] === 'w';
  const moveNo = k => firstNo + Math.floor((k + (firstWhite ? 0 : 1)) / 2);
  const forPlayer = w => colour === 'w' ? w : -w;
  let current = N - 1, moments = [];

  app.dataset.phase = 'review';
  const progress = h('p', {class: 'status review-progress', role: 'status'});
  const graphBox = h('div', {class: 'review-graph'});
  const caption = h('p', {class: 'review-pos', 'aria-live': 'polite'});
  const summary = h('p', {class: 'review-summary'});
  const list = h('ol', {class: 'review-moments'});
  head.replaceChildren(h('h2', {class: 'panel-title', text: t('reviewBtn')}), progress);
  const op = openingInfo(moves.map(m => m.from + m.to + (m.promotion || ''))), opening = op?.name;
  // coach Simba gives the verdict in a speech bubble beside him
  const coach = h('div', {class: 'review-coach'}, h('img', {src: POSE('coach'), alt: '', width: 300, height: 300}), summary);
  panel.replaceChildren(graphBox, caption, coach, opening ? h('div', {class: 'review-opening'}, ic('book'), h('span', {}, h('strong', {text: t('opening') + ': ' + opening}), op.eco ? h('small', {dir: 'ltr', text: op.eco + (op.full && op.full !== opening ? ' · ' + op.full : '')}) : '', op.idea ? h('span', {class: 'opening-idea', text: t('openingIdea') + ' ' + op.idea}) : '')) : '', h('h3', {class: 'review-key', text: t('reviewKey')}), list,
    h('p', {class: 'fine', text: t(bot.sf?.worker ? 'reviewNoteSF' : 'reviewNote')}),
    // any game can be re-checked by Stockfish: it loads on request (about 2 MB) and the review starts over, deeper
    bot.sf?.worker ? '' : h('button', {type: 'button', class: 'ctl wide sf-review', onclick: async e => {
      const btn = e.currentTarget; btn.disabled = true; btn.classList.add('loading');
      const label = btn.querySelector('.sf-label');
      try {
        const {stockfish} = await loadStockfish();
        stockfish.onProgress = p => { label.textContent = t('sfReviewLoading', {p}); btn.style.setProperty('--load', p + '%'); };
        await stockfish.start();
        bot.sf = stockfish;
        if (X.controller === game) openReview(game);
      } catch { btn.disabled = false; btn.classList.remove('loading'); label.textContent = t('sfReviewFailed'); }
    }}, ic('chart'), h('span', {class: 'sf-label', text: t('sfReviewBtn')})));
  const prevBtn = h('button', {type: 'button', class: 'ctl', 'aria-label': t('reviewPrev'), onclick: () => { stopPlay(); show(current - 1); }}, ic('chevronPrev'));
  const nextBtn = h('button', {type: 'button', class: 'ctl', 'aria-label': t('reviewNext'), onclick: () => { stopPlay(); show(current + 1); }}, ic('chevronNext'));
  // replay: the whole game again, move by move, with the board's own animations
  let playing = 0;
  const playBtn = h('button', {type: 'button', class: 'ctl review-play', onclick: () => playing ? stopPlay() : startPlay()});
  const paintPlay = () => { playBtn.replaceChildren(ic(playing ? 'pause' : 'play'), h('span', {class: 'full'}, t(playing ? 'reviewPause' : 'reviewPlay'))); playBtn.setAttribute('aria-pressed', String(!!playing)); };
  function stopPlay() { clearInterval(playing); playing = 0; paintPlay(); }
  function startPlay() {
    if (current >= N - 1) show(0);
    playing = setInterval(() => { if (!document.contains(playBtn) || current >= N - 1) { stopPlay(); return; } show(current + 1); }, 1100);
    paintPlay();
  }
  paintPlay();
  // the film: the game plays by itself under cinema bars, and the camera leans in on the moments that decided it
  let film = null;
  const filmBtn = h('button', {type: 'button', class: 'ctl wide review-film', onclick: () => film ? endFilm() : startFilm()}, ic('film'), h('span', {text: t('filmBtn')}));
  coach.after(filmBtn);
  function endFilm() { if (!film) return; film.stop = true; film.el.classList.add('out'); const el = film.el; setTimeout(() => el.remove(), 450); film = null; X.stopFilm = null; board.zoomTo(null); delete app.dataset.film; }
  async function startFilm() {
    stopPlay();
    const cap = h('p', {class: 'film-cap'});
    const el = h('div', {class: 'film'}, h('i', {class: 'film-bar top'}), h('div', {class: 'film-bar bottom'}, cap, h('button', {type: 'button', class: 'film-stop', 'aria-label': t('filmStop'), title: t('filmStop'), onclick: endFilm}, ic('pause'))));
    document.body.append(el); app.dataset.film = '1';
    const me = film = {el, stop: false}; X.stopFilm = endFilm;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('#board-host').scrollIntoView({block: 'center', behavior: calm ? 'auto' : 'smooth'});
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const alive = () => !me.stop && document.contains(filmBtn);
    const key = new Map(moments.map(m => [m.k, m]));
    const sides = colour === 'w' ? [t('you'), t('simba')] : [t('simba'), t('you')];
    show(0); cap.replaceChildren(h('b', {class: 'big', text: t('filmTitle', {w: sides[0], b: sides[1]})}), opening ? h('span', {text: ' · ' + opening}) : '');
    await wait(1600);
    for (let k = 0; k < moves.length && alive(); k++) {
      const m = moves[k], mom = key.get(k), last = k === moves.length - 1;
      const big = !!mom || last || m.san.includes('#') || (m.captured && 'qr'.includes(m.captured)) || !!m.promotion;
      if (big && !calm) { board.zoomTo(m.to); await wait(700); if (!alive()) break; }
      show(k + 1);
      cap.replaceChildren(h('b', {class: (big ? 'big ' : '') + (mom ? mom.kind : last ? 'final' : ''), text: moveNo(k) + (m.color === 'w' ? '. ' : '… ') + iso(m.san) + (mom ? ' ' + MARK[mom.kind] : '')}), mom ? h('span', {text: ' ' + t(mom.kind)}) : '');
      await wait(big ? 1900 : 640);
      if (big && !calm && alive()) { board.zoomTo(null); await wait(380); }
    }
    if (film === me) { await wait(1100); if (film === me) endFilm(); }
  }
  $('#board-controls').replaceChildren(prevBtn, playBtn, nextBtn,
    h('button', {type: 'button', class: 'ctl', onclick: () => { stopReview(); game.showSetup(); }}, ic('plus'), h('span', {class: 'full'}, t('newGame')), h('span', {class: 'short', 'aria-hidden': 'true'}, t('newShort'))));

  function draw() {
    const W = 600, H = 170, mid = H / 2;
    const xs = i => N > 1 ? 8 + (W - 16) * i / (N - 1) : W / 2;
    const ys = w => mid - (mid - 10) * Math.tanh(forPlayer(w) / 450);
    const known = evals.map((e, i) => [i, e]).filter(([, e]) => e !== null);
    let line = '', area = '';
    if (known.length) {
      line = known.map(([i, e], j) => (j ? 'L' : 'M') + xs(i).toFixed(1) + ' ' + ys(e).toFixed(1)).join(' ');
      area = `M${xs(known[0][0]).toFixed(1)} ${mid} ` + known.map(([i, e]) => 'L' + xs(i).toFixed(1) + ' ' + ys(e).toFixed(1)).join(' ') + ` L${xs(known.at(-1)[0]).toFixed(1)} ${mid} Z`;
    }
    const reveal = revealNext; revealNext = false;
    const dots = moments.map((m, j) => `<circle class="rv-dot ${m.kind}" style="--i:${j}" cx="${xs(m.k + 1).toFixed(1)}" cy="${ys(evals[m.k + 1]).toFixed(1)}" r="7"/>`).join('');
    graphBox.innerHTML = `<svg viewBox="0 0 ${W} ${H}"${reveal ? ' class="reveal"' : ''} role="img" aria-label="${t('reviewGraph')}" preserveAspectRatio="none">
      <defs><clipPath id="rv-up"><rect x="0" y="0" width="${W}" height="${mid}"/></clipPath><clipPath id="rv-down"><rect x="0" y="${mid}" width="${W}" height="${mid}"/></clipPath>
      <linearGradient id="rv-g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3de0ff" stop-opacity=".85"/><stop offset="1" stop-color="#3de0ff" stop-opacity=".15"/></linearGradient>
      <linearGradient id="rv-g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3d8b" stop-opacity=".15"/><stop offset="1" stop-color="#ff3d8b" stop-opacity=".85"/></linearGradient></defs>
      <rect class="rv-bg" x="0" y="0" width="${W}" height="${H}" rx="10"/>
      <path d="${area}" fill="url(#rv-g1)" clip-path="url(#rv-up)"/><path d="${area}" fill="url(#rv-g2)" clip-path="url(#rv-down)"/>
      <line class="rv-mid" x1="0" y1="${mid}" x2="${W}" y2="${mid}"/>
      <path class="rv-line" d="${line}" pathLength="1"/>
      <line class="rv-cursor" x1="${xs(current)}" y1="4" x2="${xs(current)}" y2="${H - 4}"/>
      ${dots}</svg>
      <span class="rv-label up">${t('reviewYou')}</span><span class="rv-label down">${t('simba')}</span>`;
    const svg = graphBox.querySelector('svg');
    svg.onclick = e => { stopPlay(); const r = svg.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width; show(Math.round(fx * (N - 1))); };
  }
  function show(i, moment = null) {
    i = Math.max(0, Math.min(N - 1, i)); current = i;
    const c = new Chess(fens[i]);
    board.set({chess: c, orientation: colour, interactive: false, last: i > 0 ? {from: moves[i - 1].from, to: moves[i - 1].to} : null});
    board.clearArrows();
    if (moment) {
      board.arrow(moves[i].from, moves[i].to, {colour: '#ff4d4d'});
      if (best[i]) { board.arrow(best[i].slice(0, 2), best[i].slice(2, 4), {colour: '#3dff9a', keep: true}); board.ghost(best[i].slice(0, 2), best[i].slice(2, 4)); }
    }
    const e = evals[i];
    if (e !== null) game.showEval(forPlayer(e));
    const label = i === 0 ? t('reviewStart') : t('reviewAfter', {move: iso(moveNo(i - 1) + (moves[i - 1].color === 'b' ? '… ' : '. ') + moves[i - 1].san)}) + (i === N - 1 ? ' · ' + t('reviewEnd') : '');
    caption.replaceChildren(h('strong', {text: label}), e !== null ? h('span', {class: 'rv-score', text: ' ' + (forPlayer(e) >= 0 ? '+' : '−') + (Math.abs(forPlayer(e)) / 100).toFixed(1)}) : '',
      moment ? h('small', {text: ' ' + t('reviewArrows')}) : '');
    if (moment && best[i]) {
      // in words: what the suggested move does and what was wrong with the move played
      const good = explainText(fens[i], best[i], lang), wrong = explainBadText(fens[i], moves[i].from + moves[i].to + (moves[i].promotion || ''), lang);
      if (wrong) caption.append(h('span', {class: 'rv-why bad'}, h('b', {text: iso(moves[i].san) + ' '}), wrong));
      if (good) caption.append(h('span', {class: 'rv-why good'}, h('b', {text: iso(sanOf(fens[i], best[i])) + ' '}), good));
      // the idea of this moment, to practise on puzzles from real games (v177)
      const ths = trainThemes(fens[i], best[i], moves[i].from + moves[i].to + (moves[i].promotion || ''));
      if (ths.length) loadThemes().then(d => { const k = ths.filter(th => d?.info[th]).slice(0, 2); if (current !== i || !k.length || caption.querySelector('.rv-train')) return;
        caption.append(h('button', {type: 'button', class: 'ctl rv-train', onclick: () => { stopPlay(); stopReview(); setMode('daily', {puzzle: {themes: k}}); }}, ic('hint'), t('trainThis', {theme: k.map(th => pick(d.info[th].name, lang)).join(', ')}))); }).catch(() => {});
    }
    prevBtn.disabled = i === 0; nextBtn.disabled = i === N - 1;
    list.querySelectorAll('button').forEach(b => b.classList.toggle('active', +b.dataset.k === i && !!moment));
    draw();
  }
  function finish() {
    // the finished graph draws itself in once, then the decisive moments pop up on it
    revealNext = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    moments = [];
    let counts = {blunder: 0, mistake: 0, inaccuracy: 0};
    for (let k = 0; k < moves.length; k++) {
      if (moves[k].color !== colour || evals[k] === null || evals[k + 1] === null) continue;
      const before = forPlayer(evals[k]), after = forPlayer(evals[k + 1]);
      // already winning by a mile and still winning: not worth flagging
      if (before > 900 && after > 600) continue;
      const loss = before - after;
      const kind = severity(loss);
      if (!kind || !best[k] || best[k] === moves[k].from + moves[k].to + (moves[k].promotion || '')) continue;
      counts[kind]++;
      moments.push({k, kind, loss});
    }
    coach.classList.add('done');
    summary.textContent = moments.length ? t('reviewSummary', {b: counts.blunder, m: counts.mistake, i: counts.inaccuracy}) : t('reviewClean');
    const top = moments.slice().sort((a, b) => b.loss - a.loss).slice(0, 5).sort((a, b) => a.k - b.k);
    list.replaceChildren(...top.map(m => h('li', {}, h('button', {type: 'button', class: 'rv-moment ' + m.kind, 'data-k': m.k, onclick: () => { stopPlay(); show(m.k, m); }},
      h('b', {text: t(m.kind) + ' ' + MARK[m.kind]}),
      h('span', {text: t('reviewMoment', {n: moveNo(m.k) + (moves[m.k].color === 'b' ? '…' : ''), played: iso(moves[m.k].san), best: iso(sanOf(fens[m.k], best[m.k]))})}),
      h('small', {text: t('reviewLoss', {p: (Math.min(m.loss, 900) / 100).toFixed(1)})})))));
    if (!top.length) list.previousElementSibling.hidden = true;
    progress.replaceChildren();
    // for the coach's summary: how many of the player's errors left a piece to be taken, how many missed a blow
    const serious = moments.filter(m => m.kind !== 'inaccuracy');
    logStore.review(gameId(moves), {b: counts.blunder, m: counts.mistake,
      hung: serious.filter(m => best[m.k + 1] && sanOf(fens[m.k + 1], best[m.k + 1]).includes('x')).length,
      missed: serious.filter(m => /[x+#]/.test(sanOf(fens[m.k], best[m.k]))).length});
    // Simba's own slips (he plays like a person now): did the player punish them?
    const slips = [];
    for (let k = 0; k + 1 < moves.length; k++) {
      if (moves[k].color === colour || evals[k] === null || evals[k + 1] === null) continue;
      const before = -forPlayer(evals[k]), after = -forPlayer(evals[k + 1]);
      if (before - after < 300 || before < -900) continue;
      const punished = evals[k + 2] !== null && forPlayer(evals[k + 2]) >= forPlayer(evals[k + 1]) - 120;
      slips.push({k, punished, loss: before - after});
    }
    if (slips.length) {
      const no = j => moveNo(j) + (moves[j].color === 'b' ? '…' : '.');
      list.after(h('section', {class: 'slips'}, h('h3', {class: 'review-key', text: t('slipsTitle')}),
        h('ol', {class: 'review-moments'}, ...slips.sort((a, b) => b.loss - a.loss).slice(0, 3).sort((a, b) => a.k - b.k).map(sl => h('li', {}, h('button', {type: 'button', class: 'rv-moment slip' + (sl.punished ? ' punished' : ''), 'data-k': sl.k + 1, onclick: () => {
          stopPlay(); show(sl.k + 1);
          const b = best[sl.k + 1], mine = moves[sl.k + 1];
          if (!sl.punished && mine) board.arrow(mine.from, mine.to, {colour: '#ff4d4d'});
          if (b) { board.arrow(b.slice(0, 2), b.slice(2, 4), {colour: '#3dff9a', keep: true}); if (!sl.punished) board.ghost(b.slice(0, 2), b.slice(2, 4)); }
        }},
          h('b', {text: t(sl.punished ? 'slipPunished' : 'slipMissed')}),
          h('span', {text: t('slipLine', {n: no(sl.k), san: iso(moves[sl.k].san)}) + ' ' + (sl.punished
            ? t('slipYou', {move: iso(no(sl.k + 1) + moves[sl.k + 1].san)})
            : best[sl.k + 1] ? t('slipBest', {move: iso(no(sl.k + 1) + sanOf(fens[sl.k + 1], best[sl.k + 1]))}) : '')})))))));
    }
    // a game the player was winning and did not win: the last such position goes to "Finish the won game"
    const end = new Chess(fens[N - 1]), won = end.isCheckmate() && end.turn() !== colour;
    if (!won && !game.from?.win) {
      let k = -1;
      for (let j = 0; j < moves.length; j++) if (moves[j].color === colour && evals[j] !== null && forPlayer(evals[j]) >= 500 && forPlayer(evals[j]) < 20000) k = j;
      if (k >= 0) {
        winStore.addOwn(fens[k], colour);
        list.after(h('section', {class: 'own-card win-card'}, h('h3', {}, ic('medal'), t('winCard')), h('p', {text: t('winCardLead', {n: moveNo(k)})}),
          h('button', {type: 'button', class: 'ctl strong', onclick: () => { stopReview(); playWin(fens[k], colour, t('winLabel', {name: t('winOwn', {d: longDate(today(), false)})}), winKey(fens[k])); }}, ic('next'), t('winPlay'))));
      }
    }
    // the player's own mistakes become puzzles (a set in the diary, solved like the coach's homework)
    const own = ownPositions(moments, fens, best, evals, forPlayer);
    if (own.length) {
      const code = encodeSet({title: t('ownTitle', {d: longDate(today(), false)}), date: today(), positions: own});
      ownStore.add({code, date: today(), n: own.length});
      list.after(h('section', {class: 'own-card'}, h('h3', {}, ic('hint'), t('ownCard')), h('p', {text: t('ownLead', {n: own.length})}),
        h('button', {type: 'button', class: 'ctl strong', onclick: () => { stopReview(); setMode('hw', {puzzle: 'link:' + code}); }}, ic('next'), t('ownSolve'))));
    }
    // the ideas the game's moments were about, three puzzles each from the Lichess set at the player's level (v177)
    const ideas = [];
    for (const m of top.slice().sort((a, b) => b.loss - a.loss)) for (const th of trainThemes(fens[m.k], best[m.k], moves[m.k].from + moves[m.k].to + (moves[m.k].promotion || ''))) if (!ideas.includes(th)) ideas.push(th);
    if (ideas.length) loadThemes().then(d => {
      const known = ideas.filter(th => d?.info[th]).slice(0, 3);
      if (!known.length || !document.contains(list)) return;
      list.after(h('section', {class: 'train-card'}, h('h3', {}, ic('hint'), t('trainCard')), h('p', {text: t('trainLead')}),
        h('ul', {class: 'train-ideas'}, ...known.map(th => h('li', {}, h('strong', {text: pick(d.info[th].name, lang)}), ' ', h('small', {text: pick(d.info[th].what, lang)})))),
        h('button', {type: 'button', class: 'ctl strong', onclick: () => { stopPlay(); stopReview(); setMode('daily', {puzzle: {themes: known}}); }}, ic('next'), t('trainThis', {theme: known.map(th => pick(d.info[th].name, lang)).join(', ')}))));
    }).catch(() => {});
    show(top.length ? top[0].k : N - 1, top[0] || null);
  }
  const todo = fens.map((f, i) => i).filter(i => evals[i] === null);
  progress.textContent = t('reviewWorking', {n: 0, total: todo.length});
  draw(); show(N - 1);
  // after a Grandmaster game Stockfish is already loaded: it reviews the game instead of Simba's own engine
  X.reviewWorker = bot.sf?.worker ? stockfishReviewer(bot.sf) : makeWorker();
  const id = Date.now();
  let done = 0;
  X.reviewWorker.onmessage = ({data}) => {
    if (data.id !== id) return;
    if (data.type === 'done') { stopReview(); finish(); return; }
    const i = todo[data.i];
    if (data.score !== null) {
      const stm = fens[i].split(' ')[1];
      evals[i] = clampEval(stm === 'w' ? data.score : -data.score);
      best[i] = data.move;
    }
    done++;
    progress.textContent = t('reviewWorking', {n: done, total: todo.length});
    if (done % 4 === 0 || done === todo.length) draw();
  };
  X.reviewWorker.postMessage({type: 'review', id, fens: todo.map(i => fens[i])});
  announce(t('reviewBtn'));
}


return {openReview};
};

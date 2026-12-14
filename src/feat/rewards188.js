// Mobile daily collection. The same distinct dates that earned city residents
// are already backed up and merged between devices. No second wallet or timer.
export const titles = [
  ['Pawn', 'Пешка', 'רגלי', 'Pion'],
  ['Knight', 'Конь', 'פרש', 'Cavalier'],
  ['Bishop', 'Слон', 'רץ', 'Fou'],
  ['Rook', 'Ладья', 'צריח', 'Tour'],
  ['Queen', 'Ферзь', 'מלכה', 'Dame'],
  ['King', 'Король', 'מלך', 'Roi']
];
const tips = [
  ['Pawns move forward and capture diagonally.', 'Пешки идут вперёд, а бьют наискосок.', 'רגלים נעים קדימה ומכים באלכסון.', 'Le pion avance tout droit et prend en diagonale.'],
  ['A knight can jump over other pieces.', 'Конь умеет перепрыгивать через фигуры.', 'הפרש יכול לדלג מעל כלים אחרים.', 'Le cavalier peut sauter par-dessus les autres pièces.'],
  ['A bishop always stays on one colour.', 'Слон всегда остаётся на клетках одного цвета.', 'הרץ נשאר תמיד על משבצות מאותו צבע.', 'Le fou reste toujours sur la même couleur.'],
  ['Rooks move along ranks and files.', 'Ладья ходит по горизонтали и вертикали.', 'הצריח נע לאורך שורות וטורים.', 'La tour se déplace en ligne ou en colonne.'],
  ['A queen moves like a rook or a bishop.', 'Ферзь ходит как ладья или слон.', 'המלכה נעה כמו צריח או רץ.', 'La dame se déplace comme une tour ou un fou.'],
  ['Two kings can never stand side by side.', 'Короли никогда не стоят на соседних клетках.', 'שני המלכים לא יכולים לעמוד על משבצות סמוכות.', 'Les deux rois ne peuvent jamais se toucher.']
];
const tiers = [
  ['Bronze', 'Бронза', 'ארד', 'Bronze'],
  ['Silver', 'Серебро', 'כסף', 'Argent'],
  ['Gold', 'Золото', 'זהב', 'Or']
];
const text = {
  title: ['Daily badges', 'Значки дня', 'תגים יומיים', 'Badges du jour'],
  rules: ['Solve the daily puzzle for a badge. Hints are fine. Skipping a day keeps your badges.', 'Реши задачу дня и получи значок. Подсказки разрешены. При пропуске дня значки сохраняются.', 'פתרו את החידה היומית וקבלו תג. מותר להיעזר ברמזים. גם אם דילגתם על יום, התגים נשמרים.', 'Résous le défi du jour pour gagner un badge. Tu peux utiliser des indices et garder tes badges même si tu sautes un jour.'],
  viewed: ['Solution viewed. A new challenge comes tomorrow.', 'Решение открыто. Новое испытание будет завтра.', 'הפתרון הוצג. מחר יחכה לך אתגר חדש.', 'Solution affichée. Nouveau défi demain.'],
  won: ['Badge earned today!', 'Значок дня получен!', 'קיבלת תג היום!', 'Badge du jour obtenu !'],
  full: ['Collection complete!', 'Вся коллекция собрана!', 'האוסף הושלם!', 'Collection complète !'],
  play: ['Play today’s puzzle', 'Решить задачу дня', 'לחידה היומית', 'Défi du jour'],
  next: ['Next', 'Дальше', 'הבא', 'À suivre'],
  locked: ['Locked', 'Пока закрыт', 'נעול', 'Verrouillé'],
  owned: ['Collected', 'Получен', 'נאסף', 'Obtenu'],
  close: ['Close', 'Закрыть', 'סגירה', 'Fermer']
};
const tr = lang => a => (typeof a === 'string' ? text[a] : a)[{en:0,ru:1,he:2,fr:3}[lang] ?? 0];
const SIZE = titles.length, TOTAL = SIZE * tiers.length;
const valid = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
export function badgeProgress(day, days, rec) {
  const dates = new Set(Array.isArray(days) ? days.filter(valid) : []);
  if (valid(rec?.lastSolved)) dates.add(rec.lastSolved);
  const count = Math.min(TOTAL, dates.size);
  const won = dates.has(day), viewed = !won && rec?.day === day && rec?.state === 'revealed';
  // Keep today's prize in view after solving, even across a tier boundary.
  const focus = Math.max(0, Math.min(TOTAL - 1, count - (won ? 1 : 0)));
  return {count, won, viewed, focus, full:count === TOTAL, gained:won && dates.size <= TOTAL};
}
function progress(day) {
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  return badgeProgress(day, read('simba-city-earn')?.days, read('simba-daily'));
}

// Six enamel pins. Each metal has a rim, a polished facet and an inset bevel.
// No document-wide SVG ids, external paints or fonts.
const metal = [['#f89a64','#ffe0a3','#b74837'],['#aed1ec','#f3ffff','#6074a9'],['#ffca46','#fffab9','#ce6b22']];
const enamel = [['#0ca894','#85ffcb'],['#3879ed','#8cecff'],['#8443d5','#e3adff'],['#e35435','#ffb65f'],['#cf2779','#ff97d4'],['#5141cf','#9b9bff']];
const shapes = [
  '<path d="M34 66Q45 58 44 48H39Q36 48 37 43L41 41A12 12 0 1 1 59 41L63 43Q64 48 61 48H56Q55 58 66 66Z"/><path d="M44 47H56" fill="none"/>',
  '<path d="M34 66Q35 57 48 48L48 43L37 50L29 45L41 29L40 20L51 26Q74 26 67 66Z"/><path d="M51 26Q62 34 61 49M42 37L45 36M34 44L35 43" fill="none"/>',
  '<path d="M33 66L43 54Q31 46 40 35L50 23L61 36Q69 47 57 54L67 66Z"/><path d="M44 31L51 40M40 54H60" fill="none"/><circle cx="50" cy="22" r="4"/>',
  '<path d="M32 66L39 56L40 42L31 38V25H39V32H46V25H54V32H61V25H69V38L60 42L61 56L68 66Z"/><path d="M40 42H60M39 56H61" fill="none"/>',
  '<path d="M36 65L28 34L41 45L50 26L59 45L72 34L64 65Z"/><path d="M35 56Q50 52 65 56" fill="none"/><circle cx="28" cy="33" r="4"/><circle cx="50" cy="25" r="4"/><circle cx="72" cy="33" r="4"/>',
  '<path d="M50 19V34M44 24H56M35 64L30 44Q31 30 45 36L50 41L55 36Q69 30 70 44L65 64Z"/><path d="M35 56Q50 50 65 56M50 41V51" fill="none"/>'
];
function art(index) {
  const i = index % SIZE, tier = Math.floor(index / SIZE);
  const [rim, shine, shadow] = metal[tier], [gem, flash] = enamel[i];
  return '<svg viewBox="0 0 100 100" focusable="false" aria-hidden="true">' +
    '<path fill="'+shadow+'" stroke="#201335" stroke-linejoin="round" stroke-width="4" d="M9 22L50 5L91 22V58Q91 75 50 96Q9 75 9 58Z"/>' +
    '<path fill="'+rim+'" d="M9 22L50 5L91 22V51Q91 70 50 91Q9 70 9 51Z"/>' +
    '<path fill="'+shine+'" d="M9 22L50 5L91 22L50 14L15 28L9 52Z"/>' +
    '<path fill="'+gem+'" stroke="#33204f" stroke-width="3" d="M18 28L50 15L82 28V51Q82 65 50 81Q18 65 18 51Z"/>' +
    '<path fill="'+flash+'" opacity=".7" d="M20 30L50 17L80 30L62 37L50 78L37 42L20 54Z"/>' +
    '<path fill="#231141" opacity=".32" d="M20 51L50 69L80 51Q80 64 50 79Q20 64 20 51Z"/>' +
    '<g stroke="#2c174c" fill="'+shine+'" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">'+shapes[i]+
    '<path fill="'+rim+'" d="M34 61H66L70 68H30Z"/></g>' +
    Array.from({length:tier + 1},(_,n)=>'<path fill="'+shine+'" transform="translate('+(50+12*n-6*tier)+' '+(80-3*Math.abs(2*n-tier))+')" d="M0-5L2-2L5 0L2 2L0 5L-2 2L-5 0L-2-2Z"/>').join('') +
    '<path fill="#fff" d="M17 11L19 20L27 22L19 24L17 33L15 24L7 22L15 20Z"/></svg>';
}
function icon(h, i) {
  const pin = h('span', {class:'rw188-gem', 'aria-hidden':'true'});
  pin.innerHTML = art(i);
  return pin;
}
const number = (h, n) => h('bdi', {dir:'ltr', text:n + '/' + TOTAL});
function gallery({h, lang, today, setMode}, activeDay) {
  if (document.querySelector('.rw188-gallery[open]')) return;
  const t = tr(lang), day = today(), p = progress(day);
  const dlg = h('dialog', {class:'rw188-gallery', dir:lang === 'he' ? 'rtl' : 'ltr', 'aria-label':t('title')});
  const close = () => { dlg.close?.(); dlg.remove(); };
  const menu = h('div', {class:'rw188-tiers'}), grid = h('div', {class:'rw188-grid'});
  const detail = h('p', {class:'rw188-tip', 'aria-live':'polite'});
  const select = i => {
    const tier = Math.floor(i / SIZE);
    const describe = j => {
      for (const b of grid.children) b.setAttribute('aria-pressed', String(+b.dataset.badge === j));
      detail.replaceChildren(h('strong', {text:t(titles[j % SIZE]) + ' · ' + t(j < p.count ? 'owned' : j === p.count ? 'next' : 'locked')}),
        h('span', {text:t(tips[j % SIZE])}));
    };
    for (const b of menu.children) b.setAttribute('aria-pressed', String(+b.dataset.tier === tier));
    grid.replaceChildren(...titles.map((a,k) => {
      const j = tier * SIZE + k, state = j < p.count ? 'owned' : j === p.count ? 'next' : 'locked';
      return h('button', {type:'button', class:'rw188-pin', 'data-badge':j, 'data-state':state,
        'aria-label':t(a) + ', ' + t(state), onclick:() => describe(j)},
        icon(h,j), h('span', {text:t(a)}));
    }));
    describe(i);
  };
  menu.append(...tiers.map((a,k) => h('button',{type:'button', 'data-tier':k, text:t(a),
    onclick:() => select(Math.min((k+1)*SIZE-1,Math.max(k*SIZE,p.focus)))})));
  select(p.focus);
  dlg.append(h('header', {}, h('h2', {text:t('title')}), number(h,p.count)),
    h('p', {class:'rw188-rules', text:t(p.full ? 'full' : p.viewed ? 'viewed' : 'rules')}),
    menu, grid, detail,
    h('footer', {}, h('button',{type:'button', class:'rw188-close', onclick:close, text:t('close')}),
      ...(!activeDay || activeDay !== day ? [h('button', {type:'button', class:'rw188-go', text:t('play'), onclick:() => { close(); setMode('daily'); }})] : [])));
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  document.body.append(dlg);
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
}
export function rewardButton(ctx, {day, feedback, earned = false} = {}) {
  const {h,lang,today} = ctx, t = tr(lang);
  const button = h('button',{type:'button', class:'rw188-btn ' + (day ? 'rw188-day' : 'rw188-home'),
    'aria-haspopup':'dialog', onclick:() => gallery(ctx, day)});
  const paint = () => {
    const p = progress(day || today()), n = p.count, i = p.focus;
    button.dataset.earned = String(!!(earned && p.gained));
    button.setAttribute('aria-label', [t('title'), n+'/'+TOTAL, t(p.full ? 'full' : p.won ? 'won' : p.viewed ? 'viewed' : 'next'), t(tiers[Math.floor(i/SIZE)]), t(titles[i%SIZE])].join(', '));
    button.replaceChildren(icon(h,i), ...(day ? [] : [h('span',{class:'rw188-label',text:t('title')})]), number(h,n));
  };
  paint();
  if (day) {
    if (earned) {
      const p = progress(day);
      if (p.gained) feedback?.append(h('p', {class:'rw188-won', text:p.full ? t('full') :
        t('won') + ' ' + t(titles[p.focus % SIZE]) + ' · ' + t(tiers[Math.floor(p.focus/SIZE)])}));
    }
    // Home stays mounted as the player switches between game modes.
    document.querySelector('.rw188-home')?.refreshBadges?.();
  } else button.refreshBadges = paint;
  return button;
}

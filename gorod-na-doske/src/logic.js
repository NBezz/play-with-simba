/* Город на доске — правила. Одинаковы в браузере и в проверочном решателе (node).
   © 2026 амута «Цамерет аШивьон» (צמרת השוויון, ע״ר), Ашдод · шахматный клуб «Цамерет-Дюна». */
(function (root) {
  const N = 8;
  // кто делает игру: подписи в городе и на странице берутся отсюда
  const BRAND = Object.freeze({ org: 'Цамерет аШивьон', orgHe: 'צמרת השוויון', club: 'Цамерет-Дюна', school: 'Цамерет', city: 'Ашдод',
    he: Object.freeze({ org: 'צמרת השוויון', orgHe: 'צמרת השוויון', club: 'צמרת-דונה', school: 'צמרת', city: 'אשדוד' }),
    en: Object.freeze({ org: 'Tsameret HaShivyon', orgHe: 'צמרת השוויון', club: 'Tsameret-Duna', school: 'Tsameret', city: 'Ashdod' }) });
  // тип здания → фигура, нужда, цена
  const KINDS = {
    H: { piece: 'P', need: null,    name: 'Дом',            cost: 5 },
    K: { piece: 'K', need: 'food',  name: 'Кафе',           cost: 8 },
    N: { piece: 'N', need: 'sport', name: 'Скейт-площадка', cost: 10 },
    B: { piece: 'B', need: 'know',  name: 'Библиотека',     cost: 12 },
    R: { piece: 'R', need: 'sport', name: 'Скалодром',      cost: 14 },
    Q: { piece: 'Q', need: 'fest',  name: 'Стадион',        cost: 0, ideas: 3 },
    T: { piece: null, need: null,   name: 'Дерево',         cost: 0 }
  };
  const KING = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const KNIGHT = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
  const DIAG = [[1,1],[1,-1],[-1,1],[-1,-1]];
  const ORTH = [[1,0],[-1,0],[0,1],[0,-1]];
  const inB = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const key = (x, y) => x + ',' + y;

  // board: Map key -> {k, x, y, ramp?, wc?, style?}
  function cover(board, b) {
    const out = [];
    const step = (dirs) => dirs.forEach(([dx, dy]) => { const x = b.x + dx, y = b.y + dy; if (inB(x, y)) out.push([x, y]); });
    const ray = (dirs) => dirs.forEach(([dx, dy]) => {
      let x = b.x + dx, y = b.y + dy;
      while (inB(x, y)) { out.push([x, y]); if (board.has(key(x, y))) break; x += dx; y += dy; }
    });
    const p = KINDS[b.k].piece;
    if (p === 'K') step(KING);
    else if (p === 'N') step(KNIGHT);
    else if (p === 'B') ray(DIAG);
    else if (p === 'R') ray(ORTH);
    else if (p === 'Q') { ray(DIAG); ray(ORTH); }
    return out;
  }

  // счастье домов: нужды {food, sport, know} + праздник (стадион) + вид на море (8-я горизонталь)
  function evaluate(board) {
    const houses = new Map();
    for (const b of board.values()) if (b.k === 'H') houses.set(key(b.x, b.y), { b, needs: new Set(), fest: false });
    for (const b of board.values()) {
      const need = KINDS[b.k].need; if (!need) continue;
      for (const [x, y] of cover(board, b)) {
        const h = houses.get(key(x, y)); if (!h) continue;
        if (h.b.wc && !b.ramp) continue;           // жителю на коляске нужен пандус
        if (need === 'fest') h.fest = true; else h.needs.add(need);
      }
    }
    const res = [];
    for (const h of houses.values()) {
      const sea = h.b.y === N - 1;
      const happy = h.needs.size + (h.fest ? 1 : 0) + (sea ? 1 : 0);
      res.push({ x: h.b.x, y: h.b.y, wc: !!h.b.wc, needs: [...h.needs], fest: h.fest, sea, happy, level: happy >= 3 ? 3 : happy >= 2 ? 2 : 1 });
    }
    return res;
  }

  function goalMet(level, board) {
    const ev = evaluate(board);
    if (level.goal.type === 'all') return ev.length > 0 && ev.every(h => h.happy >= level.goal.min);
    return false;
  }

  function boardFrom(list) {
    const m = new Map();
    for (const o of list) m.set(key(o.x, o.y), Object.assign({}, o));
    return m;
  }

  const api = { N, BRAND, KINDS, cover, evaluate, goalMet, boardFrom, key, inB };
  if (typeof module !== 'undefined') module.exports = api; else root.BC = api;
})(this);

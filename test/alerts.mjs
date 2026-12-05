// The threat map (src/alerts.js) on small positions.
import {Chess} from 'chess.js';
import {alertsFor} from '../src/alerts.js';
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } else console.log('ok  ', msg); };
const at = (fen, me) => Object.fromEntries(alertsFor(new Chess(fen), me));
// a white knight on e5 attacked by a pawn on d6 (cheaper attacker) and a lone rook on a1 attacked by a bishop
let a = at('4k3/8/3p4/4N3/8/8/1b6/R3K3 w - - 0 1', 'w');
ok(a.e5 === 'danger', 'knight attacked by a pawn is in danger ' + JSON.stringify(a));
ok(a.a1 === 'danger', 'undefended rook attacked by a bishop is in danger');
ok(a.d6 === undefined && a.b2 === undefined, 'nothing of Black is in reach of a capture');
// a defended pawn attacked by a pawn: equal, no alarm; a queen can take a defended knight? no (queen worth more)
a = at('4k3/8/2p5/3p4/4P3/3P4/8/4K3 w - - 0 1', 'w');
ok(a.e4 === undefined && a.d5 === undefined, 'pawn trade, defended on both sides: no marks ' + JSON.stringify(a));
a = at('4k3/8/4p3/3n4/8/8/8/3QK3 w - - 0 1', 'w');
ok(a.d5 === undefined, 'a knight defended by a pawn is not free for the queen ' + JSON.stringify(a));
a = at('4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1', 'w');
ok(a.d5 === 'free', 'an undefended knight is free for the queen');
// only on my turn are captures shown; kings are never marked
a = at('4k3/8/8/3n4/8/8/8/3QK3 b - - 0 1', 'w');
ok(a.d5 === undefined, 'no free captures shown when it is not my move');
ok(!('e1' in a) && !('e8' in a), 'kings are not marked');
console.log(bad ? `alerts: ${bad} failed` : 'alerts: all checks passed');
process.exit(bad ? 1 : 0);

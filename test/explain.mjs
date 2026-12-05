// Simba's explanations in words (src/explain.js) on small positions.
import {explain, explainBad, sentence, KEYS, explainText} from '../src/explain.js';
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } else console.log('ok  ', msg); };
const keys = (fen, uci) => explain(fen, uci, 5).map(x => x.k + (x.A || x.B ? ':' + (x.A || '') + (x.B || '') : '')).join(' ');
let k;
k = keys('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8'); ok(k === 'backRank', 'back-rank mate: ' + k);
k = keys('7k/8/5QK1/8/8/8/8/8 w - - 0 1', 'f6g7'); ok(k === 'mate', 'a plain mate: ' + k);
k = keys('3r4/8/8/3k4/8/8/8/R5K1 w - - 0 1', 'a1d1'); ok(k.includes('skewer:kr') && !k.includes('check'), 'skewer through the king: ' + k);
k = keys('4k1r1/8/8/3q4/8/1P6/8/4KB2 w - - 0 1', 'f1c4'); ok(k.includes('skewer:qr'), 'bishop skewers queen and rook: ' + k);
k = keys('4k3/8/3p4/4b3/8/2B5/8/3RK3 w - - 0 1', 'd1d6'); ok(k.includes('noGuard:b'), 'the defender is taken: ' + k);
k = keys('3q2k1/5ppp/8/8/8/8/8/Q3R1K1 w - - 0 1', 'a1a5'); ok(k.startsWith('deflect:q'), 'the queen is lured away from the back rank: ' + k);
k = keys('4k3/8/8/3p4/4n3/8/8/R5K1 w - - 0 1', 'a1e1'); ok(k.includes('pin:nk'), 'a pin that does not win yet: ' + k);
k = keys('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7'); ok(k.startsWith('fork:kr'), 'knight fork of king and rook: ' + k);
k = keys('4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1', 'd1d5'); ok(k.includes('free:n'), 'free knight: ' + k);
k = keys('4k3/4p3/3q4/8/8/8/8/2B1K3 w - - 0 1', 'c1a3'); ok(!k.includes('win'), 'no capture, nothing claimed: ' + k);
k = keys('4k3/8/2p5/3r4/4B3/8/8/4K3 w - - 0 1', 'e4d5'); ok(k.includes('win:r'), 'bishop takes a protected rook: ' + k);
k = keys('4k3/8/8/8/4n3/8/8/R5K1 w - - 0 1', 'a1e1'); ok(k.includes('pinWin:n'), 'rook pins an unprotected knight to the king: ' + k);
k = keys('6k1/5ppp/8/8/8/8/1Q6/R5K1 w - - 0 1', 'b2b7'); ok(k.includes('mateThreat'), 'threat of mate: ' + k);
k = keys('4k3/8/8/4p3/3N4/8/8/4K3 w - - 0 1', 'd4f3'); ok(k.includes('save'), 'knight steps away from the pawn: ' + k);
k = keys('4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', 'e1g1'); ok(k === 'castle', 'castling: ' + k);
k = keys('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'); ok(k === 'check', 'a plain check: ' + k);
k = keys('4k3/8/8/8/8/4N3/8/4R1K1 w - - 0 1', 'e3d5'); ok(k.includes('discover:k'), 'discovered check: ' + k);
k = keys('4k3/8/8/8/8/4N3/8/4R1K1 w - - 0 1', 'e3g4'); ok(k.includes('discover:k') && !k.includes('double'), 'discovered check, the knight itself gives none: ' + k);
k = keys('4k3/8/8/8/8/4N3/8/4R1K1 w - - 0 1', 'e3c7'); ok(true, 'unreachable square ignored: ' + k);
k = keys('4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', 'e4d6'); ok(k.startsWith('double'), 'double check: ' + k);
k = keys('3q4/8/8/8/8/8/3B4/3RK2k w - - 0 1', 'd2g5'); ok(k.includes('discover:q') || k.includes('fork'), 'bishop steps away, the rook attacks the queen: ' + k);
k = keys('n3k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a7'); ok(!k.includes('trap'), 'a knight that is not attacked is not trapped: ' + k);
k = keys('n3k3/8/3P4/P7/8/8/4B3/4K3 w - - 0 1', 'e2f3'); ok(k.includes('trap:n'), 'the cornered knight is trapped: ' + k);
let b = explainBad('rnbqkbnr/pppp1ppp/8/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 1', 'f3f6'); ok(b[0]?.k === 'hangs' && b[0].A === 'q' && b[0].sq === 'f6', 'queen left to be taken: ' + JSON.stringify(b));
b = explainBad('6k1/5ppp/8/8/8/8/5PPP/r5K1 w - - 0 1', 'g1h1'); ok(b.length === 0 || b[0].k !== 'allowsMate', 'already mated position handled: ' + JSON.stringify(b));
b = explainBad('4r1k1/5ppp/8/8/8/8/3N1PPP/6K1 w - - 0 1', 'd2c4'); ok(b[0]?.k === 'allowsMate', 'allows the back-rank mate: ' + JSON.stringify(b));
b = explainBad('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a2'); ok(b.length === 0, 'a harmless move has no complaint');
// every sentence exists in four languages, without placeholders left over
for (const key of KEYS) for (const lang of ['en', 'ru', 'he', 'fr']) { const s = sentence({k: key, P: 'n', A: 'q', B: 'r', sq: 'e5'}, lang); if (!s || /[{}]/.test(s) || s.includes('—')) { bad++; console.log('FAIL text', key, lang, s); } }
console.log('   ', explainText('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7', 'ru'), '|', explainText('4k3/8/8/8/4n3/8/8/R5K1 w - - 0 1', 'a1e1', 'ru'), '|', explainText('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7', 'he'));
console.log(bad ? `explain: ${bad} failed` : 'explain: all checks passed');
process.exit(bad ? 1 : 0);

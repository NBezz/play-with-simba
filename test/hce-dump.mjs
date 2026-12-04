// The hand-written evaluation (from White's side, in centipawns) for every "cp|fen" row of the given files.
import {readFileSync} from 'fs';
import {Position} from '../src/engine.js';
const out = [];
for (const f of process.argv.slice(2)) for (const l of readFileSync(f, 'utf8').trim().split('\n')) { const fen = l.slice(l.indexOf('|') + 1), p = new Position(fen); out.push((p.evaluate() - 12) * (fen.split(' ')[1] === 'w' ? 1 : -1)); }
console.log(out.join('\n'));

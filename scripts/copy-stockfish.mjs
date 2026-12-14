// Copies the unmodified Stockfish files (engine, licence, source note) next to app.js in the build.
import {cpSync, mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {outputDir} from './build-target.mjs';
const from = resolve(import.meta.dirname, '../vendor/stockfish'), to = resolve(outputDir, 'play-with-simba/stockfish');
mkdirSync(to, {recursive: true});
cpSync(from, to, {recursive: true});
console.log('stockfish copied to', to);
// Link-preview pictures keep a fixed address (og:image), so they are copied as they are.
for (const l of ['en', 'ru', 'he', 'fr']) cpSync(resolve(import.meta.dirname, `../src/art/share-${l}.jpg`), resolve(outputDir, `play-with-simba/share-${l}.jpg`));

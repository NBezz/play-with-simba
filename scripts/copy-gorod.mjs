// «Город на доске» рядом с «Играй с Симбой»: собирает игру и кладёт её в dist/play-with-simba/gorod/.
// Одно и то же происхождение (сайт клуба) даёт обеим играм общий браузерный журнал: город сам видит задачи,
// решённые у Симбы, и превращает их в идеи. Запускается после pwa.mjs, поэтому файлы города не попадают
// в офлайн-копию Симбы (там только её собственные файлы).
import {execFileSync} from 'node:child_process';
import {mkdirSync, copyFileSync, readdirSync, statSync} from 'node:fs';
const root = new URL('../gorod-na-doske/', import.meta.url), out = new URL('out/', root), dest = new URL('../dist/play-with-simba/gorod/', import.meta.url);
execFileSync(process.execPath, [new URL('tools/build.js', root).pathname], {stdio: 'inherit'});
const copy = (from, to) => { mkdirSync(to, {recursive: true}); for (const f of readdirSync(from)) { const s = new URL(f, from); if (statSync(s).isDirectory()) { if (f !== 'shots') copy(new URL(f + '/', from), new URL(f + '/', to)); } else copyFileSync(s, new URL(f === 'gorod-na-doske.html' ? 'index.html' : f, to)); } };
copy(out, dest);
console.log('Город на доске → dist/play-with-simba/gorod/');

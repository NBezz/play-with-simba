import assert from 'node:assert/strict';
import {readFileSync as read, readdirSync as files} from 'node:fs';
import {Chess} from 'chess.js';
import {sceneFor,daylight,panorama} from '../src/feat/worlds189.js';
import {exampleLine,describe,cell} from '../src/feat/lesson189.js';

const games={eye:'jungle',coord:'ocean',color:'jungle',mate:'castle',echo:'ocean',stars:'space'};
for(const [g,w] of Object.entries(games))assert.equal(sceneFor('arcade',g),w);
assert.equal(sceneFor('city',null,'castle'),'coast');
assert.equal(sceneFor('arcade','stars','ocean'),'space');
assert.equal(sceneFor('play',null,'jungle'),'jungle');
assert.equal(sceneFor('arcade','__proto__','constructor'),'coast');
assert.equal(sceneFor('arcade','toString'),'coast');
for(let i=0;i<24;i++){
  assert.equal(daylight('clock',i),i>=7&&i<19?'day':'night');
  assert.equal(daylight('night',i),'night');
  assert.equal(daylight('day',i),'day');
}
const seen=new Set();
for (const w of ['coast','ocean','jungle','castle','space'])for(const dark of [true,false]){
  const svg=panorama(w,dark,'test-'+w+'-'+dark);
  assert.doesNotMatch(svg,/NaN|undefined|\$-rim|<script|href=/);
  for (const [,id] of svg.matchAll(/\bid="([^"]+)"/g)) {
    assert(!seen.has(id));seen.add(id);
  }
  for (const [,ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert(svg.includes('id="'+ref+'"'));
}
const line=exampleLine(), game=new Chess(line[0].before);
assert.deepEqual(line.map(m=>m.san),['Nf6+','Kh8','Nxd7']);
for(const m of line){
  assert.equal(game.move(m.san).after,m.after);
  for(const lang of ['en','ru','he','fr']){
    const {why,targets}=describe(m,lang);
    if(m===line[0]){
      assert.deepEqual(targets,['g8','d7']);assert(why.length>4);
      assert(!why.includes('undefined'));
    }
    assert.equal(game.fen(),m.after);
  }
}
for(const rank of '12345678')for(const file of 'abcdefgh'){
  const square=file+rank;
  assert.equal(cell(square,true)+cell(square,false),63);
  assert.equal(cell(square,false),(8-Number(rank))*8+'abcdefgh'.indexOf(file));
}
const dir='mobile/www/play-with-simba/', web='dist/play-with-simba/';
for(const file of files(web).filter(f=>/\.(css|js)$/.test(f))){
  assert.doesNotMatch(read(web+file,'utf8'), /sk-atlas|simba-worlds|port189-|ps-enamel|st189-|world-rail|td-launch|galaxy-store/);
}
for(const [lang,name] of Object.entries({en:'TSAMERET-DUNA',ru:'ЦАМЕРЕТ-ДЮНА',he:'דיונה',fr:'TSAMERET-DUNA'})){
  const js=read(dir+'app-'+lang+'.js','utf8');
  for(const token of ['world-rail','td-launch','ps-enamel','st189-open','simba-worlds','galaxy-store'])assert(js.includes(token),token+' '+lang);
  const frame=read('mobile/www/'+(lang==='en'?'':lang+'-')+'play-with-simba.html','utf8').split('id="board-host"')[1];
  assert(frame.slice(0,400).includes(name),lang+' club frame');
}
for(const f of ['city','arcade'])assert(read(dir+f+'.js','utf8').includes('TSAMERET-DUNA'),f);
assert(!files('mobile/www').includes('smoke.js'));
console.log('PASS 7 games, 5 worlds, 10 illustrations, 24h clock, four languages, fork, 64 squares in both orientations, clean browser and native builds');

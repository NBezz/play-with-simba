// The four primary destinations are reachable without scrolling past the club archive.
// Keep the original buttons, listeners and focus order together.
import grandmaster from '../art/simba-gm.webp?url';
import coach from '../art/simba-coach.webp?url';
import detective from '../art/simba-detective.webp?url';
import trophy from '../art/simba-trophy.webp?url';
import think from '../art/simba-think.webp?url';
import pawn from '../art/pieces/wp.webp?url';
import knight from '../art/pieces/wn.webp?url';
import bishop from '../art/pieces/wb.webp?url';
import rook from '../art/pieces/wr.webp?url';
import queen from '../art/pieces/wq.webp?url';
import king from '../art/pieces/wk.webp?url';
import {createCompanion} from './companion193.js';
import {makeStudio} from './studio189.js';

const pictures = {
  learn: '<path d="M5 16Q21 9 36 20Q51 9 67 16V57Q51 52 36 63Q21 52 5 57Z" fill="#25709f"/><path d="M7 10Q21 6 36 15Q51 6 65 10V51Q50 47 36 57Q22 47 7 51Z" fill="#fff6d9"/><path d="M36 15V57" fill="none"/><path d="M13 20L27 22M13 28L24 30M13 36L29 39" stroke="#99775c" stroke-width="3"/><path d="M45 43H58L54 33Q61 24 52 22Q43 22 49 33Z" fill="#ff9f45"/><path d="M20 11V29L24 25L28 31V13Z" fill="#ed5482" stroke-width="2"/>',
  play: '<path d="M11 45L10 16L22 22L35 15Q54 15 61 41L56 39L63 54H25Q33 46 35 35L24 42Q15 52 11 45Z" fill="#fff7eb"/><path d="M36 16Q56 12 63 37L55 33L63 47L54 44L55 54H43Q52 35 36 16Z" fill="#36dedc"/><path d="M22 53H57L63 62H16Z" fill="#ffc047"/><circle cx="24" cy="28" r="2.5" fill="#201839"/><path d="M15 40L17 39M27 25L21 26M45 24L49 29" fill="none"/><path d="M55 3L58 11L66 14L58 17L55 25L52 17L44 14L52 11Z" fill="#fff5af" stroke-width="2"/>',
  minis: '<path d="M27 22Q30 7 41 12T58 5" fill="none" stroke="#aafdf2"/><path d="M10 30Q14 18 28 22Q36 25 44 22Q60 18 63 34L68 54Q67 68 55 60L45 51H27L16 60Q4 66 4 53Z" fill="#9690fb"/><path d="M10 31Q14 18 28 22Q36 25 44 22Q59 18 63 32L65 46Q64 56 55 53L46 46H26L17 53Q6 57 7 45Z" fill="#fbfbff"/><path d="M16 37H31M23.5 29V44" stroke-width="6"/><circle cx="45" cy="38" r="4.8" fill="#32dfbe" stroke-width="2.3"/><circle cx="54" cy="31" r="4.8" fill="#ff5a95" stroke-width="2.3"/>',
  daily: '<path d="M18 14H5Q5 41 28 42M54 14H67Q67 41 44 42" fill="none" stroke-width="6"/><path d="M31 38V53H23L19 63H53L49 53H41V38Z" fill="#ffa02e"/><path d="M14 9H58Q58 45 36 46Q14 45 14 9Z" fill="#ffcb47"/><path d="M21 15Q21 23 24 29M30 15H45" fill="none" stroke="#fff2ac"/><path d="M36 17L39 24L47 25L41 31L43 38L36 34L29 38L31 31L25 25L33 24Z" fill="#fff7d7" stroke-width="2"/>'
};
export function dressHome({h, lang, today, setMode, buttons, rewardButton}) {
  const home = buttons.closest('.hero-text');
  const title = home.querySelector('#title'), club = home.querySelector('.kicker');
  const cover = h('div', {class:'sunset188'});
  title.before(cover);
  const {portrait, chest} = makeStudio({h, lang, today, setMode,
    poses:{grandmaster, coach, detective, royal:grandmaster, trophy, think},
    figures:[pawn, knight, bishop, rook, queen, king]});
  cover.append(title, portrait, h('i', {class:'glint188', 'aria-hidden':'true'}), club);
  const quick = home.querySelector('.first-run');
  const pet = createCompanion();
  const greet = {en:'Say hello to Simba',ru:'Поздороваться с Симбой',he:'להגיד שלום לסימבה',fr:'Dire bonjour à Simba'};
  let wave = false;
  cover.append(h('button',{class:'s193-home',type:'button','aria-label':greet[lang] || greet.en,
    onclick:() => pet.react((wave = !wave) ? 'hello' : 'cheer')},pet.el));
  for (const kind of ['play', 'minis', 'daily', 'learn', 'hw', 'puzzle', 'games']) {
    const current = buttons.querySelector(kind === 'minis' ? '[data-minis]' : '[data-start="' + kind + '"]');
    if (current) buttons.append(current);
    if (!pictures[kind]) continue;
    for (const btn of [current, quick?.querySelector('[data-first="' + kind + '"]')]) {
      if (!btn) continue;
      let art = btn.querySelector('.start-icon');
      if (!art) { art = h('span', {class:'start-icon', 'aria-hidden':'true'}); btn.prepend(art); }
      art.innerHTML = '<svg viewBox="0 0 72 72" fill="none" stroke="#211740" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" focusable="false">' + pictures[kind] + '</svg>';
    }
  }
  const rewards = rewardButton({h, lang, today, setMode});
  (quick || buttons).before(h('div', {class:'st189-row'}, rewards, chest));
}

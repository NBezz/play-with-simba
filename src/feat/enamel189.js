import {lighting, figure} from './atelier190.js';

// One set of vector originals serves every board, picker and captured-piece tray.
// The 46-unit workshop grid has its origin in the middle of the base.
const ns = 'http://www.w3.org/2000/svg';
const colours = ['w', 'b'];
const kinds = ['p', 'r', 'n', 'b', 'q', 'k'];
const labels = {en:'Enamel', ru:'Эмаль', he:'אמייל', fr:'Émail'};

let pairs;
function mount() {
  // Keep live <use> references in place, including diagrams and promotion choices.
  // Toggling a wrapper protects the new set from late 3D-image load callbacks.
  const entries = colours.flatMap(c => kinds.map(k => [document.getElementById('pc-'+c+k),c,k]));
  if (entries.some(([symbol]) => !symbol)) return;
  const defs = document.createElementNS(ns,'defs');
  const clips = [];
  pairs = entries.map(([symbol,c,k]) => {
    const base = document.createElementNS(ns,'g');
    const enamel = document.createElementNS(ns,'g');
    enamel.setAttribute('class','ps-enamel');
    enamel.setAttribute('transform','translate(500 4) scale(20)');
    enamel.style.display = 'none';
    // Both armies share one light aperture per profile. The outer SVG uses
    // 0 0 1000 1000, while the symbol starts at y = -900. The 4-unit foot
    // offset therefore maps to 904 in the overlay's local coordinates.
    const faces = c === 'w' ? [] : null;
    enamel.innerHTML = figure(c,k,faces);
    if (faces) clips.push(`<clipPath id="en192-clip-${k}" clipPathUnits="userSpaceOnUse" transform="translate(500 904) scale(20)">${faces.join('')}</clipPath>`);
    base.append(...symbol.childNodes);
    symbol.append(base,enamel);
    return {base,enamel};
  });
  defs.innerHTML = lighting() + clips.join('');
  entries[0][0].parentNode.append(defs);
}

export const enamel189 = {
  label(lang) { return labels[lang] || labels.en; },
  apply(set) {
    const on = set === 'enamel';
    if (on && !pairs) mount();
    for (const {base,enamel} of pairs || []) {
      base.style.display = on ? 'none' : '';
      enamel.style.display = on ? 'inline' : 'none';
    }
  },
  preview() {
    // Preview is independent of the selected live set.
    if (!pairs) mount();
    return [['w','n'],['b','q']].map(([c,k]) =>
      `<svg class="pc-svg mini" aria-hidden="true" focusable="false" viewBox="-23 -45 46 46">${figure(c,k)}</svg>`
    ).join('');
  }
};

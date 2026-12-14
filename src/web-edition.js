// Existing five-game browser menu. The player chooses the active set of chess pieces.
import {pieceSVG} from './pieces.js';
const icons = {city:'wr', eye:'wq', mate:'bk', coord:'wn', color:'bb'};
export const mobileEdition = false;
export const arcadeArt = id => pieceSVG(icons[id], 'mini');

// «Город на доске»: the pictures of the houses, rendered from KayKit City Builder Bits (Kay Lousberg, CC0) by
// scripts/city-render (an Ashdod palette, solar water heaters on the roofs, windows that light up). Written by
// scripts/city-render/export.py; each entry: [address, width, height, x, y of the middle of the square in the
// picture], 100 px for each unit of the models (a square is 2 units).
import dreidel_d from './art/city/city-dreidel-d.webp?url';
import dreidel_n from './art/city/city-dreidel-n.webp?url';
import hanukkiah_1_d from './art/city/city-hanukkiah-1-d.webp?url';
import hanukkiah_1_n from './art/city/city-hanukkiah-1-n.webp?url';
import hanukkiah_2_d from './art/city/city-hanukkiah-2-d.webp?url';
import hanukkiah_2_n from './art/city/city-hanukkiah-2-n.webp?url';
import hanukkiah_3_d from './art/city/city-hanukkiah-3-d.webp?url';
import hanukkiah_3_n from './art/city/city-hanukkiah-3-n.webp?url';
import hanukkiah_4_d from './art/city/city-hanukkiah-4-d.webp?url';
import hanukkiah_4_n from './art/city/city-hanukkiah-4-n.webp?url';
import hanukkiah_5_d from './art/city/city-hanukkiah-5-d.webp?url';
import hanukkiah_5_n from './art/city/city-hanukkiah-5-n.webp?url';
import hanukkiah_6_d from './art/city/city-hanukkiah-6-d.webp?url';
import hanukkiah_6_n from './art/city/city-hanukkiah-6-n.webp?url';
import hanukkiah_7_d from './art/city/city-hanukkiah-7-d.webp?url';
import hanukkiah_7_n from './art/city/city-hanukkiah-7-n.webp?url';
import hanukkiah_8_d from './art/city/city-hanukkiah-8-d.webp?url';
import hanukkiah_8_n from './art/city/city-hanukkiah-8-n.webp?url';
import h1a_d from './art/city/city-house-1a-d.webp?url';
import h1a_dl from './art/city/city-house-1a-dl.webp?url';
import h1a_n from './art/city/city-house-1a-n.webp?url';
import h1a_nl from './art/city/city-house-1a-nl.webp?url';
import h1b_d from './art/city/city-house-1b-d.webp?url';
import h1b_dl from './art/city/city-house-1b-dl.webp?url';
import h1b_n from './art/city/city-house-1b-n.webp?url';
import h1b_nl from './art/city/city-house-1b-nl.webp?url';
import h2a_d from './art/city/city-house-2a-d.webp?url';
import h2a_dl from './art/city/city-house-2a-dl.webp?url';
import h2a_n from './art/city/city-house-2a-n.webp?url';
import h2a_nl from './art/city/city-house-2a-nl.webp?url';
import h2b_d from './art/city/city-house-2b-d.webp?url';
import h2b_dl from './art/city/city-house-2b-dl.webp?url';
import h2b_n from './art/city/city-house-2b-n.webp?url';
import h2b_nl from './art/city/city-house-2b-nl.webp?url';
import h3a_d from './art/city/city-house-3a-d.webp?url';
import h3a_dl from './art/city/city-house-3a-dl.webp?url';
import h3a_n from './art/city/city-house-3a-n.webp?url';
import h3a_nl from './art/city/city-house-3a-nl.webp?url';
import h3b_d from './art/city/city-house-3b-d.webp?url';
import h3b_dl from './art/city/city-house-3b-dl.webp?url';
import h3b_n from './art/city/city-house-3b-n.webp?url';
import h3b_nl from './art/city/city-house-3b-nl.webp?url';
export const SPRITES = {
  'dreidel-d': [dreidel_d, 90, 113, 32.3, 99.8],
  'dreidel-n': [dreidel_n, 90, 113, 32.3, 99.8],
  'hanukkiah-1-d': [hanukkiah_1_d, 172, 144, 67.5, 134.1],
  'hanukkiah-1-n': [hanukkiah_1_n, 172, 144, 67.5, 134.1],
  'hanukkiah-2-d': [hanukkiah_2_d, 172, 144, 67.5, 134.1],
  'hanukkiah-2-n': [hanukkiah_2_n, 172, 144, 67.5, 134.1],
  'hanukkiah-3-d': [hanukkiah_3_d, 172, 144, 67.5, 134.1],
  'hanukkiah-3-n': [hanukkiah_3_n, 172, 144, 67.5, 134.1],
  'hanukkiah-4-d': [hanukkiah_4_d, 172, 144, 67.5, 134.1],
  'hanukkiah-4-n': [hanukkiah_4_n, 172, 144, 67.5, 134.1],
  'hanukkiah-5-d': [hanukkiah_5_d, 172, 144, 67.5, 134.1],
  'hanukkiah-5-n': [hanukkiah_5_n, 172, 144, 67.5, 134.1],
  'hanukkiah-6-d': [hanukkiah_6_d, 172, 144, 67.5, 134.1],
  'hanukkiah-6-n': [hanukkiah_6_n, 172, 144, 67.5, 134.1],
  'hanukkiah-7-d': [hanukkiah_7_d, 172, 144, 67.5, 134.1],
  'hanukkiah-7-n': [hanukkiah_7_n, 172, 144, 67.5, 134.1],
  'hanukkiah-8-d': [hanukkiah_8_d, 180, 144, 74.5, 134.1],
  'hanukkiah-8-n': [hanukkiah_8_n, 180, 144, 74.5, 134.1],
  'house-1a-d': [h1a_d, 258, 225, 97.5, 186.5],
  'house-1a-dl': [h1a_dl, 258, 225, 97.5, 186.5],
  'house-1a-n': [h1a_n, 259, 225, 97.5, 186.5],
  'house-1a-nl': [h1a_nl, 259, 225, 97.5, 186.5],
  'house-1b-d': [h1b_d, 226, 218, 83.9, 182.8],
  'house-1b-dl': [h1b_dl, 226, 218, 83.9, 182.8],
  'house-1b-n': [h1b_n, 226, 218, 83.9, 182.8],
  'house-1b-nl': [h1b_nl, 226, 218, 83.9, 182.8],
  'house-2a-d': [h2a_d, 287, 283, 97.5, 244.6],
  'house-2a-dl': [h2a_dl, 287, 283, 97.5, 244.6],
  'house-2a-n': [h2a_n, 287, 283, 97.5, 244.6],
  'house-2a-nl': [h2a_nl, 287, 283, 97.5, 244.6],
  'house-2b-d': [h2b_d, 249, 275, 78.8, 240.4],
  'house-2b-dl': [h2b_dl, 249, 275, 78.8, 240.4],
  'house-2b-n': [h2b_n, 250, 275, 78.8, 240.4],
  'house-2b-nl': [h2b_nl, 250, 275, 78.8, 240.4],
  'house-3a-d': [h3a_d, 325, 338, 116.2, 306.0],
  'house-3a-dl': [h3a_dl, 325, 338, 116.2, 306.0],
  'house-3a-n': [h3a_n, 325, 338, 116.2, 306.0],
  'house-3a-nl': [h3a_nl, 325, 338, 116.2, 306.0],
  'house-3b-d': [h3b_d, 352, 334, 114.8, 291.0],
  'house-3b-dl': [h3b_dl, 352, 334, 114.8, 291.0],
  'house-3b-n': [h3b_n, 352, 334, 114.8, 291.0],
  'house-3b-nl': [h3b_nl, 352, 334, 114.8, 291.0],
};

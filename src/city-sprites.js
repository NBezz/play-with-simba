// «Город на доске»: the pictures of the houses, rendered from KayKit City Builder Bits (Kay Lousberg, CC0) by
// scripts/city-render (an Ashdod palette, solar water heaters on the roofs, windows that light up). Written by
// scripts/city-render/export.py; each entry: [address, width, height, x, y of the middle of the square in the
// picture], 100 px for each unit of the models (a square is 2 units).
import dreidel_d from './art/city/city-dreidel-d.webp?url';
import dreidel_n from './art/city/city-dreidel-n.webp?url';
import gift_club_d from './art/city/city-gift-club-d.webp?url';
import gift_club_n from './art/city/city-gift-club-n.webp?url';
import gift_fountain_d from './art/city/city-gift-fountain-d.webp?url';
import gift_fountain_n from './art/city/city-gift-fountain-n.webp?url';
import gift_lighthd from './art/city/city-gift-lighthouse-d.webp?url';
import gift_lighthn from './art/city/city-gift-lighthouse-n.webp?url';
import gift_observatory_d from './art/city/city-gift-observatory-d.webp?url';
import gift_observatory_n from './art/city/city-gift-observatory-n.webp?url';
import gift_palm_d from './art/city/city-gift-palm-d.webp?url';
import gift_palm_n from './art/city/city-gift-palm-n.webp?url';
import gift_statue_d from './art/city/city-gift-statue-d.webp?url';
import gift_statue_n from './art/city/city-gift-statue-n.webp?url';
import gift_villa_d from './art/city/city-gift-villa-d.webp?url';
import gift_villa_n from './art/city/city-gift-villa-n.webp?url';
import gift_wheel_d from './art/city/city-gift-wheel-d.webp?url';
import gift_wheel_n from './art/city/city-gift-wheel-n.webp?url';
import gift_works_d from './art/city/city-gift-works-d.webp?url';
import gift_works_n from './art/city/city-gift-works-n.webp?url';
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
import svc_cafe_d from './art/city/city-svc-cafe-d.webp?url';
import svc_cafe_n from './art/city/city-svc-cafe-n.webp?url';
import svc_library_d from './art/city/city-svc-library-d.webp?url';
import svc_library_n from './art/city/city-svc-library-n.webp?url';
import svc_skate_d from './art/city/city-svc-skate-d.webp?url';
import svc_skate_n from './art/city/city-svc-skate-n.webp?url';
import svc_stadium_d from './art/city/city-svc-stadium-d.webp?url';
import svc_stadium_n from './art/city/city-svc-stadium-n.webp?url';
import svc_tram_d from './art/city/city-svc-tram-d.webp?url';
import svc_tram_n from './art/city/city-svc-tram-n.webp?url';
export const SPRITES = {
  'dreidel-d': [dreidel_d, 90, 113, 32.3, 99.8],
  'dreidel-n': [dreidel_n, 90, 113, 32.3, 99.8],
  'gift-club-d': [gift_club_d, 272, 202, 110.6, 144.3],
  'gift-club-n': [gift_club_n, 272, 202, 110.6, 144.3],
  'gift-fountain-d': [gift_fountain_d, 157, 98, 75.0, 56.2],
  'gift-fountain-n': [gift_fountain_n, 157, 98, 75.0, 56.2],
  'gift-lighthouse-d': [gift_lighthd, 209, 273, 84.8, 226.8],
  'gift-lighthouse-n': [gift_lighthn, 209, 273, 84.8, 226.8],
  'gift-observatory-d': [gift_observatory_d, 213, 164, 105.5, 108.2],
  'gift-observatory-n': [gift_observatory_n, 213, 164, 105.5, 108.2],
  'gift-palm-d': [gift_palm_d, 146, 146, 56.2, 134.0],
  'gift-palm-n': [gift_palm_n, 146, 146, 56.2, 134.0],
  'gift-statue-d': [gift_statue_d, 168, 174, 83.4, 127.5],
  'gift-statue-n': [gift_statue_n, 169, 174, 83.4, 127.5],
  'gift-villa-d': [gift_villa_d, 186, 123, 83.9, 70.7],
  'gift-villa-n': [gift_villa_n, 186, 123, 83.9, 70.7],
  'gift-wheel-d': [gift_wheel_d, 191, 166, 73.1, 137.3],
  'gift-wheel-n': [gift_wheel_n, 191, 166, 73.1, 137.3],
  'gift-works-d': [gift_works_d, 188, 107, 83.0, 71.7],
  'gift-works-n': [gift_works_n, 188, 107, 83.0, 71.7],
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
  'svc-cafe-d': [svc_cafe_d, 233, 172, 109.7, 113.4],
  'svc-cafe-n': [svc_cafe_n, 233, 172, 109.7, 113.4],
  'svc-library-d': [svc_library_d, 240, 199, 109.2, 143.9],
  'svc-library-n': [svc_library_n, 240, 200, 109.2, 143.9],
  'svc-skate-d': [svc_skate_d, 258, 187, 113.4, 122.8],
  'svc-skate-n': [svc_skate_n, 258, 187, 113.4, 122.8],
  'svc-stadium-d': [svc_stadium_d, 244, 175, 101.2, 124.6],
  'svc-stadium-n': [svc_stadium_n, 244, 175, 101.2, 124.6],
  'svc-tram-d': [svc_tram_d, 199, 144, 94.2, 128.4],
  'svc-tram-n': [svc_tram_n, 199, 144, 94.2, 128.4],
};

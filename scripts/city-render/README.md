# Pictures for «Город на доске»

The houses of the city game are pictures rendered from 3D models, so that they have real light, shadow and depth and
still load as small files. The models come from **KayKit City Builder Bits** by Kay Lousberg (CC0, free for any use;
`art/kaykit/License.txt`). Only the models the game uses are kept in `art/kaykit/`.

What the renderer adds to the models:

- an **Ashdod palette**: white, sand, peach, mint and pale sea walls instead of New York brick (`palette.py`), and a
  second palette with the walls swapped, so that neighbouring houses differ;
- **solar water heaters** on the roofs (the white tank and blue panel of Israeli roofs);
- **windows that light up**: the glass glows warm in a happy house, by day and at night;
- the same camera for every picture (turned 20° and looking down at 34°) and the same scale (100 px for each model
  unit; a square of the board is 2 units), so that pictures can stand next to each other.

## Making the pictures again

```sh
npm install --no-save --no-package-lock --prefix scripts/city-render three@0.170.0
python3 scripts/city-render/palette.py          # the palettes and the window glow, into scripts/city-render/tex/
python3 scripts/city-render/houses.py           # 6 houses × 4 states, into scripts/city-render/out/ (1024 px PNG)
python3 scripts/city-render/export.py scripts/city-render/out src/art/city src/city-sprites.js \
  $(for k in 1a 1b 2a 2b 3a 3b; do for s in d dl n nl; do echo house-$k-$s; done; done)
```

`shoot.py` opens `index.html` in headless Chromium (WebGL through SwiftShader), renders each job and crops it to its
content; it keeps each picture's anchor (where the middle of the model's square is) in `out/meta.json`. `export.py`
scales the pictures to the game's size, saves them as WebP and writes `src/city-sprites.js`.

## The house pictures

| key | model | floors | used for |
|---|---|---|---|
| `1a`, `1b` | building B, building A | 2 | a house with no service yet, or one service |
| `2a`, `2b` | building D, building C | 3 | two services (in a level: a happy house) |
| `3a`, `3b` | building H, building H mirrored | 4 | three services |

States: `d` day, `dl` day with lit windows (happy), `n` night, `nl` night with lit windows (happy). A square chooses
`a` or `b` from its file and rank, so a row of houses is not all alike. The villa on the eighth rank and the service
buildings are still the vector drawings in `src/city-art.js`.

## Services, Hanukkah and the skin passport (version 173)

- `services.py` renders the five services with their white chess piece at the front (KayKit Board Game Bits): the
  café, library and stadium are built by `index.html` itself (`proc:cafe`, `proc:library`, `proc:stadium`), the skate
  park and the tram are assembled from Kenney Mini Skate and Train Kit. Each piece is set on the ground and centred
  where it is placed; `fit` scales the whole scene to the square.
- The Hanukkah lamp is built too (`proc:hanukkiah:n`, n candles lit), because the packs only have a seven-branched
  menorah; the dreidel is Kenney's.
- `skin.json` is the skin passport: the keys every skin needs and the rules its models follow.
  `python3 scripts/city-render/check-skin.py` says what a skin lacks.
- Models used from Kenney (CC0) are kept in `art/kenney/` with their textures and licence.

- `gifts.py` (version 174) renders the town's gifts and the levels' obstacles: villa, lighthouse, wheel, observatory and club house are built by `index.html`; the palm, fountain, roadworks and the statue's cat are Kenney models (the cat tinted gold with `gold`).

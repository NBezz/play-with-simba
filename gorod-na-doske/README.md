# Город на доске

Уютный строитель на шахматной доске для детей клуба «Цамерет-Дюна» (амута «Цамерет аШивьон», Ашдод).
Квартал у моря 8×8: каждое здание радует соседей так, как ходит его фигура. Прототип 0.4.

## Как устроено

| Папка | Что внутри |
| --- | --- |
| `src/logic.js` | Правила: покрытие клеток ходами фигур, счастье домов, пандусы. Одинаковы в браузере и в node. |
| `src/levels.json`, `src/mates.json` | Пять головоломок и задачи «мат в 1» (проверены решателем и chess.js). |
| `src/engine3d.js` | 3D-сцена на Three.js r147: остров, здания-фигуры, дорога, жители. |
| `src/page.html` | Страница игры: головоломки, свободный квартал, идеи Симбы, звук. |
| `assets/` | Упакованные модели (`assets.json`, `people.json`) и звуки (`audio/`). |
| `assets/source/` | Исходные модели CC0, из которых собираются упаковки. |
| `tools/` | Сборка, упаковщики, решатель, генератор пятой головоломки, автотест. |

## Команды

```
npm ci
npm run pack     # пересобрать assets.json и people.json из assets/source
npm run build    # собрать out/gorod-na-doske.html и скопировать ассеты
npm run solve    # проверить, что у каждой головоломки одно решение
npm run serve    # открыть http://127.0.0.1:8765/gorod-na-doske.html
npm test         # автотест (BROWSER=webkit или chromium)
```

Проверка на GitHub запускается сама при каждом изменении этой папки: в WebKit и в Chromium.

## Тестовые коды ученика

`SIMBA-2026-E`, `SIMBA-0001-K` — заглушка с контрольной буквой. Настоящий код тренер будет подписывать на сервере.

## Авторы ассетов (всё CC0)

- KayKit Forest Nature Pack 1.0 EXTRA (лес, камни, холмы), KayKit Board Game Bits 1.0 (шахматные фигуры) и KayKit City Builder Bits 1.0 и EXTRA — Kay Lousberg, kaylousberg.com
- Kenney Watercraft Pack, Mini Characters, Interface Sounds, Music Jingles, Music Loops — kenney.nl

Лицензии лежат рядом с файлами в `assets/source/*` и `assets/audio/`.

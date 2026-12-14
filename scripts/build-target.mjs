// Only app-www selects the private staging folder. The public build always defaults to dist.
import {fileURLToPath} from 'node:url';
export const nativeBuild = process.env.SIMBA_BUILD_TARGET === 'native';
export const outputURL = new URL(nativeBuild ? '../mobile/.game-build/' : '../dist/', import.meta.url);
export const outputDir = fileURLToPath(outputURL);

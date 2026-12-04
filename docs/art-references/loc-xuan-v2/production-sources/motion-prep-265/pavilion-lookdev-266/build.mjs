import {readFileSync,writeFileSync} from 'node:fs';
import {bakeRoof,clayTile} from './roof-bake.mjs';
const source=readFileSync(new URL('../forma-tooling-266/candidates/pavilion-roof-candidate.glb',import.meta.url));
const tile=clayTile();writeFileSync(new URL('./terracotta-tile-128.png',import.meta.url),tile);writeFileSync(new URL('./pavilion-roof-tiled-266.glb',import.meta.url),bakeRoof(source,tile));

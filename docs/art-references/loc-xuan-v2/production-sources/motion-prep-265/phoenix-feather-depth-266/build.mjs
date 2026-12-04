import {readFileSync,writeFileSync} from 'node:fs';
import {bakeFeatherDepth} from './bake.mjs';
const source=readFileSync(new URL('../phoenix-tail-dynamics-266/phoenix-tail-dynamics-266.glb',import.meta.url));
const {bytes,report}=bakeFeatherDepth(source);
writeFileSync(new URL('./phoenix-feather-depth-266.glb',import.meta.url),bytes);
console.log(JSON.stringify(report,null,2));

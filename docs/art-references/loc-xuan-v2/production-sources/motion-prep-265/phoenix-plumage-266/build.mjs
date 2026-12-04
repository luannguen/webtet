import {readFileSync,writeFileSync} from 'node:fs';
import {bakePlumage} from './bake.mjs';
const {bytes,report}=bakePlumage(readFileSync(new URL('../phoenix-feather-depth-266/phoenix-feather-depth-266.glb',import.meta.url)));
writeFileSync(new URL('./phoenix-plumage-266.glb',import.meta.url),bytes);
console.log(JSON.stringify(report,null,2));

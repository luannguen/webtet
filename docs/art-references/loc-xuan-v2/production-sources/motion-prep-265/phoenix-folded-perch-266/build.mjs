import {readFileSync,writeFileSync} from 'node:fs';
import {foldPerch} from './fold.mjs';
const {bytes,report}=foldPerch(readFileSync(new URL('../phoenix-plumage-266/phoenix-plumage-266.glb',import.meta.url)),1);
writeFileSync(new URL('./phoenix-folded-perch-266.glb',import.meta.url),bytes);
console.log(JSON.stringify(report,null,2));

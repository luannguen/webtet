import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildLayerAtlas} from './build-atlas.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url));
const cfg=JSON.parse(read('./contours.json'));
const art=read('../../../../../../'+cfg.sourcePath);
const blob=createHash('sha1').update('blob '+art.length+'\0').update(art).digest('hex');if(blob!==cfg.sourceBlob)throw Error('source drift');
const out=buildLayerAtlas(cfg,art.toString('base64'));if(out.svg!==read('./dragon-layer-atlas.svg').toString('utf8'))throw Error('atlas differs from published asset');
console.log('ART-09B reproducible',out.entries.length,out.atlasSize);

import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {existsSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
const root=fileURLToPath(new URL('../../../../../../',import.meta.url));
const base=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'.art14-local-evidence');
const node=process.execPath;
const steps=[
 ['inventory',node,[path.join(base,'art14-handoff-266/verify-inventory.mjs')]],
 ['node-tests',node,['--test',...["valley-water-266/river-look","valley-depth-266/valley-depth","valley-atmosphere-266/atmosphere-look","cinematic-vfx-266/vfx-math","scene-director-266/scene-director","scene-performance-266/performance","pavilion-lookdev-266/roof-bake"].map(n=>path.join(base,n+'.test.mjs'))]],
 ['lab-build',node,[path.join(root,'node_modules/vite/bin/vite.js'),'build','--config',path.join(base,'art14-handoff-266/vite.lab.config.ts')]],
];
if(!existsSync(path.join(root,'node_modules/vite/bin/vite.js'))){console.error('Run npm ci first. No network install is performed by this runner.');process.exit(2);}
mkdirSync(out,{recursive:true});
const head=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout?.trim()??null;
const results=[];
for(const [name,cmd,args] of steps){
 const start=Date.now(),r=spawnSync(cmd,args,{cwd:root,encoding:'utf8',timeout:180000,maxBuffer:16*1024*1024,windowsHide:true});
 const log=(r.stdout??'')+'\n'+(r.stderr??'')+'\n'+(r.error?.message??'');
 writeFileSync(path.join(out,name+'.log'),log);
 results.push({name,exitCode:r.status,ms:Date.now()-start,pass:r.status===0&&!r.error});
 console.log(name+': '+(results.at(-1).pass?'PASS':'FAIL'));
 if(!results.at(-1).pass)break;
}
const passed=results.length===steps.length&&results.every(x=>x.pass);
writeFileSync(path.join(out,'report.json'),JSON.stringify({head,passed,results,browser:'NOT_RUN',production:'HOLD'},null,2)+'\n');
process.exitCode=passed?0:1;

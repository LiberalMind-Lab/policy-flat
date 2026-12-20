import { readFileSync } from 'node:fs';
import { play } from './q4-script-actions-v6-en.mjs';
import { resolveUtility } from './q4-run-utilities-v1-en.mjs';
const catalog = JSON.parse(readFileSync(new URL('./q4-script-catalog-v2.json', import.meta.url), 'utf8'));
const ids = new Set(catalog.map(x => x.id));
if(catalog.length!==100 || ids.size!==100 || !catalog.every((x,i)=>x.id===String(i+1).padStart(3,'0')&&Object.keys(x).sort().join(',')==='en,id,op,ru'&&[x.en,x.ru,x.op].every(y=>typeof y==='string'&&y.length)))throw Error('Invalid 100-action catalog.');
const arg=process.argv[2]??'--list';
if(arg==='--check'){
 if(typeof play!=='function'||typeof resolveUtility!=='function')throw Error('Missing runtime functions.');
 if(catalog.find(x=>x.id==='008').op!=='VACUUM'||catalog.find(x=>x.id==='009').op!=='ROBOVAC')throw Error('Vacuum split was not preserved.');
 console.log('100 unique catalog IDs validated; action runtime imports and vacuum split checked.');
}else if(arg==='--list') console.log(catalog.map(x=>x.id+'  '+x.en).join('\n'));
else{
 const item=catalog.find(x=>x.id===arg);
 if(!item){console.error('Unknown ID. Use --list.');process.exitCode=1;}
 else console.log(JSON.stringify(item,null,2));
}


import { mkdir, copyFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const out = new URL('./www/', import.meta.url);
await rm(out, {recursive:true,force:true});
await mkdir(out,{recursive:true});
for (const name of ['index.html','admin.html','apple-touch-icon.png','apple-touch-icon-v6.png','icon-192.jpg','icon.svg','manifest.webmanifest','sw.js']) {
 await copyFile(new URL('../'+name,import.meta.url),new URL(name,out));
}
console.log('Web assets copied to '+fileURLToPath(out));

import {build} from 'esbuild';import fs from 'fs';
const min=!process.argv.includes('--dev');
const j=await build({entryPoints:['src/main.js'],bundle:true,minify:min,write:false,format:'iife',target:'es2021',loader:{'.bin':'binary'}});
const c=await build({entryPoints:['src/style.css'],bundle:true,minify:true,write:false,loader:{'.woff2':'dataurl'}});
const h=fs.readFileSync('src/index.html','utf8').replace('/*ICON*/',fs.existsSync('icon64.png')?'data:image/png;base64,'+fs.readFileSync('icon64.png').toString('base64'):'data:,').replace('/*CSS*/',()=>c.outputFiles[0].text).replace('/*JS*/',()=>j.outputFiles[0].text.replace(/<\/script/g,'<\\/script'));
fs.mkdirSync('shell/web',{recursive:true});fs.writeFileSync('shell/web/index.html',h);fs.writeFileSync('index.html',h);fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',h);console.log((h.length/1024|0)+' kB');

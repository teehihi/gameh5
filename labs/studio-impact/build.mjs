/* global process, console */
import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=dirname(fileURLToPath(import.meta.url)),out=process.argv[2]??resolve(dir,'../../dist/studio-impact.html')
const bundle=await build({entryPoints:[resolve(dir,'studio.js')],bundle:true,write:false,minify:true,format:'iife',target:['es2022'],loader:{'.glb':'dataurl','.webp':'dataurl','.wav':'dataurl','.m4a':'dataurl','.ogg':'dataurl','.svg':'dataurl'},define:{'process.env.NODE_ENV':'"production"'}})
const script=bundle.outputFiles[0].text.replaceAll('</script','<\\/script'),template=await readFile(resolve(dir,'template.html'),'utf8'),notice=await readFile(resolve(dir,'../../node_modules/three/LICENSE'),'utf8')
await mkdir(dirname(out),{recursive:true});await writeFile(out,template.replace('<!-- SCRIPT -->',()=> '<!-- Three.js MIT License\n'+notice.replaceAll('--','—')+'\n-->\n<script>'+script+'</script>'));console.log(out)

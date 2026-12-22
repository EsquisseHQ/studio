import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

// Only serve the worker, bundled WASM and dictionaries. No image upload.
const files = new Map([
  ['worker.min.js','tesseract.js/dist/worker.min.js'],
  ['tesseract-core-lstm.wasm.js','tesseract.js-core/tesseract-core-lstm.wasm.js'],
  ['tesseract-core-simd-lstm.wasm.js','tesseract.js-core/tesseract-core-simd-lstm.wasm.js'],
  ...['eng','fra'].map(lang=>[lang+'.traineddata.gz','@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz'] as const)
])
export async function GET(_:Request,context:{params:Promise<{file:string}>}){
  const {file}=await context.params
  const asset=files.get(file)
  if(!asset)return new Response(null,{status:404})
  const data=await readFile(join(process.cwd(),'node_modules',asset))
  return new Response(new Uint8Array(data),{headers:{
    'Content-Type':file.endsWith('.js')?'application/javascript':'application/gzip',
    'Cache-Control':'public, max-age=86400'
  }})
}

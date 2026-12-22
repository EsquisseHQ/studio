import type { NextConfig } from 'next'

// Keep the floating development badge clear of the editor and mobile controls.
const config: NextConfig = {
  devIndicators: false,
  outputFileTracingIncludes:{
    '/api/ocr/*':['./node_modules/tesseract.js/dist/worker.min.js','./node_modules/tesseract.js-core/*lstm.wasm.js','./node_modules/@tesseract.js-data/*/4.0.0_best_int/*.gz']
  }
}

export default config

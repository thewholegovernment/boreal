// Bundle only the numerical game modules in Node. No DOM or WebGL.
import {build} from 'esbuild'
export async function load(contents){
  const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents},
    platform:'node',format:'esm',bundle:true,write:false})
  return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
}

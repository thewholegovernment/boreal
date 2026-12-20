import { chromium } from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const url=process.argv[2]||'http://localhost:4173/?test&survival'
try{
 await page.goto(url)
 await page.waitForFunction(()=>!!window.boreal)
 const benchmark=await page.evaluate(({frames,warmup,cabin})=>{
   const g=window.boreal, env=g.environment
   const gl=g.renderer.getContext()
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   g.preset('balanced')
   const info={url:location.href,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),zone:[innerWidth,innerHeight],buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],dpr:devicePixelRatio,mobile:document.body.classList.contains('mobile'),quality:document.getElementById('quality').value}
   const cases=[]
   const pixels=new Uint8Array(4)
   function frame(){
     const t0=performance.now()
     g.step(1/60)
     g.draw()
     const t1=performance.now()
     gl.readPixels(380,175,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     const t2=performance.now()
     const {calls,triangles}=g.renderer.info.render
     return {ms:t2-t0,submit:t1-t0,calls,triangles}
   }
   function key(type){window.dispatchEvent(new KeyboardEvent(type,{code:'KeyD',key:'d',bubbles:true}))}
   for(const place of (cabin?['Cabin']:['Cabin','Old pines'])){
     env.speed=0
     env.setWeather('clear')
     env.bearing=87.15599949322453;env.temperature=27.646818339467792
     env.setHour(place==='Cabin'?14.25:9)
     env.seek(252)
     env.setHour(9)
     g.jump(place)
     for(let i=0;i<warmup;i++)frame()
     key('keydown')
     const timings=[]
     for(let i=0;i<frames;i++)timings.push(frame())
     key('keyup')
     function summarize(k){
       const vals=timings.map(v=>v[k]).sort((a,b)=>a-b)
       const avg=a=>a.reduce((acc,v)=>acc+v,0)/a.length
       return {median:+avg(vals.slice(Math.floor((frames-1)/2),Math.floor(frames/2)+1)).toFixed(2),mean:+avg(vals).toFixed(2),min:+vals[0].toFixed(2),max:+vals.at(-1).toFixed(2)}
     }
     const {x,z}=g.state()
     cases.push({place,frames,ms:summarize('ms'),submit:summarize('submit'),calls:summarize('calls'),triangles:summarize('triangles'),x,z,pixel:[...pixels]})
   }
   return {info,cases}
 }, {cabin:Boolean(process.env.CABIN),frames:Number(process.env.FRAMES||24),warmup:Number(process.env.WARMUP||6)})
 console.log(JSON.stringify({...benchmark,version:browser.version(),errors}, null,2))
}finally{await browser.close()}

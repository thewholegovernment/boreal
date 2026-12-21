import * as T from 'three'
import {floatHeight,pool} from './fishing'
import {offset} from './camp'
import type {Day} from './day'
import type {Position,Site} from './sites'

// A brief roll under the surface, then two broken rings of light drifting
// downstream. The water hides the fish between rises. No persistent marker.
function risingFish(){
  const geometry=new T.PlaneGeometry(2.65,2.65).rotateX(-Math.PI/2)
  const uniforms={age:{value:0},light:{value:1}}
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 place;
      void main(){
        place=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 place;
      uniform float age,light;
      float ripple(float d,float t,float width) {
        return (1.-smoothstep(.006,width,abs(d-.095-.43*t)))*smoothstep(0.,.1,t)*(1.-smoothstep(.3,1.82,t));
      }
      void main(){
        vec2 p=place-vec2(0.,.077*age);
        float d=length(p)+.016*sin(p.x*16.+age*3.)*sin(p.y*14.-age);
        float arc=.35+.65*smoothstep(-.57,.43,sin(16.*p.y-10.*p.x+age));
        float wave=ripple(d,age,.059)*arc+ripple(d,age-.37,.043)*(1.24-arc);
        vec2 f=p-vec2(.15*sin(age*5.),.87*age-.33);
        f.x+=.07*sin(10.*f.y+8.*age);
        float u=length(f*vec2(2.8,1.));
        float body=(1.-smoothstep(.17,.28,u))*sin(3.14159*clamp(age,0.,1.));
        float glint=body*smoothstep(.22,.32,age)*(1.-smoothstep(.33,.48,age));
        float a=max(wave,max(body*.62,glint));
        vec3 col=mix(vec3(.027,.086,.071),vec3(.79,.96,.88),clamp(wave*1.9+glint,0.,1.));
        gl_FragColor=vec4(col*light,a);
        #include <colorspace_fragment>
      }`
  }))
  mesh.renderOrder=3
  return {mesh,uniforms}
}

export function rises(sites:Site[]){
  const views=sites.map((site,i)=>({site,seed:i*3.81,point:offset(site.bank!,-.21,2.1),
    surface:undefined as ReturnType<typeof risingFish>|undefined}))
  return (day:Day,scene:T.Scene,center:Position,time:number,casting?:Site)=>{
    for(const view of views){
      const {site,point,seed}=view
      if(site.bank!.region!==day.region)continue
      if(view.surface)view.surface.mesh.visible=false
      if(site===casting||Math.abs(center.x-point.x)>23||Math.abs(center.z-point.z)>17)continue
      const {closed,rising,difficult}=pool(day,site)
      if(closed)continue
      const cycle=rising?2.6:difficult?6.4:3.7
      const age=(time+seed)%cycle
      if(age>2.2)continue
      const {mesh,uniforms}=view.surface??=risingFish()
      if(!mesh.parent)scene.add(mesh)
      mesh.visible=true
      uniforms.age.value=age
      uniforms.light.value=.08+.87*day.air.daylight+.09*day.air.moon
      const sway=Math.sin(Math.floor((time+seed)/cycle)*4+seed)*.36
      mesh.position.set(point.x,floatHeight(day,site.bank!)+.052,point.z+sway)
    }
  }
}

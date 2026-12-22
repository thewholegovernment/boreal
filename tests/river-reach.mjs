// Use live collision including props, permanent harvests and tree trunks.
export async function riverReach(page,sites){
  return page.evaluate(sites=>{
    const {play}=window.boreal
    const {passable}=play.crossing()
    const issues=[]
    const areas=[]
    for(const level of [.1,.98]){
      const open=(x,z)=>passable(x,z,level)
      const half=212,width=half*2+1
      const mark=new Uint8Array(width**2),queue=new Uint32Array(mark.length)
      let n=0,core=0
      const index=(i,j)=>i+half+(j+half)*width
      function visit(k){
        if(k<0||k>=mark.length||mark[k])return
        const x=(k%width-half)/2,z=(Math.floor(k/width)-half)/2
        mark[k]=1
        if(!open(x,z))return
        if(Math.abs(x)<=32&&z>=-26&&z<=13)core++
        queue[n++]=k
        mark[k]=2
      }
      visit(index(-50,6))
      for(let i=0;i<n;i++){
        const k=queue[i]
        if(k%width<width-1)visit(k+1)
        if(k%width>0)visit(k-1)
        visit(k+width);visit(k-width)
      }
      areas.push({connected:n/4,portage:core/4})
      function reachable(x,z){
        if(!open(x,z))return false
        for(const i of [Math.floor(2*x),Math.ceil(2*x)])for(const j of [Math.floor(2*z),Math.ceil(2*z)]){
          if(mark[index(i,j)]===2)return true
        }
        return false
      }
      for(const [id,x,z] of sites.points){
        if(!reachable(x,z))issues.push([id,x,z,level])
      }
      for(const {id,path} of sites.animals){
        outer:for(let i=1;i<path.length;i++){
          const [u,v]=path[i-1],[a,b]=path[i]
          const count=Math.ceil(Math.hypot(a-u,b-v)*10)
          for(let j=0;j<=count;j++){
            const x=u+(a-u)*j/count,z=v+(b-v)*j/count
            if(!open(x,z)){issues.push([id,x,z,level]);break outer}
          }
        }
      }
    }
    return {areas,issues}
  },sites)
}

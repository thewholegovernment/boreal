export const road=[[-27,1],[-34,2],[-42,4],[-49,5],[-55,5],[-62,2],[-70,1],[-76,3],[-81,5],[-84,4]]
export function postRoad(x:number,z:number,r=0){
  if(x> -27+r||x< -90-r||z< -3-r||z>8+r)return false
  if(x<=-79+r&&x>=-89-r&&z>=-2-r&&z<=6+r)return true
  for(let i=1;i<road.length;i++){
    const [u,v]=road[i-1],[a,b]=road[i]
    if(x<=u+r&&x>=a-r&&Math.abs(z-v-(b-v)*(x-u)/(a-u))<.84+r)return true
  }
  return false
}

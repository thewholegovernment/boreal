// A broad front travels across the whole stand. Ground cover and the tips
// of the crown have different resonances, but feel the same passing gust.
export const gustGLSL=`
  float pressure(vec2 xz,vec2 wind,float t){
    float q=.79*t-.23*dot(xz,wind);
    float wave=sin(q+.57*sin(q*.49+dot(xz,vec2(.057,-.038))));
    return .72+.75*smoothstep(-.15,1.,wave);
  }
`

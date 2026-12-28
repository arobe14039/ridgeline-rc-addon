const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
// Interpolate the two triangles actually rendered in each terrain cell.
export function heightField(positions,cols=260,rows=320,x0=-36,z0=-74,cell=.3){
  const stride=cols+1, row=3*stride
  return (x,z)=>{
    const u=clamp((x-x0)/cell,0,cols-.00001),v=clamp((z-z0)/cell,0,rows-.00001)
    const i=Math.floor(u),j=Math.floor(v),k=3*(i+stride*j)+1
    const a=u-i,b=v-j,p=positions
    return a+b<=1?p[k]*(1-a-b)+p[k+3]*a+p[k+row]*b:
      p[k+row+3]*(a+b-1)+p[k+3]*(1-b)+p[k+row]*(1-a)
  }
}

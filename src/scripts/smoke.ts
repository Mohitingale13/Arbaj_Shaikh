// Bake a turbulent alpha texture once, then advect small overlapping billows.
export function cloud(){
 const sprite=document.createElement('canvas')
 sprite.width=sprite.height=96
 const c=sprite.getContext('2d')!
 const pixels=c.createImageData(96,96)
 const noise=Float32Array.from({length:4096},()=>Math.random())
 const read=(x:number,y:number)=>noise[(x%64)+64*(y%64)]
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const i=(x+y*96)*4
  let density=0
  for(let scale=24;scale>=3;scale/=2){
   const u=x/scale,v=y/scale,a=Math.floor(u),b=Math.floor(v)
   const row=(k:number)=>read(a,k)*(1-u+a)+read(a+1,k)*(u-a)
   density+=(row(b)*(1-v+b)+row(b+1)*(v-b))*.25
  }
  const edge=Math.max(0,1-Math.hypot(x-48,y-48)/47)
  const tint=92+118*density
  pixels.data.set([tint,tint+7,tint+12,Math.max(0,density-.25)*edge*310],i)
 }
 c.putImageData(pixels,0,0)
 return sprite
}


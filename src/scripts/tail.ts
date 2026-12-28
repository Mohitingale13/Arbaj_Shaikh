import {cloud} from './smoke'

// The mask and particle origins share the same seeded erosion field.
// White fades the GT back to the page through the vehicle's multiply layer.
export function tail(image:HTMLImageElement,canvas:HTMLCanvasElement){
 const mobile=matchMedia('(max-width:800px)').matches
 const ctx=canvas.getContext('2d')!
 const parent=canvas.parentElement!
 const signal=document.querySelector<SVGSVGElement>('.signal')!
 const path=signal.querySelector('path')!
 const arc=path.getTotalLength()
 const section=document.querySelector('#expertise')!
 document.body.append(canvas)
 let ratio=1
 function resize(){
  ratio=Math.min(devicePixelRatio,mobile?1.5:1.15)
  canvas.width=Math.ceil(innerWidth*ratio)
  canvas.height=Math.ceil(innerHeight*ratio)
  ctx.setTransform(ratio,0,0,ratio,0,0)
 }
 const step=mobile?2:1
 const mask=document.createElement('canvas')
 mask.className='erosion'
 mask.setAttribute('aria-hidden','true')
 mask.width=1000/step
 mask.height=460/step
 parent.append(mask)
 const s=mask.getContext('2d')!
 s.scale(1/step,1/step)
 s.drawImage(image,0,-80,1000,667)
 const pixels=s.getImageData(0,0,mask.width,mask.height)
 const data=pixels.data
 let seed=61
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const clamp=(n:number)=>Math.max(0,Math.min(1,n))
 const smooth=(n:number)=>n*n*(3-2*n)
 const field=new Float32Array(data.length/4)
 const sources:{x:number;y:number;ink:number;release:number}[]=[]
 // Overlap broad flowing lobes with fine breakup so even the wheel
 // dissolves at the same irregular boundary as the body.
 for(let row=0;row<mask.height;row++){
  const y=row*step+80
  const edge=920+32*clamp((255-y)/50)
  const ripple=22*Math.sin(y*.051)+9*Math.sin(y*.16)+5*Math.cos(y*.34)
  for(let col=0;col<mask.width;col++){
   const k=row*mask.width+col,x=col*step
   const ink=clamp((251-data[4*k])/170)
   const curl=18*Math.sin(x*.038+y*.067)+10*Math.sin(x*.14-y*.13)+6*Math.cos(x*.4+y*.25)
   const release=edge-x-ripple-curl+(random()-.5)*46
   field[k]=release
   if(ink>.06&&y>140&&y<505&&random()<ink*(x>700 ? .82 : .18)){
    sources.push({x,y,ink,release})
   }
  }
 }
 data.fill(255)
 let lastDepth=-1
 function dissolve(depth:number){
  if(depth===lastDepth)return
  lastDepth=depth
  for(let i=0;i<field.length;i++){
   const d=depth-field[i]
   data[4*i+3]=d<=-50?0:d>=50?255:255*smooth(.5+d*.01)
  }
  s.putImageData(pixels,0,0)
  parent.style.opacity=String(1-ease((depth-940)/130))
 }
 const sprite=cloud()
 const tau=Math.PI*2
 const dust=Array.from({length:mobile?2450:4400},()=>{
  const root=sources[Math.floor(random()*sources.length)]
  const u=random(),point=path.getPointAtLength(u*arc),lower=random()>.5
  return {...root,tx:point.x/340,ty:(lower?90-point.y:point.y)/90,lower,
   delay:u*.29+random()*.15,swirl:random()-.5,phase:random(),speed:.18+random()*.27,
   drift:125+random()**2*455,rise:(random()-.54)*210,
   size:(1.25+random()**2*3.7)*(mobile?1.48:1),angle:random()*tau}
 })
 const mist=Array.from({length:22},(_,i)=>({
  phase:i/22,size:95+random()*150,angle:random()*tau,
  drift:175+random()*250,rise:55+random()*140
 }))
 let frame=0,progress=0,wind=0,clock=0,last=0,after=0
 function paint(now:number){
  frame=0
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  wind*=Math.exp(-dt*3)
  clock+=dt*(.78+wind)
  const box=image.getBoundingClientRect()
  const goal=signal.getBoundingClientRect()
  const seam=section.getBoundingClientRect().top
  const middle=goal.top+goal.height/2
  const handoff=clamp(after/Math.max(130,middle+after-innerHeight*.36))
  const depth=progress*260+810*ease((progress-.49)/.51)
  dissolve(depth)
  signal.style.opacity=String(ease((handoff-.87)/.13))
  ctx.clearRect(0,0,canvas.width/ratio,canvas.height/ratio)
  if(handoff>=1||box.top>innerHeight)return
  const scale=box.width/1000
  const lift=Math.max(0,innerHeight*.32-(box.top+320*scale))
  const spread=ease((depth-330)/720)
  const smokeOpacity=1-ease((depth-720)/350)
  if(smokeOpacity>0)for(const puff of mist){
   const t=(puff.phase+clock*.32)%1
   const size=puff.size*(.23+t)*scale
   ctx.save()
   ctx.translate(box.left+(901-depth*.79+t*puff.drift)*scale,box.top+(438-t*puff.rise-14*Math.sin(t*7+puff.angle))*scale)
   ctx.rotate(puff.angle+t*2)
   ctx.globalAlpha=Math.sin(Math.PI*t)*(.24+.16*wind+.1*progress)*smokeOpacity
   ctx.drawImage(sprite,-size/2,-size/2,size,size)
   ctx.restore()
  }
  for(const grain of dust){
   const d=depth-grain.release
   if(d< -60)continue
   const released=ease((d+60)/72)
   const t=(grain.phase+clock*grain.speed)%1
   const life=t*(.48+.52*clamp((d+40)/95))
   const travel=ease((handoff-grain.delay)/.55)
   const gather=ease((d-70)/365)
   const drift=grain.drift*life**1.65*(.86+progress*.27)
   const wake=grain.x+drift+Math.max(0,d-40)*.45
   const cloudX=grain.x*.63+140+Math.sin(clock+grain.angle)*90
   const cloudY=grain.y+life*(grain.rise+25*Math.sin(grain.angle+6*t))-(grain.y-316)*life*.29
   const startX=box.left+scale*mix(wake,cloudX,gather)
   const startY=box.top+scale*cloudY+lift*spread
   const bend=Math.sin(travel*Math.PI)
   const x=mix(startX,goal.left+goal.width*grain.tx,travel)+bend*goal.width*grain.swirl*.46
   const y=mix(startY,goal.top+goal.height*grain.ty,travel)+bend*goal.height*grain.swirl*1.6
   const size=mix(grain.size*(1-.38*t)*scale,mobile ? .94 : 1.32,travel)
   const alpha=Math.min(1,t*10)*ease((1-t)*2.4)*(.55+grain.ink*.41)
   ctx.globalAlpha=released*mix(alpha*(1-.64*gather),.76,travel)*(1-ease((handoff-.92)/.08))
   ctx.fillStyle=y<seam?'#132b3c':grain.lower?'#7fbfb5':'#ef421d'
   const dy=Math.sin(grain.angle+5*t)*size
   ctx.beginPath()
   ctx.moveTo(x-size,y-dy)
   ctx.lineTo(x+size*(1+life),y+dy)
   ctx.lineTo(x-size*.4,y+size*.9)
   ctx.fill()
  }
  ctx.globalAlpha=1
  request()
 }
 function request(){if(!frame)frame=requestAnimationFrame(paint)}
 function fit(){resize();request()}
 fit()
 window.addEventListener('resize',fit)
 return {
  update(p:number,offset:number){
   after=offset
   wind=Math.min(1,wind+Math.abs(p-progress)*5)
   progress=p
   request()
  },
  dispose(){
   window.removeEventListener('resize',fit)
   cancelAnimationFrame(frame)
   mask.remove()
   parent.style.removeProperty('opacity')
   signal.style.removeProperty('opacity')
   ctx.clearRect(0,0,canvas.width,canvas.height)
   parent.append(canvas)
  }
 }
}
function mix(a:number,b:number,t:number){return a+(b-a)*t}
function ease(t:number){return t<=0?0:t>=1?1:t*t*(3-2*t)}


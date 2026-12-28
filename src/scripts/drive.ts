import {tail} from './tail'

export function installDrive(){
 const get=(s:string)=>document.querySelector<HTMLElement>(s)!
 const road=get('.road'), hero=get('.hero'), vehicle=get('.vehicle'), stage=get('.stage')
 const intro=get('.intro'), employer=get('.employer')
 const img=stage.querySelector('img')!
 const rims=stage.querySelectorAll('.rim')
 const canvas=get('.fragments') as HTMLCanvasElement

 let draw:ReturnType<typeof tail>|undefined
 let width=1, mobile=false, length=1, origin=0, frame=0, active=true
 const clamp=(v:number)=>Math.max(0,Math.min(1,v))
 function render(){
  frame=0
  const p=clamp((window.scrollY-origin)/length)
  const fade=clamp((p-.04)/.28)
  const distance=mobile ? .21*p : .04*p+.56*clamp((p-.24)/.76)
  const x=-distance*width
  const y=mobile?0:Math.sin(p*Math.PI)*12
  vehicle.style.transform=mobile?'':'translate3d('+x+'px,'+y+'px,0)'
  stage.style.transform=mobile?'translate3d('+x+'px,0,0) scale('+(1-.34*p)+')':''
  intro.style.opacity=String(mobile?1:1-fade)
  intro.style.transform=mobile?'':'translateY('+(-fade*50)+'px)'
  intro.inert=!mobile&&fade===1
  employer.style.opacity=String(clamp((p-.74)/.24))
  // Roll without slipping: angle in radians = travelled distance / tyre radius.
  rims.forEach((rim,i)=>rim.setAttribute('transform','rotate('+(-distance*180/Math.PI/(i ? .082 : .095))+')'))
  draw?.update(mobile ? clamp(p*1.85) : p, Math.max(0,scrollY-origin-length/(mobile?1.85:1)))
 }
 function request(){if(!frame)frame=requestAnimationFrame(render)}
 function measure(){
  mobile=window.innerWidth<=800
  width=stage.offsetWidth
  const top=Math.min(88,window.innerHeight-hero.offsetHeight)
  hero.style.setProperty('--pin',top+'px')
  origin=mobile?Math.max(0,stage.getBoundingClientRect().top+scrollY-innerHeight*.72):88-top
  length=mobile?Math.max(260,stage.getBoundingClientRect().bottom+scrollY-origin-64):Math.max(1,road.offsetHeight-hero.offsetHeight)
  request()
 }
 function ready(){
  if(!active)return
  draw=tail(img,canvas)
  measure()
 }
 road.classList.add('moving')
 if(img.complete&&img.naturalWidth)ready()
 else img.addEventListener('load',ready)
 const observer=new ResizeObserver(measure)
 observer.observe(hero)
 observer.observe(road)
 window.addEventListener('scroll',request,{passive:true})
 measure()
 return ()=>{
  active=false
  observer.disconnect()
  img.removeEventListener('load',ready)
  window.removeEventListener('scroll',request)
  cancelAnimationFrame(frame)
  road.classList.remove('moving')
  intro.inert=false
  for(const el of [intro,vehicle,stage,img,employer])el.removeAttribute('style')
  rims.forEach(rim=>rim.removeAttribute('transform'))
  draw?.dispose()
 }
}






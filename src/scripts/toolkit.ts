import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)

const root=document.querySelector<HTMLElement>('#skills')!
const assembly=root.querySelector<HTMLElement>('.assembly')!
const board=root.querySelector<HTMLElement>('.hardware')!
const nodes=Array.from(root.querySelectorAll<HTMLButtonElement>('.nodes button'))
const panels=Array.from(root.querySelectorAll<HTMLElement>('.module'))
const rail=root.querySelector<HTMLElement>('.rail span')!
const caption=root.querySelector<HTMLElement>('#part-name')!
const contact=document.querySelector<HTMLElement>('#contact')!
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let scene:ReturnType<typeof import('./ecu').mount>|undefined
let progress=0,selected=0,manual=false,step=0,visible=false,flash=1
let pulse:gsap.core.Tween|undefined
const light={t:1}
const fixed=[[50,50],[28,35],[72,35],[30,65],[71,65]]
function staticBoard(){
 board.classList.remove('live')
 scene?.dispose()
 board.querySelector('canvas')?.remove()
 scene=undefined
 nodes.forEach((button,i)=>{
  button.style.left=fixed[i][0]+'%'
  button.style.top=fixed[i][1]+'%'
 })
}
// Scroll, resize and a running pulse can invalidate the scene in the same frame.
let pending=false
function render(){
 if(!visible||!scene||pending)return
 pending=true
 requestAnimationFrame(()=>{
  pending=false
  if(visible)scene?.draw(progress,selected,flash)
 })
}
function choose(i:number){
 selected=i
 panels.forEach((panel,k)=>{
  panel.querySelector('button')!.setAttribute('aria-expanded',String(i===k))
  panel.querySelector('p')!.setAttribute('aria-hidden',String(i!==k))
  nodes[k].setAttribute('aria-pressed',String(i===k))
 })
 caption.textContent=panels[i].dataset.label!
 rail.style.transform='scaleX('+((i+1)/5)+')'
}
for(const button of root.querySelectorAll<HTMLButtonElement>('[data-part]')){
 button.onclick=()=>{
  manual=true
  choose(Number(button.dataset.part))
  energize()
 }
}
function energize(){
  pulse?.kill()
  if(reduced.matches||!scene||!visible)return
  light.t=0
  pulse=gsap.to(light,{t:1,duration:.82,ease:'none',onUpdate:()=>{
   flash=light.t
   render()
  }})
}
root.classList.add('ready')
staticBoard()
choose(0)
const visibility=new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting
 if(visible)render()
 else {pulse?.kill();flash=1}
})
visibility.observe(board)
if(!reduced.matches){
 const loader=new IntersectionObserver(async ([entry])=>{
  if(!entry.isIntersecting)return
  loader.disconnect()
  try{
   const {mount}=await import('./ecu')
   scene=mount(board,nodes)
   scene.draw(progress,selected,flash)
   board.classList.add('live')
   board.querySelector('canvas')!.addEventListener('webglcontextlost',staticBoard,{once:true})
   new ResizeObserver(()=>{scene?.resize();render()}).observe(board)
  }catch{staticBoard()}
 },{rootMargin:'750px'})
 loader.observe(assembly)
}

gsap.matchMedia().add({
  desktop:'(min-width:801px) and (min-height:720px)',
  phone:'(max-width:800px) and (min-height:660px)',
  reduce:'(prefers-reduced-motion:reduce)',
  always:'(min-width:0px)'
},context=>{
 const {desktop,phone,reduce}=context.conditions!
 const offset=phone?68:88
 const sequence=(desktop||phone)&&!reduce
 root.style.setProperty('--offset',offset+'px')
 root.classList.toggle('sequenced',sequence)
 if(sequence){
  const state={p:0}
  progress=0
  render()
  gsap.to(state,{p:1,ease:'none',scrollTrigger:{
   trigger:assembly,start:'top top+='+offset,end:'bottom bottom',scrub:.22
  },onUpdate:()=>{
   progress=state.p
   const next=Math.min(4,Math.floor(progress*5))
   if(step!==next){step=next;manual=false}
   if(!manual&&selected!==step){choose(step);energize()}
   render()
  }})
 }else{progress=1;render()}
 if(!reduce){
  gsap.to(root.querySelector('.outgoing'),{'--charge':0,ease:'none',scrollTrigger:{
   trigger:'.outgoing',start:'top 98%',end:'bottom 67%',scrub:.22,
   onUpdate:self=>contact.classList.toggle('charged',self.progress>.82&&self.progress<1)
  }})
 }
 return ()=>{root.classList.remove('sequenced');contact.classList.remove('charged')}
})

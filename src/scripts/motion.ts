import {installDrive} from './drive'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
const all=(s:string)=>Array.from(document.querySelectorAll<HTMLElement>(s))
const one=(s:string)=>all(s)[0]
const menu=one('#menu'), nav=one('nav')
function toggle(open:boolean){
 nav.classList.toggle('open',open)
 menu.setAttribute('aria-expanded',String(open))
}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target as Node))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle(false);menu.focus()}})
const links=all('nav a')
const header=one('header')
function update(){
 header.classList.toggle('compact',window.scrollY>0)
 const current=links.filter(a=>one(a.getAttribute('href')!).getBoundingClientRect().top<=120).pop()
 links.forEach(a=>a.classList.toggle('active',a===current))
}
window.addEventListener('scroll',update,{passive:true})
update()
let index=0
const motion=matchMedia('(prefers-reduced-motion:no-preference)')
function drive(){
 if(!motion.matches)return
 gsap.fromTo('.readout a:not([hidden])',{y:9,opacity:0},{y:0,opacity:1,duration:.35,overwrite:true})
}
function select(delta:number){
 index=(index+delta+3)%3
 all('.readout a').forEach((a,i)=>a.hidden=i!==index)
 one('#count').textContent='0'+(index+1)
 one('.track span').style.transform='translateX('+100*index+'%)'
 drive()
}
all('.controls button').forEach((el,i)=>el.onclick=()=>select(i?1:-1))
let start=0
one('.stage').addEventListener('touchstart',e=>start=e.touches[0].clientX,{passive:true})
one('.stage').addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-start
 if(Math.abs(dx)>50)select(dx<0?1:-1)
})
gsap.matchMedia().add('(prefers-reduced-motion:no-preference)',()=>{
 const cleanup=installDrive()
 gsap.from('.intro>*',{opacity:0,y:12,stagger:.055,duration:.55})
 drive()
 all('.job').slice(1).forEach((job,i)=>{
 if(getComputedStyle(job).position==='sticky')gsap.to(all('.job')[i],{scale:.94, ease:'none',scrollTrigger:{trigger:job,start:'top 72%',end:'top 20%',scrub:true}})
 })
 return cleanup
})





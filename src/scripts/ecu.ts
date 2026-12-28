import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pins=[[0,0],[-3.05,1.67],[3.08,1.7],[-2.75,-1.64],[2.93,-1.65]]
const clamp=(x:number)=>Math.max(0,Math.min(x,1))
const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t)}
const gold=0xe1ad56, tin=0xb1bbbf, dark=0x161b20
// Draw solder mask, vias, parallel etched tracks and silkscreen once.
function artwork(){
 const a=document.createElement('canvas')
 a.width=1536;a.height=1106
 const c=a.getContext('2d')!
 c.fillStyle='#095047';c.fillRect(0,0,a.width,a.height)
 c.translate(768,553);c.scale(153.6,-153.6)
 let seed=25
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let n=0;n<265;n++){
  const x=rand()*9.5-4.75,y=rand()*6.8-3.4
  c.fillStyle='#2d7e6a';c.beginPath();c.arc(x,y,.025,0,7);c.fill()
  c.fillStyle='#072a24';c.beginPath();c.arc(x,y,.014,0,7);c.fill()
 }
 for(const sx of [-1,1])for(const sy of [-1,1]){
  c.save();c.scale(sx,sy)
  for(let j=0;j<23;j++){
   const o=j*.047
   c.strokeStyle=j%5?'#207562':'#458f70';c.lineWidth=.018
   c.beginPath();c.moveTo(1,.07+o);c.lineTo(1.55+.36*o,.07+o)
   c.lineTo(2.52+.36*o,1.04+o);c.lineTo(3.6,1.04+o)
   c.lineTo(4.22,1.66+o);c.lineTo(4.63,1.66+o);c.stroke()
   c.beginPath();c.moveTo(.06+o,1);c.lineTo(.06+o,1.65+.38*o)
   c.lineTo(1.3+o,2.89+.38*o);c.lineTo(4,2.89+.38*o);c.stroke()
  }
  c.strokeStyle='#a8cdc0';c.lineWidth=.012;c.strokeRect(2.04,.8,2,1.7)
  c.restore()
 }
 c.strokeStyle='#d1dac0';c.lineWidth=.016;c.strokeRect(-4.82,-3.43,9.64,6.86)
 c.strokeRect(-1.4,-1.4,2.8,2.8)
 c.scale(1,-1);c.fillStyle='#d7e6d2';c.font='bold 0.16px monospace'
 c.fillText('AS  /  ECU     REV 1.0',-4.04,-2.85)
 c.fillText('CAN_H   CAN_L',2.35,-2.83)
 c.fillText('J1   TEST',-4.02,2.76)
 c.fillText('U1',-1.37,-1.5)
 for(let i=0;i<46;i++)c.fillRect(2.35+i*.038,2.66,.012+rand()*.018,.3)
 c.fillStyle='#071c1b'
 c.shadowColor='#00110f';c.shadowBlur=18;c.shadowOffsetY=8
 for(let i=0;i<5;i++){
  const [x,y]=pins[i]
  const w=i?1.72:1.94,h=i?1.19:1.94
  c.fillRect(x-w/2,-y-h/2,w,h)
 }
 for(const side of [-1,1])for(let i=0;i<5;i++){
  c.beginPath();c.arc(side*(.32+i*.52),2.77,.21,0,7);c.fill()
 }
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

export function mount(host:HTMLElement,nodes:HTMLButtonElement[]){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 const scene=new T.Scene()
 const cam=new T.OrthographicCamera(-6.9,6.9,5.75,-5.75,.1,90)
 cam.position.z=32
 const board=new T.Group()
 scene.add(board)
 const sky=new T.HemisphereLight(0xf1ffff,0x4e767e,1.1)
 const key=new T.DirectionalLight(0xfff4e4,2.35);key.position.set(-3,6,9)
 const rim=new T.DirectionalLight(0x96dfff,2.1);rim.position.set(4,-6,2)
 scene.add(key,sky,rim)
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.26,roughness:.39})
 const chunks:T.BufferGeometry[]=[]
 function add(g:T.BufferGeometry,x:number,y:number,z:number,hex:number){
  const col=new T.Color(hex),count=g.attributes.position.count
  const colors=new Float32Array(count*3)
  for(let i=0;i<count;i++)col.toArray(colors,i*3)
  g.deleteAttribute('uv')
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  chunks.push(g.translate(x,y,z))
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>
  add(new T.BoxGeometry(w,h,d),x,y,z,color)
 const disk=(x:number,y:number,z:number,r:number,d:number,color:number)=>
  add(new T.CylinderGeometry(r,r,d,24).rotateX(Math.PI/2),x,y,z,color)
 function batch(){
  const mesh=new T.Mesh(mergeGeometries(chunks),metal)
  chunks.forEach(g=>g.dispose());chunks.length=0
  board.add(mesh);return mesh
 }
 // Cast base, cooling ribs and mounting bushings.
 box(0,0,-.48,10.56,7.76,.52,0x7f919b)
 box(0,0,-.19,10.25,7.44,.14,0x283841)
 box(0,0,-.075,10,7.2,.15,0x07453b)
 for(const side of [-1,1]){
  for(let i=0;i<23;i++)box(side*5.29,i*.317-3.5,-.46,.4,.09,.52,tin)
  for(const y of [-3.04,3.04]){
   const x=side*4.47
   disk(x,y,.025,.31,.045,gold);disk(x,y,.09,.24,.1,tin)
   disk(x,y,.15,.128,.04,0x34454c);disk(x,y,.178,.085,.015,0x0d1924)
  }
  for(let i=0;i<8;i++){
   const x=side*(.21+i*.46)
   box(x,3.24,.065,.31,.15,.11,tin);box(x,3.24,.085,.21,.16,.13,dark)
  }
  for(let i=0;i<5;i++){
   const x=side*(.32+i*.52)
   disk(x,-2.77,.29,.209,.56,0x172630);disk(x,-2.77,.59,.191,.045,tin)
   box(x,-2.77,.618,.26,.017,.01,0x515f66)
   box(x,-2.77,.618,.017,.26,.01,0x515f66)
  }
  for(let i=0;i<12;i++){
   const x=side*(1.72+i*.223)
   box(x,.11,.054,.118,.35,.088,tin)
   box(x,.11,.07,.128,.21,.11,i%3?0x282626:0xc99e6d)
  }
  for(let i=0;i<16;i++){
   const y=i*.317-2.38
   box(side*4.49,y,.06,.35,.155,.095,tin)
   box(side*4.49,y,.084,.2,.161,.115,i%4?0xb19166:dark)
  }
 }
 for(let i=0;i<16;i++){
  const x=i*.113-.847
  for(const sign of [-1,1]){
   box(x,sign*1.14,.023,.066,.41,.035,gold)
   box(sign*1.14,x,.023,.41,.066,.035,gold)
  }
 }
 for(const [x,y] of pins.slice(1))box(x,y,.038,1.82,1.34,.074,0x263838)
 batch()
 const map=artwork()
 const pcb=new T.Mesh(new T.PlaneGeometry(10,7.2),new T.MeshStandardMaterial({map,roughness:.84}))
 pcb.position.z=.004;board.add(pcb)
 const parts=pins.map(([x,y],i)=>{
  if(i===0){
   box(0,0,.23,2.08,2.08,.34,dark);box(0,0,.412,1.98,1.98,.04,0x30353b)
   disk(-.84,.84,.44,.055,.015,tin)
   for(let k=0;k<16;k++)for(const side of [-1,1]){
    const v=k*.113-.847
    box(v,side*1.14,.13,.059,.26,.13,tin);box(side*1.14,v,.13,.26,.059,.13,tin)
   }
  }else if(i===3){
   box(0,0,.36,1.96,1.38,.51,0x202a2c)
   box(0,0,.63,1.76,1.18,.06,0x060d12)
   for(let j=0;j<7;j++)for(let k=0;k<3;k++)box(j*.24-.72,k*.31-.31,.86,.075,.075,.48,gold)
  }else if(i===4){
   box(0,0,.32,1.88,1.42,.48,0x8d9ba1)
   for(let k=0;k<11;k++)box(k*.158-.79,0,.68,.075,1.38,.29,tin)
  }else{
   for(const side of [-1,1]){
    box(.46*side,0,.28,.66,1.26,.33,i===1?dark:0x425863)
    for(let j=0;j<8;j++)for(const dir of [-1,1])
     box(.46*side+dir*.37,j*.142-.49,.18,.14,.065,.16,tin)
    disk(.46*side-.21,.49,.46,.04,.015,gold)
   }
  }
  const part=batch();part.position.set(x,y,0);return part
 })
 // Conductor bundles stay in board space as the camera angle changes.
 const wires=pins.slice(1).map(([x,y])=>{
  const g=new T.BufferGeometry(),coords:number[]=[],time:number[]=[]
  const sx=Math.sign(x),sy=Math.sign(y)
  for(let n=-2;n<=2;n++){
   const t=.55+n*.091
   coords.push(sx*1.31,sy*t,.052,sx*(1.47+n*.035),sy*t,.052,
    sx*(2+n*.035),sy*(t+.53),.052,x,sy*(t+.53),.052)
   time.push(0,.14,.62,1)
  }
  const indices=[]
  for(let j=0;j<20;j+=4)indices.push(j,j+1,j+1,j+2,j+2,j+3)
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  g.setAttribute('along',new T.Float32BufferAttribute(time,1));g.setIndex(indices)
  const mat=new T.ShaderMaterial({
   uniforms:{pulse:{value:-1},power:{value:0}},
   vertexShader:'attribute float along; varying float u; void main(){u=along; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying float u;uniform float pulse;uniform float power;void main(){float hot=1.-smoothstep(.0,.27,abs(pulse-u));gl_FragColor=vec4(mix(vec3(.19,.46,.39),vec3(.47,1.,.82),power)+hot*vec3(.86,.35,.06),1.);}'
  })
  board.add(new T.LineSegments(g,mat));return mat.uniforms
 })
 const leads=pins.map(([x,y],i)=>{
  const w=i ? .81 : .96,h=i ? .57 : .96
  const corners=[]
  for(const a of [-w,w])for(const b of [-h,h])
   corners.push(a,b,0,a,b,1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(corners,3))
  const line=new T.LineSegments(g,new T.LineDashedMaterial({color:0xbdfbed,dashSize:.05,gapSize:.055,transparent:true,opacity:.6}))
  line.computeLineDistances()
  line.position.set(x,y,.08)
  board.add(line)
  return line
 })
 const leds=wires.map(()=>{
  const led=new T.Mesh(new T.SphereGeometry(.082,10,6),new T.MeshBasicMaterial({color:0xff6929}))
  board.add(led)
  return led
 })
 const v=new T.Vector3()
 host.prepend(renderer.domElement)
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55,1100/host.clientWidth))
  renderer.setSize(host.clientWidth,host.clientHeight,false)
 }
 function draw(p:number,selected:number,flash:number){
  board.rotation.set(-.78+.64*ease(p),-.22+.22*ease(p),-.29+.26*ease(p))
  board.position.y=-.55*(1-p)
  parts.forEach((part,i)=>{
   const t=ease((p*5.6-i)/1.3)
   part.position.z=(1-t)*[3.4,2.75,2.95,1.36,1.7][i]
   leads[i].scale.z=part.position.z
   leads[i].visible=t<.97
   leads[i].material.opacity=selected===i ? .95 : .4
   part.rotation.z=(1-t)*(i%2?-.13:.13)
  })
  wires.forEach(({power,pulse},i)=>{
   const active=selected===0||selected===i+1
   power.value=Math.max(ease((p*5.6-i-1.25)/.9)*(active?1:.48),active?Math.sin(flash*Math.PI):0)
   pulse.value=active&&flash<1?flash*1.5-.25:(p*5.6-i-1.26)*1.5
   const u=clamp(pulse.value),[x,y]=pins[i+1]
   const d=clamp((u-.14)/.48)
   const led=leds[i]
   led.position.set(Math.sign(x)*(1.31+.16*clamp(u/.14)+.53*d+(Math.abs(x)-2)*clamp((u-.62)/.38)),Math.sign(y)*(.55+.53*d),.14)
   led.visible=u>0&&u<1
  })
  renderer.render(scene,cam)
  parts.forEach((part,i)=>{
   v.copy(part.position);v.z+=i===3?1.16:.64
   v.applyMatrix4(board.matrixWorld).project(cam)
   nodes[i].style.left=(v.x+1)*50+'%'
   nodes[i].style.top=(1-v.y)*50+'%'
  })
 }
 resize()
 function dispose(){
  board.traverse(obj=>{
   if(obj instanceof T.Mesh||obj instanceof T.LineSegments){
    obj.geometry.dispose()
    obj.material.dispose()
   }
  })
  map.dispose()
  renderer.dispose()
 }
 return {resize,draw,dispose}
}

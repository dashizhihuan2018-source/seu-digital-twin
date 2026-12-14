'use strict'
const $=x=>document.querySelector(x),stage=$('#stage'),pic=$('#frame'),seek=$('input'),controls=Array.from(document.querySelectorAll('nav button'))
const names=['东面','东南侧','南面','西南侧','西面','西北侧','北面','东北侧']
let n=6,mode='orbit',drag=null,rev=0
const file=i=>'v'+String((i+72)%72).padStart(2,'0')
const cache=new Map()
function get(key){
 if(cache.has(key))return cache.get(key)
 const im=new Image()
 const done=new Promise((yes,no)=>{im.onload=()=>yes(im);im.onerror=()=>{cache.delete(key);no(new Error('load'))}})
 im.src='views/'+key+'.webp';cache.set(key,done)
 if(cache.size>18)cache.delete(cache.keys().next().value)
 return done
}
function paint(i,which='orbit'){
 const count=++rev
 mode=which;n=((i%72)+72)%72
 const rot=mode==='orbit',key=rot?file(n):mode
 const name=rot?names[Math.round(n/9)%8]:controls.find(b=>b.dataset.k===mode).textContent
 seek.value=n;$('output').textContent=String(n*5).padStart(3,'0')+'°'
 seek.setAttribute('aria-valuetext',n*5+'° '+names[Math.round(n/9)%8])
 controls.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===mode)))
 $('#hint').textContent=rot?'左右拖动环视，点选下方细部近看':'细部视图 · 拖动或使用方向键返回环视'
 $('#notice').textContent=''
 get(key).then(im=>{
  if(count!==rev)return
  pic.src=im.src;pic.alt='九龙湖体育馆 · '+name;$('#label').textContent=name
  if(rot)for(const dx of [1,-1,2,-2])get(file(n+dx)).catch(()=>{})
 }).catch(()=>{if(count===rev)$('#notice').textContent='画面载入失败，请重试或切换视角'})
}
controls.forEach(b=>b.onclick=()=>paint(n,b.dataset.k))
seek.oninput=()=>paint(Number(seek.value))
$('#left').onclick=()=>paint(n-1);$('#right').onclick=()=>paint(n+1)
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('button'))return
 stage.setPointerCapture(e.pointerId);drag={x:e.clientX,i:n,id:e.pointerId}
}
stage.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x
 const i=drag.i+Math.round(dx/Math.max(6,stage.offsetWidth/55))
 if(i!==n&&Math.abs(dx)>3)paint(i)
}
stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=()=>{drag=null}
stage.oncontextmenu=e=>e.preventDefault()
function sync(){
 const active=!!document.fullscreenElement||stage.classList.contains('full')
 $('#expand').title=active?'退出全屏':'全屏';$('#expand').setAttribute('aria-label',$('#expand').title)
}
$('#expand').onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if(stage.classList.contains('full'))stage.classList.remove('full')
 else try{await stage.requestFullscreen()}catch{stage.classList.add('full')}
 sync()
}
document.addEventListener('fullscreenchange',sync)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){stage.classList.remove('full');sync()}
 if(e.target===seek)return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();paint(n+(e.key==='ArrowLeft'?-1:1))}
})
paint(6)

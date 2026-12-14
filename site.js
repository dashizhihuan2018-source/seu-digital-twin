'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],grid=$('#grid'),more=$('#more'),viewer=$('#viewer'),stage=$('#stage'),angle=$('#angle'),ctx=$('canvas').getContext('2d');
let site='all',limit=12,active=null,pos=0,drag=null,cache=new Map(),tick=0,returnTo=null;
const area=id=>id.startsWith('s')?'四牌楼':'九龙湖',file=(id,k)=>'views/'+id+'/'+String(k).padStart(2,'0')+'.webp?v=2';
const norm=s=>s.toLowerCase().replace(/第|[\s·（）-]/g,'').replace(/[一二三四五六七八]/g,t=>' 一二三四五六七八'.indexOf(t)).replace(/教学楼/g,'教');
function list(){
 let term=norm($('#q').value),matches=buildings.filter(([id,n])=>(site==='all'||id.startsWith(site)||site==='j'&&id==='gym')&&norm(area(id)+n+id+(id==='gym'?'体育馆':'')+(id==='s099'?'东南大学大礼堂':'')).includes(term));
 $('#total').textContent=matches.length+' 组建筑环视';
 grid.replaceChildren();
 for(let [id,n] of matches.slice(0,limit)){
 let a=document.createElement('a');a.className='card';a.dataset.id=id;a.href=id==='gym'?'gym/':'#view-'+id;
 a.innerHTML='<div><img loading="lazy" width="1104" height="786" draggable="false" alt="" src="'+(id==='gym'?'gym/views/v06.webp':file(id,0))+'"><b>360°</b></div><small>'+area(id)+'校区</small><h3>'+n+'<span>↗</span></h3>';
 if(id!=='gym')a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();returnTo=a;history.pushState({orbit:true},'',a.hash);route()});
 grid.appendChild(a)
 }
 more.hidden=matches.length<=limit;
 if(!matches.length)grid.textContent='没有找到这栋建筑。请换一个名称或选择全部校区。'
}
all('[data-site]').forEach(b=>b.onclick=()=>{site=b.dataset.site;limit=12;all('[data-site]').forEach(v=>v.setAttribute('aria-pressed',v===b));list()});
$('#q').oninput=()=>{limit=12;list()};more.onclick=()=>{let prev=limit;limit+=12;list();grid.children[prev]?.focus({preventScroll:true})};
function image(k){if(cache.has(k))return cache.get(k);let v=new Image();v.src=file(active,k);cache.set(k,v);return v}
async function show(k){
 pos=((k%24)+24)%24;angle.value=pos;$('#deg').textContent=pos*15+'°';let q=++tick;
 try{let v=image(pos);await v.decode();if(q!==tick)return;ctx.drawImage(v,0,0);$('#waiting').hidden=true;for(let d of [-2,-1,1,2])image((pos+d+24)%24)}
 catch{if(q===tick){cache.delete(pos);$('#waiting').textContent='加载失败，请切换角度重试';$('#waiting').hidden=false}}
}
function route(){
 const item=buildings.find(([id])=>id!=='gym'&&location.hash==='#view-'+id);
 if(!item){if(viewer.open){viewer.close();document.body.style.overflow='';active=null;tick++;cache.clear();returnTo?.focus({preventScroll:true});returnTo=null}return}
 if(active===item[0])return;
 active=item[0];cache.clear();ctx.clearRect(0,0,1104,786);$('#name').textContent=item[1];$('#campus').textContent=area(active)+'校区　 /　 360° 环视';$('#waiting').textContent='载入视图…';$('#waiting').hidden=false;
 if(!viewer.open)viewer.showModal();document.body.style.overflow='hidden';stage.focus();show(0)
}
function closeView(){if(history.state?.orbit)history.back();else{history.replaceState(null,'','#cases');route();$('#cases').scrollIntoView()}}
$('#close').onclick=closeView;viewer.oncancel=e=>{e.preventDefault();closeView()};viewer.onclick=e=>{if(e.target===viewer&&(e.offsetX<0||e.offsetX>viewer.clientWidth||e.offsetY<0||e.offsetY>viewer.clientHeight))closeView()};
$('#prev').onclick=()=>show(pos-1);$('#next').onclick=()=>show(pos+1);angle.oninput=()=>show(Number(angle.value));
viewer.onkeydown=e=>{if(e.target===angle)return;if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(pos+(e.key==='ArrowLeft'?-1:1))}};
stage.onpointerdown=e=>{if(!e.isPrimary)return;drag=[e.clientX,pos,e.pointerId];stage.setPointerCapture(e.pointerId)};
stage.onpointermove=e=>{if(!drag||drag[2]!==e.pointerId)return;let n=drag[1]+Math.round((drag[0]-e.clientX)/Math.max(11,stage.clientWidth/22));if((n+240)%24!==pos)show(n)};
stage.onlostpointercapture=()=>{drag=null};
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);list();route();
const contact=$('#wechat');
function openContact(){
 if(!contact.open)contact.showModal();
 document.body.style.overflow='hidden';
}
all('[data-contact]').forEach(a=>a.onclick=e=>{e.preventDefault();openContact()});
$('#dismiss').onclick=()=>contact.close();
contact.onclose=()=>{if(!viewer.open)document.body.style.overflow='';if(location.hash==='#contact')history.replaceState(null,'','#contact-info')};
$('#contact').id='contact-info';
contact.onclick=e=>{const r=contact.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)contact.close()};
function openFromLink(){if(location.hash==='#contact')openContact()}
addEventListener('hashchange',openFromLink);openFromLink();
const film=$('#film'),premiere=$('#premiere');
function startFilm(src){
 premiere.hidden=false;film.muted=true;film.src=src;film.load();
 const play=()=>film.play().catch(()=>{film.controls=true});
 if(!location.hash)play();
 $('#sound').onclick=()=>{film.muted=!film.muted;play()};
 film.onvolumechange=()=>{$('#sound').textContent=film.muted?'开启声音':'静音'};
 $('#fullscreen').onclick=async()=>{play();try{if(document.fullscreenElement)await document.exitFullscreen();else if(premiere.requestFullscreen)await premiere.requestFullscreen();else if(film.webkitEnterFullscreen)film.webkitEnterFullscreen()}catch{film.controls=true}};
 document.addEventListener('fullscreenchange',()=>{$('#fullscreen').textContent=document.fullscreenElement?'退出全屏':'全屏播放'});
 const entered=()=>{film.muted=true;play()};const enter=document.querySelector('#premiere a');enter.setAttribute('href','');enter.onclick=async e=>{e.preventDefault();exit();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);premiere.scrollIntoView({block:'start'});entered()};
 const exit=()=>{film.pause();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
 $('#premiere a').onclick=exit;
 film.onended=()=>{exit();if(premiere.getBoundingClientRect().top>-100)$('#top').scrollIntoView()};
 film.onerror=()=>{premiere.hidden=true};
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&!document.fullscreenElement)film.pause()}).observe(premiere)
}
if(film.dataset.release)startFilm(film.dataset.release);

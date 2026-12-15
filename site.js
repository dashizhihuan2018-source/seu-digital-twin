'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],grid=$('#grid'),more=$('#more'),viewer=$('#viewer'),stage=$('#stage');
let site='all',offset=0,active=null,returnTo=null;
const area=id=>id.startsWith('s')?'四牌楼':'九龙湖',file=(id,k)=>'views/'+id+'/'+String(k).padStart(2,'0')+'.webp?v=2';
const norm=s=>s.toLowerCase().replace(/第|[\s·（）-]/g,'').replace(/[一二三四五六七八]/g,t=>' 一二三四五六七八'.indexOf(t)).replace(/教学楼/g,'教');
// Native lazy-loading can fetch several screens ahead on slow connections.
const pictures = new IntersectionObserver(entries => {
 for (const {target, isIntersecting} of entries) {
  if (!isIntersecting) continue;
  pictures.unobserve(target);
  target.src = target.dataset.src;
 }
}, {rootMargin:'240px 0px'});
const previous=$('#prev');
const pageSize=()=>innerHeight<650 ? (innerWidth<=760 ? 2 : 4) : (innerWidth<=760 ? 4 : 8);
let size=pageSize();
addEventListener('resize',()=>{
 if(size===pageSize())return;
 size=pageSize();offset=Math.floor(offset/size)*size;list();
});
function list(){
 let term=norm($('#q').value),matches=buildings.filter(([id,n])=>(site==='all'||id.startsWith(site)||site==='j'&&id==='gym')&&norm(area(id)+n+id+(id==='gym'?'体育馆':'')+(id==='s099'?'东南大学大礼堂':'')).includes(term));
 $('#total').textContent=matches.length+' 组建筑环视';
 grid.querySelectorAll('img').forEach(img=>pictures.unobserve(img));
 grid.replaceChildren();
 for(let [id,n] of matches.slice(offset,offset+size)){
 let a=document.createElement('a');a.className='card';a.dataset.id=id;a.href='#view-'+id;
 a.innerHTML='<div><img loading="lazy" width="1104" height="786" draggable="false" alt="" data-src="'+(id==='gym'?'gym/views/v06.webp':file(id,0))+'"><b>3D　↗</b></div><small>'+area(id)+'校区</small><h3>'+n+'<span>↗</span></h3>';
 a.addEventListener('click',openView);
 grid.appendChild(a);
 pictures.observe(a.querySelector('img'));
 }
 previous.disabled=offset===0;
 more.disabled=offset+size>=matches.length;
 $('#page').textContent=matches.length?(offset/size+1)+' / '+Math.ceil(matches.length/size):'0 / 0';
 if(!matches.length)grid.textContent='没有找到这栋建筑。请换一个名称或选择全部校区。'
}
all('[data-site]').forEach(b=>b.onclick=()=>{site=b.dataset.site;offset=0;all('[data-site]').forEach(v=>v.setAttribute('aria-pressed',v===b));list()});
$('#q').oninput=()=>{offset=0;list()};
previous.onclick=()=>{offset-=size;list()};
more.onclick=()=>{offset+=size;list()};
let job=null,action=null,ownsScreen=false;
const native=()=>document.fullscreenElement||document.webkitFullscreenElement;
function fullscreen(){
 if(native())return;
 const el=document.documentElement;
 const enter=el.requestFullscreen||el.webkitRequestFullscreen;
 if(!enter)return;
 ownsScreen=true;
 try{Promise.resolve(enter.call(el)).catch(()=>ownsScreen=false)}catch{ownsScreen=false}
}
function leaveScreen(){
 if(!ownsScreen||!native())return;
 ownsScreen=false;
 Promise.resolve((document.exitFullscreen||document.webkitExitFullscreen).call(document)).catch(()=>{});
}
function updateScreen(){
 if(!native())ownsScreen=false;
 else if(!viewer.open)leaveScreen();
 $('#screen-mode').textContent=native()?'退出全屏':'全屏';
}
for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,updateScreen);
$('#screen-mode').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
$('#screen-mode').onclick=()=>{if(native()){ownsScreen=true;leaveScreen()}else fullscreen()};
function openView(e){
 const link=e.currentTarget;
 if(!link.hash.startsWith('#view-')||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 returnTo=link;
 history.pushState({orbit:true},'',link.hash);
 route();
 fullscreen();
}
$('#orbit').addEventListener('click',openView);
$('#orbit-more')?.addEventListener('click',openView);
const wait=$('#waiting');
function message(text,retry=false){
 wait.hidden=false;wait.replaceChildren(text);
 if(retry){
  const button=document.createElement('button');
  button.textContent='重试';button.onclick=()=>loadModel(active);
  wait.appendChild(button);
 }
}
async function loadModel(id){
 job?.abort();action=null;
 job=new AbortController();
 const {signal}=job;
 stage.querySelector('canvas')?.remove();
 stage.dataset.state='loading';
 const cover=$('#model-cover');
 cover.src=id==='gym'?'gym/views/v06.webp':file(id,0);
 cover.hidden=false;
 message('正在载入三维模型…');
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-label',$('#name').textContent+'三维模型');
 stage.prepend(canvas);
 const fail=()=>{
  if(signal.aborted)return;
  action=null;stage.dataset.state='error';cover.hidden=false;
  message('三维画面未能载入，请检查网络或 WebGL 支持。',true);
 };
 canvas.addEventListener('webglcontextlost',fail,{signal});
 try{
  const [module,bytes]=await Promise.all([
   import('./orbit/viewer.js'),
   fetch('orbit/'+id+'.bin',{signal,cache:'no-store'}).then(r=>{
    if(!r.ok)throw Error('asset');
    return r.arrayBuffer();
   })
  ]);
  if(signal.aborted)return;
  const control=await module.mount(canvas,id,bytes,signal);
  if(signal.aborted)return;
  action=control;
  stage.dataset.state='ready';cover.hidden=true;wait.hidden=true;
 }catch{fail()}
}
function route(){
 const item=buildings.find(([id])=>location.hash==='#view-'+id);
 if(!item){
  if(viewer.open){
   job?.abort();action=null;active=null;stage.querySelector('canvas')?.remove();
   viewer.close();leaveScreen();document.body.style.overflow='';
   returnTo?.focus({preventScroll:true});returnTo=null;
  }
  return;
 }
 if(active===item[0])return;
 $('#fx-player').pause();$('#film').pause();
 active=item[0];$('#name').textContent=item[1];$('#campus').textContent=area(active)+'校区';
 $('#gym-details').hidden=active!=='gym';
 if(!viewer.open)viewer.showModal();
 document.body.style.overflow='hidden';
 stage.focus({preventScroll:true});loadModel(active);
}
function closeView(){
 if(history.state?.orbit)history.back();
 else{history.replaceState(null,'','#cases');route();$('#cases').scrollIntoView()}
}
$('#close').onclick=closeView;viewer.oncancel=e=>{e.preventDefault();closeView()};
stage.oncontextmenu=e=>e.preventDefault();
stage.ondblclick=()=>action?.('home');
all('[data-move]').forEach(b=>b.onclick=()=>action?.(b.dataset.move));
viewer.onkeydown=e=>{
 const cmd={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Home:'home','+':'in','=':'in','-':'out'}[e.key];
 if(cmd&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();action?.(cmd)}
};
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);list();route();
const contact=$('#wechat');
function openContact(){
 $("#wechatTitle").textContent=viewer.open?"获取模型，请联系 Nankong":"微信扫码，添加 Nankong";
 const qr=contact.querySelector('img');
 if(!qr.hasAttribute('src'))qr.src=qr.dataset.src;
 if(!contact.open)contact.showModal();
 document.body.style.overflow='hidden';
}
all('[data-contact]').forEach(a=>a.onclick=e=>{e.preventDefault();openContact()});
$('#dismiss').onclick=()=>contact.close();
contact.onclose=()=>{if(!viewer.open)document.body.style.overflow='';if(location.hash==='#contact')history.replaceState(null,'','#contact-info')};

contact.onclick=e=>{const r=contact.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)contact.close()};
function openFromLink(){if(location.hash==='#contact')openContact()}
addEventListener('hashchange',openFromLink);openFromLink();

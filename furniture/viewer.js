// Copyright © 2026 Nankong. 保留所有权利
const $=s=>document.querySelector(s), say=(s,t)=>$(s).textContent=t;
const {models,byRoom}=await fetch('catalog.json?v=256').then(r=>r.json());
const rows=models.slice().sort((a,b)=>rank(a)-rank(b)||a.id.localeCompare(b.id));
function rank(a){return a.id==='SE16'?0:a.id.startsWith('SE')?1:2}
for(const room of Object.keys(byRoom))$('#room').add(new Option(room,room));
let active,view;
function filter(){
 const q=$('#query').value.trim().toLowerCase(),room=$('#room').value;
 const items=rows.filter(r=>(!room||r.rooms.includes(room))&&(r.id+' '+r.name+' '+r.rooms.join(' ')).toLowerCase().includes(q));
 say('#count',items.length+' 件');
 $('#list').replaceChildren(...items.map(r=>{
  const a=document.createElement('a'),img=new Image(),label=document.createElement('span'),meta=document.createElement('small');
  img.alt='';img.loading='lazy';img.src=r.preview;meta.textContent=r.id+'　'+r.mount;
  label.append(meta,r.name);a.href='#'+r.id;a.append(img,label);
  if(active===r)a.setAttribute('aria-current','true');
  a.onclick=()=>$('#stage').scrollIntoView();return a
 }));
}
$('#room').onchange=$('#query').oninput=filter;
async function open(){
 const r=active=rows.find(m=>'#'+m.id===location.hash)||rows[0];
 filter();$('#poster').src=r.preview;$('#poster').hidden=false;$('canvas').hidden=$('#reset').hidden=true;
 say('#group',r.id+'　/　'+r.rooms.join(' · '));say('#title',r.name);say('#description',r.description);
 say('#size','宽 × 深 × 高　'+r.size_m.map(n=>Math.round(n*1000)).join(' × ')+' mm　·　'+r.mount);
 say('#credit',r.author+' · '+(r.id.startsWith('PH')?'Poly Haven · CC0 1.0':'项目素材 · 保留权利'));
 if(r.authorization){
  const link=document.createElement('a');link.href=r.authorization;link.textContent='申请授权 ↗';link.target='_blank';link.rel='noopener';
  $('#credit').append(' · '+r.number+' · ',link);
 }
 say('#message','正在加载 GLB');$('#message').hidden=false;
 try{
  view??=setup();const load=await view;if(active!==r)return;
  await load(r);if(active!==r)return;
  $('#poster').hidden=$('#message').hidden=true;$('canvas').hidden=$('#reset').hidden=false;
  say('#motion','拖动旋转，双指或滚轮缩放。')
 }catch(e){if(active===r){say('#message','当前显示静态预览');say('#motion','三维视图未能载入，请刷新后重试。')}console.warn(e)}
}
async function setup(){
 const T=await import('three'),{OrbitControls,GLTFLoader}=await import('./vendor/viewer-tools.js');
 const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.001,200);
 const controls=new OrbitControls(camera,canvas);controls.enablePan=false;
 const loader=new GLTFLoader();let object,bounds;
 const draw=()=>renderer.render(scene,camera);
 controls.addEventListener('change',draw);
 scene.add(new T.HemisphereLight(0xfff8ed,0xd9d8d8,1.7));
 for(const [power,x,y,z] of [[2.05,-3,5,4],[1.35,4,3,-3],[.45,3,1,4]]){
  const light=new T.DirectionalLight(0xffffff,power);light.position.set(x,y,z);scene.add(light)
 }
 function frame(){
  const w=$('figure').clientWidth,h=$('figure').clientHeight;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(!bounds)return;
  const dir=new T.Vector3(.48,.36,1).normalize();
  camera.position.copy(dir);camera.lookAt(0,0,0);
  const inv=camera.quaternion.clone().invert(),t=Math.tan(camera.fov*Math.PI/360);
  let distance=0;
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
   const p=new T.Vector3(x,y,z).multiply(bounds).multiplyScalar(.5).applyQuaternion(inv);
   distance=Math.max(distance,p.z+1.15*Math.max(Math.abs(p.x)/camera.aspect,Math.abs(p.y))/t)
  }
  controls.minDistance=distance*.2;controls.maxDistance=distance*3;
  camera.position.copy(dir).multiplyScalar(distance);controls.update();draw()
 }
 new ResizeObserver(frame).observe($('figure'));$('#reset').onclick=frame;
 function dispose(root){
  const maps=new Set();
  root.traverse(m=>{if(!m.isMesh)return;m.geometry.dispose();for(const mat of [].concat(m.material)){
   for(const t of Object.values(mat))if(t?.isTexture)maps.add(t);mat.dispose()
  }});
  maps.forEach(t=>{t.dispose();t.image?.close?.()})
 }
 return async r=>{
  const next=(await loader.loadAsync(r.file)).scene;
  if(r!==active)return dispose(next);
  if(object){scene.remove(object);dispose(object)}
  object=next;const box=new T.Box3().setFromObject(object,true);
  object.position.sub(box.getCenter(new T.Vector3()));bounds=box.getSize(new T.Vector3());
  scene.add(object);frame()
 }
}
addEventListener('hashchange',open);open()

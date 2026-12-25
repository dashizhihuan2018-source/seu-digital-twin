import * as T from 'three';
import {GLTFLoader, MeshoptDecoder, OrbitControls} from '../furniture/vendor/viewer-tools.js';
const $=sel=>document.querySelector(sel), all=sel=>[...document.querySelectorAll(sel)];
const stage=$('#stage'), canvas=$('#model'), status=$('#status'), retry=$('#retry'), poster=$('#poster');
const shots={
  hero:[[-.089,.501,.214],[-1,.56,.94],2.35,1.67,'雕件全貌','从低伏的鳞背到仰起的鼻端，沿石雕侧影观察双角的走向。','沿眼眶、唇缘和角脊的残线补形，保留低伏身段与仰首姿态。'],
  front:[[0,.605,.333],[0,0,1],1.78,1.02,'正面与口缘','对照鼻翼、口沿和下颌的刻痕，注意两侧的磨损。','沿鼻梁补齐两翼和外翻的口缘，低门齿之后留出石球的位置。'],
  side:[[0,.605,.333],[-1,0,0],2.26,1,'侧影与角孔','从眉后向鳞背看，角下的小孔与眼窝分别位于头部后方和前方。','双角贴颈后收，角下保留透孔。孔内深处的走向依据外部轮廓推定。'],
  top:[[0,.605,.333],[-.0001,1,0],2.26,1.78,'双角走向','俯看两角之间的间隙和头颈宽度，观察两侧残存的轮廓。','两角从额后延伸，顺着鳞背逐渐收细。远侧轮廓借鉴近侧断面。'],
  horn:[[0,.686,.372],[-.58,.78,-.21],1.57,1.07,'龙角与角枝','追踪眉后到角身的连续上缘，断前的角尖和分枝数量无法从残面确定。','角根保留厚度，末端略微反曲。每侧试补一枚低短角枝，长度和数量尚无定论。'],
  eye:[[-.246,.683,.817],[-1,.17,.29],1.104,.65,'眉弓与石眼','石眼位于眉弓与下眼睑之间。往后可见独立的角下留孔。','补圆石眼，上缘藏入眉弓，下缘由眼睑承托。眼面与面颊沿用同一种石质。'],
  mouth:[[0,.584,1.09],[-.125,-.115,1],.927,.86,'齿舌与石球','口沿可见弧形犬齿和较低的门齿，圆球位于齿列后方。','续补齿冠、舌面和下颌竖刻。石球与口腔的隐蔽连接为推定，原来能否转动仍未知。'],
  rear:[[-.095,.565,.247],[.88,.62,-1],2.44,1.7,'鳞背与身段','从后侧观察鳞片和低伏身段的衔接。背面缺少完整实景覆盖。','顺可见鳞片的走向续接至背部，背底的轮廓和纹路仍有不确定性。']
};
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.02,24);
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setClearColor(0x000000,0);
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
const controls=new OrbitControls(camera,canvas);
controls.minZoom=.55;controls.maxZoom=6;controls.zoomSpeed=.85;
const up=new T.Vector3(0,1,0);
const sky=new T.HemisphereLight(0xfff9ef,0xd5cec3,1.49);scene.add(sky);
function lamp(color,intensity,x,y,z){
  const sun=new T.DirectionalLight(color,intensity);sun.position.set(x,y,z);scene.add(sun);return sun;
}
lamp(0xffefd8,2.27,-3,5,2);lamp(0xe2eeff,.82,2,2,4);lamp(0xfff8ef,1.4,2,4,-4);
const sm=document.createElement('canvas');sm.width=sm.height=256;
const ctx=sm.getContext('2d'),gradient=ctx.createRadialGradient(128,128,0,128,128,128);
for(const [d,a] of [[0,.78],[.51,.55],[.75,.18],[1,0]])gradient.addColorStop(d,'rgba(48,36,21,'+a+')');
ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
const shadow=new T.Group();
function spot(x,z,w,h,opacity){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(sm),opacity,transparent:true,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(x,.216,z);shadow.add(m);
}
spot(0,.24,1.98,2.8,.55);spot(0,-.115,1.82,1.68,.58);spot(0,.9,1.1,1.27,.65);
scene.add(shadow);
let shot='hero', shown='', active=null, requestId=0, goal='';
function draw(){
  shadow.visible=camera.position.y>controls.target.y;
  renderer.render(scene,camera);
}
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight,ratio=w/h;
  const size=Math.max(shots[shot][2]/ratio,shots[shot][3])*(w<690?1.055:1.01);
  Object.assign(camera,{left:-size*ratio/2,right:size*ratio/2,top:size/2,bottom:-size/2});
  camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw();
}
function describe(){
  const info=shots[shot];
  $('#feature').textContent=info[4];
  $('#note').textContent=info[shown==='E2a'?5:6];
}
function setView(key){
  const [target,axis]=shots[key];shot=key;
  controls.target.fromArray(target);camera.position.fromArray(axis).setLength(5).add(controls.target);
  camera.up.copy(up);camera.zoom=1;camera.lookAt(controls.target);
  controls.update();resize();
  canvas.dataset.view=key;
  all('[data-shot]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.shot===key));
  describe();
}
function zoom(delta){
  camera.zoom=T.MathUtils.clamp(camera.zoom*delta,controls.minZoom,controls.maxZoom);
  camera.updateProjectionMatrix();draw();
}
controls.addEventListener('change',draw);
canvas.addEventListener('keydown',event=>{
  const k=event.key;
  if(k==='Home')setView('hero');
  else if(['+','=','-'].includes(k))zoom(k==='-'?1/1.24:1.24);
  else if(k.startsWith('Arrow')){
    const sphere=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    sphere.theta+=k==='ArrowLeft'?-.14:k==='ArrowRight'?.14:0;
    sphere.phi+=k==='ArrowUp'?-.12:k==='ArrowDown'?.12:0;
    sphere.phi=T.MathUtils.clamp(sphere.phi,.001,Math.PI-.001);
    camera.position.setFromSpherical(sphere).add(controls.target);controls.update();
  }else return;
  event.preventDefault();
});
$('#plus').onclick=()=>zoom(1.24);$('#minus').onclick=()=>zoom(1/1.24);$('#reset').onclick=()=>setView('hero');
all('[data-shot]').forEach(el=>el.onclick=()=>setView(el.dataset.shot));
new ResizeObserver(resize).observe(stage);
setView('hero');
// The public LOD keeps baked stone colours. Anchor fine mineral variation in object space.
function grain(material){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 stonePosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstonePosition=position;');
    shader.fragmentShader=`
      varying vec3 stonePosition;
      float fleck(vec3 p){
        p=fract(p*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float mineral(vec3 p){
        vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        vec3 a=vec3(1.,0.,0.);
        return mix(mix(mix(fleck(i),fleck(i+a),f.x),mix(fleck(i+a.yxz),fleck(i+a.xxy),f.x),f.y),
                   mix(mix(fleck(i+a.zyx),fleck(i+a.xyx),f.x),mix(fleck(i+a.yxx),fleck(i+1.),f.x),f.y),f.z)-.5;
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 grainP=stonePosition*245.0;
      float footprint=length(fwidth(grainP));
      float micro=mineral(grainP)*.34*(1.0-smoothstep(1.0,3.6,footprint));
      micro+=mineral(grainP*.39)*.13+mineral(grainP*2.07)*.23*(1.0-smoothstep(.5,2.1,footprint));
      diffuseColor.rgb*=1.0+micro;
    `);
  };
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),cache=new Map();
async function load(version){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
  try{
    const response=await fetch(new URL(version+'.glb',import.meta.url),{signal:controller.signal});
    if(!response.ok)throw Error('HTTP '+response.status);
    const model=(await loader.parseAsync(await response.arrayBuffer(),'')).scene;
    let triangles=0;
    model.traverse(o=>{if(o.isMesh){triangles+=o.geometry.index.count/3;if(version==='R2')grain(o.material)}});
    if(triangles!==({E2a:244996,R2:285000})[version])throw Error('模型面数异常');
    model.userData.triangles=triangles;return model;
  }finally{clearTimeout(timer)}
}
async function select(version){
  const id=++requestId;goal=version;
  if(!active)poster.hidden=version==='E2a';
  stage.setAttribute('aria-busy','true');retry.hidden=true;
  status.textContent='正在载入 '+version+'…';
  if(!cache.has(version))cache.set(version,load(version).catch(err=>{cache.delete(version);throw err}));
  try{
    const next=await cache.get(version);if(id!==requestId)return;
    if(active)scene.remove(active);scene.add(next);active=next;shown=version;
    draw();poster.hidden=true;status.textContent='';
    all('[data-model]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.model===shown));
    describe();
    canvas.dataset.version=shown;canvas.dataset.triangles=next.userData.triangles;
    if(location.hash!=='#'+shown)history.replaceState(null,'','#'+shown);
  }catch(error){
    if(id!==requestId)return;
    if(!active)poster.hidden=false;
    status.textContent=version+' 未能载入。'+(shown?'当前仍为 '+shown+'。':'当前为复原静态图。');
    retry.hidden=false;
  }finally{if(id===requestId)stage.setAttribute('aria-busy','false')}
}
retry.onclick=()=>select(goal);
all('[data-model]').forEach(el=>el.onclick=()=>select(el.dataset.model));
function fromURL(){select(location.hash.toLowerCase()==='#e2a'?'E2a':'R2')}
window.addEventListener('hashchange',fromURL);fromURL();

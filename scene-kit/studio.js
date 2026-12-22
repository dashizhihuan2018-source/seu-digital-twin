import * as THREE from 'three';
import {OrbitControls,HDRLoader} from '../furniture/vendor/viewer-tools.js';

export function studio(canvas, {interactive = false, transparent = false} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:transparent, preserveDrawingBuffer:!interactive});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.setClearAlpha(transparent ? 0 : 1);
  const scene = new THREE.Scene();
  const environmentReady = new HDRLoader().loadAsync(new URL('./environment/kloofendal.hdr',import.meta.url).href).then(texture=>{
    texture.mapping=THREE.EquirectangularReflectionMapping;
    scene.environment=texture;
    scene.environmentIntensity=0.82;
  });
  const wholeCamera = new THREE.OrthographicCamera(-1,1,1,-1,0.01,1000);
  const componentCamera = new THREE.PerspectiveCamera(32,1,0.01,1000);
  let camera = wholeCamera;
  const controls = interactive ? new OrbitControls(camera,canvas) : null;
  if (controls) { controls.enablePan = true; controls.maxPolarAngle = Math.PI * 0.51; }
  const sky = new THREE.HemisphereLight(0xfff9ed,0x596978,0.62);
  const sun = new THREE.DirectionalLight(0xffeedc,2.25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias = -0.00035;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShadowMaterial({opacity:0.24}));
  shadow.rotation.x = -Math.PI/2;
  shadow.receiveShadow = true;
  scene.add(sky,sun,sun.target,shadow);
  let current = null;
  let frameHeight = 1;
  let frameWidth = 1;
  let detail = null;
  let wholeView = null;
  function resize(width,height) {
    renderer.setSize(width,height,false);
    const aspect = width / height;
    const half = Math.max(frameHeight,frameWidth/aspect) / 2;
    Object.assign(wholeCamera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});
    wholeCamera.updateProjectionMatrix();
    componentCamera.aspect = aspect;
    // Preserve the reference square along the shorter side in both orientations.
    componentCamera.fov = THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad((detail?.fov || 32)/2))/Math.min(1,aspect)));
    componentCamera.updateProjectionMatrix();
  }
  function show(object, {background='#dce2d9', direction=[1.35,0.95,1.6], margin=1.19, shadows=true, componentView}={}) {
    camera = wholeCamera;
    if (controls) controls.object = camera;
    if (current) scene.remove(current);
    current = object;
    scene.add(object);
    scene.background = transparent ? null : new THREE.Color(background);
    const box = new THREE.Box3().setFromObject(object,true);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const span = Math.max(size.x,size.y,size.z,0.01);
    const target = center.clone();
    camera.position.copy(target).addScaledVector(new THREE.Vector3(...direction).normalize(),span*3);
    camera.near = span*0.001;
    camera.far = span*12;
    camera.zoom = 1;
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const projection = new THREE.Box3();
    for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) {
      projection.expandByPoint(new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
    }
    frameHeight = Math.max(0.001,projection.max.y-projection.min.y)*margin;
    frameWidth = Math.max(0.001,projection.max.x-projection.min.x)*margin;
    sun.target.position.copy(target);
    sun.position.copy(target).add(new THREE.Vector3(-0.6,1.7,1).multiplyScalar(span));
    Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:span*0.05,far:span*5});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = span * 0.0004;
    shadow.position.set(center.x,box.min.y-span*0.0015,center.z);
    shadow.scale.setScalar(span*12);
    shadow.visible = shadows;
    object.traverse(part => {
      if (!part.isMesh) return;
      const materials = Array.isArray(part.material) ? part.material : [part.material];
      part.castShadow = materials.every(mat => !mat.transparent || mat.opacity>0.9);
      part.receiveShadow = true;
    });
    detail = null;
    wholeView = null;
    if (controls) {
      controls.target.copy(target);
      controls.minZoom = 0.55;
      controls.maxZoom = 12;
      controls.update();
      if (componentView?.target) {
        detail = {anchor:new THREE.Vector3(...componentView.target), extent:componentView.extent,
          viewAxis:new THREE.Vector3(...componentView.direction).normalize(), eyeDistance:size.length()*3};
      } else if (componentView) {
        const [x,y,z,distanceFactor] = componentView.focus;
        const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
        detail = {
          anchor:new THREE.Vector3(center.x+x*size.x, box.min.y+y*size.y, center.z+z*size.z),
          direction:new THREE.Vector3(...componentView.direction).normalize(),
          distance:radius*distanceFactor,
          fov:componentView.fov || 32,
          radius
        };
      }
      object.traverse(node => {
        if (detail) return;
        const {focus, detailSpan} = node.userData;
        if (!Array.isArray(focus) || focus.length !== 3 || !focus.every(Number.isFinite)
            || !Number.isFinite(detailSpan) || detailSpan <= 0) return;
        const anchor = node.localToWorld(new THREE.Vector3(...focus));
        if (!box.containsPoint(anchor)) return;
        const scale = node.getWorldScale(new THREE.Vector3());
        const extent = detailSpan * Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z));
        if (extent > span || extent < span * 0.0001) return;
        detail = {anchor, extent};
      });
    }
    resize(canvas.width,canvas.height);
  }
  function toggleDetail() {
    if (!detail || !controls) return false;
    if (wholeView) {
      camera = wholeCamera;
      controls.object = camera;
      controls.target.copy(wholeView.target);
      camera.position.copy(wholeView.position);
      camera.zoom = wholeView.zoom;
      controls.maxZoom = wholeView.maxZoom;
      wholeView = null;
    } else {
      wholeView = {target:controls.target.clone(), position:camera.position.clone(),
        zoom:camera.zoom, maxZoom:controls.maxZoom};
      if (detail.direction) {
        camera = componentCamera;
        controls.object = camera;
        controls.target.copy(detail.anchor);
        camera.position.copy(detail.anchor).addScaledVector(detail.direction, detail.distance);
        camera.near = detail.radius/1000;
        camera.far = detail.radius*30;
        camera.zoom = 1;
        camera.lookAt(detail.anchor);
        camera.updateProjectionMatrix();
        controls.update();
        return true;
      }
      // Keep the subject visible along the shorter side on portrait and landscape screens.
      const zoom = Math.min(camera.right-camera.left, camera.top-camera.bottom) / detail.extent;
      const direction = detail.viewAxis || new THREE.Vector3(0.62, 0.14, -0.79).normalize();
      const distance = detail.eyeDistance || detail.extent * 1.65;
      controls.target.copy(detail.anchor);
      camera.position.copy(detail.anchor).addScaledVector(direction, distance);
      controls.maxZoom = Math.max(wholeView.maxZoom, zoom*2);
      camera.zoom = zoom;
    }
    camera.updateProjectionMatrix();
    controls.update();
    return Boolean(wholeView);
  }
  function draw(delta){controls?.update(delta);renderer.render(scene,camera);}
  function setOrbit(active) {
    if (controls) {
      controls.autoRotate = active;
      controls.autoRotateSpeed = 0.75;
    }
  }
  function dispose(){controls?.dispose();shadow.geometry.dispose();shadow.material.dispose();sun.shadow.dispose();renderer.dispose();}
  return {show,resize,draw,dispose,environmentReady,toggleDetail,setOrbit,get hasDetail(){return Boolean(detail);}};
}
export function disposeObject(root) {
  const resources = new Set();
  root?.traverse(node => {
    if (node.isSkinnedMesh) resources.add(node.skeleton);
    if (node.geometry) resources.add(node.geometry);
    for (const material of [].concat(node.material || [])) {
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
    }
  });
  for (const resource of resources) resource.dispose();
}

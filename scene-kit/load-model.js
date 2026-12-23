// Copyright © 2026 Nankong. 保留所有权利
export async function loadModel(THREE,loader,number,{trial=false,scale}={}) {
  const res=await fetch(new URL('model-index.json',import.meta.url))
  if(!res.ok) throw Error('无法读取模型索引 '+res.status)
  const index=await res.json()
  if(!Object.hasOwn(index,number)) throw Error('未收录编号 '+number)
  const item=index[number]
  if(item.authorization) throw Error('使用须联系南空授权 '+item.authorization)
  const {scene}=await loader.loadAsync(new URL(item.file,import.meta.url).href)
  const root=new THREE.Group()
  root.name=number
  root.userData={...item,number}
  root.add(scene)
  root.scale.setScalar(scale??(trial?item.trialScale:1))
  if(trial) {
    const box=new THREE.Box3().setFromObject(root,true)
    const center=box.getCenter(new THREE.Vector3())
    scene.position.sub(new THREE.Vector3(center.x,box.min.y,center.z).divideScalar(root.scale.x))
  }
  return root
}

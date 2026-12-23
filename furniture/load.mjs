// Copyright © 2026 Nankong. 保留所有权利
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const loader = new GLTFLoader()
const cache = new Map()
async function once(url, request) {
  if (!cache.has(url)) cache.set(url, request().catch(err => {cache.delete(url); throw err}))
  return cache.get(url)
}
const base = new URL('./', import.meta.url)
export function catalog(root=base) {
  const url=new URL('catalog.json',root).href
  return once(url, async () => {
    const response = await fetch(url)
    if(!response.ok) throw Error('家具索引读取失败 '+response.status)
    return response.json()
  })
}
export async function furniture(id, position=[0,0,0], yaw=0, root=base) {
  const row=(await catalog(root)).models.find(m=>m.id===id)
  if(!row) throw Error('未知家具 '+id)
  if(row.authorization) throw Error('使用须联系南空授权 '+row.authorization)
  const url=new URL(row.file,root).href
  const model=(await once(url,()=>loader.loadAsync(url))).scene.clone(true)
  model.name=id
  model.position.fromArray(position)
  model.rotation.y=yaw
  return model
}

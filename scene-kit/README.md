# 东南大学 · 三维模型调用

共 21 件，编号与代码生成世界一致。模型、预览、署名分别在 models、previews、credits 目录。model-index.json 含编号、相对路径、原始边界、建议试摆比例和 SHA-256。

使用 load-model.js 时传入项目的 THREE 和 GLTFLoader 实例。默认保持原始坐标与比例。需要以底面中心为原点时传入 trial 选项。试摆比例仅用于方案演示，先按目标位置或实物校准尺寸与朝向。

```js
import {loadModel} from './load-model.js'
const item = await loadModel(THREE, loader, 'PJ0236', {trial:true})
scene.add(item)
```

Sketchfab 通用配景依 CC BY 4.0 使用。随模型保留作者、来源与许可，修改后说明变化。实际摆位由项目组按现场核对。

JZ0191 为九龙湖新文科大楼构建 255 的正式外观，保留项目坐标。已有校园模型请按哈希复用，不要重复叠放。室内与场地仍由东大共模入口加载。另见[人文楼家具 49 件](https://dashizhihuan2018-source.github.io/seu-digital-twin/furniture/)。

| 编号 | 模型 | 用途 | 试摆缩放 | 作者 |
|---|---|---|---|---|
| [JZ0191](models/JZ0191.glb) | 新文科大楼 · C17 | 九龙湖校区 | 1 | [Nankong](credits/JZ0191.md) |
| [PJ0229](models/PJ0229.glb) | 曲柄升降画架 | 建筑美术教室 | 1 | [Virtual Museums of Małopolska](credits/PJ0229.md) |
| [PJ0230](models/PJ0230.glb) | 单目生物显微镜 | 实验教学 | 0.01 | [Eugen Vahrushin](credits/PJ0230.md) |
| [PJ0231](models/PJ0231.glb) | 橙色双臂夹灯 | 建筑设计教室 | 1 | [Kuutti Siitonen](credits/PJ0231.md) |
| [PJ0232](models/PJ0232.glb) | 绿玻璃阅览灯 | 图书阅览 | 0.2 | [HASSAN](credits/PJ0232.md) |
| [PJ0233](models/PJ0233.glb) | 布面升降转椅 | 教师办公室 | 1 | [AK STUDIO](credits/PJ0233.md) |
| [PJ0234](models/PJ0234.glb) | 桶装饮水机与备桶 | 公共茶水间 | 1 | [RavenLoh](credits/PJ0234.md) |
| [PJ0235](models/PJ0235.glb) | 壁挂枪式摄像机 | 楼宇入口 | 1 | [ASHISH](credits/PJ0235.md) |
| [PJ0236](models/PJ0236.glb) | 木架龟背竹盆栽 | 共享门厅 | 1 | [Giora](credits/PJ0236.md) |
| [PJ0237](models/PJ0237.glb) | 垂叶绿萝盆栽 | 室内绿化 | 1 | [AllQuad](credits/PJ0237.md) |
| [PJ0238](models/PJ0238.glb) | 蓝紫绣球花序 | 庭院花境 | 1 | [Akiko_NAKAMURA](credits/PJ0238.md) |
| [PJ0239](models/PJ0239.glb) | 折叠式手动轮椅 | 无障碍通行 | 0.5 | [Maxence Rouillet](credits/PJ0239.md) |
| [PJ0240](models/PJ0240.glb) | 倾斜支架光伏板 | 屋顶设备 | 0.01 | [rivetech](credits/PJ0240.md) |
| [PJ0241](models/PJ0241.glb) | 三脚架双头工作灯 | 现场照明 | 0.01 | [denis_cliofas](credits/PJ0241.md) |
| [PJ0242](models/PJ0242.glb) | 防护仪器箱 | 测绘与检修 | 0.01 | [Timothy Hsu](credits/PJ0242.md) |
| [PJ0180](models/PJ0180.glb) | 石雕龙首 | 传统建筑装饰 | 0.015 | [apis-ll](credits/PJ0180.md) |
| [PJ0181](models/PJ0181.glb) | 双灯制图桌与画架 | 建筑设计教室 | 0.01 | [Raphael Escamilla](credits/PJ0181.md) |
| [PJ0182](models/PJ0182.glb) | 单柱悬臂篮球架 | 室外球场 | 1 | [paethon](credits/PJ0182.md) |
| [PJ0183](models/PJ0183.glb) | 多槽自行车停放架 | 非机动车停车区 | 1 | [plaggy](credits/PJ0183.md) |
| [PJ0184](models/PJ0184.glb) | 木条靠背长椅 | 林荫步道 | 1 | [Berk Gedik](credits/PJ0184.md) |
| [PJ0185](models/PJ0185.glb) | 可移动金属护栏 | 临时通行组织 | 1 | [Rocz3D](credits/PJ0185.md) |

Copyright © 2026 Nankong. 保留所有权利

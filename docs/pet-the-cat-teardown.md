# pet-the-cat.pages.dev 逆向技术解析

本文是对 `https://pet-the-cat.pages.dev/` 线上构建产物的静态逆向记录，用于指导 `src/pages/tools/pet-the-cat.astro` 的渲染改造。
逆向日期：2026-12-07。分析对象为线上实际发布的 bundle，不是 GitHub 源码。

---

## 0. 结论速览

线上版本**不是**"像素位移场"，而是：

1. **CPU 物理驱动的顶点网格**：猫体被切成 `76 × 48` 的规则网格（`nx=76, ny=48`），每帧在 CPU 上计算每个顶点的位置（形变）和两个光照通道。
2. **WebGL 单 pass 网格渲染**：每帧把顶点位置 `bufferSubData` 上传，用 `photo`（猫原图）+ `fibres`（预计算毛流图）两张纹理做片元采样，毛发的弯曲与明暗由 `fibres` 的 RGBA 通道驱动。
3. **手是独立的多指图层**：`HandLayer` / `OverheadHand` 用 Canvas 2D 绘制手部贴图，随压力压扁、旋转、换握姿；`FurContact` 负责长毛猫在手指周围"毛被拨开"的毛边叠加。
4. **"摸上去有形变"来自两类量**：
   - 顶点位移：`load / bulk / lift / shear` 四个弹簧 + 接触区 `patch` + 四指 `fingers`；
   - 顶点明暗：`shade`（压陷阴影）与 `nap`（毛流方向），直接改变片元颜色，肉眼非常明显。

这解释了为什么"只做位移场"看起来几乎没变化：线上效果的很大一部分是**明暗与毛流**，不是几何位移。

---

## 1. 抓取与解包（可复现）

线上页面是单文件打包，三层编码：

1. `GET /` 返回 **UTF-16LE** 编码的 HTML（约 640 KB）。
2. HTML 内有一个 `<script type="application/octet-stream" id="pack">`，内容是自定义字符编码（每个 char 减去 `12288`，拆成两个 7-bit 字符）。
3. 运行时 loader（内联脚本）把 pack 解成三段：
   - CSS（约 37 KB）
   - body HTML（约 6 KB）
   - 主 bundle（约 130 KB，即本文分析对象）
   - 图片资源（`photos`，约 576 KB，AVIF，通过 `directory` 索引偏移）

复现命令（已在本机 `/tmp/ptc-live` 落地）：

```bash
curl -sSL --http1.1 -A "Mozilla/5.0" https://pet-the-cat.pages.dev/ -o index.html
iconv -f UTF-16LE -t UTF-8 index.html > page.html
# 用 python 提取 pack 与 loader，再用 node 的假 document 执行 loader，导出 bundle.js
```

解包产物：`/tmp/ptc-live/bundle.js`（3058 行，未混淆，保留类名）、`styles.css`、`body.html`、`photos.bin`、`directory.json`。

---

## 2. 运行时模块

| 模块 | 职责 |
| --- | --- |
| `OverheadCat` | 猫主体：状态机、物理、网格顶点写入、尾巴姿态、渲染调度 |
| `CoatSurface` | 猫体 WebGL 渲染器：纹理预处理（photo + fibres）、网格 VBO、每帧上传顶点/光照 |
| `BareSkin` | 无毛猫（sphynx）专用皮肤形变，有毛猫不走这里 |
| `FurContact` | 长毛猫（ragdoll/siberian/norwegian）手指周围毛边叠加 |
| `TailSocket` / `CatTail` | 尾巴骨骼与猫体网格的连接、尾巴独立渲染 |
| `HandLayer` | 手部贴图的 Canvas 2D 合成层（多指、握姿、压扁） |
| `OverheadHand` | 俯视手部姿态：位置、朝向、压力、altitude、tuck |
| `HandChange` | 张开手 ↔ 握拳手两套贴图的过渡 |
| `Purr` | 用 WebAudio 程序生成的呼噜声 |

猫的 `skin` 只在 `key === 'sphynx'` 时创建，其余猫全部走 `CoatSurface` 网格。

---

## 3. 渲染管线

### 3.1 网格

```js
const nx = 76, ny = 48;          // OverheadCat
const surfaceTile = 12;          // CoatSurface 的 alpha 覆盖索引粒度
```

- 每个顶点带 uv（`x, y` 归一化）、`pile`（毛量）、`ear1/ear2`（耳朵权重）、`chest/spread/napeOffset/travel`（体表属性）。
- 索引缓冲是 `Uint16Array`，每格两个三角形。
- 顶点位置每帧由 `OverheadCat.move(vertex, nap, out)` 计算：`out[0]=x 位移后`、`out[1]=y 位移后`、`out[2]=shade`、`out[3]=nap`。
- 长/短毛分支只影响 `furMesh` 的毛流累积；`skin`（无毛猫）走 `BareSkin.deform`。

### 3.2 片元着色（原文 GLSL，WebGL1）

```glsl
precision mediump float;
varying vec2 uv;
varying vec2 light;
varying float raised;
uniform sampler2D photo;
uniform sampler2D fibres;

void main() {
  vec4 fur = texture2D(fibres, uv);
  vec2 offset = (fur.gb - vec2(128.0/255.0)) * vec2(.030, .04868) * raised;
  vec4 p = texture2D(photo, uv + offset);
  float nap = fur.r * 2.0 - 1.0;
  float ridge = (fur.a - 128.0/255.0) * .40 * raised;
  vec3 c = p.rgb * (1. + .92*light.x + ridge)
         + p.a * vec3(1., .96, .90) *
           (.073*light.x - .027*light.y
            + abs(light.y)*(.012+.032*nap)
            + .015*max(-light.y,0.)*max(nap,0.));
  gl_FragColor = vec4(clamp(c, vec3(0.), vec3(p.a)), p.a);
}
```

要点：

- `light.x` = `shade`（压陷/鼓起），`light.y` = `nap`（毛流向）；
- `raised` 是"毛被梳起"的插值权重，控制 `fibres` 的 UV 偏移强度；
- 顶点色不是独立通道，明暗完全由这两个 varying 在片元里乘出来。

### 3.3 纹理预处理

- `photo`：猫图像素（带 alpha），用于采样。
- `fibres`：与 photo 同尺寸，RGBA 分别编码：
  - `R`：毛流强度（128 为中性）
  - `G/B`：毛流方向（相对 128 的偏移，映射到 ±0.030 / ±0.04868 的 UV 位移）
  - `A`：毛脊高度（映射到 `ridge`，影响高光）
- 两种生成算法：
  - `shortCoatTexture`：短毛，用 luma 的局部梯度估毛流方向（约 21–32px 行程）。
  - `lockTexture`：长毛，随机播种 + 结构张量估方向，逐簇"毛束"绘制，含 `underfur`（底绒）阴影与 `pile` 覆盖。

---

## 4. 输入模型

`OverheadCat.contact(view, pads, pressure, dx, dy)` 把指针输入压成一个对象：

```ts
{
  u, v,          // 接触中心（归一化，y 向下）
  skull,         // 头部权重 0..1
  pressure,      // 0..1
  dx, dy,        // 指针速度（归一化/帧）
  pads,          // 触头数组，每项 {u, v, coverage, weight, ...}
  zone,          // 'head' | 'back' | 'tail'
  axisX, axisY,  // 接触长轴方向
  length, width  // 接触区尺寸
}
```

- `pressure` 低于 `0.025` 视为未接触（`active=false`）。
- 没有按下、只是悬停时，线上依然会给出一个基础压力（`heldPressure`），所以**鼠标悬停扫过就有形变**，不需要按住。

---

## 5. 物理与形变

### 5.1 `tick()`：四个弹簧

```js
spring(s, 'load',  'loadV',  catLoad*(.77*p^.75 + .23*smooth(.56,1,p)), dt, 4.35, .83);
spring(s, 'bulk',  'bulkV',  catLoad*p,                                  dt, 2.65, .90);
spring(s, 'lift',  'liftV',  active ? catLoad*smooth(.19,.78,held)*sqrt(p) : 0, dt, 2.75, .87);
spring(s, 'shearX/Y', 'shearVX/Y', pullX/pullY,                          dt, 4.90, .81);
```

- `spring` 用子步积分（`n = ceil(160*dt)`），保证不同帧率稳定。
- `pullX = .040 * moving * dirX * p * dragTransfer`，`moving = tanh(6.6*speed)`。
- `compliance = 1 - .34*skull`：头部比背部"软"，形变更大。
- `catLoad`：尾巴 `0.38`，其他 `compliance * 1`（无毛猫再乘 `0.77`）。

### 5.2 `move()`：每顶点位移与明暗

接触区用两个高斯：

```js
const a = along/(length+.045), b = across/(width+.018);
const patch = bell(a, b);                       // 掌心大区域
const broad = bell(along/.162, across/.136);    // 更宽的肩部影响
const bank  = glide * bell((front-.068)/.040, side/(width+.020)); // 拖动方向的后侧隆起
let fingers = 0;                                // 四指，半径 .049 / .023
```

位移（归一化量级，乘 `travel ≈ 1`）：

```js
pressX = grip*shearX + compression*load*(-.003 - .15*x) + .003*broad*lift + shoulder*bulk*.11*x;
pressY = grip*shearY + compression*load*(.042 - .21*y/metric)
       + broad*(.009*bulk - .014*lift) + shoulder*bulk*.10*y/metric;
```

- `compression = .65*patch + .35*fingers`
- `grip = .80*patch + .24*fingers + .47*bank`
- `shoulder = broad * (1 - compression)`
- 注意 `pressY` 只在 `compression` 项里就有 `+.042` 常数项 —— 这会给整片接触区一个**向下的可见下压**，这是"摸上去有厚度变化"的主因。

明暗：

```js
shade += load * (patch*(-.15 - .29*lightSide) - .072*fingers
        + shoulder*.105*lightSide + bank*(.23 + .16*lightSide));
```

- `lightSide = clamp((-.80*x - .60*y)/.078, -1.1, 1.1)`
- 结果 `shade` 直接乘进片元颜色，量级 ±0.15 ~ 0.29，肉眼非常明显。

毛流：

```js
nap += patch * s.nap * .34 + .15 * bank;
```

### 5.3 `furMesh()`：毛被梳起

每个顶点维护三个持久字段：

- `raised[i]`：毛被梳起程度，`settling = exp(-dt/(longCoat?1.95:.92))` 衰减；
- `trail[i]`：毛流向，`fade = exp(-dt/.84)`；
- `combX/combY[i]`：梳毛导致的顶点拖拽，`relax = exp(-dt/combRelax)`。

接触时按 `deposit = -expm1(-dt*(13+15*glide))` 累积。短毛猫只在"顺毛"（`alongGrain`）时 `raised` 上升；长毛猫额外叠加四指接触。

### 5.4 `BareSkin`（无毛猫）

```js
tau = contact ? .115 : .095
dx += tau*(1-decay)*pressure*clamp(input.dx, -.8, .8)
amount = min(|d|, .032)/.032
across = cross/width       // width = clamp(input.width+.01, .043, .076)
envelope = exp(-across^2)
slide = amount*envelope*(.018*drag - .003*main)
out[0] += nx*slide
out[2] += amount*envelope*(incidence*(.23*ridge*main + .093*secondary*small*nape) - .031*main)
```

`out[2]` 是"法线/明暗"通道，不是几何位移。

---

## 6. 手部绘制

- `HandLayer.draw(ctx, view, paint, altitude)`：把手的多指部件画到离屏 canvas；`altitude` 控制手离猫背的高度（越高越淡、越不接触）。
- `OverheadHand.configure()`：

```js
this.articulated = !p.rest || pressure > .18;   // 压力大才张开手指
this.fold = (1-amount)*-22 + amount*(clamp((125-diameter)*.23,-13,20) + pressure*6);
```

- `HandChange` 在"张开手 / 握拳"两套贴图间过渡，`pressure` 决定切换。
- `sleeveReach` 保证手从画面底部伸入，不会浮空。

---

## 7. 与当前 winki 实现的对照

当前 `pet-the-cat.astro` 是 WebGL2 + `512×320` sim FBO 的"位移场"思路，和线上完全不同。主要问题：

1. **手需要 pointer 按下才出现**：`hand.vis` 目标为 `active && over ? 1 : 0`，而线上是悬停即有形变（`heldPressure`）。
2. **sim 场与场景的 y 轴约定相反**：sim 里 `vUv.y = 1 - p.y`，但 `catRectUv` 按 y 向下计算，接触区域会上下镜像，可能完全落在猫身之外。
3. **位移量级太小**：猫图位移只有 `comb * 0.014`（约 1.4% 纹理宽），视觉上接近不可见；线上 `pressY` 的常数项就是 `0.042` 归一化高度。
4. **缺少明暗通道**：线上 `shade` 直接改颜色；当前只有 `indent * 0.40` 的固定压暗，且没有毛流 `nap`。
5. **没有顶点级压陷**：线上每 1/76 宽一个顶点，形变是连续的；当前是整张纹理采样偏移，缺少"猫背被按出一个坑"的几何感。

---

## 8. 改造方案（建议分 3 步验收）

### 第 1 步：猫体网格形变（核心）

- 用 `76 × 48`（或 `48 × 24` 性能折中）规则网格覆盖猫图矩形，顶点按猫图 alpha 裁剪（`alpha < 0.15` 的顶点标记为不可见）。
- 每帧按 `tick` + `move` 的简化版计算：
  - `load/bulk/lift` 三个弹簧（4.35/2.65/2.75 Hz）；
  - `patch` + `fingers` 高斯（掌心 + 4 指）；
  - `pressX/pressY` 位移与 `shade` 明暗。
- 渲染可继续用 WebGL：每帧 `bufferSubData` 位置 + `shade`，片元里做 `rgb * (1 + shade)`。
- 验收标准：鼠标扫过猫背，能看到明显的下压凹坑与明暗变化。

### 第 2 步：手图层

- 用现有 `petting-hand.webp`，按 `pressure` 缩放（`1 - press*0.042`）、按移动方向旋转、加模糊阴影。
- 悬停即显示（`pressure` 基础值 > 0），不需要按住。

### 第 3 步：毛流

- 预计算一张简化 `fibres` 图（或直接在顶点层用 `nap` 做 UV 偏移），实现毛被拨动的方向感。
- 长毛猫可再加 `FurContact` 的毛边叠加。

第 1 步完成即可解决"改了跟没改一样"的问题。

---

## 9. 素材映射

| 用途 | 文件 |
| --- | --- |
| 场景（横） | `src/assets/images/pet-the-cat/scene-landscape.webp` |
| 场景（竖） | `src/assets/images/pet-the-cat/scene-portrait.webp` |
| 猫图 | `cat-orangez / blue / tuxedo / siamese / tabby / silver.webp`（700×300，带 alpha） |
| 手图 | `petting-hand.webp`（600×804，带 alpha，CC0 1.0） |

---

## 10. 附：本地分析产物

- `/tmp/ptc-live/page.html`：解码后的 UTF-8 HTML
- `/tmp/ptc-live/live.js`：运行时 loader
- `/tmp/ptc-live/bundle.js`：解开的主 bundle（3058 行）
- `/tmp/ptc-live/styles.css`、`body.html`：页面样式与结构
- `/tmp/ptc-live/photos.bin`、`directory.json`：图片资源与索引

---

## 11. 两只手：张开 ↔ 握着（2026-12-07 补充）

线上不是逐指骨骼动画，而是**两张贴图 + 径向基网格形变**：

- `OverheadHand` 用 `hand-slim`（张开），`TailHand` 用 `grip-slim`（握拳）。
- 触发：`poseHands()` 中 `held = !!tail.stroke`。手在身体上 → 张开手；抓到尾巴 → 握拳手，位置由 `tail.gripPoint()` 给出并跟随尾巴。
- 过渡：`HandChange.place()`，握住 `.29s`、放开 `.26s`：
  - 腕部位移 `f = t²(3-2t)`，另加 `carry = duration·t·(1-t)²` 的惯性；
  - `amount` 同步插值；
  - `mix = clamp((amount-.28)/.48)`，再 `mix²(3-2mix)`；
  - 中间态 `fit()` 用 **5 指尖 + 5 指节 + 7 臂 = 17 锚点**，权重 `1/(d²+soft)²`，两张图朝对方锚点各 warp 一半，再按 `mix` 叠合。

## 12. 尾巴：为什么能随便甩

线上尾巴 = **独立照片条图层 + 26 节骨骼**，不是猫图的一部分：

- `CatTail`：10 点 `path` 按弧长均分 26 节点；每节点用角弹簧 `turn(n,goal,rate,dt)` 收敛，角度上限 `π/12`。
- `TailPhoto`：尾巴条 684×200（条带原点 x=20、半宽 100）；每节点取上下两条带（`bandHeight=50`）组成三角网格，`drawSections()` 逐列贴图。
- 待机甩尾 `tailPose()`：
  - 10% 概率立即来 2~3 下 `swishBeats`；否则 `1.44~2.32s` 的正弦卷动；
  - `wave = sin(πf)²`，`turn = g.turn + g.second·sin(2πf) + .1·state.tail`；
  - 只作用于 `smooth(.015,.945,k)` 之后的节点 → 根部不动、尾梢甩，形成鞭状。
- 抓尾：`grab/drag` 记录 `stroke{startX,startAt,angles…}`；`moveGrip()` 做展开（`bendWeight`）、反向卷（`unwind`）、拉过尾尖（`pastTip`）、捏细（`widthScale`）、毛流滑移（`furTravel`），根部 yaw 限制 ±15°。
- 松手：`release()` 保存形状，`curlDelay = 10% ? 0 : 1.05~1.6s`，到点 `beginCurl()` 卷回静止。
- 贴体：`TailSocket` 把身体网格上尾巴根部楔形（x .746~.836、y .275~.68）绑定到尾巴节点；`seat()` 在 arc<.095 时与身体表面混合，避免脱节。

## 13. 本地素材阻塞点

- 线上：**无尾身体 1517×935** + **尾巴条 684×200** 两张图。
- 本地：6 张猫图都是 **700×300，尾巴烘焙在图里**（卷尾在右侧）；没有独立尾巴条、骨骼或 hit zone。
- 手：本地是单张 `petting-hand.webp` 四边形，没有第二状态。

## 14. 开发计划（待素材方案确认后开工）

### Step 0 素材方案（需拍板）

- **A. 线上同构素材**：从已抽取的 13 只 body/tail 中选 6 只替换现有猫图；尾巴代码 1:1 移植，最忠实、最快；但素材来自参考站。
- **B. 现有 6 张猫图离线加工（推荐）**：离线生成「无尾身体」+「尾巴 α 蒙版 + 中心线」；运行时身体照旧，尾巴走 26 节点骨骼与网格。尾巴在身体轮廓之外，基本不用补图，只需固定根部遮住衔接处；保留现有猫，但每只要定义蒙版/中心线。
- **C. 轻量版**：只切尾巴 sprite 做根部摆动，不做骨骼网格；快，但弯曲/甩动幅度不如原版。

### Step 1 手（A/B/C 通用）

1. 删除 `petting-hand.webp` 引用，改用 `手张开.webp` / `手握着.webp`。
2. 两张图先离线对齐到同一画布（按袖口/腕部），再定义 17 锚点。
3. `hand.pose` + `amount` 过渡；尾部 zone → 握拳，离开 → 张开。
4. 握拳手位置由尾巴 `gripPoint()` 驱动，随尾巴移动。
5. 压力/形变量级保持现状，不动。

### Step 2 尾巴

1. 26 节点骨骼 + 角弹簧 + 各节点 rest 角（来自猫图尾巴中心线）。
2. 尾巴 α 纹理 + 三角网格（WebGL 动态顶点），按节点位置/宽度/滑移贴图。
3. `tailPose` 待机甩尾（立即 swish / 正弦卷动）。
4. 根部固定（对应 `TailSocket` 的贴体效果）。
5. `grab/drag/release/moveGrip` + 松手延迟卷回。

### Step 3 交互与验证

- hit test：`closest()` → `zone='tail'`；身体仍走现有撸毛。
- 切猫时重置尾巴与手。
- 验证：`npm run dev` + headless 截图：静止 / 悬停 / 撸动 / 抓尾 / 拖尾 / 松手 / 切猫。

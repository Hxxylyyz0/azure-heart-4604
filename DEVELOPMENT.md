# 海湾纪行开发指南

[返回作品首页](README.md)　·　[场景清单](studio/manifest.json)　·　[默认出发设置](voyage.json)　·　[素材与署名](CREDITS.md)

## 第一次打开

从 GitHub 下载 ZIP 并完整解压，或在自己电脑上克隆仓库。以下命令都在有 `index.html` 的项目根目录执行，个别素材制作脚本会另行说明。原版和创作台都能直接从本地文件启动，无需服务器。

**先试着改一次发车。** 用桌面版 Edge 或 Chrome 打开 [workshop.html](workshop.html)。点「选择 index.html」，选同一目录下的原版。选「夜雨行灯」，再点「预览 3D」。等游光长街出现，点一下画面，按 **1** 看同一场雨里的列车。重新调色后点「更新预览」。预览中的操作不会反写色卡与出发设置。

![夜雨行灯的实机预览，游光长街上空的光鱼和紫色列车涂装](docs/rain.jpg)

- **下载独立网页** 保存整套场景和这次的出发设定。直接打开下载的 HTML 就能游览。
- **导出设置 JSON** 保存可再次导入的设置。单独导出 JSON 无需载入原版。建议把两份文件一起留好。
- 创作台只接受本版本未改动的 `index.html`，并在本机核对长度与 SHA-256。浏览器选择文件后不会将它上传。已编辑的源码请按下节构建。创作台不能反向读取改过的成品网页。
- 封面、纪念票底图和取景簿缩略图沿用原作。要刷新缩略图，可使用文末的摄影工具。

## 从源码生成单文件

使用 Node.js 20.9 或更新版本。开发版在 Node.js 24 上验证。**游览、打包、监听与快速自检不需要安装任何 npm 包。** 解压后先在未改动的目录执行一次基准检查。

```sh
node studio/selftest.cjs --original
node studio/build.cjs
```

第一条命令确认原版能由本仓库完整重建。第二条在根目录写出 `海上都市.html`，双击它即可。默认设置下输出为 41,187,378 字节，SHA-256 为 `511d6bf27c7435907464161d44de9aacf7f6fa78f517f3d93901d893672facc4`。

编辑 [voyage.json](voyage.json) 或 [studio](studio/) 后，使用普通自检。下列命令依次检查当前版本、输出到指定位置、持续监听改动。监听时保存源码后刷新浏览器，按 Ctrl+C 停止。

```sh
node studio/selftest.cjs
node studio/build.cjs --out dist/my-bay.html
node studio/build.cjs --watch --out dist/my-bay.html
```

构建器会创建缺失的输出目录。再次构建将覆盖同名输出，请把修改保存在源码里。请保留原版 `index.html`，它同时是创作台的输入和基准检查的对照片。文件以 UTF-8 保存。使用 Git 时保留 [.gitattributes](.gitattributes)，尤其要避免编辑器自动重排 `studio/main.js` 中的换行。

### 用自己的出发设置

下面这份最小示例会在 06:40 从鲸群附近开始。关掉自动昼夜只会固定太阳所在的时刻，海面、鲸群和车辆仍会运动。把它存为 `dawn.local.json`，然后执行下一条命令。

```json
{
  "time": "06:40",
  "view": "whale",
  "weather": "clear",
  "cycle": false,
  "paint": { "body": "#ba4323", "stripe": "#ffc45c" }
}
```

```sh
node studio/build.cjs --preset dawn.local.json --out dist/dawn.html
```

| 字段 | 可填内容 | 默认值 |
| --- | --- | --- |
| `time` | 24 小时制，保留前导零，如 `"07:05"` | `"18:48"` |
| `weather` | `clear` 晴空、`breeze` 海风、`rain` 阵雨 | `breeze` |
| `view` | `train` 跟车、`carriage` 车厢、`cinema` 电影、`free` 自由、`city` 鸟瞰、`air` 飞船、`whale` 观鲸、`dive` 潜游、`street` 长街 | `train` |
| `cycle` | `true` 自动昼夜，`false` 固定时刻 | `true` |
| `speed` | 世界时间倍率，数字 `0.5`、`1`、`2` 或 `4` | `1` |
| `paint` | `body` 车身、`wave` 波纹、`skirt` 裙边、`cream` 窗框、`brass` 黄铜、`stripe` 光带，均为 `#rrggbb` | [蓝白原色](voyage.json) |

设置只需写想修改的字段。未填字段使用内置默认值。拼错的字段和不合法的值会报错。浏览器导入的 JSON 上限为 64 KiB。预置示例分别为 [珊瑚晨光](examples/sunrise.json)、[浅湾假日](examples/lagoon.json) 和 [夜雨行灯](examples/rain.json)。

[remix/core.js](remix/core.js) 在浏览器与 Node.js 中共用。它只覆盖偏离原版的字段，因此保留默认设置时，直接对模型和初始值所做的源码编辑会保留下来。用取景簿链接进入时，照片指定的相机、时刻和天气优先。

## 给城市加一个会动的物体

下面的命令会给清晨的海湾增加一只名叫「风邮一号」的热气球。打开 `dist/flight.html`，跟车镜头左上方可以看到它。按 **P** 暂停，**H** 隐藏界面，**4** 自由靠近。

```sh
node studio/build.cjs --preset examples/sunrise.json --addon balloon --out dist/flight.html
```

编辑 [studio/addons/balloon.js](studio/addons/balloon.js)。先改顶部的 `coral` 和 `marine`，再改底部的 `altitude`。把上面的构建命令加上 `--watch`，每次保存后刷新网页，就能比较效果。普通构建没有启用此示例。

**自己写一个扩展。** 在 `studio/addons/` 新建 `lantern.js`，文件名用小写字母开头，后续可用小写字母、数字和连字符。下面的灯笼会在海面上方起伏。

```js
function createAddon({ THREE: T, scene, at }) {
  const globe = new T.Mesh(
    new T.SphereGeometry(3, 24, 16),
    new T.MeshBasicMaterial({ color: 0xff9f50 })
  )
  scene.add(globe)
  return ({ time }) => {
    globe.position.copy(at(-225, -55, 39 + 4 * Math.sin(time * .8)))
  }
}
```

```sh
node studio/build.cjs --addon lantern --addon balloon --out dist/festival.html
```

每个扩展独立初始化一次，可以返回逐帧更新函数。它在作品的渲染循环中运行。多个 `--addon` 按命令顺序加载。只使用自己编写或审查过的扩展，扩展会成为成品网页中的 JavaScript。设置 JSON 无法加载扩展。

- **定位**　[world.js](studio/world.js) 的 `at(s, x, y)` 返回世界坐标向量。单位为米，`s` 是沿海上环线的弧长，`x` 向环外为正，`y` 是海平面以上的高度。半径 870 米，城心在 `(-870, 0, 0)`。开场列车的 `s` 为 −88。
- **时间**　更新函数收到 `time` 世界秒数、`hour` 小时数、`distance` 当前列车弧长、`paused` 暂停状态与 `camera` 主相机。根据绝对时间计算姿态，避免逐帧累加。暂停画面仍可能重复渲染以改善细节。
- **性能**　在初始化时创建网格、材质和共享几何体。避免在更新函数里反复创建纹理、计时器或额外的动画循环。

## 源码地图

| 想改的部分 | 建议从这里读起 |
| --- | --- |
| 界面、按键与相机 | [layout.html](studio/layout.html)、[neon.css](studio/neon.css)、[main.js](studio/main.js) 中的 `changeMode`、`moveViewer`、`draw` 和 `animate` |
| 车身、客厢与选座 | [train.js](studio/train.js)、[coach.js](studio/coach.js)、[coating.js](studio/coating.js)、[silvering.js](studio/silvering.js)、[seating.js](studio/seating.js) 和 [座位面板](studio/seating.html) |
| 城市、树冠与地下档案 | [city.js](studio/city.js)、[relay.js](studio/relay.js)、[heartwood.js](studio/heartwood.js)、[sports.js](studio/sports.js)、[urban-grove.js](studio/urban-grove.js) |
| 道路与公共交通 | [network.js](studio/network.js)、[crossings.js](studio/crossings.js)、[baybus.js](studio/baybus.js)、[pier.js](studio/pier.js)、[ferry.js](studio/ferry.js)、[lifts.js](studio/lifts.js) |
| 航班与停机坪 | [air.js](studio/air.js)、[rescue.js](studio/rescue.js)、[post.js](studio/post.js) |
| 海水、潮岸与海底 | [ocean.js](studio/ocean.js)、[islands.js](studio/islands.js)、[dive.js](studio/dive.js)、[reserves.js](studio/reserves.js) |
| 海洋生物与海鸟 | [wildlife.js](studio/wildlife.js)、[whale.js](studio/whale.js)、[dolphins.js](studio/dolphins.js)、[gulls.js](studio/gulls.js) |
| 天气、光影与材质 | [weather.js](studio/weather.js)、[world.js](studio/world.js)、[lumen.js](studio/lumen.js)、[stock.js](studio/stock.js)、[surfaces.js](studio/surfaces.js)、[cityskin.js](studio/cityskin.js) |
| 城市漫游、地图、锦鲤与声音 | [voyage.js](studio/voyage.js)、[atlas.js](studio/atlas.js)、[koi.js](studio/koi.js)、[audio.js](studio/audio.js) |
| 摄影、纪念票与实景跳转 | [stills.js](studio/stills.js)、[keepsake.js](studio/keepsake.js)、[viewfinder.js](studio/viewfinder.js)、[still.cjs](studio/still.cjs)、[photography.cjs](studio/photography.cjs) |

[manifest.json](studio/manifest.json) 列出 61 个场景文件的加载顺序、4 套天空和 30 张材质图。[compile.cjs](studio/compile.cjs) 合并浏览器脚本，将图片编码后填入模板，再加入样式、Three.js 与其许可。GLSL 着色器在相应的 JS 文件中。浏览器脚本共享作用域，通常由 `main.js` 组装对象并驱动更新。`// boarding · …` 是分段启动标记，分割点要留在完整的顶层语句之间。

**修改贴图。** [studio/plates](studio/plates/) 已包含运行需要的处理结果。以相同名称与尺寸替换后重新构建即可。先阅读 `stock.js` 与用图模块，尤其要留意 `surfaces`、`relief` 和 `tidal` 的四列分层方式与各通道含义。车徽在 [azure-heart.png](studio/azure-heart.png)，请为自己的项目准备有权使用的标识。

**重新制作素材。** 原始 HDR、地形压缩包、摄影素材和中间缓存不在源码包中。素材的原始出处见 [CREDITS.md](CREDITS.md)，部分早期注释称它为「素材来源.md」。需要重新烘焙时，先检查相应 `*-bake.cjs`、`sky-pack.cjs`、`photoplates.cjs` 的输入文件名和工作目录。许多脚本使用相对于 `studio/` 的 `stock/`、`skies/` 或 `review/`。请在副本中操作，烘焙会改写已有贴图或生成的 JS。

## 测试与摄影

可选工具使用 Playwright 和 sharp。下面的第一条命令下载测试依赖。已有桌面 Edge 的 Windows 机器默认直接使用 Edge。其他系统默认使用 Playwright 的 Chromium，需要时再运行第二条安装命令。也可以通过环境变量 `BAY_BROWSER` 选择 `msedge`、`chrome` 或 `chromium`。

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
```

用 npm 时，可改用 `npm install` 和 `npx playwright install chromium`。如果使用包管理器运行构建命令，`pnpm run build` 等同于 `node studio/build.cjs`。

### 自动检查

先在原版设置下测试。浏览器用例读取根目录的 `海上都市.html`，部分用例还会按默认配置重建该文件。把自己的输出放在 `dist/` 中可以分别比较。

```sh
node studio/build.cjs
node studio/verify.cjs geometry
node studio/verify.cjs marine
node studio/verify.cjs browser
node studio/workshop-test.cjs
node studio/addon-test.cjs
```

[verify.cjs](studio/verify.cjs) 组织了 43 项几何与交通检查、9 项海洋检查和 49 项浏览器检查。整组运行需要一些时间。修改小范围功能时可只运行指定检查，例如 `node studio/verify.cjs browser isolated-test seating-test`。创作台的 `--layout` 选项会跳过 3D 渲染，保留布局、设置读写与下载检查。

日志、临时页面和截图写在 `studio/review/`。不要把这个目录当成源码提交。分享错误报告时请先检查截图、异常堆栈和命令输出中的本机路径与个人信息。

### 摄影与放映

如果只需要一张照片，先构建根目录的 `海上都市.html`，再选择 1080p 剧照或 4K 摄影。机位名称取自上面源码地图中的两份摄影清单。

```sh
node studio/still.cjs 海上都市.html blue
node studio/photography.cjs 海上都市.html coffee
```

完整图册需渲染 81 张 1080p 剧照和 32 张 4K 摄影。生成完毕后打开 `发行/实景/观景图册.html`。如果只想游览或编辑，无需执行下列耗时任务。

```sh
node studio/media.cjs photos album
node studio/album-test.cjs
```

`node studio/media.cjs thumbnails` 会用已生成的图册更新源码中的 `studio/viewpoints.webp`，之后需要重新构建网页。建议先备份旧缩略图。

影片制作需要浏览器提供 WebCodecs 编解码能力，也需要更多时间和本地磁盘空间。先用 `proof` 做两秒试录。已有完整照片时，执行 `film cinema` 录制并核验两分钟的影片，组装 `发行/海湾放映室.html`，再检查图册和放映室链接。成片与高分辨率导出文件不会计入源码。

```sh
node studio/media.cjs proof
node studio/media.cjs film cinema
node studio/screening-test.cjs
```

## 遇到问题时

- **原版校验失败**　从新解压的 ZIP 选择未编辑的 `index.html`。不要选择 GitHub 保存的网页外壳，也不要选自己刚导出的 HTML。
- **新颜色没有出现在封面**　等城市生成完再看车身。检查打开的文件是否为刚构建的输出。若重构了 `makeTrain` 顶部的颜色变量，需同步调整 `remix/core.js`。
- **画面空白或非常慢**　确认桌面浏览器支持 WebGL 2 并启用硬件加速。关闭其他 3D 标签页，把画质调为「流畅」。安装可选依赖后可执行 `node studio/browser.cjs` 检查测试浏览器的 WebGL 2 支持。
- **测试和自己的版本不一致**　部分检查依赖原版的车站位置、时间和镜头。先用未改动的源码通过基准测试，再更新受修改影响的断言。

## 作品与素材说明

开发版公开了重建交互作品需要的源码和已处理素材。项目暂未新增许可。请分别核对原创内容、角色设定、车徽和外部素材的使用条件。若计划发布衍生作品或商用，请先确认所需授权。参阅 [素材与署名](CREDITS.md) 和 [Three.js 许可](THREE-LICENSE.txt)。

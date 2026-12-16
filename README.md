# 蔚蓝之心 4604 · 海湾纪行

![蓝白列车驶过海湾，巨鲸在源之大树前跃出水面](bay.webp)

傍晚六点四十八分，4604 号列车驶进海湾。窗外是渐次亮起的高楼，窗内的茶还冒着热气。等车驶过弯道，看看桥下那道忽然升起的白浪。

《海湾纪行》是一座可以自由探索的海上都市。用 Three.js 和 WebGL 绘制列车与街道，让天气、潮水、航班和动物各自随时间变化。你可以在海上环线选座，换乘树下的高铁，或潜到浅湾看水母和海龟。

## 从这里出发

[下载完整开发者 ZIP](https://github.com/Hxxylyyz0/azure-heart-4604/archive/refs/heads/main.zip)　·　[开发指南](DEVELOPMENT.md)　·　[场景源码](studio/)　·　[素材来源](CREDITS.md)

下载后先解压。只想坐车，双击 `index.html` 就能出发。想看看自己的列车驶进海湾，可以先试一次清晨发车。

| 想做什么 | 从哪里开始 |
| --- | --- |
| 游览原版 | 桌面版 Edge 或 Chrome 打开 [index.html](index.html)，无需安装依赖 |
| 调色、选天气、换开场镜头 | 打开 [workshop.html](workshop.html)，在「选择 index.html」中选取同目录的原版，点「珊瑚晨光」和「预览 3D」 |
| 保存设置和作品 | 在创作台分别点「导出设置 JSON」和「下载独立网页」。下次导入 JSON 就能接着改 |
| 修改模型、海水、镜头或交互 | 进入 [studio](studio/) 修改源码。在仓库根目录运行下方命令，打开新生成的 `海上都市.html` |

```sh
node studio/build.cjs
```

打包只需 Node.js，无需安装 npm 包。61 个场景模块、47 张运行时图片、界面模板、着色器与 Three.js 都在仓库内。[开发指南](DEVELOPMENT.md) 介绍了出发设置、源码结构、测试和摄影工具。

**试着给世界加一个物体。** [热气球示例](studio/addons/balloon.js) 演示了如何绘制曲面、让模型随风飘动、在夜里亮灯。执行下面的命令，再打开 `dist/flight.html` 看看海湾上空。

```sh
node studio/build.cjs --preset examples/sunrise.json --addon balloon --out dist/flight.html
```

<details>
<summary>看看「珊瑚晨光」的实际预览</summary>

![创作台实机截图，清晨六点三十五分，朱红列车正经过源之大树前的海湾](docs/workshop.jpg)

</details>

## 下载后游览

1. 打开 [index.html](index.html)，点 **Download raw file** 下载。也可以选择 **Code → Download ZIP**，解压后打开 `index.html`。
2. 用支持 WebGL 2 的桌面版 Edge 或 Chrome 打开本地文件。建议开启硬件加速。初次生成城市需要一点时间，片名下的细线会显示进度。
3. 按 **M** 听海风和车轮声。按 **B** 选择 02 车 07B，或选 A、D 座靠窗看海。

只需一个约 39.3 MiB 的 HTML 文件。贴图、声音程序、Three.js 和 113 个取景位置均已内置，离线即可游览。若画面不够流畅，可以把画质调到「流畅」。

## 三段小旅行

- **从甲板到海底**　按 **N** 观察巨鲸，再按一次 **←** 潜到珊瑚花园。按 **X** 靠近海葵、海星和海胆。
- **树下换乘**　按 **7** 跟上中枢高铁，再按 **B** 选座。按 **Enter** 下车，或按 **8** 去树根之门。
- **雨夜散步**　按 **I** 前往游光长街，用 **T** 切到夜晚，按 **C** 切到阵雨。留意橱窗和路面上的锦鲤倒影。

## 常用按键

| 按键 | 操作 |
| --- | --- |
| 1 / 2 / 3 / 4 | 跟车、车厢、电影运镜、自由探索 |
| W A S D / 空格 / Q | 自由移动、上升、下降 |
| L / Esc | 锁定或释放鼠标 |
| B / Z / Enter | 选座、起身、执行当前乘车或通行提示 |
| G / J | 城市导览、线路图 |
| Shift + G | 进入取景簿，选好机位后按 P 让时间继续 |
| P / K / M | 暂停或继续、留影、声音开关 |
| ? | 完整操作说明 |

## 作品与许可

欢迎阅读源码、交流创作思路。仓库暂未为原创代码或作品新增许可，公开源码本身不代表已经授权再发布或商用。车徽、角色设定和第三方素材的权利各自独立。Three.js 的 MIT 许可仅适用于该库。

[素材来源与署名](CREDITS.md) · [Three.js 许可](THREE-LICENSE.txt)

## English quick start

Download the ZIP and extract it. Open `index.html` in a desktop browser with WebGL 2. For a local visual editor, open `workshop.html` and select the original `index.html` from the same folder. Save both your JSON settings and your standalone page.

To edit the source, change [voyage.json](voyage.json) or a [scene module](studio/manifest.json), then run `node studio/build.cjs --out dist/bay.html`. The build works offline with Node.js alone. The project's original content has no new license grant. See [credits](CREDITS.md) for third-party materials.

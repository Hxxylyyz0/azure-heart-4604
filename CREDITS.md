# 海湾纪行 · 影像与材质来源

网页里使用的图片均已保存在 [index.html](index.html) 内，启动和游览无需联网。下方链接供查阅摄影师、原始资料与许可。街道、车辆、生物、建筑与源之大树由本项目的程序生成。

## 天空与星海

四套高动态范围天空照片经过亮度压缩和半球映射。按时间、风向、雨量混合后，再叠加现场计算的太阳、月球和星空。云层运动使用全景坐标的缓慢偏移与局部形变。

| 环境全景 | 来源与作者 |
| --- | --- |
| [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Poly Haven · Greg Zaal, Jarod Guest |
| [Industrial Sunset 02 (Pure Sky)](https://polyhaven.com/a/industrial_sunset_02_puresky) | Poly Haven · Jarod Guest, Sergej Majboroda |
| [Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky) | Poly Haven · Greg Zaal, Dimitrios Savva, Jarod Guest |
| [Mud Road (Pure Sky)](https://polyhaven.com/a/mud_road_puresky) | Poly Haven · Sergey Rudavin, Jarod Guest |

- 月球表面的明暗细节取自 [NASA Scientific Visualization Studio · CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) 中的 `lroc_color_2k.jpg`。制图 Ernie Wright，原始影像来自 NASA 月球勘测轨道器 LROC 广角相机团队。
- 星野取自 [NASA Scientific Visualization Studio · Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) 的 `starmap_2020_4k.exr`。制图 Ernie Wright，使用 Hipparcos-2、Tycho-2 与 Gaia DR2 等星表。海湾的天空方位、时间和可见亮度为艺术设定。另见 [NASA 影像使用说明](https://www.nasa.gov/nasa-brand-center/images-and-media/)。

## 海平线的群岛

远山使用 NASA「航天飞机雷达地形测绘任务」的 [SRTM 1 弧秒高程数据](https://www.usgs.gov/centers/eros/science/usgs-eros-archive-digital-elevation-shuttle-radar-topography-mission-srtm-1)。选取日本九州西北岸区域的 [N33E129 数据块](https://step.esa.int/auxdata/dem/SRTMGL1/N33E129.SRTMGL1.hgt.zip)，提取 13 座岛的高程，再按画面重新布置、缩放。海湾是虚构场景，地形不用于导航。

## 城市与车厢

建筑反射中的天际线由项目自身的三维街区生成。对玻璃后的部分房间，程序会按照视线角度重新投影以下室内全景。远处看到的这些房间无法走入。蔚蓝之心和青穹环线的车厢都由三维模型构成。

| 室内采光参考 | 来源与作者 |
| --- | --- |
| [Anniversary Lounge](https://polyhaven.com/a/anniversary_lounge) | Poly Haven · Greg Zaal |
| [Cayley Interior](https://polyhaven.com/a/cayley_interior) | Poly Haven · Greg Zaal |
| [Colorful Studio](https://polyhaven.com/a/colorful_studio) | Poly Haven · Sergej Majboroda |
| [Comfy Café](https://polyhaven.com/a/comfy_cafe) | Poly Haven · Sergej Majboroda |
| [Glasshouse Interior](https://polyhaven.com/a/glasshouse_interior) | Poly Haven · Dario Barresi |
| [Hotel Room](https://polyhaven.com/a/hotel_room) | Poly Haven · Greg Zaal |
| [Kiara Interior](https://polyhaven.com/a/kiara_interior) | Poly Haven · Greg Zaal |
| [Lebombo](https://polyhaven.com/a/lebombo) | Poly Haven · Greg Zaal |
| [Newman Lobby](https://polyhaven.com/a/newman_lobby) | Poly Haven · Savva Zakharov |
| [Poly Haven Studio](https://polyhaven.com/a/poly_haven_studio) | Poly Haven · Greg Zaal |
| [Relax Inn Seaview Suite](https://polyhaven.com/a/relax_inn_seaview_suite) | Poly Haven · Dario Barresi, Jenelle van Heerden |
| [Small Empty Room 3](https://polyhaven.com/a/small_empty_room_3) | Poly Haven · Sergej Majboroda |
| [Unfinished Office](https://polyhaven.com/a/unfinished_office) | Poly Haven · Sergej Majboroda |

## 枝叶、树皮与海岸

以下五组植物素材只使用了叶面、枝条和草叶影像。树干、分枝、树冠、花瓣与植株在场景里分别生成。岩石轮廓的微小变化还用到了海蚀岩的位移数据。

| 植物贴图 | 来源与作者 |
| --- | --- |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Poly Haven · Rico Cilliers |
| [Shrub 02](https://polyhaven.com/a/shrub_02) | Poly Haven · Rico Cilliers |
| [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) | Poly Haven · Rob Tuytel, Rico Cilliers |
| [Pine Tree 01](https://polyhaven.com/a/pine_tree_01) | Poly Haven · Rob Tuytel, Rico Cilliers |
| [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) | Poly Haven · Rico Cilliers |

## 表面扫描

路面、碎石、墙面、窗框、木器、座套与涂层采用不同尺度的颜色和凹凸细节。地面材质还会根据雨量与潮水变暗。项目使用 [Poly Haven 的 CC0 素材](https://polyhaven.com/license) 和 [ambientCG 的 CC0 素材](https://docs.ambientcg.com/license/)。原始扫描来自下列作者。

铁路道床近景沿环线采样 Gravel020 的高度图。枕木旁的碎石使用同一坐标系的颜色和法线，细砾层叠加 Gravel Stones 的颜色、粗糙度与环境遮蔽。

| 材质 | 来源与作者 |
| --- | --- |
| [Clean Asphalt](https://polyhaven.com/a/clean_asphalt) | Poly Haven · Dimitrios Savva |
| [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Poly Haven · Rob Tuytel |
| [Concrete Wall 008](https://polyhaven.com/a/concrete_wall_008) | Poly Haven · Dario Barresi, Charlotte Baglioni |
| [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001) | Poly Haven · Dimitrios Savva, Rico Cilliers |
| [Concrete Wall 005](https://polyhaven.com/a/concrete_wall_005) | Poly Haven · Dario Barresi, Dimitrios Savva |
| [Blue Metal Plate](https://polyhaven.com/a/blue_metal_plate) | Poly Haven · Rob Tuytel |
| [Metal009](https://ambientcg.com/view?id=Metal009) | ambientCG · Lennart Demes |
| [Gravel020](https://ambientcg.com/view?id=Gravel020) | ambientCG · Lennart Demes |
| [Gravel Stones](https://polyhaven.com/a/gravel_stones) | Poly Haven · Amal Kumar |
| [Dark Wood](https://polyhaven.com/a/dark_wood) | Poly Haven · Dario Barresi, Dimitrios Savva, Rico Cilliers |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Poly Haven · Charlotte Baglioni |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | Poly Haven · Charlotte Baglioni |
| [Dark Rock 02](https://polyhaven.com/a/dark_rock_02) | Poly Haven · Amal Kumar |
| [Bark Willow 02](https://polyhaven.com/a/bark_willow_02) | Poly Haven · Charlotte Baglioni |
| [Concrete Pavers 02](https://polyhaven.com/a/concrete_pavers_02) | Poly Haven · Amal Kumar |
| [Rusty Metal 03](https://polyhaven.com/a/rusty_metal_03) | Poly Haven · Amal Kumar |
| [Metal011](https://ambientcg.com/view?id=Metal011) | ambientCG · Lennart Demes |
| [Seaside Rock](https://polyhaven.com/a/seaside_rock) | Poly Haven · Dimitrios Savva |
| [Rock Pitted Mossy](https://polyhaven.com/a/rock_pitted_mossy) | Poly Haven · Dimitrios Savva, Rico Cilliers |
| [Low Tide Rocks](https://polyhaven.com/a/low_tide_rocks) | Poly Haven · Dimitrios Savva |
| [Stadium Limestone Gravel Floor](https://polyhaven.com/a/stadium_limestone_gravel_floor) | Poly Haven · Dimitrios Savva |
| [Marble Cliff 04](https://polyhaven.com/a/marble_cliff_04) | Poly Haven · Amal Kumar |
| [Marble Cliff 05](https://polyhaven.com/a/marble_cliff_05) | Poly Haven · Amal Kumar |
| [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Poly Haven · Dario Barresi, Rico Cilliers |
| [Coast Land Rocks 01](https://polyhaven.com/a/coast_land_rocks_01) | Poly Haven · Rob Tuytel, Rico Cilliers |
| [Lacquered Cherry Wood](https://polyhaven.com/a/lacquered_cherry_wood) | Poly Haven · Jenelle van Heerden, Rico Cilliers |
| [Denim Fabric 06](https://polyhaven.com/a/denim_fabric_06) | Poly Haven · Greg Zaal, Rico Cilliers |
| [SurfaceImperfections003](https://ambientcg.com/view?id=SurfaceImperfections003) | ambientCG · Lennart Demes |
| [Coast Sand 03](https://polyhaven.com/a/coast_sand_03) | Poly Haven · Rob Tuytel |
| [Coral Ground 02](https://polyhaven.com/a/coral_ground_02) | Poly Haven · Rob Tuytel |
| [Coral Gravel](https://polyhaven.com/a/coral_gravel) | Poly Haven · Rob Tuytel |
| [Coral Mud 01](https://polyhaven.com/a/coral_mud_01) | Poly Haven · Rob Tuytel |

水下底质和礁石所用的潮滩材质将后三组素材的颜色、法线、粗糙度和高程分层保存。活珊瑚表面的小孔与放射纹由程序绘制。

## 场景与图像

- 列车采用「蔚蓝之心 4604」的名称和编号。车徽沿用本作设定中提供的图像。街区商业标识、车票和海报为这座虚构城市绘制。
- 动物皮肤、银鸥覆羽与飞羽、龟甲生长纹和鳍肢鳞片由程序生成。海葵、海星和海胆按场景中实际的海床高度摆放。动物形态参考了 NOAA 的[座头鲸](https://www.fisheries.noaa.gov/species/humpback-whale)、[巨型蝠鲼](https://www.fisheries.noaa.gov/species/giant-manta-ray)、[绿海龟](https://www.fisheries.noaa.gov/species/green-turtle)和康奈尔的[银鸥图鉴](https://www.allaboutbirds.org/guide/American_Herring_Gull/id)。
- 风浪、泡沫和浪花为程序计算。岸线数据从本项目的模型与海平面的交线生成。开场画面、仓库封面和纪念票风景取自同一套三维场景。
- WebGL 渲染使用 [Three.js](https://threejs.org/)，Copyright 2010–2023 Three.js Authors，详见 [MIT 许可原文](THREE-LICENSE.txt)。

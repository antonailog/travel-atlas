<h1 align="center">十二月旅行指南</h1>

<p align="center">从广州塔到沙面岛，先在地图上看看有多远，再决定今晚住哪里。</p>

<p align="center">
  <a href="https://antonailog.com/more/travel/"><img src="https://img.shields.io/badge/在线体验-26_个目的地-087F72?style=flat-square" alt="在线体验 · 26 个目的地"></a>
  <a href="https://github.com/antonailog/travel-atlas/actions/workflows/guide.yml"><img src="https://github.com/antonailog/travel-atlas/actions/workflows/guide.yml/badge.svg?branch=main" alt="构建与数据检查"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/React-19-2563EB?style=flat-square&amp;logo=react&amp;logoColor=white" alt="React 19"></a>
  <a href="tsconfig.json"><img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&amp;logo=typescript&amp;logoColor=white" alt="TypeScript 7"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-373C44?style=flat-square" alt="MIT"></a>
</p>

<p align="center">
  <strong><a href="https://antonailog.com/more/travel/">打开指南 ↗</a></strong>　·　
  <a href="#地图演示">地图演示</a>　·　
  <a href="#页面截图">页面截图</a>　·　
  <a href="#本地运行">本地运行</a>　·　
  <a href="#替换内容与部署">替换内容与部署</a>　·　
  <a href="#参与项目">参与项目</a>
</p>

## 地图演示

[![广州互动地图实录。点广州塔和沙面岛，地图定位并突出照片标记，再回到全城。](docs/images/landmarks.gif)](https://antonailog.com/more/travel/guangzhou/)

在[广州的核心地标](https://antonailog.com/more/travel/guangzhou/)里，点地图上的照片或下方的地名，地图和图文会一起切换。点「回到广州全城」可以重新比较各片区。

<table>
<tr>
<td width="35%" align="center"><a href="https://antonailog.com/more/travel/guangzhou/"><img src="docs/images/nearby.gif" width="285" alt="手机实录，从酒店卡片定位、查看周边，再返回卡片打开房型和价格"></a></td>
<td valign="middle">

### 在手机上选酒店

1. 从「目录」进入「为你推荐」，切到「住」。
2. 点卡片上的定位图标，查看酒店和邻近地标的相对位置。图上标注的是直线距离。
3. 点「回到卡片」继续比价，打开详情看房型、住客评价和来源。

还可以试试[珠海的同片区比价](https://antonailog.com/more/travel/zhuhai/)，或打开[大理的地图讲解](https://antonailog.com/more/travel/dali/)，切换标注图和原图。

</td>
</tr>
</table>

## 页面截图

14 份深度指南和 12 份轻量指南，包含 89 组地图讲解图与原图。首页按地区筛选，也能按往年晴天数排序。进入目的地后可横滑逐日天气、展开实拍、追溯评论出处，把地点和选中的文字存到自己的清单。

| [目的地筛选](https://antonailog.com/more/travel/) | [单城速览](https://antonailog.com/more/travel/guangzhou/) |
| :---: | :---: |
| [![首页卡片与地区筛选](docs/images/destinations.jpg)](docs/images/destinations.jpg) | [![广州图集和速览](docs/images/city.jpg)](docs/images/city.jpg) |

| 章节目录 | 逐日天气 | 周边距离 | 酒店比价 |
| :---: | :---: | :---: | :---: |
| [![章节目录](docs/images/directory.jpg)](docs/images/directory.jpg) | [![逐日天气](docs/images/weather.jpg)](docs/images/weather.jpg) | [![酒店和邻近地标](docs/images/location.jpg)](docs/images/location.jpg) | [![酒店房型与价格](docs/images/hotel.jpg)](docs/images/hotel.jpg) |

<details>
<summary>查看大图 · 广州地图讲解与互动地图</summary>

![广州地图讲解，支持缩放和切换原图](docs/images/atlas.jpg)

![广州全城地标照片和分组标签](docs/images/map.jpg)

</details>

> 收藏、浏览记录和备注保存在当前浏览器。换设备或清除站点数据前，可到「我的收藏」复制清单。

## 本地运行

使用 Node.js 22.12 或更新版本和 npm。预览示例无需申请地图密钥。

```sh
git clone https://github.com/antonailog/travel-atlas.git
cd travel-atlas
npm ci
npm run dev
```

打开终端显示的网址。开发环境使用 `#/`、`#/d/广州` 和 `#/fav` 三类页面。构建后可直接访问 `/guangzhou/` 等城市短链接。

| 命令 | 用途 |
| --- | --- |
| `npm run typecheck` | 检查 TypeScript 类型 |
| `node scripts/check-guide.mjs` | 校验目的地索引、地标关联、评价引用、成对地图和天气日期 |
| `npm run build` | 用 Vite 构建页面，并生成各地短链接 |
| `npm run preview` | 本地预览构建后的 `dist/` |

## 替换内容与部署

| 想改什么 | 从哪里开始 |
| --- | --- |
| 首页与排序 | [site.json](src/data/site.json) 的 `home` 保存卡片和路径，`sun` 保存晴天统计，`dests` 用于收藏索引 |
| 单城图文 | 从[轻量版景迈山](src/data/cities/jingmai.json)或[深度版广州](src/data/cities/guangzhou.json)开始。保留地标、推荐项和评论编号之间的关联。增删地点要同步更新首页索引和[收藏别名](src/lib/favs.ts) |
| 讲解地图 | `mapStory.files` 中每组依次为讲解图和原图，`sizes` 记录原始宽高。两张图需保持相同的视野 |
| 图片 | 示例引用在线媒体。独立部署时请替换为自己获准使用的资源。卡片、地图圆点和原图的地址选择见 [photos.ts](src/lib/photos.ts) |
| 互动地图 | 未配置时提供跳转高德地图的链接。需要内嵌地图时，在 `.env.local` 填写自己的 `VITE_AMAP_JS_KEY`，并为同源 `/_AMapService` 配置[安全代理](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode)。服务端安全密钥只保存在代理端 |

将 `dist/` 的内容完整上传到静态站点，保留目录结构，也可以放在子目录。页面入口适合每次重新验证，带内容指纹和版本号的静态资源可以长期缓存。

<details>
<summary>生成小图和调整天气日期</summary>

[预览图脚本](scripts/previews.mjs)使用 `cwebp`，只处理名为 `p-` 加 20 位小写十六进制字符的 WebP。准备好本地媒体后运行 `node scripts/previews.mjs ./media`，会生成 `preview-v1/` 和 `pin-v1/`。自有图床需要同步修改 [photos.ts](src/lib/photos.ts) 的路径匹配。普通外链会保留原地址。

本期覆盖 2026 年 12 月 1 日至 2027 年 1 月 10 日。变更日期时，同步调整天气逻辑、各地 `hist`、页面日期说明及 [数据校验](scripts/check-guide.mjs)。

</details>

## 参与项目

- [资料勘误](https://github.com/antonailog/travel-atlas/issues/new?template=correction.yml)请附上具体地点、确认日期和可核实的来源。
- [页面问题](https://github.com/antonailog/travel-atlas/issues/new?template=report.yml)请说明设备、浏览器和复现步骤。截图前请遮住个人信息。
- [讨论区](https://github.com/antonailog/travel-atlas/discussions)可以分享部署经验和新的目的地想法。提交代码前，请运行类型检查、数据校验和构建。

### 数据和许可

天气来自 [Open-Meteo](https://open-meteo.com/)，按北京时间显示。近期模型数据、预报和往年同期分开标注。服务不可用时使用内置的 2016–2025 年十二月及随后一月的同期统计。晴天按日照至少 7 小时、天气码无明显降水计算。气象数据遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。

酒店价格、车次和开放时间是调研时的样本，出行前请向商家或运营方核实。部分原帖和视频需要登录。

[MIT 许可](LICENSE)适用于原创代码。照片、地图底图、评价、视频及截图中的第三方素材保留各自的权利与使用条件。地图底图来自高德地图。

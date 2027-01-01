<div align="center">

# 耗材库 · FilamentVault

**3D 打印耗材与配件管理 App**

</div>

<picture>
  <source media="(max-width: 640px)" srcset="assets/screenshots/hero-zh-mobile.webp">
  <img src="assets/screenshots/hero-zh.webp" width="100%" alt="打印 8 小时，等一颗螺丝 3 天。装配需要 4 颗 M3×30 螺丝，手边只有 3 颗。开打前，先查耗材库。">
</picture>

<div align="center">

按颜色找线材，按规格找配件，补货前查价。<br>
数据保存在本机，无需注册或连接打印机。

[下载最新版 ↓](https://github.com/Jolly-J/FilamentVault/releases/latest) · [官网](https://3d.charfloat.online/) · [Docker](#docker) · [English](README.en.md)

</div>

<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/screenshots/wall-zh-dark-mobile.webp">
  <source media="(max-width: 640px)" srcset="assets/screenshots/wall-zh-light-mobile.webp">
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/wall-zh-dark.webp">
  <img src="assets/screenshots/wall-zh-light.webp" width="100%" alt="耗材库按颜色和拆封状态管理线材，配件库按规格和位置管理零件。支持低库存提醒、历史价格查询、手机访问、本地存储和可选的 AI 截图录入。">
</picture>

<h2 align="center">上次那抹蓝，还剩 2 卷。</h2>

![按颜色浏览 32 卷示例库存，右侧可见最近采购和只剩一卷的规格](assets/screenshots/zh-library.webp)

<details>
<summary>从 2,728 色里找同款，按卷记库存</summary>

要补打一个蓝色盖子？按色系筛选，再核对品牌和色号。图里的宝石蓝还剩 2 卷，其中 1 卷已经拆封。拆封或用完时记一次，不用每次打印后称重。

内置 Bambu Lab、Polymaker、eSUN、SUNLU、R3D 和 TINMORRY 共 **2,728 色**。可自定义色卡，预览透明与丝绸效果。同步前能查看差异，自己修改过的条目会保留。

</details>

<h2 align="center">差的那颗螺丝，就在 A1 盒。</h2>

![配件库中的 M3 螺丝规格矩阵、收纳位置、待补货和最近领用](assets/screenshots/zh-parts.webp)

<details>
<summary>整盒入库，按颗领用</summary>

装盖子要用 4 颗螺丝，手边只有 3 颗。打开配件库搜 `M3×30`，之前记下的 A1 盒里还有 12 颗。选中这个规格，领用 4 颗，确认前就能看到还剩 8 颗。

十种长度的螺丝可以整盒录入，按规格记数量，整盒实付只记一次。螺母、轴承、磁铁和热端也可以记录位置、设置补货提醒。

</details>

<h2 align="center">1,927 元，都买了什么？</h2>

![打印总支出、在库卷数、颜色与材质分布](assets/screenshots/zh-stats.webp)

<details>
<summary>查历史单价，看耗材和配件各花多少</summary>

采购流水记下日期、渠道、数量和价格。补货前可以查同一规格上次的成交价。

图中线材花了 1,727 元，配件花了 200 元，合计 **1,927 元**。没填价格的采购单独提示，零元订单照常记录。

</details>

<h2 align="center">换卷料，何必跑回电脑前？</h2>

<p align="center">
  <img src="assets/screenshots/zh-phone.webp" width="35%" alt="手机上的耗材搜索与双列色卡" />
  &nbsp;&nbsp;
  <img src="assets/screenshots/zh-hardware.webp" width="35%" alt="手机上的配件矩阵和领用余量预览" />
</p>

<details>
<summary>同一局域网，手机扫码就能用</summary>

电脑上打开「设置 → 局域网访问」，用同一网络下的手机扫码。浏览器直接打开同一份库存，电脑端要保持运行。

拿出一卷料就能标记拆封，装配时选中螺丝规格就能扣减数量。

</details>

<h2 align="center">12 条明细，让 AI 先填。</h2>

<p align="center">
  <img src="assets/screenshots/zh-order.webp" width="380" alt="模拟订单中的耗材明细，共 12 卷，实付 537 元" />
  <img src="assets/screenshots/zh-items.webp" width="380" alt="模拟订单中的配件明细，共 400 件，实付 76 元" />
</p>

<details>
<summary>可选 · 外部助手整理，核对后入库</summary>

在桌面版接入支持看图的外部 AI 助手，把两张订单截图和这句话一起发给它。

> 帮我把这批订单分类入库，按实付算，先给我核对一下。

示例中，京东一单有 4 种耗材、12 卷，实付 537 元。淘宝一单有 8 种配件、400 件，实付 76 元。核对下单时间、规格、数量和 **613 元** 的总金额，补齐缺失信息后，再让助手分别入库。

开打前也可以把模型的零件清单发给助手，问一句「还缺哪些零件，各差多少？」

</details>

## 下载与开始使用

[官网与使用手册（国内直链）](https://3d.charfloat.online/) · [GitHub 最新版与更新日志](https://github.com/Jolly-J/FilamentVault/releases/latest) · [反馈问题或建议新品牌](https://github.com/Jolly-J/FilamentVault/issues)

<details>
<summary>下载与安装说明</summary>

| 平台 | 安装方式 |
| --- | --- |
| [macOS · Apple Silicon](https://github.com/Jolly-J/FilamentVault/releases/latest) | 下载 `.dmg` 打开并将「耗材库」拖入「应用程序」；后续可在「关于」页检查更新。 |
| [Windows · x64](https://github.com/Jolly-J/FilamentVault/releases/latest) | 下载首装压缩包（`-installer.zip`），解压后先看首次打开说明，再运行 `setup.exe` 安装（无需管理员权限，自动保留旧便携版数据）。 |
| [Docker / NAS](#docker) | 用 Docker Compose 部署，支持电脑和手机浏览器访问。 |

国内用户也可直接通过[官网](https://3d.charfloat.online/)下载最新正式版。桌面安装包附中英文首次打开说明。macOS 版使用本地签名，未经 Apple 公证。Windows 版未使用商业代码签名，尚未在 Windows 实机上完整验证。

</details>

<details>
<summary>第一次用？先记一卷料、一盒螺丝</summary>

1. **从打印机上那卷料开始**。在「耗材库」点「新增耗材」，选好颜色，填 1 卷，状态选「已拆封」。
2. **挑一盒常用螺丝**。在「配件库」点「整盒入库」，选尺寸、填数量，顺手记下盒号。
3. **搜一次刚录入的规格**。看看余量和位置。下一次开打前，就从这里查起。

</details>

## 常见问题

<details>
<summary><strong>要给每卷耗材称重吗？</strong></summary>

不用。耗材库按整卷计数，未拆封和已拆封的卷数相加就是当前库存。已耗尽的卷仍保留采购记录，应用不会估算每次打印后剩下多少克。

</details>

<details>
<summary><strong>手机能在电脑关机后继续使用吗？</strong></summary>

桌面版需要电脑保持开机并运行耗材库。手机与电脑连接同一局域网后，在「设置 → 局域网访问」扫码即可。如果希望随时访问，可以把服务部署到常开的 NAS。

</details>

<details>
<summary><strong>数据存在哪里？怎么备份？</strong></summary>

桌面版保存在本机，自己部署时保存在服务器上。可在「设置 → 数据管理与备份」导出 JSON。升级时请保留原数据目录，应用会在数据库结构变更前自动备份。

</details>

<details>
<summary><strong>可以切换语言、外观和币种吗？</strong></summary>

设置页支持简体中文与英文，可选浅色、深色或自动跟随系统。五种货币符号只改变显示，不换算金额。

</details>

## 技术与部署

<a name="docker"></a>
<details>
<summary><strong>Docker Compose 与 NAS</strong></summary>

在已安装 Docker Compose 的主机上运行以下命令。

```sh
git clone https://github.com/Jolly-J/FilamentVault.git
cd FilamentVault/deploy
docker compose up -d --build
```

打开 `http://<主机局域网地址>:18080`。默认使用 `filament-data` 卷持久化数据。网页和常规 API 免登录，请仅向可信网络开放。

[标准编排](deploy/docker-compose.yml) · [极空间 Z4 模板](deploy/docker-compose.zspace.yml) · [极空间构建脚本](deploy/build-zspace.sh)

</details>

<details>
<summary><strong>给桌面版接入 AI 助手</strong></summary>

1. 在运行耗材库的电脑上打开「设置 → AI 接入」。首次启用默认只读。录入订单选「录入与补货」，领用或盘点选「库存管理」。
2. 将「复制接入指令」得到的内容发给同机、能运行本地命令的助手。保持耗材库运行，在系统弹窗里核对权限后授权，无需手填密钥。
3. 订单截图发给支持看图的助手，建议先遮住收件信息。助手写入后切回库存窗口会自动静默同步，也可手动刷新查看变更。

专用通道仅在本机开放。局域网页面可以看示例，Docker / NAS 版不支持远程配对。三个权限等级都不允许通过 AI 专用接口删除数据。切换权限、撤销授权或关闭接入会使原密钥失效。

同一系统账号下可访问密钥文件的程序能复用授权。AI 权限仅约束专用接口，网页与常规 API 仍免登录。[查看命令、预览和提交示例](skills/filament-vault/SKILL.md)

</details>

<details>
<summary><strong>从源码运行与打包</strong></summary>

项目使用 Node.js 22、pnpm 10 和 Go 1.26 构建。在仓库根目录执行以下命令。

```sh
pnpm --dir frontend install --frozen-lockfile
pnpm --dir desktop install --frozen-lockfile
npm run dev
```

开发页面位于 `http://localhost:5173`，后端默认端口为 `8080`。在对应平台运行 `npm run desktop:build:mac` 或 `npm run desktop:build:win`，安装包输出到 `desktop/release/`。

</details>

<details>
<summary><strong>项目结构与数据位置</strong></summary>

| 目录 | 内容 |
| --- | --- |
| [frontend](frontend/) | React 19、TypeScript、Tailwind CSS 和 shadcn/ui |
| [backend](backend/) | Go、Gin、SQLite，含本机命令行工具 `fv` |
| [desktop](desktop/) | Electron 桌面客户端、打包脚本和首次打开说明 |
| [website](website/) | 独立中文宣传官网与使用手册（正式版发布自动同步） |
| [catalog](catalog/) | 色库清单与各品牌颜色数据 |
| [deploy](deploy/) | 容器编排、反向代理与便携版构建 |
| [skills](skills/) | AI 助手操作说明 |

桌面版默认数据库目录为 macOS 的 `~/Library/Application Support/耗材库/data/` 或 Windows 的 `%APPDATA%\耗材库\data\`。开发环境使用 `backend/data/`。

</details>

[MIT License](LICENSE) · [English](README.en.md)

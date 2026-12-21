<div align="center">

<img src="frontend/public/logo.png" width="68" alt="FilamentVault" />

# 耗材库 · FilamentVault

**3D 打印耗材与配件管理 App**

按颜色查线材，按规格找配件，随手记采购。

[macOS ↓](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-mac-arm64.dmg) · [Windows ↓](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-win-x64.zip) · [Docker](#docker) · [English](README.en.md)

</div>

<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/screenshots/wall-zh-dark-mobile.webp">
  <source media="(max-width: 640px)" srcset="assets/screenshots/wall-zh-light-mobile.webp">
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/wall-zh-dark.webp">
  <img src="assets/screenshots/wall-zh-light.webp" width="100%" alt="耗材库按颜色和拆封状态管理线材，配件库按规格和位置管理零件。支持低库存提醒、历史价格查询、手机访问、本地存储和可选的 AI 截图录入。">
</picture>

## 为什么用耗材库？

给上次打印的蓝色外壳补一个盖子，得找到同一款蓝色线材，还要备齐 4 颗 M3×30 螺丝。

在 **耗材库** 里看色卡，就能找回品牌和色号，知道哪卷已经拆封。切到 **配件库** 搜 M3×30，就能查到还剩多少颗、放在哪个盒子里。

日常使用无需注册，也不用连接打印机。

## 界面预览

### 耗材库 · 找到上次用的颜色

每张色卡对应一种耗材规格。按品牌、材质、系列或色系筛选，点开卡片就能查看色号和采购批次。库存按 **未拆封、已拆封、已耗尽** 三种状态记录，拆封或用完一卷时更新一次。

![按颜色浏览 32 卷示例库存，右侧可见最近采购和只剩一卷的规格](assets/screenshots/zh-library.webp)

内置 Bambu Lab、Polymaker、eSUN、SUNLU、R3D 和 TINMORRY 共 **2,728 色**，支持自定义色卡和透明、丝绸外观预览。同步官方色库前可以查看差异，已修改的条目会保留。

### 配件库 · 一盒螺丝，十种长度

螺丝、螺母、磁铁、轴承和热端都能按规格建档。整盒螺丝一次录入，每种长度单独记库存，整盒实付只记一次。

![配件库中的 M3 螺丝规格矩阵、收纳位置、待补货和最近领用](assets/screenshots/zh-parts.webp)

图中 A1 盒有 **12 颗 M3×30 螺丝**。选中这个规格，领用 4 颗，确认前就能看到还剩 8 颗。为常用配件设置库存下限后，快用完的轴承和已经缺货的热端会出现在「待补货」里。

### 采购与统计 · 上次这卷料多少钱？

采购流水保留每次购买的日期、渠道、数量和价格。补货时对照同一规格的历史单价，统计时分别看线材、配件花费和总支出。未填写价格的批次单独提示。

![打印总支出、在库卷数、颜色与材质分布](assets/screenshots/zh-stats.webp)

### 手机端 · 在打印机旁直接记

在电脑上开启「局域网访问」，手机扫码就能查看同一份库存。拿出一卷料时标记拆封，装配时选中螺丝规格扣减数量，无需再装手机 App。

<p align="center">
  <img src="assets/screenshots/zh-phone.webp" width="35%" alt="手机上的耗材搜索与双列色卡" />
  &nbsp;&nbsp;
  <img src="assets/screenshots/zh-hardware.webp" width="35%" alt="手机上的配件矩阵和领用余量预览" />
</p>

## 可选功能 · 用 AI 整理订单

一次买了十几种东西，可以把订单截图发给已接入、支持看图的 AI 助手。它会按商品、规格、数量、日期和实付金额整理清单，等你核对后再入库。也可以把模型的备料清单交给助手，核对还缺哪些零件。

<details>
<summary>查看示例 · 两张订单截图如何整理成十二条入库明细</summary>

> 这两单帮我分类入库，按实付算，先给我核对一下。

以下是模拟订单。一单包含 4 种耗材、12 卷，另一单包含 8 种配件、400 件。核对两单金额，补充截图里缺失的信息，再确认入库。

<p align="center">
  <img src="assets/screenshots/zh-order.webp" width="43%" alt="模拟订单中的耗材明细，共 12 卷，实付 537 元" />
  &nbsp;
  <img src="assets/screenshots/zh-items.webp" width="43%" alt="模拟订单中的配件明细，共 400 件，实付 76 元" />
</p>

</details>

## 下载与开始使用

| 平台 | 安装方式 |
| --- | --- |
| [macOS · Apple Silicon](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-mac-arm64.dmg) | 打开 DMG，将「耗材库」拖入「应用程序」。 |
| [Windows · x64](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-win-x64.zip) | 完整解压 ZIP，再运行目录里的 `耗材库.exe`。 |
| [Docker / NAS](#docker) | 用 Docker Compose 部署，支持电脑和手机浏览器访问。 |

桌面安装包附中英文首次打开说明。macOS 版使用本地签名，未经 Apple 公证。Windows 版未使用商业代码签名，尚未在 Windows 实机上完整验证。

[最新版与全部更新日志](https://github.com/Jolly-J/FilamentVault/releases) · [反馈问题或建议新品牌](https://github.com/Jolly-J/FilamentVault/issues)

### 第一次使用

1. **记一卷料**。在「耗材库」点「新增耗材」，从官方色库选颜色或自定义，填入卷数和拆封状态。买过的价格和渠道也可以一起记下。
2. **整理一盒配件**。在「配件库」点「新增配件」或「整盒入库」，填好规格和数量，顺手记下盒号。
3. **查库存和补货**。开打前搜索颜色或规格，使用时更新余量。再次买到同一款，直接在原记录上补货。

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
3. 订单截图发给支持看图的助手，建议先遮住收件信息。助手写入后刷新已打开的库存页面，即可看到变更。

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
| [catalog](catalog/) | 色库清单与各品牌颜色数据 |
| [deploy](deploy/) | 容器编排、反向代理与便携版构建 |
| [skills](skills/) | AI 助手操作说明 |

桌面版默认数据库目录为 macOS 的 `~/Library/Application Support/耗材库/data/` 或 Windows 的 `%APPDATA%\耗材库\data\`。开发环境使用 `backend/data/`。

</details>

[MIT License](LICENSE) · [English](README.en.md)

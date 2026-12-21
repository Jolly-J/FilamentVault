<div align="center">

<img src="frontend/public/logo.png" width="68" alt="FilamentVault" />

# 耗材库 · FilamentVault

**你的 3D 打印私人仓管员**

从一卷耗材到一颗螺丝，库存和花费一目了然。

[macOS 下载](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-mac-arm64.dmg) · [Windows 下载](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-win-x64.zip) · [Docker](#docker) · [English](README.en.md)

</div>

<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/screenshots/wall-zh-dark-mobile.webp">
  <source media="(max-width: 640px)" srcset="assets/screenshots/wall-zh-light-mobile.webp">
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/wall-zh-dark.webp">
  <img src="assets/screenshots/wall-zh-light.webp" width="100%" alt="耗材库功能一览。AI 从订单截图整理采购，6 个品牌共 2,728 色，按卷管理耗材、按规格领用配件，还能查看历史价格、核对备料、手机扫码访问和本地保存。">
</picture>

## 两张订单截图，十二条入库明细

> 这两单帮我分类入库，按实付算，先给我核对一下。

把截图发给已接入、能看图的 AI 助手。它可以读出商品、规格、数量、下单时间和实付金额，把线材和配件分开整理。遇到看不清的型号或缺失的价格，先补充信息，核对后再入库。

下面两张图来自应用内的模拟对话。一单是 **4 种耗材、12 卷**，另一单是 **8 种配件、400 件**。对照两笔实付，确认哪些条目应该新增，哪些应该补货。

<p align="center">
  <img src="assets/screenshots/zh-order.webp" width="43%" alt="模拟订单中的耗材明细，共 12 卷，实付 537 元" />
  &nbsp;
  <img src="assets/screenshots/zh-items.webp" width="43%" alt="模拟订单中的配件明细，共 400 件，实付 76 元" />
</p>

平时也可以直接问「还有几卷 PETG 没拆封？」或者把模型的备料清单发给助手，让它逐项核对缺口。AI 接入可选，手动管理库存无需配置。

## 一眼找到想用的那卷料

想再打一套同样的蓝色外壳？从色卡找到那卷料，就能查到品牌、色号和拆封状态。耗材库按 **未拆封、已拆封、已耗尽** 管理整卷库存，换料时点一下就能更新状态，不用每次打印后称重。

![耗材库按颜色展示 32 卷示例库存，右侧可查看最近采购和仅剩一卷的规格](assets/screenshots/zh-library.webp)

内置 Bambu Lab、Polymaker、eSUN、SUNLU、R3D 和 TINMORRY 的 **2,728 个颜色**。支持自定义色卡、透明与丝绸外观预览，还可以按色系、材质、系列或品牌分组。同步色库前能查看差异，自己修改过的条目会保留。

## 一盒螺丝，按规格领用

一盒里有十种长度的 M3 螺丝？在「整盒入库」里点选规格或粘贴清单，核对后一次录完。每种长度分别记库存，整盒实付只记一次。

![配件库规格矩阵，十种 M3 螺丝集中展示，右侧显示待补货和最近领用](assets/screenshots/zh-parts.webp)

A1 盒里有 **12 颗 M3×30 螺丝**。选中这个规格，调到领用 4 颗，确认前就能看到还剩 8 颗。还能按收纳位置查找配件，为常用规格设置补货提醒。库存记录支持撤销仍有效的操作，消耗统计会排除盘点和已撤销的领用。

## 上次买贵了吗？

在同一规格的采购记录里，能查到每次购买的日期、渠道、数量和单价。统计页把线材与配件花费分开列出，再汇总打印总支出。没填价格的批次单独提示，零元订单照常记录。

![统计页展示打印总花销、在库状态、颜色和材质分布](assets/screenshots/zh-stats.webp)

## 在打印机旁，手机就是库存表

电脑端打开 **设置 → 局域网访问**，用同一网络下的手机扫码，浏览器就能打开同一份库存。电脑上的耗材库要保持运行。手机首页优先显示搜索和色卡，拿配件时也能直接选规格、记数量。

<p align="center">
  <img src="assets/screenshots/zh-phone.webp" width="35%" alt="手机上的耗材搜索与双列色卡" />
  &nbsp;&nbsp;
  <img src="assets/screenshots/zh-hardware.webp" width="35%" alt="手机上的配件矩阵和领用余量预览" />
</p>

## 库存保存在自己的设备上

桌面版把数据保存在这台电脑。希望电脑关机后手机也能查库存，可以把服务部署到常开的 NAS。无需注册账号。界面支持中英文和浅色、深色、跟随系统三种外观。五种货币符号只改变显示，不换算金额。

在 **设置 → 数据管理与备份** 可导出 JSON。升级前请保留数据目录，遇到数据库结构变更，应用会先在原库旁生成备份。

## 下载与开始使用

| 平台 | 安装方式 |
| --- | --- |
| [macOS · Apple Silicon](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-mac-arm64.dmg) | 打开 DMG，将「耗材库」拖入「应用程序」。 |
| [Windows · x64](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-win-x64.zip) | 完整解压 ZIP，再运行目录里的 `耗材库.exe`。 |
| [Docker / NAS](#docker) | 用 Docker Compose 部署，支持电脑和手机浏览器访问。 |

桌面安装包附中英文首次打开说明。macOS 版使用本地签名，未经 Apple 公证。Windows 版未使用商业代码签名，尚未在 Windows 实机上完整验证。

[最新版与全部更新日志](https://github.com/Jolly-J/FilamentVault/releases) · [反馈问题或建议新品牌](https://github.com/Jolly-J/FilamentVault/issues)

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

<div align="center">

<img src="frontend/public/logo.png" width="88" alt="耗材库 Logo" />

# 耗材库 · FilamentVault

实用主义 3D 打印耗材管理库 —— 桌面客户端 + 局域网广播 H5 移动端 + Docker / NAS 一套源码双形态。

简体中文 · [English](README.en.md)

![License](https://img.shields.io/badge/license-MIT-orange.svg)
![Platform](https://img.shields.io/badge/platform-macOS%20DMG%20%7C%20Windows%20ZIP%20%7C%20Mobile%20H5%20%7C%20Docker-lightgrey.svg)
![Stack](https://img.shields.io/badge/stack-React%2019%20%2B%20Go%20%2B%20SQLite-informational.svg)

<br />

<img src="assets/screenshots/01-overview.png" width="96%" alt="耗材库总览工作台" />

</div>

---

## 配件入库与 AI 命令行

在配件库中，单件可连续保存不同规格。整盒螺丝可点选长度、改单格数量，或粘贴 `M3×6 50颗，M4x10 20颗`，核对后整单提交。品名、分类、材质、单位、位置和规范化尺寸都相同才补货。整盒实付只记一笔，留空且原文无金额则仅入库。整盒账单保留购买时信息，不分摊到单件，删除配件也会保留整盒回执。本功能需要新版后端，离线演示只支持单件。首次升级会在原数据库旁创建备份。

### 在这台电脑上接入 AI

1. 在桌面或便携版打开「设置 → AI 接入」，默认关闭，第一次开启只允许查询。可切换到「录入与补货」或「库存管理」。
2. 点击「复制接入指令」，粘贴到同一电脑上能运行本地命令的助手。保持耗材库打开，无需修改 PATH、安装 MCP 或手动复制密钥。
3. 助手调用随包的 `fv ai guide` 和 `fv ai connect`。请在系统窗口核对权限，只有你发起的请求才点允许。拒绝或等待超过 90 秒不会签发新密钥。授权成功后，通过 `fv ai status` 验证。

服务端生成 API Key，专用端口只监听本机，使用 TLS 1.3 和当前实例证书。服务端仅保存密钥摘要，CLI 在当前系统用户的配置目录 `filament-vault/ai` 中保存私有密钥文件。该文件没有额外的静态加密，同一系统账号下有相应文件权限的程序可以共用这份授权。请勿发给他人。变更权限、撤销或关闭接入会让原密钥失效。设置中显示最近 20 个已认证请求的时间、动作和结果。

新版 CLI 不再接受 `--url` 或 `FV_URL` 直连免登录接口，也不提供删除和系统配置操作。原有网页和 HTTP API 仍免登录，AI 权限仅约束专用通道，不能限制拥有终端、网页或数据库访问权的其他程序。当前 Docker/NAS 保留网页访问，不开放远程 AI 配对。

```sh
./fv ai status
./fv ai accessories --search M3x10
echo '{"name":"内六角杯头螺丝","material_finish":"304","lines":"M3×6、8、10 各50颗","total_price":"29.90"}' | ./fv ai box --input - > kit-preview.json
cat kit-preview.json
# 核对目标、数量和金额，确认有录入权限且需要写入时再提交
# ./fv ai apply --input kit-preview.json
```

查看 [AI 操作说明](skills/filament-vault/SKILL.md)。整盒提交可用同一份预览重试，其他写入会复查快照并在本机登记提交摘要。网页打开期间通过 CLI 修改库存后，请刷新查看。开发环境用 `npm run dev` 同时准备服务、CLI 和技能文件。

---

## 为什么做这个？

入坑 3D 打印之后，耗材很容易越囤越多。抽屉和防潮箱里塞了二三十卷料，每次切片前最烦的几件事基本都一样：

- 这个颜色的 PLA / PETG 到底还有没有，还是只剩一卷刚拆封的；
- 看起来很像的红、蓝、灰，到底是哪家买的、色号是多少；
- 上次是在拼多多、抖音还是淘宝买的，单价多少、划不划算。

我也看过不少通过 **MQTT 读取打印机任务**来自动扣减耗材克数的开源方案，但在日常实际打印里用下来**并不准确**：换料冲刷、擦料塔、中途打废、手动换卷、或者同一台机器临时切了非台账里的料，都会让克数台账越漂越远，用久了反而要花更多精力去手工校对重量。

所以这个项目现阶段选择了一条**更实用、零心智负担、尽量降低使用门槛**的路线：

1. **先把「整卷库存」和「颜色本身」管明白**：按 **未拆封 / 已拆封 / 已耗尽** 管整卷流转，点一下就能拆封或耗尽一卷；用不透明的高保真色卡直接看清手头有哪些颜色（包括丝绸光泽、透明棋盘格预览），再配上购买渠道和单价流水，切片前扫一眼就知道用哪卷、要不要补货。
2. **关于自动消耗的后续思考**：目前确实在继续研究怎么把消耗记录做得更准、尽量朝全自动演进，但前提是不把误差带进台账、不给用户添乱。如果你有好的思路，欢迎直接来提 Issue 聊聊。
3. **不只局限拓竹，也不只做 Docker 版**：
   - **多品牌色库覆盖**：内置 **6 大主流品牌 2,728 色官方色库**（Bambu Lab、Polymaker、eSUN、SUNLU、R3D、TINMORRY），同时支持自定义耗材；**如果你常用的品牌（如 Prusament、Overture、Elegoo、Creality、Anycubic、Hatchbox 等）暂时没有，欢迎直接提 Issue，我会持续适配并支持应用内一键同步**。
   - **桌面端 + 移动端 H5 广播 + Docker**：为了让大家拿来就能用，不要求必须提前准备一台 24 小时开着的 NAS，项目用**同一套前后端源码**提供了 **macOS DMG / Windows 便携 ZIP 桌面客户端**，并在设置里内置**一键局域网广播 + 二维码**——电脑开着时用手机浏览器扫码就能看 H5 响应式界面，在打印机旁随手点拆封/耗尽（目前移动端通过客户端局域网 H5 方式支持，后续也可以配合 Docker 版随时访问）；有 NAS 的玩家同样可以用 **Docker Compose** 部署。

---

## 写在前面（使用前必看）

- **关于作者环境与发布形态**：这个项目是围绕我自己日常打印折腾出来的实用工具，**力求拿来即用、简单便捷**，也欢迎提 Issue 或 PR 一起完善（特别是补充各家官方耗材色库）。
- **关于 Windows 版本**：作者本人目前只有 Mac，没有 Windows 电脑，因此 Windows 便携 ZIP 版由 GitHub Actions 自动构建打包，**尚未在 Windows 实机上做过完整测试**。如果遇到安装、界面或防火墙授权问题，欢迎提 Issue 反馈。
- **关于软件语言与 Docker 验收进度**：软件现已支持**按系统语言自动识别中/英文（中文系统加载简体中文，其余环境默认英文）**，并可在「设置 → 语言与货币符号」中手动切换语言及货币符号（`CNY ¥ / USD $ / EUR € / GBP £ / JPY ¥`）；Docker 前后端分离版本也已在极空间 Z4 NAS（`linux/amd64`）上完成实机全链路部署与持久化验收。
- **关于系统拦截提示（首次打开必看）**：个人开源项目没有购买付费的 Apple 公证和微软代码签名证书，首次打开时系统会默认拦截。**macOS 的 DMG 与 Windows 的 ZIP 包内部均已直接附带中/英文两份离线《首次打开说明》（`首次打开说明.pdf` / `First-Open-Guide.pdf`）**，照着放行一次即可：
  - **macOS（DMG）**：打开 DMG 将「耗材库.app」拖入「应用程序」→ 尝试双击打开一次（提示后点 **完成**，别移到废纸篓）→ **系统设置 → 隐私与安全性 → 安全性 → 仍要打开**；也可对照 DMG 里的说明 PDF 操作。
  - **Windows（ZIP）**：右键将整个 ZIP **全部解压缩**到普通目录后再双击运行（别在压缩包预览里直接打开），出现 SmartScreen 蓝屏提示时点击 **更多信息 → 仍要运行**。

---

## 实际界面预览

### 1. 多维筛选项与工作台细节

打开就是常用统计、多维筛选和颜色直观大色卡，右侧能直接看到最近采购和只剩 1 卷的低库存提醒。

<p align="center">
  <img src="assets/screenshots/10-filters.png" width="88%" alt="搜索排序与五维筛选项" />
</p>

### 2. 内置 6 品牌 2,728 色官方色库 & 耗材详情

新增耗材时可以直接从内置官方色库点选（自动带出品牌、材质、系列、色号、Hex 色值和透明标识），也支持自定义耗材和后续补充同款采购批次。

| 新增耗材（官方色库点选） | 耗材详情与批次流转 |
| :---: | :---: |
| <img src="assets/screenshots/03-add-filament.png" width="100%" alt="新增耗材官方色库弹窗" /> | <img src="assets/screenshots/04-detail-modal.png" width="100%" alt="耗材详情弹窗" /> |

### 3. 耗材库列表、分组视图与统计分析

列表页固定列宽与超长文本滚动，支持在「列表 / 网格 / 采购流水」之间切换；总览还提供按 **色系、材质系列、品牌** 自动分组的视角，以及消费与库存结构统计。

| 耗材库列表与快捷操作 | 统计分析页面 |
| :---: | :---: |
| <img src="assets/screenshots/02-library-table.png" width="100%" alt="耗材库列表页面" /> | <img src="assets/screenshots/08-stats.png" width="100%" alt="统计分析页面" /> |

| 按色系分组 | 按材质/系列分组 | 按品牌分组 |
| :---: | :---: | :---: |
| <img src="assets/screenshots/05-color-groups.png" width="100%" alt="色系分类视图" /> | <img src="assets/screenshots/06-series-groups.png" width="100%" alt="材质分类视图" /> | <img src="assets/screenshots/07-brand-groups.png" width="100%" alt="品牌分类视图" /> |

### 4. 移动端 H5 局域网访问与色库同步设置

桌面版默认仅监听本机回环地址，在设置页打开「局域网访问」开关后会开启局域网广播并生成二维码，**同一 Wi-Fi 下手机扫码直接打开响应式 H5 界面**，无需安装手机 App；下方也可以一键从 GitHub / jsDelivr 镜像无损同步最新官方色库。

<p align="center">
  <img src="assets/screenshots/09-settings.png" width="96%" alt="设置页面：局域网访问、主题切换与官方色库同步" />
</p>

---

## 核心功能

- **多品牌官方色库（持续扩充）**：目前已内置 Bambu Lab、Polymaker、eSUN、SUNLU、R3D、TINMORRY 共 2,728 色官方数据，支持自定义新增与 GitHub / jsDelivr 远程无损合并更新；其他品牌欢迎提 Issue 适配。
- **零负担整卷流转**：围绕 **未拆封 / 已拆封 / 已耗尽** 三个状态快捷流转，记录操作历史并保留库存下限与边界校验；不强行按克估算余量。
- **采购批次与渠道追溯**：同一款耗材支持多批次补货入库，记录购买渠道、单价、总价与采购日期；统计金额自动兼容无价格的历史录入批次。
- **多维度直观检索**：支持按色系、材质（PLA / PETG / ABS 等）、官方系列（如 PLA Matte / PLA Silk+）、品牌、状态、透明属性快速过滤，并提供色卡、色系、材质、种类、品牌和采购流水视图。
- **桌面端 + 移动端 H5 + Docker 全覆盖**：
  - **macOS DMG / Windows 便携 ZIP**：Electron 薄壳内嵌 Go + SQLite WAL 单二进制，解压/拖入即可用，安装包自带双语《首次打开说明》；
  - **移动端 H5 支持**：桌面端一键开启局域网广播与二维码，手机浏览器扫码即用；
  - **Docker / NAS 部署**：前后端分离编排（Nginx + Go 静态二进制），支持全量 JSON 备份导入导出与迁移。

---

## 快速使用与部署

### 方式一：直接使用桌面客户端（推荐，零门槛）

1. 前往仓库右侧 **[Releases](../../releases)** 页面下载对应压缩包/镜像：
   - macOS（Apple Silicon）：`FilamentVault-*-mac-arm64.dmg`（内附中/英文《首次打开说明.pdf》）
   - Windows（x64 绿色便携版）：`FilamentVault-*-win-x64.zip`（解压后同目录附带中/英文《首次打开说明.pdf》）
2. 首次运行请按包内附带的 PDF 说明放行一次。
3. 需要用手机在打印机旁看库存或点拆封时，进入软件左侧 **设置 → 局域网访问** 打开开关，用手机扫二维码打开 H5 界面即可。

### 方式二：Docker / NAS 部署（适合 24 小时在线）

适用于群晖、极空间、威联通或任意 Linux 服务器。默认对外端口为 `18080`，SQLite 数据持久化在 `filament-data` 卷中：

```bash
git clone https://github.com/Jolly-J/FilamentVault.git
cd FilamentVault/deploy
docker compose up -d --build
```

启动后在浏览器或手机访问 `http://<你的NAS或服务器IP>:18080` 即可。

> **说明**：已完成在极空间 Z4 NAS（`linux/amd64` Docker 26）上的双容器实机部署验收（健康检查、2,728 色库同步、SQLite WAL 宿主机持久化、容器重启及桌面端/移动端 H5 跨机访问全部通过）。仓库 `deploy/` 目录同时附带了脱敏可配的 `docker-compose.zspace.yml` 与 `build-zspace.sh`，方便极空间或离线环境本地交叉编译后直接挂载部署。

### 方式三：本地源码运行与自行打包

环境要求：Node.js 20+、`pnpm` 9/10+、Go 1.24+（本仓库使用 Go 1.26）。

```bash
# 1. 安装前端与桌面端依赖
pnpm --dir frontend install
pnpm --dir desktop install

# 2. 本地同时启动前端 (Vite) 与后端 (Go + SQLite)
npm run dev

# 3. 自行打包桌面端安装包（产物输出至 desktop/release/）
npm run desktop:build:mac    # macOS arm64 DMG
npm run desktop:build:win    # Windows x64 便携 ZIP
```

> 本地桌面版数据默认保存在系统应用数据目录（macOS：`~/Library/Application Support/耗材库/data/`；Windows：`%APPDATA%\耗材库\data\`），覆盖升级不丢数据。

---

## 项目结构

```text
FilamentVault/
├── frontend/          # React 19 + TypeScript + Tailwind CSS 前端应用（适配桌面与移动端 H5）
├── backend/           # Go + Gin + 纯 Go SQLite (modernc.org/sqlite WAL) 后端服务
├── desktop/           # Electron 桌面端薄壳、双语首次打开说明 (guides/) 与打包脚本
├── catalog/           # 内置 6 品牌 2,728 色官方色库清单与分品牌 JSON 数据
├── deploy/            # Docker Compose（通用 & 极空间版）、Dockerfile、Nginx 与便携打包脚本
├── scripts/           # 本地联调一键启动脚本 (dev.mjs)
├── assets/            # README 展示截图资源
└── .github/workflows/ # CI 检查与双端自动发布工作流
```

---

## License

本项目基于 [MIT License](LICENSE) 开源。

<div align="center">

<img src="frontend/public/logo.png" width="88" alt="FilamentVault Logo" />

# FilamentVault

A pragmatic 3D printing filament &amp; spool inventory manager — Desktop app + Mobile H5 (LAN broadcast) + Docker/NAS from a single codebase.

[简体中文](README.md) · English

![License](https://img.shields.io/badge/license-MIT-orange.svg)
![Platform](https://img.shields.io/badge/platform-macOS%20DMG%20%7C%20Windows%20ZIP%20%7C%20Mobile%20H5%20%7C%20Docker-lightgrey.svg)
![Stack](https://img.shields.io/badge/stack-React%2019%20%2B%20Go%20%2B%20SQLite-informational.svg)

<br />

<img src="assets/screenshots/01-overview.png" width="96%" alt="FilamentVault Overview Dashboard" />

</div>

---

## Screw kits and CLI

Add individual accessories or select multiple screw lengths and adjust each count. Paste mixed lists such as `M3x6 50, M4x10 20` and review before applying. Each kit has one optional receipt. Its cost is counted once and stays in purchase history even if an item is removed. Kit entry requires the updated backend. Older databases are backed up before migration.

Turn on AI access in Settings on the desktop or portable app. Copy the instructions into a local terminal-capable assistant. The bundled `fv ai connect` requests approval in a system dialog. Approving issues an API key over a dedicated loopback TLS 1.3 connection. Run `fv ai status` to verify. The app stores a digest and the CLI saves the key in a private local file without additional encryption. Tools sharing this OS account and installation can reuse it. Changing permissions, revoking access or switching off invalidates the key.

The new CLI requires a key for data access and no longer supports anonymous URL overrides or deletion. Web and LAN use remain anonymous. These permissions only apply to the dedicated AI channel. Docker/NAS does not enable remote pairing. See the [AI skill and examples](skills/filament-vault/SKILL.md).

---

## Why I Built This

Once you get into 3D printing, filament spools pile up fast. When you have 20–30+ rolls stacked in drawers and dry boxes, the same annoyances pop up before every slice:

- Do I actually have a fresh roll of this PLA / PETG color left, or only one half-used spool?
- Which brand and color code was that red or gray I bought last month?
- Which store did I buy it from, and how much did it cost per roll?

I looked at existing tools that track filament weight automatically via **printer MQTT telemetry**, and in day-to-day printing they **often drift out of sync** — color purges, prime towers, failed prints, manual spool swaps, or slicing a roll you never logged quickly make remaining-gram estimates unreliable, turning inventory tracking into a chore.

So for now, **FilamentVault** takes a **simpler, zero-friction approach**:

1. **Whole-spool status + true-color swatches first**: Track every filament clearly as **Sealed / Opened / Depleted** with one-click status changes, opaque true-to-life color swatches (including silk sheen and transparent checkerboards), plus purchase batch & price history. No tedious gram calibration required.
2. **Thoughts on automated consumption tracking**: I'm still thinking through cleaner ways to make consumption tracking more accurate and closer to automatic without polluting your ledger with drift. If you have practical ideas, feel free to open an Issue.
3. **Not limited to Bambu Lab — and not locked to Docker**:
   - **Multi-brand swatch catalog**: Ships with **2,728+ official swatches across 6 mainstream brands** (Bambu Lab, Polymaker, eSUN, SUNLU, R3D, TINMORRY) plus full custom filament support. **Need Prusament, Overture, Elegoo, Creality, Anycubic, Hatchbox, or another brand? Open an Issue and I'll add it — new swatches sync straight into the app.**
   - **Desktop App + Mobile H5 via LAN + Docker**: Not everyone wants to keep a NAS running 24/7 just to check filament stock before slicing. Using **one single codebase**, FilamentVault ships ready-to-run **macOS DMG and Windows portable ZIP** desktop apps with a one-click **LAN broadcast + QR code** — scan it with your phone on the same Wi-Fi to open the responsive **mobile H5 web UI** right beside your printer. If you do run a NAS or home server, Docker Compose is included as well.

---

## Before You Start

- **Goal & philosophy**: Built around real daily printing habits with an emphasis on **low barrier to entry — download, open, and start tracking**. Issues and PRs (especially new official brand swatches) are very welcome.
- **In-app English UI & Docker verification status**:
  - FilamentVault now supports **automatic OS/browser language detection** (Simplified Chinese on `zh*` locales, English everywhere else) plus **manual switching for both language and currency display symbol** (`CNY ¥` / `USD $` / `EUR €` / `GBP £` / `JPY ¥`) under **Settings → Language & Currency**.
  - The dual-container Docker deployment (`nginx:alpine` + static Go `linux/amd64` binary with SQLite WAL persistence) has been verified on real ZSpace Z4 NAS hardware across both desktop and mobile H5 browsers.
- **Windows build note**: I develop on macOS and don't currently own a Windows PC, so the Windows portable ZIP is built automatically via GitHub Actions and has **not yet been tested on real Windows hardware**. Feedback from Windows users is much appreciated.
- **OS security prompts (normal for unsigned personal builds)**: Without paid Apple Developer notarization or a commercial Microsoft code-signing certificate, macOS and Windows will warn on first launch. **Both the macOS DMG and Windows ZIP already bundle the bilingual guide (`First-Open-Guide.pdf` & `首次打开说明.pdf`) inside the package:**
  - **macOS (DMG)**: Drag `耗材库.app` into **Applications** → try double-clicking it once (click **Done**, not Move to Trash) → **System Settings → Privacy & Security → Security → Open Anyway**.
  - **Windows (ZIP)**: Right-click the ZIP → **Extract All…** into a normal folder before running `耗材库.exe` (do not run directly from inside the ZIP preview). On the SmartScreen prompt, click **More info → Run anyway**.

---

## Screenshots

### 1. Multi-Dimensional Filters & Dashboard Controls

Instant roll/color KPIs, multi-dimensional search & filters, visual swatches, recent purchases, and 1-roll low-stock reminders.

<p align="center">
  <img src="assets/screenshots/10-filters.png" width="88%" alt="Search, Sorting and 5-Dimension Filters" />
</p>

### 2. Built-in 6-Brand Official Swatch Picker (2,728+ Colors) & Detail Modal

Pick directly from built-in brand swatches (auto-filling brand, material, series, official code, HEX color, and transparency) or add custom spools and restock batches anytime.

| Add Filament (Official Catalog) | Filament Detail & Batch History |
| :---: | :---: |
| <img src="assets/screenshots/03-add-filament.png" width="100%" alt="Add Filament Modal" /> | <img src="assets/screenshots/04-detail-modal.png" width="100%" alt="Filament Detail Modal" /> |

### 3. Inventory Table, Grouping Views & Analytics

Fixed-width table columns with smooth marquee scrolling for long names, quick **Unseal / Mark Depleted** actions, unified **Purchase Ledger**, automatic grouping by **Color Family / Material Series / Brand**, and inventory/spend analytics.

| Library Table & Quick Actions | Analytics Page |
| :---: | :---: |
| <img src="assets/screenshots/02-library-table.png" width="100%" alt="Library Table View" /> | <img src="assets/screenshots/08-stats.png" width="100%" alt="Analytics View" /> |

| Group by Color Family | Group by Material / Series | Group by Brand |
| :---: | :---: | :---: |
| <img src="assets/screenshots/05-color-groups.png" width="100%" alt="Color Family View" /> | <img src="assets/screenshots/06-series-groups.png" width="100%" alt="Series View" /> | <img src="assets/screenshots/07-brand-groups.png" width="100%" alt="Brand View" /> |

### 4. Mobile H5 via LAN Broadcast & Remote Catalog Sync

By default, the desktop app listens on localhost only. Turning on **LAN Access** in Settings broadcasts on your local Wi-Fi and generates a QR code so you can scan and manage spools from your phone's mobile H5 browser with zero app install. You can also sync updated official swatch catalogs from GitHub / jsDelivr with one click.

<p align="center">
  <img src="assets/screenshots/09-settings.png" width="96%" alt="Settings: LAN Access, Theme & Catalog Sync" />
</p>

---

## Key Features

- **6+ Mainstream Brands Built In (2,728+ Swatches)**: Bambu Lab, Polymaker, eSUN, SUNLU, R3D, and TINMORRY out of the box, plus custom entries and non-destructive remote sync from GitHub / jsDelivr. Open an Issue to request additional brands.
- **Zero-Friction Spool Lifecycle**: Fast **Sealed / Opened / Depleted** transitions with operation history and boundary guards.
- **Purchase Batch & Cost Tracking**: Multi-batch restocking per filament with store channel, unit price, total price, and date.
- **Fast Multi-Dimensional Filtering**: Filter by color family, material (`PLA`, `PETG`, `ABS`, etc.), series (`PLA Matte`, `PLA Silk+`, etc.), brand, stock status, and transparency.
- **Desktop + Mobile H5 + Docker**:
  - **macOS DMG & Windows Portable ZIP**: Electron thin shell bundling a single Go + SQLite WAL binary; includes bilingual `First-Open-Guide.pdf` inside the package;
  - **Mobile H5 Access**: Built-in LAN broadcast + QR code on desktop, or direct browser access via Docker;
  - **JSON Backup & Restore**: Full lossless export/import in Settings for easy migration.

---

## Quick Start

### Option 1: Desktop App (Recommended — Easiest Setup)

1. Download the latest package from **[Releases](../../releases)**:
   - **macOS (Apple Silicon)**: `FilamentVault-*-mac-arm64.dmg` (includes `First-Open-Guide.pdf` & `首次打开说明.pdf`)
   - **Windows (x64 Portable ZIP)**: `FilamentVault-*-win-x64.zip` (extract all files; includes `First-Open-Guide.pdf` & `首次打开说明.pdf`)
2. Follow the bundled `First-Open-Guide.pdf` for the one-time OS security bypass.
3. To manage spools on your phone next to your printer, open **Settings → LAN Access**, switch it on, and scan the QR code to open the mobile H5 interface.

### Option 2: Docker / NAS (24/7 Self-Hosted)

Works on Synology, QNAP, ZSpace (极空间), or any Linux server (`18080` exposed by default, SQLite stored in the `filament-data` volume):

```bash
git clone https://github.com/Jolly-J/FilamentVault.git
cd FilamentVault/deploy
docker compose up -d --build
```

Then open `http://<YOUR-NAS-OR-SERVER-IP>:18080` from your desktop or mobile browser.

> **Note**: Verified on real ZSpace Z4 NAS (`linux/amd64` Docker 26) across health checks, 2,728-color catalog HTTPS sync, SQLite WAL host persistence across container restarts, and both desktop/mobile H5 access. `deploy/` also includes a parameterized `docker-compose.zspace.yml` and `build-zspace.sh` for local cross-compilation workflows.

### Option 3: Run or Build from Source

Requires Node.js 20+, `pnpm` 9/10+, and Go 1.24+ (Go 1.26 used in this repo).

```bash
# 1. Install frontend & desktop dependencies
pnpm --dir frontend install
pnpm --dir desktop install

# 2. Start Vite frontend + Go SQLite backend together
npm run dev

# 3. Package desktop builds (output under desktop/release/)
npm run desktop:build:mac    # macOS arm64 DMG
npm run desktop:build:win    # Windows x64 Portable ZIP
```

> Desktop user data is stored cleanly in your OS app-data folder (`~/Library/Application Support/耗材库/data/` on macOS, `%APPDATA%\耗材库\data\` on Windows), independent of the app binary.

---

## Project Layout

```text
FilamentVault/
├── frontend/          # React 19 + TypeScript + Tailwind CSS web/H5 UI
├── backend/           # Go + Gin + pure-Go SQLite (modernc.org/sqlite WAL) API & static embed
├── desktop/           # Electron shell, bundled bilingual First-Open Guides & packaging scripts
├── catalog/           # 6-brand 2,728-color official filament swatch catalog & manifest
├── deploy/            # Docker Compose, ZSpace compose, Dockerfiles, Nginx & release scripts
├── scripts/           # Unified local dev runner (dev.mjs)
├── assets/            # README screenshots
└── .github/workflows/ # CI checks & cross-platform GitHub Release workflows
```

---

## License

Released under the [MIT License](LICENSE).

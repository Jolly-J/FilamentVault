<div align="center">

# FilamentVault

**An inventory app for 3D printing filament and parts**

</div>

<picture>
  <source media="(max-width: 640px)" srcset="assets/screenshots/hero-en-mobile.webp">
  <img src="assets/screenshots/hero-en.webp" width="100%" alt="8 hours to print. 3 days for one screw. You need four M3×30 screws and have three on hand. Check FilamentVault before you print.">
</picture>

<div align="center">

Find filament by color, parts by size and past prices by item.<br>
Your data stays on your device. No account or printer connection required.

[Download ↓](https://github.com/Jolly-J/FilamentVault/releases/latest) · [Website](https://3d.charfloat.online/) · [Docker](#docker) · [简体中文](README.md)

</div>

<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/screenshots/wall-en-dark-mobile.webp">
  <source media="(max-width: 640px)" srcset="assets/screenshots/wall-en-light-mobile.webp">
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/wall-en-dark.webp">
  <img src="assets/screenshots/wall-en-light.webp" width="100%" alt="Track filament by color and spool status, and parts by size and location. See low stock and past prices, use your phone, keep data locally and optionally log orders with AI.">
</picture>

<h2 align="center">That sapphire blue? 2 spools left.</h2>

![A sample library of 32 spools with recent purchases and low stock](assets/screenshots/en-library.webp)

<details>
<summary>Find a match across 2,728 colors and track whole spools</summary>

Printing a replacement lid? Filter by color family, then check the brand and color code. The Sapphire Blue card shows two spools, one already open. Update a roll when you open or finish it, without weighing it after every print.

Browse **2,728 colors** from Bambu Lab, Polymaker, eSUN, SUNLU, R3D and TINMORRY. Add custom swatches, preview silk and translucent finishes, and review catalog updates before applying them. Your edits are preserved.

</details>

<h2 align="center">The fourth screw is in bin A1.</h2>

![M3 screw sizes, bin locations, restock alerts and recent usage](assets/screenshots/en-parts.webp)

<details>
<summary>Log a whole kit and track each size</summary>

The lid needs four screws. You have three on your desk. Before you reorder, search for `M3×30` in Accessories. You logged 12 more in bin A1. Select four and the preview shows eight left before you confirm.

Log a kit with ten screw lengths in one go. Each size has its own stock count and the kit price appears once in the ledger. Track locations and set restock alerts for nuts, bearings, magnets and hotends too.

</details>

<h2 align="center">Where did ¥1,927 go?</h2>

![Total spending, spool status and inventory by color and material](assets/screenshots/en-stats.webp)

<details>
<summary>Compare past prices and spending on filament and parts</summary>

Look up the date, store, quantity and price of each purchase. Check what you paid last time before reordering.

The example shows ¥1,727 for filament and ¥200 for parts, or **¥1,927** in total. Purchases without a price are flagged separately from items you got for free.

</details>

<h2 align="center">New spool? Log it at the printer.</h2>

<p align="center">
  <img src="assets/screenshots/en-phone.webp" width="35%" alt="Mobile filament search and a two-column swatch view" />
  &nbsp;&nbsp;
  <img src="assets/screenshots/en-hardware.webp" width="35%" alt="Mobile parts picker with a preview of the remaining stock" />
</p>

<details>
<summary>Scan to connect over your local network</summary>

Enable **Settings → LAN Access** on your computer and scan the QR code with a phone on the same network. Keep the desktop app running.

Your phone’s browser opens the same inventory. Mark a spool as open or log the screws you use during assembly.

</details>

<h2 align="center">Let AI draft all 12 entries.</h2>

<p align="center">
  <img src="assets/screenshots/en-order.webp" width="380" alt="Sample filament order showing 12 spools for ¥537" />
  <img src="assets/screenshots/en-items.webp" width="380" alt="Sample parts order showing 400 parts for ¥76" />
</p>

<details>
<summary>Optional · Connect an external assistant and review before saving</summary>

Connect the desktop app to an external AI assistant that can read images. Send your order screenshots to the assistant with a short request.

> Sort these orders by item, use the amounts paid, and let me check before you save.

The sample JD order contains 12 spools in four varieties for ¥537. The Taobao order contains 400 parts in eight sizes and types for ¥76. Check the order dates, sizes, quantities and **¥613** total. Fill in any missing details before you confirm.

You can also send a parts list and ask, “What am I missing, and how many more do I need?”

</details>

## Download and get started

[Website & guide](https://3d.charfloat.online/) · [Latest release and changelogs](https://github.com/Jolly-J/FilamentVault/releases/latest) · [Report an issue or request a brand](https://github.com/Jolly-J/FilamentVault/issues)

<details>
<summary>Downloads and installation</summary>

| Platform | Installation |
| --- | --- |
| [macOS · Apple Silicon](https://github.com/Jolly-J/FilamentVault/releases/latest) | Download the `.dmg`, open it and drag the app to Applications. Check for updates from About. |
| [Windows · x64](https://github.com/Jolly-J/FilamentVault/releases/latest) | Download `-installer.zip`, extract it, read the first-open guide and run `setup.exe` (no admin rights required; existing portable data is preserved). |
| [Docker / NAS](#docker) | Deploy with Docker Compose and connect from a desktop or mobile browser. |

Users in mainland China can also download the latest stable release directly from the [website](https://3d.charfloat.online/). Both desktop packages include first-open guides in English and Chinese. The macOS build is ad-hoc signed and has not been notarized by Apple. The Windows build is unsigned and has not been fully tested on physical Windows hardware.

</details>

<details>
<summary>Start with one spool and one box of screws</summary>

1. **Start with the spool on your printer.** In Filaments, select **Add Filament**, choose the color and record one open spool.
2. **Pick a box of screws you use often.** In Accessories, select **Add screw kit**. Enter sizes, quantities and the bin location.
3. **Search for a size you just entered.** Check the quantity and bin. That’s where to start before your next print.

</details>

## FAQ

<details>
<summary><strong>Do I need to weigh each spool?</strong></summary>

No. Sealed and open spools count toward stock. Empty spools stay in purchase history. FilamentVault does not estimate the grams left after each print.

</details>

<details>
<summary><strong>Can I use my phone when my computer is off?</strong></summary>

The desktop app must be running. Connect both devices to the same network, then scan the QR code under **Settings → LAN Access**. For access while your computer is off, host FilamentVault on an always-on NAS.

</details>

<details>
<summary><strong>Where is my data and how do I back it up?</strong></summary>

The desktop app stores data on your computer. Self-hosted installations store it on your server. Export JSON from **Settings → Data & Backup**. Keep the data directory when upgrading. FilamentVault creates a backup before changing the database schema.

</details>

<details>
<summary><strong>Can I change the language, appearance or currency?</strong></summary>

Settings lets you choose English or Simplified Chinese and light, dark or system appearance. Switching between the five currency symbols does not convert prices.

</details>

## Technical guides

<a name="docker"></a>
<details>
<summary><strong>Docker Compose and NAS</strong></summary>

On a host with Docker Compose installed, run the following commands.

```sh
git clone https://github.com/Jolly-J/FilamentVault.git
cd FilamentVault/deploy
docker compose up -d --build
```

Open `http://<host-lan-ip>:18080`. The default deployment persists data in the `filament-data` volume. The web interface and regular API require no login. Limit access to trusted networks.

[Standard Compose file](deploy/docker-compose.yml) · [ZSpace Z4 template](deploy/docker-compose.zspace.yml) · [ZSpace build script](deploy/build-zspace.sh)

</details>

<details>
<summary><strong>Connect a desktop AI assistant</strong></summary>

1. Open **Settings → AI access** on the computer running FilamentVault. Access starts as read-only. Choose **Add and restock** for purchases or **Manage stock** for usage and stock counts.
2. Copy the connection instructions to an assistant that can run local commands on that computer. Keep FilamentVault open and review the system approval dialog. You don’t need to paste a key.
3. Send order screenshots to an assistant that can read images. Hide personal details first. Switch back to the inventory window for automatic sync, or refresh manually after the assistant saves changes.

The dedicated AI channel runs on the host computer only. LAN users can browse examples. Docker and NAS deployments do not support remote pairing. No AI permission level allows deletion through this channel. Changing permissions, revoking access or turning off the connection invalidates the key.

Programs that can read the key file under the same OS account can reuse the authorization. AI permissions apply only to the dedicated channel. The web interface and regular API still require no login. [CLI examples and the preview workflow (Chinese)](skills/filament-vault/SKILL.md)

</details>

<details>
<summary><strong>Run from source and build desktop packages</strong></summary>

The project builds with Node.js 22, pnpm 10 and Go 1.26. From the repository root, run the following commands.

```sh
pnpm --dir frontend install --frozen-lockfile
pnpm --dir desktop install --frozen-lockfile
npm run dev
```

The development UI runs at `http://localhost:5173`. The API defaults to port `8080`. Run `npm run desktop:build:mac` or `npm run desktop:build:win` on the target platform. Packages appear in `desktop/release/`.

</details>

<details>
<summary><strong>Project layout and data locations</strong></summary>

| Directory | Contents |
| --- | --- |
| [frontend](frontend/) | React 19, TypeScript, Tailwind CSS and shadcn/ui |
| [backend](backend/) | Go, Gin, SQLite and the local `fv` CLI |
| [desktop](desktop/) | Electron shell, build scripts and first-open guides |
| [website](website/) | Standalone Chinese website and user guide (auto-deployed on release) |
| [catalog](catalog/) | Swatch manifest and brand data |
| [deploy](deploy/) | Containers, reverse proxy and portable builds |
| [skills](skills/) | Instructions for AI assistants |

Desktop databases live under `~/Library/Application Support/耗材库/data/` on macOS and `%APPDATA%\耗材库\data\` on Windows. Development uses `backend/data/`.

</details>

[MIT License](LICENSE) · [简体中文](README.md)

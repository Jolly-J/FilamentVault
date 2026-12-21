<div align="center">

<img src="frontend/public/logo.png" width="68" alt="FilamentVault" />

# FilamentVault

**An inventory app for 3D printing filament and parts**

Find spools by color and parts by size. Track what you paid.<br>
Your data stays on your device. No account or printer connection required.

[macOS ↓](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-mac-arm64.dmg) · [Windows ↓](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-win-x64.zip) · [Docker](#docker) · [简体中文](README.md)

</div>

<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/screenshots/wall-en-dark-mobile.webp">
  <source media="(max-width: 640px)" srcset="assets/screenshots/wall-en-light-mobile.webp">
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/wall-en-dark.webp">
  <img src="assets/screenshots/wall-en-light.webp" width="100%" alt="Track filament by color and spool status, and parts by size and location. See low stock and past prices, use your phone, keep data locally and optionally log orders with AI.">
</picture>

## From print prep to restocking

### Filaments · Match the blue you used last time

Printing a replacement lid for a blue enclosure? Filter by brand, material, series or color family. Open the swatch to check the color code, purchase history and whether you already have an open spool.

Track each spool as **sealed, open or empty**. Update it when you open or finish a roll, without weighing it after every print.

![A sample library of 32 spools with recent purchases and low stock](assets/screenshots/en-library.webp)

Browse **2,728 colors** from Bambu Lab, Polymaker, eSUN, SUNLU, R3D and TINMORRY. Add custom swatches, preview silk and translucent finishes, and review catalog updates before applying them. Your edits are preserved.

### Parts · Buy a kit and track each size

The lid needs four M3×30 screws. Search by size to see which bin holds them and how many you have.

![M3 screw sizes, bin locations, restock alerts and recent usage](assets/screenshots/en-parts.webp)

Bin A1 has 12 screws. **Take four and you’ll have eight left.** Log a kit with ten screw lengths in one go. Each size has its own count, and the kit price appears only once in your purchase history.

You can also track nuts, magnets, bearings and hotends. Set a minimum quantity for each part to see what’s running low or out of stock.

### Purchases and analytics · What did you pay last time?

Look up the date, store, quantity and price of each purchase. Compare past prices for the same spool before you reorder. Analytics shows separate totals for filament and parts, a combined total and a count of unpriced purchases.

![Total spending, spool status and inventory by color and material](assets/screenshots/en-stats.webp)

### Mobile · Update stock at the printer

Enable LAN access on your computer and scan the QR code to open the same inventory in your phone’s browser. Mark a spool as open when you take it out, or log the screws you use during assembly.

<p align="center">
  <img src="assets/screenshots/en-phone.webp" width="35%" alt="Mobile filament search and a two-column swatch view" />
  &nbsp;&nbsp;
  <img src="assets/screenshots/en-hardware.webp" width="35%" alt="Mobile parts picker with a preview of the remaining stock" />
</p>

## Optional AI assistant · Log orders in bulk

Connect the desktop app to an external AI assistant that can read images. Then send your order screenshots to the assistant with a short request.

> Sort these orders by item, use the amounts paid, and let me check before you save.

**Two screenshots, 12 entries to review.** In this example the assistant sorts items by type and lists the order dates, sizes, quantities and amounts paid.

- The JD order includes **12 spools** in four varieties for ¥537.
- The Taobao order includes **400 parts** in eight sizes and types for ¥76.

<p align="center">
  <img src="assets/screenshots/en-order.webp" width="380" alt="Sample filament order showing 12 spools for ¥537" />
  <img src="assets/screenshots/en-items.webp" width="380" alt="Sample parts order showing 400 parts for ¥76" />
</p>

Check that the two orders add up to **¥613** and fill in any missing details before you confirm.

Before your next print, send the assistant a parts list and ask, “What am I missing, and how many more do I need?”

## Download and get started

| Platform | Installation |
| --- | --- |
| [macOS · Apple Silicon](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-mac-arm64.dmg) | Open the DMG and drag the app to Applications. |
| [Windows · x64](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-win-x64.zip) | Extract the entire ZIP, then run `耗材库.exe` from the extracted folder. |
| [Docker / NAS](#docker) | Deploy with Docker Compose and connect from a desktop or mobile browser. |

Both desktop packages include first-open guides in English and Chinese. The macOS build is ad-hoc signed and has not been notarized by Apple. The Windows build is unsigned and has not been fully tested on physical Windows hardware.

[Latest release and full changelogs](https://github.com/Jolly-J/FilamentVault/releases) · [Report an issue or request a brand](https://github.com/Jolly-J/FilamentVault/issues)

### Your first inventory

1. **Add a spool.** In Filaments, select **Add Filament**. Pick a catalog color or create your own, then enter the spool count and status. You can also record the price and store.
2. **Organize a parts bin.** In Accessories, choose **Add Accessory** or **Add screw kit**. Enter sizes, quantities and a bin location.
3. **Check and restock.** Search by color or size before printing. Update quantities as you work and add repeat purchases to the existing item.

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
3. Send order screenshots to an assistant that can read images. Hide personal details first. Refresh any open inventory page after the assistant saves changes.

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
| [catalog](catalog/) | Swatch manifest and brand data |
| [deploy](deploy/) | Containers, reverse proxy and portable builds |
| [skills](skills/) | Instructions for AI assistants |

Desktop databases live under `~/Library/Application Support/耗材库/data/` on macOS and `%APPDATA%\耗材库\data\` on Windows. Development uses `backend/data/`.

</details>

[MIT License](LICENSE) · [简体中文](README.md)

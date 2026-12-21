<div align="center">

<img src="frontend/public/logo.png" width="68" alt="FilamentVault" />

# FilamentVault

**Your personal stockroom for 3D printing**

Check which spools are open, find the right screw, and log what you use from your phone.

[macOS DMG](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-mac-arm64.dmg) · [Windows ZIP](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-win-x64.zip) · [Docker](#docker) · [简体中文](README.md)

</div>

<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/screenshots/wall-en-dark-mobile.webp">
  <source media="(max-width: 640px)" srcset="assets/screenshots/wall-en-light-mobile.webp">
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/wall-en-dark.webp">
  <img src="assets/screenshots/wall-en-light.webp" width="100%" alt="FilamentVault features include AI order entry, 2,728 colors across six brands, whole-spool tracking, parts by size, price history, pre-print checks, phone access and local storage.">
</picture>

## Two screenshots, twelve stock entries

> Sort these orders by item, use the amounts paid, and let me check before you save.

Send your order screenshots to a connected AI assistant that can read images. It can identify the products, sizes, quantities, order dates and amounts paid, then separate filament from hardware. Fill in any unclear details and review the entries before saving.

In this example, one order contains **12 spools in four varieties**. The other contains **400 parts in eight sizes and types**. Check each subtotal against the receipt and decide which items to add or restock.

<p align="center">
  <img src="assets/screenshots/en-order.webp" width="43%" alt="Sample filament order showing 12 spools for ¥537" />
  &nbsp;
  <img src="assets/screenshots/en-items.webp" width="43%" alt="Sample hardware order showing 400 parts for ¥76" />
</p>

You can also ask “How many sealed spools of PETG do I have?” or send a parts list to check what’s missing before a print. AI is optional. You can manage your entire inventory by hand.

## Find the right spool at a glance

Printing another enclosure in the same shade of blue? Find the swatch to check the brand, color code and whether a spool is already open. Track whole spools as **sealed, open or empty**. Update the status when you open or finish a roll, without weighing it after each print.

![A sample library of 32 spools with color swatches, recent purchases and low stock](assets/screenshots/en-library.webp)

Browse **2,728 colors** from Bambu Lab, Polymaker, eSUN, SUNLU, R3D and TINMORRY. Add custom swatches, preview silk and translucent finishes, or group by color family, material, series or brand. Preview catalog updates before applying them and keep your customizations.

## Buy a kit. Pick a size.

Got ten lengths of M3 screws in one box? Select sizes or paste a list, review the quantities and add the whole kit. Each size has its own stock count. The kit price appears once in your purchase history.

![Ten sizes of M3 screws with individual quantities, a restock list and recent usage](assets/screenshots/en-parts.webp)

Bin A1 holds **12 M3×30 screws**. Select four and the preview shows eight left before you confirm. Find parts by bin or drawer, set restock alerts, and undo eligible stock changes. Usage totals exclude physical stock counts and reversed entries.

## Did you pay less last time?

Check when and where you bought each spool, how many you ordered and what you paid per spool. Analytics breaks down spending on filament and hardware, then shows the combined total. Unpriced purchases are flagged separately from items you got for free.

![Spending, spool status, colors and material breakdown in Analytics](assets/screenshots/en-stats.webp)

## Update stock right at the printer

Enable **Settings → LAN Access** on your computer and scan the QR code from a phone on the same network. Keep the desktop app running. Your phone opens the same inventory in a browser, with quick search, color cards and a compact parts picker.

<p align="center">
  <img src="assets/screenshots/en-phone.webp" width="35%" alt="Mobile filament search and a two-column swatch view" />
  &nbsp;&nbsp;
  <img src="assets/screenshots/en-hardware.webp" width="35%" alt="Mobile hardware picker with a preview of the remaining stock" />
</p>

## Your inventory stays on your hardware

The desktop app stores your data on your computer. For access while your computer is off, run FilamentVault on an always-on NAS. No account is required. Choose English or Simplified Chinese, and light, dark or system appearance. You can switch between five currency symbols without converting prices.

Export a JSON snapshot from **Settings → Data & Backup**. Keep your data directory when you upgrade. The app creates a backup beside the database before a schema upgrade.

## Download and get started

| Platform | Installation |
| --- | --- |
| [macOS · Apple Silicon](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-mac-arm64.dmg) | Open the DMG and drag the app to Applications. |
| [Windows · x64](https://github.com/Jolly-J/FilamentVault/releases/download/v0.3.0/FilamentVault-0.3.0-win-x64.zip) | Extract the entire ZIP, then run `耗材库.exe` from the extracted folder. |
| [Docker / NAS](#docker) | Deploy with Docker Compose and connect from a desktop or mobile browser. |

Both desktop packages include first-open guides in English and Chinese. The macOS build is ad-hoc signed and has not been notarized by Apple. The Windows build is unsigned and has not been fully tested on physical Windows hardware.

[Latest release and full changelogs](https://github.com/Jolly-J/FilamentVault/releases) · [Report an issue or request a brand](https://github.com/Jolly-J/FilamentVault/issues)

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

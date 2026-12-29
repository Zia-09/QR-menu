# Launch Checklist & Publishing Guide

Use this checklist before printing QR codes and putting the menu on your tables.

---

## Part 1: Things You MUST Change Before Launch

- [ ] **Restaurant name (English & Urdu)** in `src/data/config.json` (`restaurantName`)
- [ ] **Tagline & opening hours** in `src/data/config.json` (`tagline`, `openingHours`)
- [ ] **WhatsApp number** in `src/data/config.json` (`whatsappNumber` — currently `923469794657`; digits only, no `+` or spaces). Confirm this number can safely be **publicly visible**.
- [ ] **Table numbers** in `src/data/config.json` (`tables` — currently `[1, 2, 3, 4, 5, 6, 7, 8]`)
- [ ] **Service charge** in `src/data/config.json` (`serviceChargePercent` — currently `0`)
- [ ] **Theme color** in `src/data/config.json` (`themeColor` — currently `#C2410C`)
- [ ] **Logo** — save your real logo inside `public/images/` and update `logo` in `src/data/config.json`
- [ ] **Sample menu** — replace all sample items, categories, English/Urdu names, descriptions, sizes, add-ons, and **prices** in `src/data/menu.json`
- [ ] **Sold-out example** — remove or replace `mango-lassi` in `src/data/menu.json`
- [ ] **Food photos** — replace the SVG samples with compressed square **WebP** photos (<100 KB each) in `public/images/` and update each item's `image` path
- [ ] **Turn off sample banner** — set `"isSampleMenu": false` in `src/data/config.json`
- [ ] **Live website URL** — after publishing, paste your `https://....pages.dev` URL into `liveUrl` in `src/data/config.json`

---

## Part 2: Free-Tier & Commercial-Use Check

Checked for free hosting with **no credit card required**:

- **GitHub Free:** Commercial use is allowed. Private repositories on a personal Free account allow up to 3 collaborators; public repos allow unlimited. Great for storing your menu code.
- **Cloudflare Pages Free:** **Commercial use is allowed** on the $0 free plan.
  - Unlimited static bandwidth and requests
  - 500 builds per month (1 concurrent build)
  - Up to 20,000 files per project, max 25 MiB per file
  - Free `*.pages.dev` HTTPS subdomain (no credit card needed)
  - Note: No uptime SLA or priority support on the free plan.

---

## Part 3: Click-by-Click Publishing (GitHub + Cloudflare Pages)

### Step A — Create a free GitHub repository
1. Go to [https://github.com](https://github.com) and sign in (or create a free account).
2. Click the **+** icon in the top-right corner → **New repository**.
3. Name it `qr-menu`.
4. Leave it **Private** (or Public — both work with Cloudflare Pages).
5. Do **not** check "Add a README". Click **Create repository**.
6. Copy the repository URL shown (example: `https://github.com/YOUR-NAME/qr-menu.git`).
7. In VS Code terminal inside your `qr-menu` folder, run:
   ```bash
   git init
   git add .
   git commit -m "Initial QR menu"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/qr-menu.git
   git push -u origin main
   ```

### Step B — Deploy free on Cloudflare Pages
1. Go to [https://dash.cloudflare.com](https://dash.cloudflare.com) and sign up for a **free** account (no credit card).
2. In the left sidebar, click **Workers & Pages**.
3. Click **Create** → switch to the **Pages** tab → click **Connect to Git**.
4. Choose **GitHub**, authorize Cloudflare, and select your `qr-menu` repository.
5. Enter these build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
6. Click **Save and Deploy**.
7. Wait ~1–2 minutes. Cloudflare will give you a live HTTPS link like `https://qr-menu-xxx.pages.dev`.

---

## Part 4: Final Testing Before Putting Cards on Tables

- [ ] Run `npm run validate` — shows `config.json and menu.json are valid.`
- [ ] Run `npm test` — all unit tests pass (totals, table check, Urdu encoding, long orders)
- [ ] Run `npm run build` — builds cleanly with zero errors
- [ ] Open the live Cloudflare Pages URL in **Chrome on Android**
- [ ] Open the live Cloudflare Pages URL in **Safari on iPhone**
- [ ] Switch between **English** and **اردو (RTL)** and check layout
- [ ] Scan a printed **Table 1 QR code** — confirm it opens `?t=1` (NOT `localhost`)
- [ ] Send a real test order from an **Android phone** and confirm it arrives properly in WhatsApp `03469794657`
- [ ] Send a real test order from an **iPhone** and confirm it arrives properly in WhatsApp `03469794657`
- [ ] Test **Copy order** button
- [ ] Test **Add to Home Screen** (installable PWA)
- [ ] Turn on Airplane Mode to confirm the **offline warning** banner appears
- [ ] Train staff to always check the **table number** and **total price** in WhatsApp before confirming

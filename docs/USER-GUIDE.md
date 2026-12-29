# Daily User Guide — QR Menu with WhatsApp Ordering

This guide explains how to manage your restaurant menu and handle customer orders **without editing any code**.

---

## 1. How Orders Work (Important for Staff)

1. A customer scans the QR code on their table (for example, Table 3 opens `https://your-site.pages.dev/?t=3`).
2. They pick food items, sizes, add-ons, and optional notes.
3. They tap **Review & Send Order**, then **Open WhatsApp**.
4. **They must press Send inside WhatsApp.** The website does **not** automatically send the order or mark it received.
5. **Staff check:** Because a customer can edit the text in WhatsApp before pressing Send, staff should always check:
   - The **table number**
   - The **items and quantities**
   - The **total price in Rs**
6. Reply on WhatsApp (e.g., *"Order confirmed for Table 3 — ready in 20 mins"*) to confirm the order.

---

## 2. Visual Menu Builder / Admin (`/#admin` — Export JSON)

You can add or edit **Categories** (like Deals & Combos), **Fast Food**, **Tea & Drinks**, **prices**, **sizes**, **add-ons**, **sold-out status**, and **settings** using a visual form instead of editing JSON by hand:

1. Open the menu and click **Manage Menu (Admin)** at the bottom of the page (or open `/#admin`, or click it inside the **QR Cards** page).
2. Use the tabs:
   - **Items & Deals:** Add new items, click **+ Add Deal** for a combo template, toggle **Popular / Spicy / Sold Out**, duplicate, edit, or delete.
   - **Categories:** Quick-add presets (`Deals & Combos`, `Fast Food`, `Tea & Drinks`, `BBQ & Grill`, `Desserts`), reorder, edit, or delete empty categories.
   - **Settings:** Edit restaurant name, WhatsApp number, tables, Open/Closed toggle, hours, service charge, and theme color.
   - **Export / Import:** Download validated `menu.json` and `config.json` (or import an old JSON file).
3. Click **Preview Locally** to test your edits in the same browser.
   > **Important:** Local preview only updates *your* browser. To publish changes to **all customers**, download `menu.json` / `config.json`, replace the files in `src/data/`, run `npm.cmd run validate`, and redeploy.

---

## 3. How to Edit Restaurant Settings Directly (`src/data/config.json`)

Open `src/data/config.json` in VS Code:

- **Restaurant name (English & Urdu):** Change `restaurantName.en` and `restaurantName.ur`.
- **WhatsApp number:** Change `whatsappNumber` using **digits only** with Pakistan country code `92` (example: `03469794657` becomes `"923469794657"`). Do **not** include `+`, spaces, or dashes.
  > **Privacy note:** This WhatsApp number is publicly visible inside the menu link so customers' phones can open WhatsApp.
- **Tables:** Update `"tables": [1, 2, 3, 4, 5, 6, 7, 8]` to add or remove table numbers.
- **Open / Closed switch:** Set `"isOpen": true` when open, or `"isOpen": false` when closed. When closed, customers can still browse the menu but ordering is blocked.
- **Opening hours:** Edit `openingHours.en` and `openingHours.ur`.
- **Service charge:** Set `"serviceChargePercent": 0` for none, or e.g. `5` for 5%.
- **Theme color:** Change `"themeColor"` to any 6-digit hex color (example: `"#15803D"` for green, `"#991B1B"` for maroon, `"#C2410C"` for terracotta).
- **Hide sample menu banner:** Change `"isSampleMenu": false` once you replace the sample items.
- **Live website URL (for QR printing):** Paste your Cloudflare Pages address into `"liveUrl"` (example: `"https://my-restaurant.pages.dev"`).

---

## 3. How to Change Prices, Names, or Sold-Out Status (`src/data/menu.json`)

Open `src/data/menu.json` in VS Code:

- **Change a price:** Update `"price"` (whole number in Rs, no quotes, e.g., `1350`). If an item has `"sizes"`, also update each size's `"price"`.
- **Mark an item Sold Out:** Change `"soldOut": false` to `"soldOut": true`. It will turn grey with a **Sold Out** badge and customers cannot add it to cart.
- **Popular / Spicy badges:** Toggle `"popular": true/false` and `"spicy": true/false`.
- **Add a new item:** Copy an existing item block `{ ... }`, give it a unique `"id"` (lowercase with dashes, e.g., `"chicken-tikka"`), set a matching `"categoryId"`, fill in English and Urdu text, price, and photo path.

---

## 4. How to Replace Photos (`public/images/`)

1. Compress your food photos to **WebP** format (aim for square `600×600` px and under `100 KB` per photo using a free tool like [https://squoosh.app](https://squoosh.app)).
2. Put the `.webp` files in `public/images/` (e.g., `public/images/karahi.webp`).
3. Update `"image"` in `src/data/menu.json` to `"/images/karahi.webp"`.
4. To replace the logo, save it in `public/images/logo.webp` and update `"logo"` in `src/data/config.json`.
5. If a photo file is missing or misspelled, the menu automatically shows a clean placeholder instead of breaking.

---

## 5. Printing Table QR Cards

1. **Deploy your website first** so you have a live `https://...pages.dev` URL.
2. Open the menu and tap the **QR code icon** in the top header (or open `/#qr`).
3. Paste your live `https://...pages.dev` URL into the input box. *(Localhost links are blocked so you never print broken cards.)*
4. Click **Print Cards**.
5. Print, cut, and laminate one card per table. Place Table 1's card only on Table 1, Table 2 on Table 2, etc.

---

## 6. Publishing Your Changes Online

Whenever you edit `config.json`, `menu.json`, or photos:

1. Save the files in VS Code.
2. Run validation to catch any typos:
   ```bash
   npm run validate
   ```
3. Upload/push your changes to GitHub (`git add .`, `git commit -m "Update menu"`, `git push`).
4. Cloudflare Pages automatically rebuilds and updates your live website in about 1 minute — **you do NOT need to reprint QR codes** when you change prices, photos, or sold-out items! (Only reprint if you change the website URL or add new table numbers.)

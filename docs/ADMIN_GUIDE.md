# Goldenshak Farms admin panel

The admin panel lives at **/admin** on the website (for example https://goldenshakfarms.com/admin). Anyone you add
as staff can change the website there without touching code. Changes go live as soon as you press **Save changes**.

## First sign-in

The very first person to open `/admin` creates the **owner** account. After that the setup screen disappears and
everyone signs in with their email and password. Owners add the rest of the team under **Staff**.

- **Owner:** can edit everything and add, remove or reset passwords for staff.
- **Editor:** can edit everything except staff accounts.

Locked out? On the server, run `npm run admin:create -- --email you@example.com` to reset the password
(it prints a temporary one).

## What you can edit

| Menu | What it changes |
| --- | --- |
| Products | Name, web address, category, main photo and extra photos, icon, badge, description, sizes and prices, sale ("was") prices, home-page tags, in stock, shown or hidden, reviews. Prices and the main photo can also be changed straight from the product list. |
| Categories | Name, which main category it sits under, short description, photo (also changeable straight from the list), icon, card colour, order, shown or hidden. There are two levels: main categories (Fresh Farm Produce, Farm Supplies) and subcategories under them (Peppers, Vegetables, Seeds…). Choosing a main category in the shop also shows everything in its subcategories. |
| Coupons | Codes, % or ₦ off, minimum order, start and end dates, usage limits |
| Orders | Every order placed on the site, with status (new, confirmed, out for delivery, delivered, cancelled) |
| Messages | Contact-form messages and newsletter sign-ups (download as a spreadsheet) |
| Home page | Hero slides, the deal-of-the-week card, and every section: add, hide, reorder or duplicate product rows, the farm story, call-out strips, promo banners, “why shop with us”, “how it works”, FAQ preview and newsletter |
| Header & menu | Search box hint and the menu links |
| Footer | Text, link columns, copyright line |
| Pages | About page (text and photo rows), FAQ, policy pages (add new ones), contact page headings |
| Photos | Upload once, use anywhere. Phone photos are resized automatically. |
| Store settings | Announcement bar, phone/WhatsApp/email/address, delivery cities, delivery windows and fees, free-delivery threshold |

Tips:
- Links can be a page on the site (`/shop?category=fruits`, `/about`, `/policies/delivery`) or a full web address.
- To take a product off sale for a while, turn off **Show on the website** instead of deleting it.
- The home page is kept simple on purpose: hero, category cards and a product grid. The older sections (product rows, our farm, how it works, FAQ, newsletter…) are still there but switched off; turn any back on in Content › Home page.
- Product rows on the home page pick products by **tag** (e.g. `fresh`, `bulk`) or by category. Add the tag to a product to put it in that row.
  The home page's **Best Sellers** row shows products tagged `bestseller`, and **Box Deals & Hampers** shows products tagged `hamper`.
  For a box deal, put the price of the items bought separately in **Was price** so the saving shows.

## Putting it online

The site is one Node.js program that serves the shop, the admin panel, the API and uploaded photos. Everything it
stores (the database and photos) is in one folder, `server/data`, so **back that folder up**.

```bash
npm ci
npm run build
COOKIE_SECURE=true npm start      # listens on port 8787 (set PORT to change)
```

Any host that runs Node.js 22.13+ and keeps files on disk works, for example a small VPS (Hetzner, DigitalOcean,
a Nigerian provider) behind Caddy or Nginx for https, or a platform with a persistent volume such as Railway, Render
or Fly.io (point `DATA_DIR` at the volume). Hosts with no persistent disk (Vercel, Netlify, GitHub Pages) can't run
it as is. Set `TRUST_PROXY=true` when running behind a reverse proxy.

Everything used is free and open source: Hono, Node's built-in SQLite, and sharp. Nothing needs a paid account.

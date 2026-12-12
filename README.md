# Goldenshak Farms storefront

React + TypeScript + Vite storefront for Goldenshak Farms: fresh farm produce and farm supplies.

## Run it

Needs Node.js 22.13 or newer.

```bash
npm install
npm run dev        # storefront on http://localhost:5173, admin panel at /admin, API server on :8787
npm run build      # production build in dist/
npm start          # serves the built site, the API and uploaded photos together on :8787
npm run dev:mock   # storefront only, on built-in sample data with no server (the admin panel is off)
```

The first time you open http://localhost:5173/admin you create the owner account. See
[docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) for what staff can edit and how to put the site online.

## Project layout

```
server/                Node server: Hono + SQLite (built into Node) + sharp for photo resizing
  index.ts             Starts the API, serves /api/media photos, and serves dist/ in production
  db.ts                Database tables, first-run seeding from src/data and src/content/defaults.ts
  auth.ts              Password hashing (scrypt), staff sessions (httpOnly cookie), customer tokens
  routes/public.ts     Storefront API: content, catalogue, coupons, orders, accounts, forms
  routes/admin.ts      Admin API: products, categories, coupons, site content, photos, orders, staff
  create-admin.ts      npm run admin:create -- --email … : create an account or reset a password
  data/                Database and uploaded photos (not in git: back this folder up)
src/
  content/             Editable site content shared by the storefront, admin panel and server
    types.ts           Shapes: settings, header, footer, home sections, FAQ, about, contact, policies
    defaults.ts        Starting content (copied into the database on first run)
    editors.ts         Field-by-field description of every editable thing (drives admin forms AND server validation)
    schema.ts          The small schema language used by editors.ts, plus validate()
    pricing.ts         Delivery fees and coupon rules, shared by checkout and the server
  admin/               Admin panel (lazy-loaded at /admin)
  theme/tokens.css     Colour, type, radius and spacing tokens. Rebrand by editing this file only.
  types.ts             Domain types: Product, Variant, Category, CartLine, CheckoutPayload, Order.
  data/catalog.ts      Starting categories and products (seed data)
  api/                 Data-access layer. The UI only talks to these functions.
  context/             CartContext (localStorage) and AuthContext (token in localStorage).
  components/, pages/  Storefront UI
```

## How editing works

Everything shoppers see that isn't code is stored in the server's database and edited in the admin panel:
products and prices, photos, categories, coupons, the hero slides, every home-page section (add, hide, reorder),
the announcement bar, header menu, footer, About, FAQ, Contact and policy pages, contact details, delivery cities
and delivery fees. To make a new thing editable, add a field to `src/content/types.ts`, its default to
`defaults.ts`, and its description to `editors.ts`: the admin form and server validation follow automatically.

The server recomputes every price, delivery fee and coupon discount when an order is placed. Client totals are display-only.

## UI stack

| Concern | Library | Why |
|---|---|---|
| Data fetching & caching | TanStack Query | Cached, deduplicated requests; loading states; ready for the real API |
| Accessible overlays | Radix UI (Dialog, Popover) | Focus trapping, Esc to close, screen-reader labels for the cart drawer, filter sheet and size menus |
| Animation | Motion (lazy-loaded) | Drawer, quantity badges, page and scroll-reveal transitions; honours "reduce motion" |
| Carousel | Embla | Touch/swipe hero slider with keyboard arrows |
| Toasts | Sonner | Add-to-cart confirmations with a "View cart" action |
| Icons | Lucide | Consistent stroke icons |

Practices applied: route-level code splitting, skeleton loaders, URL-driven shop filters (shareable),
visible focus rings and a skip link, fluid type with `clamp()`, 44px tap targets, mobile bottom tab bar,
sticky mobile add-to-cart, free-delivery progress meter, breadcrumbs, autocomplete on checkout fields.

## Design system

Tokens live in `src/theme/tokens.css`, styles are split into `src/styles/` (base, components, layout, pages), and shared React primitives are in `src/ui/`. Read [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), or open `/design-system` in the running app for a live reference.

## Branding

The palette in `src/theme/tokens.css` is derived from the Goldenshak logo (red #9B1C1F, harvest gold #D9A21B). Logo files live in `public/brand/`. Product photos are chosen in the admin panel; built-in photos live in `public/images` (run `npm run images:manifest` after adding any).
The site logo is the vector mark in `components/Logo.tsx`.

## Hosting

The storefront builds to a static site, so it can be hosted for free on Netlify (recommended; its free plan allows commercial sites).

1. Sign in at https://app.netlify.com with GitHub and choose **Add new project → Import an existing project → GitHub**.
2. Pick this repository. Netlify reads `netlify.toml`, so the build command (`npm run build`) and folder (`dist`) are filled in already.
3. Click **Deploy**. Every push to `main` redeploys the site.

`public/_redirects` makes the same setup work on Cloudflare Pages. Both files send every URL to the React app so deep links such as `/shop` work on refresh.

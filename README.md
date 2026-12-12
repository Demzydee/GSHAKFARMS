# Goldenshak Farms storefront

React + TypeScript + Vite storefront for Goldenshak Farms: fresh farm produce and farm supplies.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

## Project layout

```
src/
  theme/tokens.css     Colour, type, radius and spacing tokens. Rebrand by editing this file only.
  styles.css           Global component styles (read tokens via CSS variables).
  types.ts             Domain types: Product, Variant, Category, CartLine, CheckoutPayload, Order.
  data/catalog.ts      Mock categories, products and home-page collections (placeholder copy).
  api/                 Data-access layer. The UI only talks to these functions.
    client.ts          fetch wrapper; uses VITE_API_URL when set, otherwise the mock data.
    catalog.ts         getCategories, getProducts, getProduct
    orders.ts          placeOrder, getOrder
    auth.ts            login, register
  context/             CartContext (localStorage) and AuthContext (token in localStorage).
  components/          Header, Footer, ProductCard, ProductRow, CartDrawer, etc.
  pages/               Home, Shop, ProductDetail, Cart, Checkout, OrderSuccess, Auth, static pages.
```

## Connecting the backend

1. Copy `.env.example` to `.env` and set `VITE_API_URL`.
2. Implement the endpoints listed at the top of each file in `src/api/`:
   - `GET /categories`, `GET /products?category=&q=&tag=`, `GET /products/:slug`
   - `POST /orders`, `GET /orders/:id`
   - `POST /auth/login`, `POST /auth/register` → `{ token, user }`
3. The backend must recompute prices, delivery fees and coupon discounts. Client totals are display-only.
4. `CartContext` currently resolves products from the mock catalogue; switch it to API data (or a server cart) once products come from the backend.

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

The palette in `src/theme/tokens.css` is derived from the Goldenshak logo (red #9B1C1F, harvest gold #D9A21B). Logo files live in `public/brand/`. Product images are emoji placeholders
(`components/Placeholder.tsx`); swap them for real photos by adding an `imageUrl` to `Product`.
The site logo is the vector mark in `components/Logo.tsx`.

## Hosting

The storefront builds to a static site, so it can be hosted for free on Netlify (recommended; its free plan allows commercial sites).

1. Sign in at https://app.netlify.com with GitHub and choose **Add new project → Import an existing project → GitHub**.
2. Pick this repository. Netlify reads `netlify.toml`, so the build command (`npm run build`) and folder (`dist`) are filled in already.
3. Click **Deploy**. Every push to `main` redeploys the site.

`public/_redirects` makes the same setup work on Cloudflare Pages. Both files send every URL to the React app so deep links such as `/shop` work on refresh.

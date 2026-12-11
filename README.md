# GSHAK Farms storefront

React + TypeScript + Vite storefront for GSHAK Farms: fresh farm produce and farm supplies.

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

## Branding

The palette in `src/theme/tokens.css` is a neutral placeholder. Product images are emoji placeholders
(`components/Placeholder.tsx`); swap them for real photos by adding an `imageUrl` to `Product`.
The logo is a placeholder in `components/Logo.tsx`.

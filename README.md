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
npm run paystack:mock  # fake Paystack for trying card payments locally (see Payments below)
```

The first time you open http://localhost:5173/admin you create the owner account. See
[docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) for what staff can edit and how to put the site online.

## Working from Windows and Mac

The same steps work on both. The repo keeps line endings as LF on every computer (`.gitattributes`), and the npm
scripts use `cross-env`, so nothing in them is Mac-only.

**First time on a computer**

1. Install [Node.js 22 LTS](https://nodejs.org) and [Git](https://git-scm.com/downloads) (on Windows, Git for Windows;
   keep its default options). On Windows, run the commands below in PowerShell or Git Bash.
2. Get the code and install it:
   ```bash
   git clone https://github.com/Demzydee/GSHAKFARMS.git
   cd GSHAKFARMS
   npm install
   ```
   While the repo is private, Git opens a GitHub sign-in window the first time; sign in once and it remembers you.
3. Copy the settings file: `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`). `.env` is never
   committed, so copy your real keys onto each computer yourself.
4. `npm run dev`, then open http://localhost:5173.

**Every time you switch computers**

```bash
git pull            # before you start: bring in what you did on the other computer
npm install         # only if package.json changed
# ...work...
git add -A
git commit -m "What you changed"
git push            # before you stop: so the other computer can pull it
```

Pushing to `main` redeploys the live site on Netlify and Vercel. The local database and uploaded photos
(`server/data`) stay on the computer that made them; they are not in git.

## Settings and keys (.env)

All secrets and server settings live in a `.env` file in the project folder, which git never commits.

```bash
cp .env.example .env   # then open .env and replace every placeholder
```

A fresh copy works on a laptop as it is: anything still set to a placeholder (`replace_me`, `your-domain`…) counts as
"not set", so card payments are hidden, and emails are printed in the server log instead of being sent.
On a hosting service, type the same names and values into its environment-variables page instead.

| Setting | What it is | Where to get it |
|---|---|---|
| `PUBLIC_SITE_URL` | The shop's public address, e.g. `https://www.goldenshakfarms.com` (no slash at the end). Used in password-reset emails and as the page Paystack returns shoppers to. | Your domain |
| `PAYSTACK_SECRET_KEY` | Paystack secret key: `sk_test_…` while testing, `sk_live_…` when you go live. Card payments switch on as soon as this is set. **Never share it or put it in front-end code.** | [Paystack dashboard](https://dashboard.paystack.com/#/settings/developers) → Settings → API Keys & Webhooks |
| `PAYSTACK_PUBLIC_KEY` | Paystack public key (`pk_test_…` / `pk_live_…`). Not needed by the current checkout, kept with the secret key. | Same page |
| `PAYSTACK_BASE_URL` | Local testing only: `http://localhost:8790` points the server at the fake Paystack (see below). Leave unset in production. | — |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Your email provider's SMTP details, for password-reset emails and order receipts. `SMTP_SECURE=true` for port 465, `false` for 587. | Your email provider (Zoho, Google Workspace, Brevo, Mailgun, SES…) |
| `MAIL_FROM` | Sender shown on emails, e.g. `Goldenshak Farms <orders@goldenshakfarms.com>` | An address your provider lets you send from |
| `PORT` | Port the server listens on (default 8787). Most hosts set it for you. | — |
| `DATA_DIR` | Folder for the database and uploaded photos (default `server/data`). On a host, use a persistent disk and back it up. | — |
| `COOKIE_SECURE` | `true` forces https-only sign-in cookies. They already are whenever the site is reached over https. | — |
| `TRUST_PROXY` | `true` when running behind a proxy or load balancer (most hosts), so sign-in rate limits see real visitor addresses. | — |
| `VITE_API_URL` | Leave empty. Only set if the API is on a different address from the shop. Read at build time. | — |
| `VITE_MOCK` | `true` builds a static preview on sample data with no server (no admin, no payments). | — |
| `ADMIN_PASSWORD` | Optional, for `npm run admin:create` only. | — |

When the server starts it prints whether card payments and email are on, so you can check your settings took effect.

## Payments (Paystack)

Checkout offers up to three ways to pay; choose which in **Admin → Store settings → Payment methods**, where you also
enter the bank account shown to shoppers who pick bank transfer.

- **Pay online (Paystack)**: card, bank account, transfer or USSD. The shopper places the order, goes to Paystack's
  secure page, and comes back to `/order/<id>`. The server then asks Paystack for the result and marks the order
  **Paid** (and Confirmed) only if Paystack reports success for exactly the order's amount in naira. If the shopper
  closes the tab before coming back, the webhook does the same thing. A declined or cancelled payment leaves the order
  saved with a **Pay now** button, on the order page and in the shopper's account.
- **Bank transfer** and **Pay on delivery**: the order is placed unpaid; staff mark it Paid in Admin → Orders.

Prices, delivery fees and discounts are always recomputed on the server; the amount sent to Paystack comes from the
server, never the browser.

**Going live with Paystack**

1. Put your test keys in `.env` (`PAYSTACK_SECRET_KEY=sk_test_…`), restart, and place a test order with Paystack's
   [test cards](https://paystack.com/docs/payments/test-payments/) (e.g. 4084 0840 8408 4081, any future date, CVV 408, PIN 0000, OTP 123456).
2. In the Paystack dashboard, Settings → API Keys & Webhooks, set **Webhook URL** to
   `https://<your-domain>/api/payments/paystack/webhook`. (Paystack can't reach `localhost`; the return page covers local testing.)
3. When your Paystack business is activated, swap in the live keys (`sk_live_…`, `pk_live_…`), set the Live Webhook URL, and restart.

**Trying payments with no keys and no internet**: `scripts/paystack-mock.mjs` is a small fake Paystack for local testing.

```bash
# in .env:  PAYSTACK_SECRET_KEY=sk_test_local_mock   PAYSTACK_BASE_URL=http://localhost:8790
npm run paystack:mock   # terminal 1: fake Paystack with Pay / Decline / Cancel buttons, sends signed webhooks
npm run dev             # terminal 2
```

## Accounts and sign-in

- **Staff (admin panel, /admin)**: the first visit creates the owner. Sessions are httpOnly cookies that last 12 hours.
  Owners add staff under Staff. A forgotten password can be reset by email from the sign-in page (link valid one hour),
  by an owner under Staff, or from the command line with `npm run admin:create -- --email you@example.com`.
  Sign-in is limited to 8 failed attempts per 15 minutes.
- **Shoppers**: register, log in and log out from the header. `/account` shows their orders (with Pay now for unpaid
  card orders), lets them change their name and password, and needs them to be logged in. "Forgot your password?"
  emails a one-hour reset link. Changing or resetting a password signs out every other device.
  Guests can still check out without an account.

## Project layout

```
server/                Node server: Hono + SQLite (built into Node) + sharp for photo resizing
  index.ts             Starts the API, serves /api/media photos, and serves dist/ in production
  db.ts                Database tables, first-run seeding from src/data and src/content/defaults.ts
  env.ts               Reads .env and every server setting (see "Settings and keys" above)
  auth.ts              Password hashing (scrypt), staff sessions (httpOnly cookie), customer tokens, reset links
  paystack.ts          Paystack: start a payment, verify it, apply it to the order, check webhook signatures
  mail.ts              Sends email over SMTP, or prints it in the log when SMTP isn't set up
  routes/public.ts     Storefront API: content, catalogue, coupons, orders, payments, webhook, accounts, forms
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

**Note:** accounts, orders, payments and the admin panel need the Node server (`npm start`) running on a host with a
persistent disk. A static host such as Netlify can only serve the `VITE_MOCK=true` preview: no logins, no saved orders,
no payments. The steps below are for that preview.

The storefront builds to a static site, so it can be hosted for free on Netlify (recommended; its free plan allows commercial sites).

1. Sign in at https://app.netlify.com with GitHub and choose **Add new project → Import an existing project → GitHub**.
2. Pick this repository. Netlify reads `netlify.toml`, so the build command (`npm run build`) and folder (`dist`) are filled in already.
3. Click **Deploy**. Every push to `main` redeploys the site.

**Sign-ups for updates on Netlify.** The preview has no server, so the "Get slaughtering-day updates" forms post to a
small Netlify function (`netlify/functions/subscribe.mts`) that keeps them in Netlify Blobs. Nothing needs switching on.
To see them: Netlify › the project › **Data & Storage › Blobs** › store **subscribers** › download **subscribers.csv**
(opens in Excel or Google Sheets), or open the `email/` and `phone/` folders. Deploy previews write to
**subscribers-preview** instead. Check it locally with `npm run build:netlify && npx tsx e2e/netlify-signups.mts`.

### Vercel

The same preview also runs on Vercel. `vercel.json` sets the build (`npm run build:vercel`, folder `dist`) and sends
every page URL to the React app; `api/subscribe.ts` is the Vercel twin of the Netlify sign-up function.

1. Sign in at https://vercel.com with GitHub and choose **Add New… → Project**, then **Import** this repository.
   Leave every setting as it is (they come from `vercel.json`) and click **Deploy**. No environment variables are needed.
2. Keep sign-ups: in the project open **Storage → Create → Blob**, choose **Private**, create it and **Connect** it to
   the project (all environments). Then **Deployments → ⋯ → Redeploy** once so the function picks up the store.
3. Check: open `https://<your-project>.vercel.app/api/subscribe`; it should say `{"ok":true}`.

Sign-ups are in **Storage → the Blob store → Browser → subscribers → subscribers.csv**; preview deployments use
**subscribers-preview**. Check it locally with `npm run build:vercel && npx tsx e2e/vercel-signups.mts`.
Every push to `main` redeploys the site.

`public/_redirects` makes the same setup work on Cloudflare Pages. Both files send every URL to the React app so deep links such as `/shop` work on refresh.

# End-to-end browser checks

Two scripts click through the whole site in a real (headless) Chromium browser:

- `storefront.mjs` (42 checks): home page, hero, search, menus, every internal link, shop filters, product page, cart,
  register / log in / log out / account / change and reset password, checkout with coupons and every payment method
  (Paystack pay, decline + retry, cancel; bank transfer; pay on delivery; guest checkout), newsletter, contact form,
  static pages and the mobile tab bar.
- `admin.mjs` (50 checks): owner setup, sign in/out, forgotten password by email, every page in the sidebar, products
  (inline prices, switches, photos, add/edit/discard/delete), categories, coupons, orders and payments, messages,
  every content editor, photo uploads, staff roles and permissions, your account, webhook signature and CSRF checks.

They need a **fresh database** (the admin script creates the owner account), the fake Paystack, and the server's log
(where reset links are printed while SMTP is off).

```bash
npm i --no-save playwright && npx playwright install chromium   # once
# .env: PAYSTACK_SECRET_KEY=sk_test_local_mock  PAYSTACK_BASE_URL=http://localhost:8790  DATA_DIR=/tmp/goldenshak-e2e-data
rm -rf /tmp/goldenshak-e2e-data
npm run paystack:mock &
npm run build && npm start > /tmp/goldenshak-server.log 2>&1 &
BASE=http://localhost:8787 node e2e/storefront.mjs
BASE=http://localhost:8787 node e2e/admin.mjs
```

On Windows, use Git Bash for the commands above, or in PowerShell start each server in its own window and set
`$env:BASE='http://localhost:8787'` before `node e2e/storefront.mjs`. The log, screenshots and test photo go in the
system temp folder (`/tmp` on Mac and Linux, `%TEMP%` on Windows); point `SERVER_LOG` at the server's log if you saved
it elsewhere.

Against `npm run dev` use `BASE=http://localhost:5173` (the default) and send the dev output to the log file instead.
Each step prints PASS, WARN (it worked but the browser logged an error) or FAIL with a screenshot path.

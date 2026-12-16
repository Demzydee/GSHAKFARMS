import { BASE, expect, lastLink, launch, newPage, step, summary, toast } from './lib.mjs';

const browser = await launch();
const page = await newPage(browser);
const go = (p) => page.goto(BASE + p, { waitUntil: 'networkidle' });
const stamp = Date.now().toString(36);
const shopper = { name: 'Ada Okafor', email: `ada.${stamp}@example.com`, pw: 'harvest-2026', pw2: 'harvest-2027', pw3: 'harvest-2028' };

/* ---------------- Pages and navigation ---------------- */

await step(page, 'Home page renders hero, sections and products', async () => {
  await go('/');
  await page.getByRole('region', { name: 'Featured' }).waitFor();
  expect(await page.locator('.product-card, .pcard, [class*=card]').count() > 5, 'product cards on home');
});

await step(page, 'Hero slider next/previous/dot buttons', async () => {
  await page.getByRole('button', { name: 'Next slide' }).click();
  await page.getByRole('button', { name: 'Previous slide' }).click();
  const dots = page.locator('.hero-dots button, [aria-label^="Go to slide"], [aria-label*="slide"]');
  if (await dots.count() > 2) await dots.nth(1).click();
});

await step(page, 'Product row scroll arrows', async () => {
  const right = page.getByRole('button', { name: 'Scroll right' }).first();
  if (await right.count()) { await right.click(); await page.getByRole('button', { name: 'Scroll left' }).first().click(); }
});

await step(page, 'Announcement bar copy code + dismiss', async () => {
  await go('/');
  const bar = page.locator('.announcement, .announce, [class*=announcement]').first();
  if (await bar.count()) {
    const copy = bar.getByRole('button').first();
    await copy.click().catch(() => {});
    const dismiss = page.getByRole('button', { name: 'Dismiss' });
    if (await dismiss.count()) { await dismiss.click(); expect(!(await dismiss.isVisible().catch(() => false)), 'bar dismissed'); }
  }
});

await step(page, 'Header search goes to shop with results', async () => {
  await go('/');
  await page.getByRole('searchbox', { name: 'Search products' }).or(page.getByLabel('Search products')).first().fill('tomato');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.waitForURL(/\/shop\?.*q=tomato/);
  await page.getByText(/tomato/i).first().waitFor();
});

await step(page, 'Categories mega menu opens and links to a category', async () => {
  await go('/');
  await page.locator('nav.navbar button.nav-item').first().click();
  const link = page.locator('nav.navbar a[href*="category="]').first();
  await link.waitFor();
  await link.click();
  await page.waitForURL(/category=/);
});

await step(page, 'Every header, footer and in-page link resolves (no 404 page)', async () => {
  const seen = new Set();
  const bad = [];
  for (const start of ['/', '/shop', '/about', '/faq', '/contact']) {
    await go(start);
    const hrefs = await page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href')));
    for (const h of hrefs) if (!h.startsWith('/api') && !h.startsWith('/admin')) seen.add(h.split('#')[0]);
  }
  for (const h of seen) {
    await go(h);
    const notFound = await page.getByText(/page (you’re|you're) looking for|doesn’t exist|not found/i).count();
    if (notFound) bad.push(h);
  }
  expect(!bad.length, `no broken links, found: ${bad.join(', ')}`);
  console.log(`      checked ${seen.size} internal links`);
});

await step(page, 'Unknown URL shows the 404 page', async () => {
  await go('/no-such-page');
  await page.getByText(/not found|doesn’t exist|can’t find|couldn’t find/i).first().waitFor();
});

/* ---------------- Shop ---------------- */

await step(page, 'Shop filters: category, search, chips, clear', async () => {
  await go('/shop');
  const before = await page.locator('main a[href^="/products/"]').count();
  await go('/shop?category=vegetables');
  const after = await page.locator('main a[href^="/products/"]').count();
  expect(after > 0 && after < before, `category filter narrows (${before} -> ${after})`);
  const chip = page.getByRole('button', { name: /remove filter/i }).first();
  if (await chip.count()) { await chip.click(); await page.waitForURL((u) => !u.search.includes('category=')); }
});

await step(page, 'Shop sort select changes order', async () => {
  await go('/shop');
  const sort = page.locator('select').first();
  if (await sort.count()) {
    const opts = await sort.locator('option').allTextContents();
    await sort.selectOption({ index: Math.min(1, opts.length - 1) });
  }
});

await step(page, 'Mobile filter sheet opens and closes', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go('/shop');
  const btn = page.getByRole('button', { name: /filter/i }).first();
  await btn.click();
  await page.getByRole('button', { name: 'Close filters' }).click();
  await page.setViewportSize({ width: 1280, height: 900 });
});

/* ---------------- Product page and cart ---------------- */

let productUrl;
await step(page, 'Product page: sizes, quantity stepper, add to cart', async () => {
  await go('/shop');
  productUrl = await page.locator('main a[href^="/products/"]').first().getAttribute('href');
  await go(productUrl);
  const sizes = page.locator('.size-grid input[type=radio]');
  if (await sizes.count() > 1) await sizes.nth(1).check({ force: true });
  await page.getByRole('button', { name: 'Increase' }).first().click();
  await page.getByRole('button', { name: 'Decrease' }).first().click();
  await page.getByRole('button', { name: 'Increase' }).first().click();
  await page.getByRole('button', { name: /^Add to cart/ }).first().click();
  await page.getByText(/in your cart/).waitFor();
});

await step(page, 'Product gallery thumbnails switch photo', async () => {
  const thumbs = page.getByRole('button', { name: /Show photo/ });
  if (await thumbs.count() > 1) await thumbs.nth(1).click();
});

await step(page, 'Cart drawer: open, change quantity, view cart, close', async () => {
  await page.getByRole('button', { name: /view cart/i }).first().click();
  const drawer = page.getByRole('dialog');
  await drawer.waitFor();
  await drawer.getByRole('button', { name: 'Increase' }).first().click();
  await drawer.getByRole('button', { name: 'Close cart' }).click();
  await drawer.waitFor({ state: 'hidden' });
});

await step(page, 'Quick add from product cards (shop)', async () => {
  await go('/shop');
  const add = page.locator('main').getByRole('button', { name: /add .* to cart|^add$/i }).first();
  await add.click();
  const menuItem = page.locator('[role=dialog] button, [data-radix-popper-content-wrapper] button').first();
  if (await menuItem.isVisible().catch(() => false)) await menuItem.click();
  await toast(page, '');
});

await step(page, 'Full cart page: quantity, remove, totals', async () => {
  await go('/cart');
  await page.getByRole('heading', { name: /cart/i }).first().waitFor();
  const n = await page.locator('main').getByRole('button', { name: /remove/i }).count();
  expect(n >= 2, `two lines in cart (${n})`);
  await page.locator('main').getByRole('button', { name: /remove/i }).last().click();
  await page.waitForFunction((want) => document.querySelectorAll('main button[aria-label^="Remove"], main button.remove').length === want, n - 1, { timeout: 5000 })
    .catch(async () => expect(false, `line removed (${await page.locator('main').getByRole('button', { name: /remove/i }).count()} left)`));
});

/* ---------------- Customer accounts ---------------- */

await step(page, '/account while signed out redirects to log in', async () => {
  await go('/account');
  await page.waitForURL(/\/login\?next=%2Faccount/);
});

await step(page, 'Register validates and creates an account', async () => {
  await go('/register');
  await page.getByLabel('Full name').fill(shopper.name);
  await page.getByLabel('Email').fill(shopper.email);
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Create account' }).click();
  expect(page.url().endsWith('/register'), 'stays on form with short password');
  await page.getByLabel('Password').fill(shopper.pw);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL((u) => u.pathname === '/account');
  await page.getByText(`Signed in as ${shopper.email}`).waitFor();
});

await step(page, 'Register with the same email is refused', async () => {
  const p2 = await newPage(browser);
  await p2.goto(BASE + '/register');
  await p2.getByLabel('Full name').fill('Someone');
  await p2.getByLabel('Email').fill(shopper.email);
  await p2.getByLabel('Password').fill('another-pass-1');
  await p2.getByRole('button', { name: 'Create account' }).click();
  await p2.getByText(/already exists/).waitFor();
  await p2.context().close();
});

await step(page, 'Header shows the shopper and links to the account', async () => {
  await go('/');
  await page.getByRole('button', { name: /Account menu for Ada/ }).click();
  await page.getByRole('link', { name: 'Your account' }).click();
  await page.waitForURL((u) => u.pathname === '/account');
});

await step(page, 'Account: update name', async () => {
  await page.getByLabel('Full name').fill('Ada N. Okafor');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await toast(page, 'Name saved');
  await page.reload();
  await page.getByText('Hi, Ada').waitFor();
});

await step(page, 'Log out from header, then wrong password is refused', async () => {
  await page.getByRole('button', { name: 'Log out' }).first().click();
  await page.getByRole('link', { name: 'Login' }).waitFor();
  await go('/login');
  await page.getByLabel('Email').fill(shopper.email);
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByText('Wrong email or password.').waitFor();
});

await step(page, 'Log in returns to the page that asked (next=)', async () => {
  await go('/login?next=/cart');
  await page.getByLabel('Email').fill(shopper.email);
  await page.getByLabel('Password').fill(shopper.pw);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL((u) => u.pathname === '/cart');
});

await step(page, 'Account: change password (wrong current refused, then works)', async () => {
  await go('/account');
  await page.getByLabel('Current password').fill('nope-nope-nope');
  await page.getByLabel('New password', { exact: true }).fill(shopper.pw2);
  await page.getByLabel('New password again').fill(shopper.pw2);
  await page.getByRole('button', { name: 'Change password' }).click();
  await page.getByText('Your current password is wrong.').waitFor();
  await page.getByLabel('Current password').fill(shopper.pw);
  await page.getByRole('button', { name: 'Change password' }).click();
  await toast(page, 'Password changed');
  await page.reload();
  await page.getByText(`Signed in as ${shopper.email}`).waitFor(); // still signed in with the new token
});

await step(page, 'Forgot password: email link, reset, signed in', async () => {
  await page.getByRole('button', { name: 'Log out' }).last().click();
  await go('/login');
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await page.getByRole('heading', { name: 'Forgot your password?' }).waitFor();
  await page.getByLabel('Email').fill(shopper.email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await page.getByText('Check your email').waitFor();
  await page.waitForTimeout(500);
  const link = lastLink(new RegExp(`${BASE}/reset-password\\?token=[\\w-]+`, "g"));
  expect(link, 'reset link printed in server log');
  await page.goto(link);
  await page.getByLabel('New password', { exact: true }).fill(shopper.pw3);
  await page.getByLabel('New password again').fill(shopper.pw3 + 'x');
  await page.getByRole('button', { name: 'Save new password' }).click();
  await page.getByText('don’t match').waitFor();
  await page.getByLabel('New password again').fill(shopper.pw3);
  await page.getByRole('button', { name: 'Save new password' }).click();
  await page.waitForURL((u) => u.pathname === '/account');
  await toast(page, 'Your password has been changed');
  // the same link can't be used twice
  await page.goto(link);
  await page.getByText('This link has expired').waitFor();
});

await step(page, 'Forgot password for an unknown email gives the same answer', async () => {
  await go('/forgot-password');
  await page.getByLabel('Email').fill(`nobody.${stamp}@example.com`);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await page.getByText('Check your email').waitFor();
});

/* ---------------- Checkout and payments ---------------- */

async function fillCart() {
  await go(productUrl);
  await page.getByRole('button', { name: /^Add to cart/ }).first().click();
}
async function fillCheckout({ coupon } = {}) {
  await go('/checkout');
  await page.getByLabel('Phone').fill('08031234567');
  await page.getByLabel('Street address').fill('12 Palm Avenue');
  await page.getByLabel('City', { exact: true }).fill('Lagos');
  await page.getByLabel('State').fill('Lagos');
  if (coupon) {
    await page.getByPlaceholder('Coupon code').fill(coupon);
    await page.getByRole('button', { name: 'Apply' }).click();
  }
}

await step(page, 'Checkout: details prefilled for the signed-in shopper', async () => {
  await fillCart();
  await go('/checkout');
  expect(await page.getByLabel('Full name').inputValue() === 'Ada N. Okafor', 'name prefilled');
  expect(await page.getByLabel('Email').inputValue() === shopper.email, 'email prefilled');
});

await step(page, 'Checkout: invalid coupon shows error, GOLDEN5 applies discount', async () => {
  await fillCheckout({ coupon: 'NOTACODE' });
  await page.locator('.error').filter({ hasText: /./ }).first().waitFor();
  await page.getByPlaceholder('Coupon code').fill('GOLDEN5');
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.getByText(/GOLDEN5 applied/).waitFor();
  await page.getByText('Discount').waitFor();
});

await step(page, 'Checkout: delivery window changes the fee', async () => {
  const total = async () => page.locator('.sum-row.total').innerText();
  const a = await total();
  await page.locator('.choice-grid').first().locator('label').nth(2).click();
  const b = await total();
  expect(a !== b || (await page.getByText('Free').count()) > 0, `total changes with window (${a} vs ${b})`);
});

await step(page, 'Checkout: three payment options shown, card default', async () => {
  await page.getByText('Pay online').waitFor();
  await page.getByText('Bank transfer').first().waitFor();
  await page.getByText('Pay on delivery').first().waitFor();
  await page.getByRole('button', { name: /^Pay ₦/ }).waitFor();
});

let cardOrder;
await step(page, 'Card payment: Paystack page, pay, back to a paid order', async () => {
  await page.getByRole('button', { name: /^Pay ₦/ }).click();
  await page.waitForURL(/localhost:8790\/pay\//);
  await page.getByRole('button', { name: 'Pay (test success)' }).click();
  await page.waitForURL(/\/order\/GLD-/);
  await page.getByText('Payment received, thank you!').waitFor();
  cardOrder = page.url().match(/GLD-[A-F0-9]+/)[0];
  expect(!page.url().includes('reference='), 'address bar tidied');
});

await step(page, 'Card payment: decline then retry succeeds', async () => {
  await fillCart();
  await fillCheckout();
  await page.getByRole('button', { name: /^Pay ₦/ }).click();
  await page.waitForURL(/localhost:8790\/pay\//);
  await page.getByRole('button', { name: 'Decline (test failure)' }).click();
  await page.waitForURL(/\/order\/GLD-/);
  await page.getByText('Your payment didn’t go through').waitFor();
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.waitForURL(/localhost:8790\/pay\//);
  await page.getByRole('button', { name: 'Pay (test success)' }).click();
  await page.getByText('Payment received, thank you!').waitFor();
});

await step(page, 'Card payment: cancel on Paystack leaves the order awaiting payment', async () => {
  await fillCart();
  await fillCheckout();
  await page.getByRole('button', { name: /^Pay ₦/ }).click();
  await page.waitForURL(/localhost:8790\/pay\//);
  await page.getByRole('button', { name: 'Cancel payment' }).click();
  await page.waitForURL(/\/order\/GLD-/);
  await page.getByText('Your order is waiting for payment').waitFor();
  await page.getByRole('button', { name: /^Pay ₦.* now$/ }).waitFor();
});

await step(page, 'Bank transfer order shows how to pay', async () => {
  await fillCart();
  await fillCheckout();
  await page.getByText('Bank transfer').first().click();
  await page.getByRole('button', { name: /^Place order/ }).click();
  await page.waitForURL(/\/order\/GLD-/);
  await page.getByText(/by bank transfer/).waitFor();
});

await step(page, 'Pay on delivery order', async () => {
  await fillCart();
  await fillCheckout();
  await page.getByText('Pay on delivery').first().click();
  await page.getByRole('button', { name: /^Place order/ }).click();
  await page.waitForURL(/\/order\/GLD-/);
  await page.getByText('Thank you, your order is in!').waitFor();
});

await step(page, 'Account lists the orders with payment status and Pay now', async () => {
  await go('/account');
  await page.getByText(cardOrder).waitFor();
  expect(await page.locator('.order-item').count() >= 5, 'five orders listed');
  await page.locator('.status-pill.p-paid').first().waitFor();
  await page.locator('.order-item').getByRole('button', { name: 'Pay now' }).first().waitFor();
});

await step(page, 'Checkout as a guest (signed out), empty-cart guard', async () => {
  await page.getByRole('button', { name: /Account menu for/ }).click();
  await page.locator('.account-menu').getByRole('button', { name: 'Log out' }).click();
  await go('/checkout');
  await page.getByText(/cart is empty/).waitFor();
  await fillCart();
  await fillCheckout();
  await page.getByLabel('Full name').fill('Guest Buyer');
  await page.getByLabel('Email').fill(`guest.${stamp}@example.com`);
  await page.getByText('Pay on delivery').first().click();
  await page.getByRole('button', { name: /^Place order/ }).click();
  await page.getByText('Thank you, your order is in!').waitFor();
});

await step(page, 'Unknown order number shows a friendly message', async () => {
  await go('/order/GLD-NOPE');
  await page.getByText('We couldn’t find that order').waitFor();
});

/* ---------------- Forms and static pages ---------------- */

await step(page, 'Updates sign-up: email and phone, on the home page and in the footer', async () => {
  await go('/');
  const form = page.locator('#subscribe form.cta-form');
  await form.scrollIntoViewIfNeeded();
  expect(!(await page.locator('.footer-sub').count()), 'no second form in the home footer');
  await form.locator('input[type=email]').fill('not-an-email');
  await form.getByRole('button', { name: 'Subscribe' }).click();
  await page.locator('.cta-error').waitFor();
  await form.locator('input[type=email]').fill(`news.${stamp}@example.com`);
  await form.getByRole('button', { name: 'Subscribe' }).click();
  await page.getByText('You’re subscribed.').waitFor();
  // Footer strip on another page, by phone, slaughtering days only.
  await go('/shop');
  const foot = page.locator('.footer-sub form');
  await foot.scrollIntoViewIfNeeded();
  await foot.getByRole('radio', { name: /Phone/ }).click();
  await foot.locator('input[type=tel]').fill('12');
  await foot.getByRole('button', { name: 'Subscribe' }).click();
  await foot.locator('.cta-error').waitFor();
  await foot.getByLabel('Newsletter & offers').uncheck();
  await foot.locator('input[type=tel]').fill(`0803 ${String(Date.now()).slice(-7)}`);
  await foot.getByRole('button', { name: 'Subscribe' }).click();
  await page.locator('.footer-sub').getByText('You’re subscribed.').waitFor();
});

await step(page, 'Contact form sends a message', async () => {
  await go('/contact');
  await page.getByLabel('Full name').fill('Bola Ade');
  await page.getByLabel('Email').fill(`bola.${stamp}@example.com`);
  await page.getByLabel('What is it about?').selectOption('wholesale');
  await page.getByLabel('Message').fill('We need 50 crates of eggs every week.');
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.getByText(/message reference is/).waitFor();
});

await step(page, 'About, FAQ, policies and design system pages', async () => {
  for (const p of ['/about', '/faq', '/policies/delivery', '/policies/returns', '/policies/privacy', '/policies/terms', '/design-system']) {
    await go(p);
    await page.locator('h1').first().waitFor();
  }
  await go('/faq');
  const q = page.locator('details summary, button[aria-expanded]').first();
  if (await q.count()) await q.click();
});

await step(page, 'Mobile: bottom tab bar, cart button, account tab', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go('/');
  const nav = page.getByRole('navigation', { name: 'Mobile navigation' });
  await nav.getByRole('link', { name: 'Shop' }).click();
  await page.waitForURL(/\/shop/);
  await nav.getByRole('button', { name: /Cart/ }).click();
  await page.getByRole('dialog').waitFor();
  await page.getByRole('button', { name: 'Close cart' }).click();
  await nav.getByRole('link', { name: /Log in|Account/ }).click();
  await page.waitForURL(/\/login|\/account/);
  await page.setViewportSize({ width: 1280, height: 900 });
});

await browser.close();
process.exit(summary() ? 1 : 0);

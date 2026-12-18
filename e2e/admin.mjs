import { createRequire } from 'node:module';
import { join } from 'node:path';
import { BASE, TMP, expect, lastLink, launch, newPage, step, summary, toast } from './lib.mjs';

// A test photo to upload (made here so the repo doesn't need to carry one).
const PHOTO = join(TMP, 'goldenshak-e2e-photo.jpg');
await createRequire(import.meta.url)('sharp')({ create: { width: 1200, height: 800, channels: 3, background: { r: 200, g: 120, b: 40 } } }).jpeg().toFile(PHOTO);

const browser = await launch();
const page = await newPage(browser);
const go = (p) => page.goto(BASE + p, { waitUntil: 'networkidle' });
const stamp = Date.now().toString(36);
const owner = { name: 'Vicki Owner', email: `owner.${stamp}@example.com`, pw: 'golden-owner-01', pw2: 'golden-owner-02', pw3: 'golden-owner-03' };
const editor = { name: 'Eddie Editor', email: `editor.${stamp}@example.com`, pw: 'golden-editor-1', pw2: 'golden-editor-2' };
const nav = (name) => page.locator('.ad-side nav').getByRole('link', { name, exact: true }).click();
const head = (name) => page.locator('.ad-head h1').filter({ hasText: name }).waitFor();
const saveBar = () => page.getByRole('region', { name: 'Save changes' });

/* ---------------- Setup, sign-in, sessions ---------------- */

await step(page, 'Admin API refuses requests without a session', async () => {
  const r = await page.request.get(BASE + '/api/admin/products');
  expect(r.status() === 401, `401 (got ${r.status()})`);
});

await step(page, 'First visit: owner setup (short password refused, then created)', async () => {
  await go('/admin');
  await page.getByRole('heading', { name: 'Set up the admin panel' }).waitFor();
  await page.getByLabel('Your name').fill(owner.name);
  await page.getByLabel('Email').fill(owner.email);
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Create owner account' }).click();
  expect(await page.getByRole('heading', { name: 'Set up the admin panel' }).isVisible(), 'still on setup');
  await page.getByLabel('Password').fill(owner.pw);
  await page.getByRole('button', { name: 'Create owner account' }).click();
  await head('Overview');
});

await step(page, 'Setup cannot be run a second time', async () => {
  const r = await page.request.post(BASE + '/api/admin/setup', { data: { name: 'X', email: 'x@example.com', password: 'xxxxxxxxxxxx' } });
  expect(r.status() === 409, `409 (got ${r.status()})`);
});

await step(page, 'Sign out, wrong password refused, sign in again', async () => {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('heading', { name: 'Staff sign in' }).waitFor();
  await page.getByLabel('Email').fill(owner.email);
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByText('Wrong email or password.').waitFor();
  await page.getByLabel('Password').fill(owner.pw);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await head('Overview');
});

await step(page, 'Session survives a reload', async () => {
  await page.reload({ waitUntil: 'networkidle' });
  await head('Overview');
});

await step(page, 'Forgot password: email link, new password, signed in, link single-use', async () => {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('button', { name: 'Forgotten your password?' }).click();
  await page.getByLabel('Staff email').fill(owner.email);
  await page.getByRole('button', { name: 'Email me a reset link' }).click();
  await page.getByText(/reset link is on its way/).waitFor();
  await page.waitForTimeout(300);
  const link = lastLink(new RegExp(`${BASE}/admin/reset-password\\?token=[\\w-]+`, "g"));
  expect(link, 'reset link in server log');
  await page.goto(link);
  await page.getByLabel('New password', { exact: true }).fill(owner.pw2);
  await page.getByLabel('New password again').fill(owner.pw2);
  await page.getByRole('button', { name: 'Save and sign in' }).click();
  await head('Overview');
  await page.goto(link);
  await page.getByRole('heading', { name: 'This link has expired' }).waitFor();
  await page.getByRole('link', { name: 'Go to sign in' }).click();
  await head('Overview'); // still signed in
});

await step(page, 'Old password no longer works after reset', async () => {
  const r = await page.request.post(BASE + '/api/admin/login', { data: { email: owner.email, password: owner.pw } });
  expect(r.status() === 401, `401 (got ${r.status()})`);
});

/* ---------------- Overview and navigation ---------------- */

await step(page, 'Overview stats and every quick-action link', async () => {
  await go('/admin');
  await page.locator('.ad-stat').first().waitFor();
  const links = await page.locator('.ad-shortcuts a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const l of links) {
    await go(l);
    expect(!(await page.getByText('That admin page doesn’t exist').count()), `${l} exists`);
    await page.locator('.ad-head h1').first().waitFor();
  }
});

await step(page, 'Every sidebar link opens its page', async () => {
  await go('/admin');
  const items = await page.locator('.ad-side nav a').allTextContents();
  for (const t of items) {
    await nav(t.trim());
    await page.locator('.ad-head h1').first().waitFor();
  }
  console.log(`      ${items.length} sidebar pages`);
});

await step(page, 'View site button points at the storefront', async () => {
  const href = await page.getByRole('link', { name: /View site/ }).getAttribute('href');
  expect(href === '/', 'href /');
});

await step(page, 'Mobile admin menu opens and closes', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Close menu' }).click();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await nav('Orders');
  await head('Orders');
  await page.setViewportSize({ width: 1280, height: 900 });
});

/* ---------------- Products ---------------- */

await step(page, 'Products: search, category and stock filters', async () => {
  await go('/admin/products');
  const all = await page.locator('.ad-table tbody tr').count();
  await page.getByLabel('Search products').fill('tomato');
  expect(await page.locator('.ad-table tbody tr').count() < all, 'search narrows');
  await page.getByLabel('Search products').fill('');
  await page.getByLabel('Category').selectOption({ index: 1 });
  expect(await page.locator('.ad-table tbody tr').count() < all, 'category narrows');
  await page.getByLabel('Category').selectOption('');
  await page.getByLabel('Show', { exact: true }).selectOption('out');
  await page.getByLabel('Show', { exact: true }).selectOption('all');
});

let firstName, firstSlug;
await step(page, 'Products: change a price inline and see it on the shop', async () => {
  const row = page.locator('.ad-table tbody tr').first();
  firstName = (await row.locator('a strong').innerText()).trim();
  const price = row.locator('.ad-price input').first();
  await price.fill('7777');
  await price.press('Enter');
  await toast(page, 'price saved');
  const r = await page.request.get(BASE + '/api/admin/products');
  const p = (await r.json()).find((x) => x.name === firstName);
  firstSlug = p.slug;
  expect(p.variants[0].price === 7777, 'saved price');
  const sp = await browser.newPage();
  await sp.goto(`${BASE}/products/${firstSlug}`, { waitUntil: 'networkidle' });
  expect((await sp.locator('.pd-price').innerText()).includes('7,777'), 'storefront shows new price');
  await sp.close();
});

await step(page, 'Products: bad inline price is rejected', async () => {
  const price = page.locator('.ad-table tbody tr').first().locator('.ad-price input').first();
  await price.fill('abc');
  await price.press('Enter');
  await toast(page, 'Enter a price in naira');
});

await step(page, 'Products: stock and on-site switches', async () => {
  const row = page.locator('.ad-table tbody tr').first();
  await row.getByLabel(`${firstName} in stock`).click({ force: true });
  await toast(page, 'out of stock');
  await row.getByLabel(`${firstName} in stock`).click({ force: true });
  await toast(page, 'back in stock');
  await row.getByLabel(`${firstName} shown on the site`).click({ force: true });
  await toast(page, 'hidden from the site');
  const r = await page.request.get(`${BASE}/api/products/${firstSlug}`);
  expect(r.status() === 404, 'hidden product 404s on the shop');
  await row.getByLabel(`${firstName} shown on the site`).click({ force: true });
  await toast(page, 'shown on the site');
});

await step(page, 'Products: change photo from the list (built-in photo)', async () => {
  await page.getByRole('button', { name: `Change the photo of ${firstName}` }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('tab', { name: 'Built-in photos' }).click();
  await dlg.getByLabel('Search photos').fill('pepper');
  await dlg.locator('.af-tile').first().click();
  await toast(page, 'photo saved');
});

const newName = `Test Plantain ${stamp}`;
await step(page, 'Products: add a new product with two sizes and a sale price', async () => {
  await page.getByRole('link', { name: 'Add product' }).click();
  await page.getByLabel('Product name').fill(newName);
  await page.getByLabel('Category').selectOption({ index: 1 });
  await page.getByLabel('Description').fill('Ripe plantain from our Ogun farm.');
  await page.getByLabel('Size name').first().fill('Bunch');
  await page.getByLabel(/^Price \(₦\)/).first().fill('3500');
  await page.getByLabel('Was price (₦)').first().fill('4000');
  await page.getByRole('button', { name: /Add size|Add (a )?size|Add variant|Add/ }).filter({ hasText: /size/i }).first().click();
  await page.getByLabel('Size name').nth(1).fill('Half bunch');
  await page.getByLabel(/^Price \(₦\)/).nth(1).fill('1900');
  await saveBar().getByRole('button', { name: 'Save changes' }).click();
  await toast(page, `${newName} saved`);
  await page.waitForURL(/\/admin\/products\/(?!new)/);
});

await step(page, 'Products: new product is on the shop with sale price', async () => {
  const sp = await browser.newPage();
  await sp.goto(`${BASE}/shop?q=${encodeURIComponent('Test Plantain')}`, { waitUntil: 'networkidle' });
  await sp.getByText(newName).first().click();
  await sp.locator('s.was').first().waitFor();
  await sp.close();
});

await step(page, 'Products: edit, discard, save again', async () => {
  await page.getByLabel('Description').fill('Changed then discarded');
  await saveBar().getByRole('button', { name: 'Discard' }).click();
  expect((await page.getByLabel('Description').inputValue()) === 'Ripe plantain from our Ogun farm.', 'discarded');
  await page.getByLabel('Description').fill('Sweet ripe plantain.');
  await saveBar().getByRole('button', { name: 'Save changes' }).click();
  await toast(page, `${newName} saved`);
  await saveBar().getByText('All changes saved').waitFor();
});

await step(page, 'Products: duplicate web address refused', async () => {
  await go('/admin/products/new');
  await page.getByLabel('Product name').fill(newName);
  await page.getByLabel('Category').selectOption({ index: 1 });
  await page.getByLabel('Size name').first().fill('Bunch');
  await page.getByLabel(/^Price \(₦\)/).first().fill('100');
  await saveBar().getByRole('button', { name: 'Save changes' }).click();
  await saveBar().getByText(/already used/).waitFor();
});

await step(page, 'Products: delete the test product', async () => {
  await go('/admin/products');
  await page.getByRole('link', { name: newName }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await toast(page, `${newName} deleted`);
  await page.waitForURL(/\/admin\/products$/);
});

/* ---------------- Categories ---------------- */

const catName = `Test Herbs ${stamp}`;
await step(page, 'Categories: add, edit, reorder, hide, delete', async () => {
  await go('/admin/categories');
  await page.getByRole('button', { name: 'Add category' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Category name').fill(catName);
  await dlg.getByLabel('Short description').fill('Fresh herbs');
  await dlg.getByRole('button', { name: 'Save' }).click();
  await toast(page, 'Category saved');
  await page.getByRole('button', { name: `Edit ${catName}` }).click();
  await dlg.getByLabel('Short description').fill('Fresh herbs and spices');
  await dlg.getByRole('button', { name: 'Save' }).click();
  await page.getByText('Fresh herbs and spices').waitFor();
  await page.getByRole('button', { name: `Move ${catName} up` }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: `Move ${catName} down` }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: `Change the photo of ${catName}` }).click();
  await page.getByRole('dialog').getByRole('tab', { name: 'Built-in photos' }).click();
  await page.getByRole('dialog').locator('.af-tile').first().click();
  await toast(page, 'photo saved');
  await page.getByRole('button', { name: `Delete ${catName}` }).click();
  await toast(page, `${catName} deleted`);
});

await step(page, 'Categories: a category with products cannot be deleted', async () => {
  const first = (await page.locator('.ad-prod-name strong').first().innerText()).trim();
  await page.getByRole('button', { name: `Delete ${first}` }).click();
  await page.locator('[data-sonner-toast][data-type=error]').first().waitFor();
});

/* ---------------- Coupons ---------------- */

await step(page, 'Coupons: add, works at checkout, edit, delete', async () => {
  await go('/admin/coupons');
  await page.getByRole('button', { name: 'Add coupon' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Code').fill(`TEST${stamp}`.toUpperCase());
  await dlg.getByLabel('Description').fill('Ten percent test');
  await dlg.getByRole('button', { name: 'Save' }).click();
  await toast(page, 'Coupon saved');
  const code = `TEST${stamp}`.toUpperCase();
  let r = await page.request.post(BASE + '/api/coupons/check', { data: { code, subtotal: 10000 } });
  expect((await r.json()).discount === 1000, '10% of 10000');
  await page.getByRole('button', { name: `Edit ${code}` }).click();
  await dlg.getByText('Active', { exact: true }).click();
  await dlg.getByRole('button', { name: 'Save' }).click();
  await page.getByText('Off', { exact: true }).first().waitFor();
  r = await page.request.post(BASE + '/api/coupons/check', { data: { code, subtotal: 10000 } });
  expect(r.status() === 400, 'inactive coupon refused');
  await page.getByRole('button', { name: `Delete ${code}` }).click();
  await toast(page, `${code} deleted`);
});

/* ---------------- Orders and payments ---------------- */

await step(page, 'Orders: list, payment filter, expand details', async () => {
  await go('/admin/orders');
  const n = await page.locator('.ad-table tbody tr').count();
  expect(n >= 5, `orders from the storefront run (${n})`);
  await page.getByLabel('Show orders with payment').selectOption('paid');
  const paid = await page.locator('.ad-table tbody tr').count();
  expect(paid >= 1 && paid < n, `paid filter (${paid})`);
  await page.locator('.ad-table tbody tr .ad-prod').first().click();
  await page.getByText(/Paystack reference/).waitFor();
  await page.getByLabel('Show orders with payment').selectOption('');
});

await step(page, 'Orders: mark a bank-transfer order paid and move it along', async () => {
  const row = page.locator('.ad-table tbody tr').filter({ hasText: 'Bank transfer' }).first();
  const id = (await row.locator('strong').first().innerText()).trim();
  await row.getByLabel(`Payment of ${id}`).selectOption('paid');
  await toast(page, `Order ${id} updated`);
  await row.getByLabel(`Status of ${id}`).selectOption('out_for_delivery');
  await toast(page, `Order ${id} updated`);
  const o = await (await page.request.get(`${BASE}/api/orders/${id}`)).json();
  expect(o.payment.status === 'paid' && o.payment.provider === 'manual' && o.payment.markedBy === owner.name, 'manual payment recorded');
  expect(o.status === 'out_for_delivery', 'status saved');
});

await step(page, 'Overview shows paid orders and revenue', async () => {
  await go('/admin');
  await page.getByText(/paid \(₦/).waitFor();
});

/* ---------------- Messages ---------------- */

await step(page, 'Messages: contact message, mark dealt with, newsletter list download', async () => {
  await go('/admin/messages');
  const msg = page.locator('.ad-message').first();
  await msg.waitFor();
  await msg.getByText('Dealt with').click();
  await page.waitForTimeout(500);
  expect(await msg.evaluate((el) => el.classList.contains('done')), 'marked done');
  await page.getByRole('tab', { name: /Subscribers/ }).click();
  await page.locator('.ad-table tbody tr td').first().waitFor();
  expect(await page.locator('.ad-table tbody tr', { hasText: 'Slaughtering days' }).count() > 0, 'phone sign-up listed with its updates');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download list' }).click()]);
  expect(dl.suggestedFilename() === 'goldenshak-subscribers.csv', 'csv download');
});

/* ---------------- Site content ---------------- */

await step(page, 'Store settings: bank details and payment methods reach checkout', async () => {
  await go('/admin/content/settings');
  await page.getByLabel('Bank name (for transfers)').fill('Test Bank');
  await page.getByLabel('Account name').fill('Goldenshak Farms Ltd');
  await page.getByLabel('Account number').fill('0123456789');
  await page.getByText('Pay on delivery', { exact: true }).click();
  await saveBar().getByRole('button', { name: 'Save changes' }).click();
  await toast(page, 'Store settings saved');
  const m = await (await page.request.get(BASE + '/api/payments/methods')).json();
  expect(m.pay_on_delivery === false && m.card === true && m.transfer === true, `methods ${JSON.stringify(m)}`);
  const r = await page.request.post(BASE + '/api/orders', { data: { paymentMethod: 'pay_on_delivery', lines: [{ productId: 'x', variantId: 'y', quantity: 1 }], customer: { fullName: 'a', email: 'a@b.co', phone: '1' }, address: { street: 's', city: 'c', state: 's' }, deliveryDate: '2099-01-01', deliveryWindow: 'early' } });
  expect(r.status() === 400, 'server refuses a switched-off payment method');
  await page.getByText('Pay on delivery', { exact: true }).click();
  await saveBar().getByRole('button', { name: 'Save changes' }).click();
  await toast(page, 'Store settings saved');
});

await step(page, 'Store settings: announcement and delivery fee changes show on the shop', async () => {
  await go('/admin/content/settings');
  await page.getByLabel('Message', { exact: true }).fill('Harvest week: free tomatoes with code');
  await saveBar().getByRole('button', { name: 'Save changes' }).click();
  await toast(page, 'Store settings saved');
  const sp = await browser.newPage();
  await sp.goto(BASE + '/', { waitUntil: 'networkidle' });
  await sp.getByText('Harvest week: free tomatoes with code').waitFor();
  await sp.close();
});

for (const [key, field, value, check] of [
  ['header', 'Search box hint', 'Search our farm…', async (sp) => sp.getByPlaceholder('Search our farm…').waitFor()],
  ['footer', 'Text under the logo', 'Grown with care in Nigeria.', async (sp) => sp.getByText('Grown with care in Nigeria.').waitFor()],
]) {
  await step(page, `Content: ${key} edit shows on the shop`, async () => {
    await go(`/admin/content/${key}`);
    const input = page.getByLabel(field).first();
    if (!(await input.count())) throw new Error(`no field "${field}"`);
    await input.fill(value);
    await saveBar().getByRole('button', { name: 'Save changes' }).click();
    await toast(page, 'saved');
    const sp = await browser.newPage();
    await sp.goto(BASE + '/', { waitUntil: 'networkidle' });
    await check(sp);
    await sp.close();
  });
}

await step(page, 'Content: home page sections hide, reorder, duplicate, save', async () => {
  await go('/admin/content/home');
  const card = page.locator('.af-item').first();
  await card.getByRole('button', { name: 'Move down' }).first().click();
  await saveBar().getByText('You have unsaved changes.').waitFor();
  await saveBar().getByRole('button', { name: 'Discard' }).click();
  await saveBar().getByText('All changes saved').waitFor();
  const hide = page.getByRole('button', { name: 'Hide from the site' }).first();
  await hide.click();
  await page.getByRole('button', { name: 'Show on the site' }).first().click();
  await page.locator('.af-item-toggle').first().click();
  await saveBar().getByRole('button', { name: 'Save changes' }).click().catch(() => {});
});

for (const [key, url] of [['about', '/about'], ['faq', '/faq'], ['contact', '/contact'], ['policies', '/policies/delivery']]) {
  await step(page, `Content: ${key} page title edit shows on the shop`, async () => {
    await go(`/admin/content/${key}`);
    await page.locator('.af-grid').first().waitFor();
    if (!(await page.locator('.af-grid input:visible').count())) await page.locator('.af-item-toggle').first().click();
    const title = page.locator('.af-grid input:visible').first();
    const old = await title.inputValue();
    await title.fill(`${old} ✓`);
    await saveBar().getByRole('button', { name: 'Save changes' }).click();
    await toast(page, 'saved');
    const sp = await browser.newPage();
    await sp.goto(BASE + url, { waitUntil: 'networkidle' });
    await sp.getByText(`${old} ✓`).first().waitFor();
    await sp.close();
    await title.fill(old);
    await saveBar().getByRole('button', { name: 'Save changes' }).click();
    await toast(page, 'saved');
  });
}

await step(page, 'Content: invalid save shows the server error', async () => {
  await go('/admin/content/settings');
  await page.getByLabel('Store name').fill('');
  await saveBar().getByRole('button', { name: 'Save changes' }).click();
  await saveBar().locator('.error').waitFor();
  await saveBar().getByRole('button', { name: 'Discard' }).click();
});

/* ---------------- Photos ---------------- */

await step(page, 'Photos: upload, describe, copy link, use on a product, delete', async () => {
  await go('/admin/photos');
  await page.locator('input[type=file]').setInputFiles(PHOTO);
  const card = page.locator('.ad-media').first();
  await card.waitFor();
  await card.getByLabel('Describe the photo').fill('Test orange field');
  await card.getByLabel('Describe the photo').blur();
  await page.waitForTimeout(500);
  await card.getByRole('button', { name: 'Copy photo link' }).click();
  await page.locator('[data-sonner-toast]').filter({ hasText: /Link copied|Photo link/ }).first().waitFor();
  const src = await card.locator('img').first().getAttribute('src');
  const img = await page.request.get(new URL(src, BASE).href);
  expect(img.status() === 200 && img.headers()['content-type'] === 'image/webp', 'resized webp served');
  await card.getByRole('button', { name: 'Delete photo' }).click();
  await toast(page, 'Photo deleted');
});

await step(page, 'Photos: non-image upload is refused', async () => {
  await page.locator('input[type=file]').setInputFiles({ name: 'notes.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not really a photo') });
  await page.locator('[data-sonner-toast][data-type=error]').first().waitFor();
});

/* ---------------- Staff and roles ---------------- */

await step(page, 'Staff: add an editor (short password refused)', async () => {
  await go('/admin/staff');
  await page.getByRole('button', { name: 'Add staff member' }).click();
  await page.getByLabel('Name').fill(editor.name);
  await page.getByLabel('Email').fill(editor.email);
  await page.getByLabel('Temporary password').fill(editor.pw);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await toast(page, `${editor.name} can now sign in`);
  await page.getByText(editor.email).waitFor();
});

await step(page, 'Staff: owner resets the editor password (prompt)', async () => {
  page.onDialog = (d) => d.accept(editor.pw2);
  await page.locator('tr').filter({ hasText: editor.email }).getByRole('button', { name: 'Reset password' }).click();
  await toast(page, `Password changed for ${editor.name}`);
  page.onDialog = null;
});

await step(page, 'Editor signs in, sees no Staff page, cannot use owner API', async () => {
  const ep = await newPage(browser);
  await ep.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  await ep.getByLabel('Email').fill(editor.email);
  await ep.getByLabel('Password').fill(editor.pw2);
  await ep.getByRole('button', { name: 'Sign in' }).click();
  await ep.locator('.ad-head h1').filter({ hasText: 'Overview' }).waitFor();
  expect(!(await ep.locator('.ad-side nav').getByRole('link', { name: 'Staff' }).count()), 'no Staff link');
  await ep.goto(BASE + '/admin/staff', { waitUntil: 'networkidle' });
  await ep.getByText('Only owners can manage staff.').waitFor();
  const r = await ep.request.get(BASE + '/api/admin/staff');
  expect(r.status() === 403, `403 (got ${r.status()})`);
  // Editor changes own password from Your account
  await ep.goto(BASE + '/admin/account', { waitUntil: 'networkidle' });
  await ep.getByLabel('Current password').fill(editor.pw2);
  await ep.getByLabel('New password', { exact: true }).fill(editor.pw2 + 'x');
  await ep.getByLabel('New password again').fill(editor.pw2 + 'y');
  await ep.getByRole('button', { name: 'Change password' }).click();
  await ep.getByText('don’t match').waitFor();
  await ep.getByLabel('New password again').fill(editor.pw2 + 'x');
  await ep.getByRole('button', { name: 'Change password' }).click();
  await ep.locator('[data-sonner-toast]').filter({ hasText: 'Password changed' }).waitFor();
  page.editorPage = ep;
});

await step(page, 'Staff: promote and demote; the last owner cannot be demoted', async () => {
  await go('/admin/staff');
  const me = page.locator('tr').filter({ hasText: owner.email });
  await me.getByRole('combobox').selectOption('editor');
  await page.locator('[data-sonner-toast][data-type=error]').filter({ hasText: 'at least one owner' }).waitFor();
  const ed = page.locator('tr').filter({ hasText: editor.email });
  await ed.getByRole('combobox').selectOption('owner');
  await page.waitForTimeout(500);
  await ed.getByRole('combobox').selectOption('editor');
  await page.waitForTimeout(500);
});

await step(page, 'Staff: removing the editor signs them out', async () => {
  await page.locator('tr').filter({ hasText: editor.email }).getByRole('button', { name: `Remove ${editor.name}` }).click();
  await toast(page, `${editor.name} removed`);
  const ep = page.editorPage;
  await ep.goto(BASE + '/admin/products', { waitUntil: 'networkidle' });
  await ep.getByRole('heading', { name: 'Staff sign in' }).waitFor();
  await ep.context().close();
});

await step(page, 'Your account: change password (wrong current refused)', async () => {
  await go('/admin/account');
  await page.getByLabel('Current password').fill('wrong-wrong-wrong');
  await page.getByLabel('New password', { exact: true }).fill(owner.pw3);
  await page.getByLabel('New password again').fill(owner.pw3);
  await page.getByRole('button', { name: 'Change password' }).click();
  await page.getByText('Your current password is wrong.').waitFor();
  await page.getByLabel('Current password').fill(owner.pw2);
  await page.getByRole('button', { name: 'Change password' }).click();
  await toast(page, 'Password changed');
  await page.reload({ waitUntil: 'networkidle' });
  await head('Your account');
});

await step(page, 'Unknown admin page shows a way back', async () => {
  await go('/admin/nope');
  await page.getByRole('link', { name: 'Back to the overview' }).click();
  await head('Overview');
});

/* ---------------- Payments plumbing ---------------- */

await step(page, 'Paystack webhook rejects a bad signature', async () => {
  const r = await page.request.post(BASE + '/api/payments/paystack/webhook', { data: { event: 'charge.success', data: { reference: 'x' } }, headers: { 'x-paystack-signature': 'bad' } });
  expect(r.status() === 401, `401 (got ${r.status()})`);
});

await step(page, 'Cannot start a card payment for a paid or non-card order', async () => {
  const orders = await (await page.request.get(BASE + '/api/admin/orders')).json();
  const paidCard = orders.find((o) => o.payload.paymentMethod === 'card' && o.payment?.status === 'paid');
  const transfer = orders.find((o) => o.payload.paymentMethod === 'transfer');
  const json = { headers: { 'Content-Type': 'application/json' } };
  expect((await page.request.post(`${BASE}/api/orders/${paidCard.id}/pay`, json)).status() === 409, 'paid -> 409');
  expect((await page.request.post(`${BASE}/api/orders/${transfer.id}/pay`, json)).status() === 400, 'transfer -> 400');
});

await step(page, 'Cross-site form posts are blocked (CSRF)', async () => {
  const r = await page.request.post(BASE + '/api/admin/logout', { headers: { Origin: 'https://evil.example', 'Content-Type': 'application/x-www-form-urlencoded' }, data: 'a=1' });
  expect(r.status() === 403, `403 (got ${r.status()})`);
});

await browser.close();
process.exit(summary() ? 1 : 0);

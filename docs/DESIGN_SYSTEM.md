# Goldenshak Farms design system

This guide covers the visual rules for the Goldenshak Farms store. You can see a live version of every token and component at **`/design-system`** when the app is running, for example http://localhost:5173/design-system.

The structure follows the reference storefront's design rules: a hairline border on every surface, a small set of corner radii, a 4px spacing grid, and flat surfaces that only get shadows when they float. The colours come from the Goldenshak logo. The reference's own brand colours, logo, copy and images are not used.

## Where things live

| Layer | File | What it holds |
| --- | --- | --- |
| Tokens | `src/theme/tokens.css` | All colours, type, spacing, borders, radii, shadows, motion and z-index values. **This is the only file that contains raw values.** |
| Base | `src/styles/base.css` | Reset, headings, focus ring, text and spacing helpers |
| Components | `src/styles/components.css` | Buttons, icon buttons, form controls, option cards, stepper, cards, badges, chips, popovers, drawers, product card, category card, skeletons |
| Layout | `src/styles/layout.css` | Container, header, search, navigation, footer, mobile bars |
| Pages | `src/styles/pages.css` | Hero, home sections, shop, product, cart and checkout, content pages |
| React primitives | `src/ui/index.tsx` | `Button`, `ButtonLink`, `IconButton`, `Card`, `Field`, `Chip`, `Tag`, `SectionHeader` |

`src/styles.css` imports these files in that order.

## Rules

1. **Never hard-code a value in a page or component.** Use a token such as `var(--space-4)`, `var(--radius-lg)` or `var(--color-border)`. Inline styles are only allowed for values that come from data, such as a progress width or a category tint.
2. **Every surface has a border.** Cards, panels, product tiles, inputs, drawers and the header all carry a 1px hairline. Shadows don't replace borders.
3. **Use shadows only for things that float**: popovers, menus, drawers, the sticky header once you scroll, and a small lift on hover.
4. **Interactive controls are pill shaped**, apart from inputs, which use `--radius-md`.
5. **Focus is always visible**: every control uses the same red focus ring.

## Tokens

### Colour

| Token | Value | Use |
| --- | --- | --- |
| `--color-primary` | `#9b1c1f` | Goldenshak red: primary buttons, links, active states |
| `--color-primary-hover` | `#7e1518` | Hover and pressed states |
| `--color-primary-soft` / `--color-primary-line` | `#fbeeee` / `#e9c4c5` | Selected states and red-tinted panels (fill and border) |
| `--color-accent` | `#f07a5c` | Coral highlight: "New" pills, coupon, value-prop icons. Never a button colour |
| `--color-accent-soft` / `--color-accent-line` | `#ffd9cf` / `#f0a08b` | Announcement bar, "Our farm" panel (fill and border) |
| `--color-deep` / `--color-on-deep` | `#3d0c0e` / `#fff` | Footer, deal card, CTA band, and the text and inverse buttons on them |
| `--color-success` / `--color-success-soft` | `#2f7a45` / `#eaf4ed` | Paid, delivered, in season, switches turned on |
| `--color-warning` / `--color-warning-soft` / `--color-warning-ink` | `#a85a12` / `#fdecdc` / `#7a3f0a` | Unpaid, out for delivery, off season |
| `--color-danger` / `--color-danger-hover` / `--color-danger-soft` | `#c0392b` / `#a12f23` / `#fbecea` | Errors and destructive actions only |
| `--color-star` | `#e0563c` | Rating stars (deeper coral, 3:1 on white) |
| `--color-bg` / `--color-surface` / `--color-surface-muted` | `#fafafa` / `#fff` / `#f2f2f2` | Page, cards, image wells |
| `--color-text` / `--color-text-muted` / `--color-text-subtle` | `#231a18` / `#6f6460` / `#776d68` | Text levels |
| `--color-text-on-tint` | `#4a3530` | Secondary text on coral panels and category tints |

No yellow or gold, and no cream, beige, sand or tan tones: neutrals are clean greys and tinted surfaces use saturated, lively fills.

**How the colours work together**

- Red is the action colour. One red primary button per screen or panel; links are red too.
- Deep maroon is for dark sections. On it, text and the main button are white (`btn-inverse`).
- Coral is a highlight for small things (pills, coupon, stars, icons) and soft coral panels. It never fills a button, so it never competes with red.
- Green, burnt orange and danger red only carry meaning (done, needs attention, went wrong) and always come with a word or icon, so colour is never the only signal.
- Every text and background pair in use passes WCAG AA (4.5:1). The `/design-system` page lists them with their ratios.

### Borders

| Token | Value | Use |
| --- | --- | --- |
| `--border-subtle` | 1px `#eeeeee` | Image wells and list dividers inside cards |
| `--border` | 1px `#e4e4e4` | Default for cards, panels, the header, drawers and product tiles |
| `--border-strong` | 1px `#cfcfcf` | Inputs, selects, the search bar and outlined icon buttons |
| `--border-width-thick` | 1.5px | Selected option cards and the add-to-cart button ring |
| `--focus-ring` | 3px red at 22% | Focused inputs |

### Typography

Headings use **Outfit** (`--font-display`) and body text uses **Plus Jakarta Sans** (`--font-sans`).

| Token | Size | Use |
| --- | --- | --- |
| `--fs-display` | 32 to 52px (fluid) | Hero headline |
| `--fs-h1` | 26 to 34px (fluid) | Page titles |
| `--fs-3xl` | 30px | Feature headings |
| `--fs-2xl` | 24px | Section headings |
| `--fs-xl` | 20px | Card titles, drawer titles |
| `--fs-lg` | 18px | Lead text, totals |
| `--fs-md` | 16px | Body |
| `--fs-sm` | 14px | Secondary text, controls, breadcrumbs |
| `--fs-xs` | 12px | Meta, badges, captions |

Font weights: 400, 500, 600, 700 and 800 (`--fw-*`).

### Spacing (4px grid)

`--space-1` 4, `-2` 8, `-3` 12, `-4` 16, `-5` 20, `-6` 24, `-8` 32, `-10` 40, `-12` 48 and `-16` 64.

- Gaps between sections are 48px (40px on mobile).
- Card padding is 24px.
- Product grid gaps are 32px between rows and 20px between columns.
- The page gutter is 40px (16px on mobile).

### Radii

| Token | Size | Use |
| --- | --- | --- |
| `--radius-xs` | 4px | Tags |
| `--radius-sm` | 6px | Menu items, coupon |
| `--radius-md` | 10px | Product tiles, inputs, option cards |
| `--radius-lg` | 16px | Cards, panels, deal card |
| `--radius-xl` | 22px | Hero, category cards, feature blocks |
| `--radius-pill` | full | Buttons, chips, stepper |

### Controls and elevation

- **Control heights:** `--control-sm` 32px, `--control-md` 40px (default button, icon button) and `--control-lg` 48px (inputs, search, large buttons, stepper).
- **Shadows:**
  - `--shadow-sm`: hover lift and the scrolled header
  - `--shadow-md`: popovers and menus
  - `--shadow-lg`: drawers and dialogs

## Components

### Buttons

| Class | React | Use |
| --- | --- | --- |
| `.btn .btn-primary` | `<Button>` | The main action on a view: Add to cart, Place order, Save. One per screen or panel |
| `.btn .btn-outline` | `<Button variant="outline">` | A second, still important action, such as Login or Apply coupon |
| `.btn .btn-secondary` | `<Button variant="secondary">` | A neutral action in tools and forms |
| `.btn .btn-ghost` | `<Button variant="ghost">` | A quiet action: Cancel, Continue shopping |
| `.btn .btn-inverse` | `<Button variant="inverse">` | The main action on deep maroon or a photo |
| `.btn .btn-danger` | `<Button variant="danger">` | Deleting or cancelling something, in a confirm step |
| `.btn .btn-ghost .danger` | | A quiet destructive action, such as Delete in a page header |

States: hover darkens (primary, danger) or tints (outline, ghost, secondary); pressing nudges the button down 1px; keyboard focus shows a red ring (white on dark surfaces); disabled fades to 50% and shows a not-allowed cursor.

Sizes are `btn-sm`, the default and `btn-lg`. Use `<ButtonLink to="…">` for a button that navigates.

### Other components

- **Icon button:** `.icon-btn` or `<IconButton label="…">`. It is round, with a strong border, and turns red on hover. Carousel arrows and close buttons use it.
- **Field:** `<Field label="…" hint="…"><input /></Field>`. It links the label to the input for screen readers. Inputs are 48px tall with a strong border and a focus ring.
- **Option card:** `.size` / `.choice` with `.on` for the selected state. Use it for product sizes, delivery windows and payment methods.
- **Stepper:** `<Stepper>`. It is a pill on the soft red wash with a red line.
- **Card:** `.card` or `<Card>`. It has a white surface, a default border, a 16px radius and 24px padding.
- **Badges:**
  - `.badge` with `in-season`, `off-season`, `new` or `bestseller`: a corner badge on product tiles
  - `.pill-new`: inline "New"
  - `.tag`: a neutral label
  - `.chip`: an active filter
- **Product card:** a bordered image tile, then name, price, a size menu and rating. The round add button has a 1.5px ring.
- **Category card:** a tinted fill with a matching tinted border and a 22px radius.
- **Section header:** `<SectionHeader title subtitle actions>`. It has the heading on the left, with "View all" and the carousel arrows on the right.

## Changing the look

- **Re-colour the site:** edit the colour tokens.
- **Make the site rounder or sharper:** edit the radii.
- **Make the site denser:** edit the spacing and `--control-*` tokens.

Every page picks up the change, and `/design-system` shows the result straight away.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Marketing and quote-request site for Hidromembrana (geomembrane/geotextile sales and installation, Chile). Next.js 16 App Router, React 19, Tailwind CSS 4, shadcn/ui (new-york). There is no database: the only backend is one API route that sends email through Resend. All user-facing copy is in Spanish (`es_CL`).

## Commands

The lockfile is `pnpm-lock.yaml`; use pnpm.

```bash
pnpm install
pnpm dev                          # http://localhost:3000
pnpm build
pnpm lint                         # whole repo
pnpm lint path/to/file.tsx        # single file
pnpm exec tsc --noEmit            # type check only
```

There is no test framework or test script.

## Environment variables

`.env*` is gitignored and there is no example file. The code reads:

- `RESEND_API_KEY`, `EMAIL_TO` (recipient of every form)
- `FROM_LEADS_EMAIL`, `FROM_QUOTER_EMAIL`, `FROM_CONTACT_FORM_EMAIL` (senders; each falls back to `onboarding@resend.dev`)
- `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (Cloudflare captcha, contact form only)
- `GOOGLE_ANALYTICS_ID`
- `IS_UNDER_CONSTRUCTION`: the string `'true'` makes the root layout replace the whole site with `<UnderConstruction />`

None has the `NEXT_PUBLIC_` prefix, so they are only available in server code. `app/contacto/page.tsx` reads `TURNSTILE_SITE_KEY` and passes it to `ContactForm` as a prop; the page is static, so the key must be set at build time.

## Architecture

### Quote flow

This is the core of the site and spans several files:

1. `lib/products.ts` holds the static `PRODUCTS` catalog. It drives the catalog, product pages (`/productos/[slug]`, where slug is `product.id`), the home page (first 3 entries, so order matters) and the sitemap.
2. `LeadCaptureDialog` gates quoting: `AddToCartDialog` and `LeadCaptureLink` open it until `contactInfo.isSaved` is true. Submitting it saves the contact info and sends a `lead` email; the visitor continues even if that email fails.
3. `AddToCartDialog` picks its fields and Zod schema (`lib/schemas/cart-config-schema.ts`) from `product.category` and `product.id`: geosynthetics, welding, service, or quantity only. `onSubmit` then copies fields into the cart `config` by hand, so a new field must be added there as well as in the form and schema.
4. The cart is a Zustand store in `components/providers/quote-cart-provider.tsx`, persisted to localStorage as `quote-cart`. It uses `skipHydration`, so read it through the `useQuoteCart()` hook, which rehydrates on mount. `QuoteCartProvider` is a deprecated no-op.
5. `/cotizar` shows `CartSummary` and `QuotationForm`, which sends the `quotation` email and clears the cart.

`app/servicios/page.tsx` has its own `SERVICES` list. Each service reuses a catalog product through `hrefId` but overrides `id` and `title`. The form variant therefore follows the base product's category, while `product.id` checks see the service id (e.g. `instalacion-geomembranas`).

### Email

All three forms use `hooks/use-send-email.ts`, which posts `{ type, payload, token }` to `app/api/send-email/route.ts`. `type` is `contact`, `lead` or `quotation` and selects the sender, subject and template in `lib/email-templates.ts`. Only `contact` verifies a Turnstile token. Payloads are validated with Zod on the client only.

Config keys and values appear in the quotation email through the `translations` map in `generateQuotationEmail`; add new config keys there or they show up untranslated.

### Styling

Tailwind 4 has no config file: theme tokens, including `brand-blue`, `brand-cyan` and `--image-brand-gradient`, live in `app/globals.css`. Dark mode is class-based through `next-themes`. Contact details and the WhatsApp link are centralized in `lib/config.ts`.

## Known issues

Remove each entry once it is fixed.

- The Resend SDK returns `{ data, error }` instead of throwing. `app/api/send-email/route.ts` does not check `error`, so rejected emails return 200 and the forms show success.
- `AddToCartDialog` shows the thickness field for `instalacion-geomembranas`, but `onSubmit` only saves it for `geomembrana-hdpe`, so the value is lost.

## Deployment

Hosted on Netlify (`hidromembrana.netlify.app`), deployed from GitHub. Work goes to `develop` and is merged into `main` by pull request.

DNS for `hidromembrana.cl` is managed in Hosty's cPanel Zone Editor, not in Netlify:

- The apex `A` record must be `75.2.60.5` (Netlify); `www` is a CNAME to the apex.
- `mail` and the apex `MX` stay on Hosty, which hosts the mailboxes.
- Resend needs the `resend._domainkey` TXT record and the `send` MX and TXT records.

If the domain lapses and is renewed, Hosty may reset this zone, which takes down both the site and form emails.

Netlify redirects `www` to the apex, while `metadataBase`, `robots.ts` and `sitemap.ts` use `https://www.hidromembrana.cl`.

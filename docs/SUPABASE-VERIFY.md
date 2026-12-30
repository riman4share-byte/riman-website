# Supabase production verification — Riman Fashion

Run through this in the Supabase dashboard before client launch. No secret values in this file.

## 1. Migrations applied
- [ ] Every file in `supabase/migrations/` is applied to production (compare dashboard migration history), especially:
  - `20260727010000_restrict_profiles_rls.sql`
  - `20260915000001_lockdown_profiles_role.sql`
  - `20260915020000_checkout_integrity.sql`
  - `20260916000002_rental_overlap_exclusion.sql`
  - `20260916000005_orders_server_created_only.sql`
  - `20261001000000_settings_contact_admin_allowlist_form_limits.sql`

## 2. Row Level Security
- [ ] RLS enabled on every public table (products, orders, appointments, customers/profiles, reviews, wishlist, site_settings, gallery)
- [ ] Profiles: users read only their own row; role cannot be self-escalated
- [ ] Orders: browser/anon cannot insert; only service role (Edge Functions) creates orders
- [ ] Site settings: public read, admin-only write; phone = +971 50 808 4592, Instagram = @rimanfashion
- [ ] Storage buckets: public read only where intended; admin-only write except review photos (size/type limits + moderation)

## 3. Edge Functions deployed
- [ ] create-checkout, create-order, stripe-webhook, send-notification, process-outbox, virtual-tryon
- [ ] Secrets set (names only): Stripe secret + webhook secret, Resend key, Gemini key, Supabase service role (server only, never in frontend)
- [ ] process-outbox scheduled (cron) so notification emails actually send

## 4. Stripe
- [ ] Webhook endpoint points to stripe-webhook function; events include checkout.session.completed / payment_intent succeeded+failed
- [ ] One real small test checkout end-to-end: order row created, payment settled, email received, rental dates blocked

## 5. Auth
- [ ] Email confirmation on; redirect URLs = production domain
- [ ] Admin enrolled in authenticator app, then set `VITE_REQUIRE_ADMIN_MFA=true` in Cloudflare Pages env and redeploy
- [ ] Turnstile keys set if captcha enabled in Supabase Auth
- [ ] Only intended admin emails have admin role in profiles

## 6. Launch
- [ ] Custom domain connected + HTTPS
- [ ] Website link added to @rimanfashion bio
- [ ] Admin Settings phone/Instagram updated in database (code migration can then be removed)

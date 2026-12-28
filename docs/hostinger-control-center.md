# BisaBikinWeb Control Center — Hostinger integration

## Phase 1 (read-only)
- Standalone route: `/control-center/`
- Admin authentication: Supabase Auth + server-side `bbweb_admin_allowlist` check.
- Hostinger token: `HOSTINGER_API_TOKEN` in Supabase Edge Function Secrets only.
- Edge Function: `hostinger-control`
- Read endpoints:
  - `GET /api/domains/v1/portfolio`
  - `GET /api/hosting/v1/websites`
  - `GET /api/vps/v1/virtual-machines`
- Browser never receives the Hostinger token.
- Destructive or mutating actions are deliberately not implemented in phase 1.

## Deploy / configure
1. Confirm `HOSTINGER_API_TOKEN` exists in the selected Supabase project secrets. Never paste the token into source code or chat.
2. Deploy `supabase/functions/hostinger-control/index.ts` with JWT gateway verification disabled only because the function performs its own Supabase Auth user validation and checks `bbweb_admin_allowlist` on every request.
3. Keep `HOSTINGER_API_TOKEN` in Edge Function Secrets.
4. Build and publish GitHub Pages. The page is noindex and served at `https://bisabikinweb.site/control-center/`.
5. Test with an administrator account. If an endpoint is not enabled for the Hostinger account, its service card reports that endpoint error without hiding successful services.

## Phase 2 backlog
- DNS zone and snapshot views after endpoint/response validation.
- Domain expiry and hosting subscription metadata.
- Customer-to-resource mapping in a dedicated inventory schema.
- Billing and renewal reminders.
- VPS metrics and controlled operations with confirmation + audit log.

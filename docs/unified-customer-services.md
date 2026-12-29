# BisaBikinWeb unified customer services

## Current architecture
- Website checkout and website order state: \`bbweb-website-store\` + \`bbweb_website_orders\`.
- Website DOKU settlement: \`bbweb-website-doku-webhook\` + \`bbweb_website_payments\`.
- Standalone domain sales and registration: \`bbweb-domain-sales\`, \`bbweb-domain-doku-webhook\`, \`bbweb_domain_orders\`, \`bbweb_domain_payments\`.
- Website transactional email: \`bbweb_website_email_outbox\` + \`bbweb-website-email\`.
- Customer sign-in and merchandise account: existing \`/account/\` BuyerDashboard and \`bbweb-customer-api\`.
- Hostinger Control Center: \`/control-center/\`, currently admin-only and read-only.

## DNS Manager
The customer portal adds a Domain & DNS tab. Its server endpoint is \`bbweb-dns-manager\`.
The endpoint authenticates the Supabase user and checks ownership against paid, registered rows in \`bbweb_domain_orders\` or \`bbweb_website_orders\` before every DNS read or write.
Hostinger DNS endpoints used:
- GET \`/api/dns/v1/zones/{domain}\`
- POST \`/api/dns/v1/zones/{domain}/records\`
- PATCH \`/api/dns/v1/zones/{domain}/records\`
- DELETE \`/api/dns/v1/zones/{domain}\` with a specific name/type/content filter.

DNS changes are available only when the domain's active DNS zone is hosted at Hostinger. Domains using Cloudflare or another DNS provider need a separate provider integration. Never use broad delete or reset operations in the customer portal.

## Transactional email
All website order emails use the Hostinger mailbox for \`bussines@bisabikinweb.site\` as the sender. The worker requires \`HOSTINGER_MAIL_API_TOKEN\` and uses the configured official business mailbox ID. It does not fall back to a personal mailbox or a separate sales mailbox.

## Remaining integration work
1. Verify the production DOKU webhook configuration and payment status transitions.
2. Extend the notification outbox to standalone domain purchases, hosting/VPS activation, renewals, expiry and failures.
3. Connect domain registration and hosting/VPS provisioning jobs with retry and idempotency.
4. Add customer-facing domain, hosting and VPS service inventory views.
5. Verify Hostinger API token scopes and mailbox sender authorization in the live project.
6. Run sandbox checkout, webhook replay, DNS ownership, and email delivery tests before enabling production automation.

## Deployment
This branch is prepared for review. The new DNS Edge Function must be deployed to Supabase and the Pages frontend must be deployed after the pull request is merged. No real DNS changes or domain provisioning are triggered by build tests.

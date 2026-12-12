# Dens Export Indonesia website

Static bilingual (Indonesian/English) public website MVP for `https://densexportindonesia.bisabikinweb.site/`.

## Current MVP

- Corporate + B2B marketplace positioning.
- Public supplier/buyer/product category discovery with honest empty states (no fabricated companies, buyers, RFQs or metrics).
- Indonesian/English language switch.
- Community membership information: Rp10,000 one-time, no renewal.
- Responsive mobile navigation and directory category search/filter.
- SEO metadata, canonical URL, hreflang, Open Graph, Organization JSON-LD, robots.txt and sitemap.xml.

## Not connected yet

- DNS and hosting deployment for the subdomain.
- Real supplier/buyer records and submission workflow.
- WhatsApp invite URL and official contact details.
- Online payment gateway and payment webhook.
- Admin authentication, database, verification workflow and RFQ processing.

Do not advertise checkout, verification, buyer leads or matching as operational until the relevant backend and human review process are connected and tested.

## Deployment requirements

1. Publish this directory as the document root of a separate static hosting target for the subdomain, or copy its contents to the configured Hostinger subdomain document root.
2. Add DNS for `densexportindonesia.bisabikinweb.site` pointing to the selected hosting target. Keep the root BisaBikinWeb DNS records unchanged.
3. Enable HTTPS and verify the canonical URL, sitemap and robots.txt.
4. Add the new hostname to Search Console after deployment.

The current BisaBikinWeb GitHub Pages workflow publishes the main site build; this directory is source only and is not automatically deployed by that workflow.

## Next development phase

Use a dedicated Supabase project for Dens Export. Do not reuse unrelated business databases. Implement profiles, companies, products, buyer requests/RFQs, listing submissions, admin review, and payment records with Row Level Security. Keep service-role keys and payment secrets on the server only.


## GitHub Pages deployment package

The repository workflow now creates a separate `pages-dens` artifact for this site.
It contains this directory as the site root, adds the custom-domain `CNAME`
for `densexportindonesia.bisabikinweb.site`, and removes hosting directives that
GitHub Pages does not support.

The artifact is a deploy-ready static bundle, not an automatic production deployment.
The main repository's existing GitHub Pages custom domain belongs to
`bisabikinweb.site`; do not replace its CNAME with the Dens Export hostname.
Publish the `pages-dens` bundle to a separate hosting target for the Dens Export
subdomain, then configure that hostname's DNS and HTTPS at the chosen provider.

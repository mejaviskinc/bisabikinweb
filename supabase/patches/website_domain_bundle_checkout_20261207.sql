-- Combined domain + website checkout snapshots.
-- Applied to production on 2026-12-07.
alter table public.bbweb_website_orders
  add column if not exists domain_hostinger_item_id text,
  add column if not exists domain_tld text,
  add column if not exists domain_sale_price bigint,
  add column if not exists domain_registration_years smallint,
  add column if not exists domain_registrant jsonb not null default '{}'::jsonb,
  add column if not exists domain_fulfillment_order_id uuid,
  add column if not exists order_total_breakdown jsonb not null default '{}'::jsonb;

alter table public.bbweb_domain_orders
  add column if not exists source_website_order_id uuid references public.bbweb_website_orders(id) on delete set null;

create unique index if not exists bbweb_domain_orders_source_website_order_uidx
  on public.bbweb_domain_orders(source_website_order_id);

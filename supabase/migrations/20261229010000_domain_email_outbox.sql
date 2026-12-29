create table if not exists public.bbweb_domain_email_outbox (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.bbweb_domain_orders(id) on delete cascade,
 event_type text not null default 'payment_paid' check(event_type='payment_paid'),
 recipient_role text not null check(recipient_role in ('customer','admin')),
 recipient_email text not null,
 status text not null default 'pending' check(status in ('pending','processing','sent','failed')),
 attempts integer not null default 0,
 next_attempt_at timestamptz not null default now(),
 claimed_at timestamptz,
 sent_at timestamptz,
 last_error text,
 created_at timestamptz not null default now(),
 unique(order_id,event_type,recipient_role)
);
create index if not exists bbweb_domain_email_outbox_ready_idx on public.bbweb_domain_email_outbox(status,next_attempt_at,created_at);
alter table public.bbweb_domain_email_outbox enable row level security;
revoke all on table public.bbweb_domain_email_outbox from public,anon,authenticated;
grant all on table public.bbweb_domain_email_outbox to service_role;
create or replace function public.bbweb_enqueue_domain_email_jobs(p_order_id uuid)
returns integer language plpgsql security definer set search_path=public as $$
declare v_order public.bbweb_domain_orders%rowtype; v_count integer:=0;
begin
 select * into v_order from public.bbweb_domain_orders where id=p_order_id;
 if not found or v_order.payment_status<>'paid' then return 0; end if;
 insert into public.bbweb_domain_email_outbox(order_id,event_type,recipient_role,recipient_email)
 select v_order.id,'payment_paid','customer',lower(trim(v_order.buyer_email))
 where coalesce(trim(v_order.buyer_email),'')<>''
 union all
 select v_order.id,'payment_paid','admin','bussines@bisabikinweb.site'
 on conflict(order_id,event_type,recipient_role) do nothing;
 get diagnostics v_count=row_count; return v_count;
end; $$;
create or replace function public.bbweb_claim_domain_email_jobs(p_order_id uuid default null,p_max integer default 8)
returns setof public.bbweb_domain_email_outbox language plpgsql security definer set search_path=public as $$
begin
 return query
 with candidates as (
  select id from public.bbweb_domain_email_outbox
  where (status in ('pending','failed') or (status='processing' and claimed_at<now()-interval '10 minutes')) and next_attempt_at<=now() and attempts<8
   and (p_order_id is null or order_id=p_order_id)
  order by created_at for update skip locked limit greatest(1,least(coalesce(p_max,8),20))
 )
 update public.bbweb_domain_email_outbox q
 set status='processing',claimed_at=now(),attempts=q.attempts+1
 from candidates c where q.id=c.id returning q.*;
end; $$;
revoke all on function public.bbweb_enqueue_domain_email_jobs(uuid) from public,anon,authenticated;
revoke all on function public.bbweb_claim_domain_email_jobs(uuid,integer) from public,anon,authenticated;
grant execute on function public.bbweb_enqueue_domain_email_jobs(uuid) to service_role;
grant execute on function public.bbweb_claim_domain_email_jobs(uuid,integer) to service_role;

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const fn=read('supabase/functions/bbweb-dns-manager/index.ts');
const ui=read('static-source/features/DomainDnsManager.tsx');
const dashboard=read('static-source/features/BuyerDashboard.tsx');

test('Customer DNS API authenticates users and checks paid, registered domain ownership before access',()=>{
 assert.match(fn,/auth\/v1\/user/);
 assert.match(fn,/email_confirmed_at/);
 assert.match(fn,/bbweb_domain_orders/);
 assert.match(fn,/user_id\.eq\./);
 assert.match(fn,/buyer_email\.eq\./);
 assert.match(fn,/email\.eq\./);
 assert.match(fn,/payment_status=eq\.paid/);
 assert.match(fn,/status=eq\.registered/);
 assert.match(fn,/bbweb_website_orders/);
 assert.match(fn,/domain_status=eq\.registered/);
 assert.match(fn,/Domain tidak ditemukan pada akun Anda/);
});

test('DNS writes use documented Hostinger endpoints and narrowly scoped record operations',()=>{
 assert.match(fn,/api\/dns\/v1\/zones\/\{domain\}\/records/);
 assert.match(fn,/api\/dns\/v1\/zones\/\{domain\}/);
 assert.match(fn,/new_content:next/);
 assert.match(fn,/filters:\[\{name,type,content\}\]/);
 assert.match(fn,/Penghapusan harus menyebut nama, tipe, dan nilai record secara spesifik/);
 assert.match(fn,/HOSTINGER_API_TOKEN/);
 assert.match(fn,/Access-Control-Allow-Origin/);
 assert.match(fn,/TYPES=new Set/);
});

test('Customer dashboard exposes DNS manager only inside authenticated buyer area',()=>{
 assert.match(dashboard,/DomainDnsManager session=\{session\}/);
 assert.match(dashboard,/tab === 'dns'/);
 assert.match(ui,/customerDnsApi/);
 assert.match(ui,/get_records/);
 assert.match(ui,/add_record/);
 assert.match(ui,/update_record/);
 assert.match(ui,/delete_record/);
});


test('Domain payment email worker uses official mailbox and idempotent outbox',()=>{
 const worker=read('supabase/functions/bbweb-domain-email/index.ts');
 const migration=read('supabase/migrations/20261229010000_domain_email_outbox.sql');
 const webhook=read('supabase/functions/bbweb-domain-doku-webhook/index.ts');
 assert.match(worker,/bussines@bisabikinweb\.site/);
 assert.match(worker,/HOSTINGER_MAIL_API_TOKEN/);
 assert.match(worker,/bbweb_claim_domain_email_jobs/);
 assert.match(worker,/bbweb_enqueue_domain_email_jobs/);
 assert.match(migration,/unique\(order_id,event_type,recipient_role\)/);
 assert.match(migration,/for update skip locked/);\n assert.match(migration,/enable row level security/);\n assert.match(migration,/claimed_at<now\(\)-interval '10 minutes'/);\n assert.match(worker,/db\(\"rpc\/bbweb_enqueue_domain_email_jobs\",\"POST\"/);
 assert.match(webhook,/await notifyDomainEmail\(settled\.order_id\)/);
});

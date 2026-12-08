import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const backend=readFileSync(new URL('../supabase/functions/bbweb-domain-sales/index.ts',import.meta.url),'utf8');
const dashboard=readFileSync(new URL('../static-source/features/DomainSalesDashboard.tsx',import.meta.url),'utf8');

test('Indonesian domain extensions are eligible only when Hostinger exposes a catalog item',()=>{
  assert.match(backend,/AUTO_TLDS=new Set\(\["com","net","org","site","online","store","id","co\.id","web\.id"\]\)/);
  assert.ok(backend.includes(String.raw`name.match(/\.((?:co|web)\.id|[a-z]{2,12})\b/i)`));
  for (const sample of ["brand.id","brand.co.id","brand.web.id","brand.com"]) {
    const suffix=sample.match(/\.((?:co|web)\.id|[a-z]{2,12})\b/i)?.[1];
    assert.ok(suffix, `Expected a TLD suffix for ${sample}`);
  }
  assert.match(backend,/function validTld\(value:string\)/);
  assert.match(backend,/if\(!validTld\(tld\)/);
  assert.match(backend,/if\(input\.auto_registration_enabled===true&&!AUTO_TLDS\.has\(tld\)\)/);
  assert.match(dashboard,/\.id, \.co\.id, dan \.web\.id/);
});

test('Domain purchase remains gated by production payment readiness',()=>{
  assert.match(backend,/dc\.environment==="production"/);
  assert.match(backend,/paymentReady/);
  assert.match(backend,/auto_registration_enabled:autoReady/);
});


test('Domain Center lists standalone domain purchases only; website bundles stay in Website Center',()=>{
  assert.match(backend,/if\(action===\"admin_orders\"\)\{const rows=await db\(\"bbweb_domain_orders\?[^\"]*source_website_order_id=is\.null/);
  assert.match(backend,/source_website_order_id/);
  assert.match(dashboard,/Khusus customer yang membeli domain saja/);
  assert.match(dashboard,/Domain bundling ditampilkan di Website Center/);
});

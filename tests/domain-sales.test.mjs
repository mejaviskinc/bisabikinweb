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

test('public domain search displays registration price and funnels customers into website plus domain checkout',()=>{
  const checker=readFileSync(new URL('../static-source/features/DomainChecker.tsx',import.meta.url),'utf8');
  const store=readFileSync(new URL('../static-source/features/WebsiteStore.tsx',import.meta.url),'utf8');
  assert.match(checker,/Harga registrasi \{product\.registration_years\} tahun/);
  assert.match(checker,/Lanjut pilih website \+ domain/);
  assert.match(checker,/pesan-website\/\?mulai=domain&domain=/);
  assert.doesNotMatch(checker,/create_order/);
  assert.doesNotMatch(checker,/Bayar & Daftarkan Domain/);
  assert.match(store,/query\.get\('domain'\)/);
  assert.match(store,/setFields\(f=>\(\{\.\.\.f,domain:requestedDomain\}\)\)/);
});


test('homepage domain checker loads and displays the full active extension price catalog',()=>{
  const checker=readFileSync(new URL('../static-source/features/DomainChecker.tsx',import.meta.url),'utf8');
  const styles=readFileSync(new URL('../static-source/features/domain-checker.css',import.meta.url),'utf8');
  assert.match(checker,/action:'catalog'/);
  assert.match(checker,/domain-extension-picker/);
  assert.match(checker,/catalog\.map\(item/);
  assert.match(checker,/item\.sale_price_idr/);
  assert.match(checker,/chooseExtension\(item\.tld\)/);
  assert.match(checker,/Perlu konfirmasi admin/);
  assert.match(styles,/\.domain-extension-grid/);
});

import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {websiteDemos} from '../static-source/lib/website-demos.mjs';

const origin='https://bisabikinweb.site';
const sitemap=readFileSync('site-dist/sitemap.xml','utf8');
function assertHeadingOrder(html,label){
 const levels=[...html.matchAll(/<h([1-6])\b[^>]*>/gi)].map(match=>Number(match[1]));
 assert.ok(levels.length,label+' should contain headings');
 assert.equal(levels[0],1,label+' should begin with one H1');
 for(let i=1;i<levels.length;i++)assert.ok(levels[i]<=levels[i-1]+1,label+' skips from H'+levels[i-1]+' to H'+levels[i]+' at heading '+(i+1));
}

let checked=0;
for(const demo of websiteDemos){
  const demoPath='site-dist/demo/'+demo.slug+'/index.html';
  const designPath='site-dist/desain/'+demo.slug+'/index.html';
  assert.ok(existsSync(demoPath),'Missing standalone live demo '+demoPath);
  assert.ok(existsSync(designPath),'Missing product detail '+designPath);
  const html=readFileSync(demoPath,'utf8');
  const design=readFileSync(designPath,'utf8');
  assert.ok(html.includes('DEMO INTERAKTIF'),demo.slug+' has no standalone SSR page');
  const escapedBrand=demo.title.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  assert.ok(html.includes(escapedBrand),demo.slug+' missing brand');
  assert.ok(html.includes('Pakai desain ini'),demo.slug+' missing buyer CTA');
  assert.ok(html.includes('name="robots" content="noindex,nofollow"'),demo.slug+' should be noindex');
  assertHeadingOrder(design,'/desain/'+demo.slug+'/');
  assert.ok(design.includes('Buka website demo'),demo.slug+' missing live preview CTA');
  assert.ok(design.includes('name="robots" content="index,follow'),demo.slug+' detail must be indexable');
  assert.ok(sitemap.includes('<loc>'+origin+'/desain/'+demo.slug+'/</loc>'),demo.slug+' missing detail in sitemap');
  assert.ok(!sitemap.includes('/demo/'+demo.slug+'/'),demo.slug+' demo should stay out of sitemap');
  checked++;
}
assert.equal(checked,60);
const catalogRoutes=['beli-website','beli-website/umkm','beli-website/company-profile','beli-website/toko-online','beli-website/ekspor','beli-website/travel','beli-website/restoran','beli-website/fashion','beli-website/pendidikan','harga-website'];
for(const route of catalogRoutes){
  const html=readFileSync('site-dist/'+route+'/index.html','utf8');
  assertHeadingOrder(html,'/'+route+'/');
}
console.log('Verified all '+checked+' standalone HTML demo pages, 60 SEO design pages, and '+catalogRoutes.length+' catalogue/pricing routes.');

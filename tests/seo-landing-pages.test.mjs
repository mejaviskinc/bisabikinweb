import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {keywordPages} from '../static-source/lib/seo-solutions.mjs';
import {seoStories} from '../static-source/lib/seo-story-content.mjs';
import {geoGuideArticles} from '../static-source/lib/geo-guides.mjs';
import {SEO_DESIGN_TOTAL,seoPageDesign,HERO_LAYOUTS,STORY_LAYOUTS,CARD_LAYOUTS} from '../static-source/lib/seo-page-design.mjs';
assert.equal(SEO_DESIGN_TOTAL,600,'Must have 600 combinations');
assert.equal(HERO_LAYOUTS*STORY_LAYOUTS*CARD_LAYOUTS,600);
const signatures=keywordPages.map(page=>seoPageDesign(page).signature);
assert.equal(new Set(signatures).size,600,'Every SEO page must have unique visual layout combination');
assert.equal(seoStories.length,600,'600 individual stories required');
for(const field of ['title','scene','challenge','pivot','signature','result','question'])assert.equal(new Set(seoStories.map(s=>s[field])).size,600,'Duplicate story component: '+field);
const host='https://bisabikinweb.site';
assert.equal(keywordPages.length,600);
assert.equal(new Set(keywordPages.map(page=>page.path)).size,600);
const sitemap=await readFile('site-dist/sitemap.xml','utf8');
assert.ok(sitemap.includes('<loc>'+host+'/solusi/</loc>'),'Hub sitemap');
const index=await readFile('site-dist/solusi/index.html','utf8');
assert.ok(index.includes('Temukan website yang')&&index.includes('Cari solusi website'));
assert.ok(!/href="\/solusi\/\d{3}-/.test(index),'Hub must link to primary destinations, not legacy briefs');
for(const target of new Set(keywordPages.map(page=>page.target)))assert.ok(index.includes('href="'+target+'"'),'Primary destination missing from hub: '+target);
assert.ok(index.includes('href="'+keywordPages[0].target+'"'));
for(const page of keywordPages){
 const file='site-dist'+page.path+'/index.html';
 assert.ok((await stat(file)).size>3500,'Page missing: '+file);
 const html=await readFile(file,'utf8');
 const design=seoPageDesign(page);
 assert.ok(html.includes('data-seo-id="'+String(page.id).padStart(3,'0')+'"'),'Page visual identity missing');
 assert.ok(html.includes('data-hero="'+design.hero+'"'),'Hero layout marker missing');
 assert.ok(html.includes('data-story="'+design.story+'"'),'Story layout marker missing');
 assert.ok(html.includes('data-cards="'+design.cards+'"'),'Cards layout marker missing');
 assert.ok(html.includes('data-design="'+design.signature+'"'),'Unique composite fingerprint missing');
 assert.ok(html.includes('VISUAL CODE'),'Page-specific geometric artwork missing');
 assert.ok(html.includes('site-header')&&html.includes('footer-links'),'Shared BisaBikinWeb brand shell was removed');
 assert.ok(html.includes('name="robots" content="noindex,nofollow"'),'Draft should noindex: '+file);
 assert.ok(html.includes('<title>'+page.keyword[0].toUpperCase()+page.keyword.slice(1)+' | BisaBikinWeb.id</title>'),'Wrong title: '+file);
 assert.ok(html.includes('href="'+page.target+'"'),'Canonical service link missing: '+file);
 assert.ok(html.includes('Checklist sebelum memesan website'),'Helpful planning content missing: '+file);
 const story=seoStories[page.id-1];
 assert.equal(story.id,page.id,'Wrong story for '+file);
 assert.ok(html.includes('skenario ilustratif, bukan pengalaman klien'),'Disclosure missing in '+file);
 assert.ok(html.includes('CIRI KHAS HALAMAN INI'),'Story identity missing in '+file);
 for(const field of ['title','scene','challenge','pivot','signature','result','question'])
  assert.ok(html.includes(story[field]),'Missing unique story '+field+' in '+file);
 assert.ok(html.includes('href="/solusi/"'),'Hub breadcrumb missing: '+file);
 assert.ok(!sitemap.includes('<loc>'+host+page.path+'/</loc>'),'Draft indexed too early: '+file);
}
console.log('600 unique professional consultation pages, indexed hub, draft noindex and links verified.');

const newGuideIds=["google-crawling-indexing-ranking","sitemap-robots-canonical-perbedaan","domain-bisnis-registrant-renewal-dns","email-domain-bisnis-spf-dkim-dmarc","checklist-sebelum-website-bisnis-diluncurkan","cms-atau-custom-web-app-panduan-memilih","redesign-website-tanpa-kehilangan-seo","shared-vps-cloud-hosting-untuk-website"];
for(const id of newGuideIds){
 const guide=geoGuideArticles.find(item=>item.id===id);
 assert.ok(guide,'Missing editorial SEO guide data: '+id);
 const file='site-dist/artikel/'+id+'/index.html';
 assert.ok((await stat(file)).size>3500,'Editorial SEO guide output missing: '+file);
 const html=await readFile(file,'utf8');
 assert.ok(html.includes('<meta name="robots" content="index,follow'),'Editorial SEO guide must pass indexability gate: '+id);
 assert.ok(html.includes('<link rel="canonical" href="https://bisabikinweb.site/artikel/'+id+'/"'),'Editorial SEO guide canonical missing: '+id);
 assert.ok(sitemap.includes('<loc>https://bisabikinweb.site/artikel/'+id+'/</loc>'),'Editorial SEO guide missing from sitemap: '+id);
 assert.ok(html.includes('<h1>')&&html.includes(guide.title),'Editorial SEO guide heading missing: '+id);
}
console.log('Editorial SEO batch: '+newGuideIds.length+' informative guides passed indexability, canonical, sitemap and output checks.');

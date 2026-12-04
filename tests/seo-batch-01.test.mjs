import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {serviceSeoById} from '../static-source/lib/service-seo.mjs';
import {industryPages} from '../static-source/lib/industry-pages.mjs';

const origin='https://bisabikinweb.site';
const brand='BisaBikinWeb Indonesia';
const esc=value=>String(value).replace(/[&<>\"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;','\\'':'&#39;'}[char]));
const serviceIds=['landing-page','company-profile','ecommerce','portfolio','custom-website','all-in-one','maintenance'];
const paths=[...serviceIds.map(id=>'/jasa/'+id),...industryPages.map(page=>page.path)];
assert.equal(paths.length,10,'SEO batch 01 must contain exactly ten landing pages');
assert.equal(new Set(paths).size,10,'SEO batch 01 URLs must be unique');
const sitemap=await readFile('site-dist/sitemap.xml','utf8');
for(const id of serviceIds){
 const path='/jasa/'+id;
 const seo=serviceSeoById[id];
 assert.ok(seo,'Missing service SEO metadata: '+id);
 const html=await readFile('site-dist'+path+'/index.html','utf8');
 const title=seo.title.toLowerCase().includes('bisabikinweb')?seo.title:seo.title+' | '+brand;
 assert.ok(html.includes('<title>'+esc(title)+'</title>'),'Unexpected title: '+path);
 assert.ok(html.includes('<meta name="description" content="'+seo.description.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"/>'),'Unexpected description: '+path);
 assert.ok(html.includes('<meta name="robots" content="index,follow'),'Service page must be indexable: '+path);
 assert.ok(html.includes('<link rel="canonical" href="'+origin+path+'/"/>'),'Canonical missing: '+path);
 assert.ok(sitemap.includes('<loc>'+origin+path+'/</loc>'),'Sitemap URL missing: '+path);
}
for(const page of industryPages){
 const path=page.path;
 const html=await readFile('site-dist'+path+'/index.html','utf8');
 const title=page.title.toLowerCase().includes('bisabikinweb')?page.title:page.title+' | '+brand;
 assert.ok(html.includes('<title>'+title+'</title>'),'Unexpected title: '+path);
 assert.ok(html.includes('<meta name="description" content="'+page.description.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"/>'),'Unexpected description: '+path);
 assert.ok(html.includes('<meta name="robots" content="index,follow'),'Industry page must be indexable: '+path);
 assert.ok(html.includes('<link rel="canonical" href="'+origin+path+'/"/>'),'Canonical missing: '+path);
 assert.ok(sitemap.includes('<loc>'+origin+path+'/</loc>'),'Sitemap URL missing: '+path);
}
console.log('SEO batch 01: 10 commercial service and industry pages passed title, description, canonical, indexability, and sitemap checks.');

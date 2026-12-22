import assert from 'node:assert/strict';
import {serviceSeoById} from '../static-source/lib/service-seo.mjs';
import {geoGuideArticles} from '../static-source/lib/geo-guides.mjs';
import {readFile} from 'node:fs/promises';

const origin='https://bisabikinweb.site';
const indexable=['','jasa','wilayah','harga','portfolio','partner','merch','tentang','perusahaan/pt-ghazali-digital-indonesia','kontak','artikel','berita','redaksi','privacy','terms','refund','shipping'];
const privateRoutes=['admin','admin/iklan','admin/sellers','admin/payments','seller','account','cart','checkout','track-order','layanan-digital'];
const getHtml=route=>readFile('site-dist/'+(route?route+'/':'')+'index.html','utf8');
const legacyEnglishLanding=await readFile('site-dist/en/jasa/landing-page/index.html','utf8');
assert.match(legacyEnglishLanding,/<meta name="robots" content="noindex,follow">/,'Retired English URL must not be indexed as a duplicate.');
assert.match(legacyEnglishLanding,/<link rel="canonical" href="https:\/\/bisabikinweb\.site\/jasa\/landing-page\/">/,'Retired English URL must canonicalize to the live Indonesian service page.');
assert.match(legacyEnglishLanding,/<meta http-equiv="refresh" content="0;url=https:\/\/bisabikinweb\.site\/jasa\/landing-page\/">/,'Retired English URL must redirect visitors to the live service page.');
const first=(html,re)=>html.match(re)?.[1]||'';
const scripts=html=>[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>{const value=JSON.parse(m[1]);return Array.isArray(value['@graph'])?value['@graph']: [value]});
function assertHeadingOrder(html,label){
 const levels=[...html.matchAll(/<h([1-6])\b[^>]*>/gi)].map(match=>Number(match[1]));
 assert.ok(levels.length,label+' should contain headings');
 assert.equal(levels[0],1,label+' should begin with one H1');
 for(let i=1;i<levels.length;i++)assert.ok(levels[i]<=levels[i-1]+1,label+' skips from H'+levels[i-1]+' to H'+levels[i]+' at heading '+(i+1));
}
const titleSet=new Set(),descriptionSet=new Set();

// Jalur pencarian dari homepage harus menuju halaman layanan utama yang indexable.
const searchIntentTargets=[
 '/jasa/','/jasa/company-profile/','/jasa/landing-page/',
 '/jasa/ecommerce/','/jasa/kelola-instagram/','/harga/','/portfolio/','/wilayah/'
];
const homeMarkup=await getHtml('');
assert.equal(first(homeMarkup,/<title>([^<]+)<\/title>/),'Jasa Pembuatan Website | BisaBikinWeb Indonesia','Homepage title should stay within the recommended 60-character limit');
assert.ok(first(homeMarkup,/<meta name="description" content="([^"]+)"/).length<=155,'Homepage description should stay within 155 characters');
assert.ok(homeMarkup.includes('hreflang="id-ID"')&&homeMarkup.includes('hreflang="x-default"'),'Indexable pages need Indonesian and x-default alternates');
const homeSchemas=scripts(homeMarkup);
assert.ok(homeSchemas.some(schema=>schema['@type']==='ProfessionalService'&&schema.areaServed?.name==='Indonesia'),'Homepage needs a nationwide ProfessionalService schema');
assert.ok(homeSchemas.some(schema=>schema['@type']==='FAQPage'),'Homepage FAQ schema must be included in the graph');
for(const target of searchIntentTargets){
 assert.ok(homeMarkup.includes('href="'+target+'"'),'Homepage should link directly to '+target);
}
assert.match(homeMarkup,/<h2 id="sitelinks-title">Jasa bikin website untuk kebutuhan bisnismu\.<\/h2>/);
const serviceMarkup=await getHtml('jasa');
assert.match(serviceMarkup,/jasa pembuatan website untuk bisnis/i);
assert.match(first(serviceMarkup,/<meta name="description" content="([^"]+)"/),/Paket mulai Rp1,49 juta/,'Service hub snippet should expose a concrete starting price.');
const priceMarkup=await getHtml('harga');
assert.equal(first(priceMarkup,/<title>([^<]+)<\/title>/),'Harga Jasa Pembuatan Website | BisaBikinWeb Indonesia','Pricing title should match commercial search intent.');
assert.match(first(priceMarkup,/<meta name="description" content="([^"]+)"/),/mulai Rp1,49 juta/,'Pricing snippet should expose the starting package price.');
assert.ok(priceMarkup.includes('Harga paket mulai'),'Pricing page should answer package price intent directly.');
for(const amount of ['1.490.000','3.490.000','6.990.000','12.500.000'])assert.ok(priceMarkup.includes(amount),'Pricing page is missing package price '+amount);
assert.ok(priceMarkup.includes('untuk landing page')&&priceMarkup.includes('untuk company profile')&&priceMarkup.includes('untuk toko online')&&priceMarkup.includes('untuk web app custom.'),'Pricing page should map each price to its package type.');
const partnerMarkup=await getHtml('partner');
assert.match(partnerMarkup,/<h1>Ekosistem digital untuk/,'Partner page should use the native site shell and render a descriptive H1.');
assert.match(partnerMarkup,/Produk Partner/,'Partner page should render its product catalogue.');
assert.match(partnerMarkup,/Cari Domain|Lihat Hosting|Lihat VPS|Lihat Email/,'Partner page should expose product actions.');
assert.ok(partnerMarkup.includes('href="/partner/"'),'Partner navigation should use the canonical native route.');
const maintenanceMarkup=await getHtml('jasa/maintenance');
assert.equal(first(maintenanceMarkup,/<title>([^<]+)<\/title>/),'Jasa Maintenance Website Rp299 Ribu | BisaBikinWeb','Maintenance page title should match commercial search intent and include the site brand.');
assert.ok(first(maintenanceMarkup,/<title>([^<]+)<\/title>/).length<=60,'Maintenance page title should stay within the recommended title length.');
const maintenanceDescription=first(maintenanceMarkup,/<meta name="description" content="([^"]+)"/);
assert.ok(maintenanceDescription.length>=55&&maintenanceDescription.length<=155,'Maintenance page description should be concise and useful.');
assert.match(maintenanceMarkup,/Apa saja yang termasuk dalam maintenance website\?/,'Maintenance page should answer scope questions.');
assert.match(maintenanceMarkup,/Redesign, migrasi, penambahan fitur/,'Maintenance page should explain what is outside routine scope.');
assert.match(maintenanceMarkup,/Backup baru dapat diandalkan setelah proses restore diuji/,'Maintenance page should explain backup recovery limits.');
assert.match(maintenanceMarkup,/299\.000/,'Maintenance page should show the current Website Care price.');
assert.match(maintenanceMarkup,/699\.000/,'Maintenance page should show the current Business Care price.');
assert.match(maintenanceMarkup,/maksimal 1 jam\/bulan/,'Website Care support limit should be explicit.');
assert.match(maintenanceMarkup,/maksimal 3 jam\/bulan/,'Business Care content-update limit should be explicit.');
assert.ok(maintenanceMarkup.includes('href="/artikel/checklist-memilih-jasa-pembuatan-website/"'),'Maintenance page should link to the published, indexable website-vendor guide.');
assert.match(serviceMarkup,/<h1>Jasa pembuatan website<br\s*\/?><em>|<h1>Jasa pembuatan website<br\s*\/?>untuk <em>/,'Service hub should have a descriptive commercial H1');
const landingPageMarkup=await getHtml('jasa/landing-page');
assert.match(landingPageMarkup,/Apa yang perlu disiapkan sebelum membuat landing page\\?/,'Landing page should explain what a buyer must prepare.');
assert.match(landingPageMarkup,/Apa perbedaan landing page dengan website company profile\\?/,'Landing page should clarify when a focused campaign page is more suitable than a company profile.');
assert.match(landingPageMarkup,/Apakah pembuatan landing page sudah termasuk iklan dan jaminan penjualan\\?/,'Landing page should distinguish page development from ad spend and avoid conversion guarantees.');
assert.ok(landingPageMarkup.includes('Jawaban sebelum membuat landing page'),'Landing-page FAQ heading must match the service.');
const companyMarkup=await getHtml('perusahaan/pt-ghazali-digital-indonesia');
assert.match(companyMarkup,/<title>Profil PT Ghazali Digital Indonesia/);
assert.match(companyMarkup,/<h1>PT GHAZALI<br\s*\/?><span|<h1>PT GHAZALI/);
assert.match(companyMarkup,/Bondan Bani Ghazali/,'Company page must identify the founder');
assert.match(companyMarkup,/Toko Online &amp; Sistem Pemesanan|Toko Online & Sistem Pemesanan/);
assert.match(companyMarkup,/SEO dan Optimasi GEO/);
assert.match(companyMarkup,/Jl Jogja Purworejo km 5/);
const companySchemas=scripts(companyMarkup);
assert.ok(companySchemas.some(schema=>schema['@type']==='Corporation'&&schema.legalName==='PT GHAZALI DIGITAL INDONESIA'&&schema.founder?.name==='Bondan Bani Ghazali'),'Company page needs Corporation and founder structured data');
const contactMarkup=await getHtml('kontak');
assert.match(contactMarkup,/<h1>Konsultasi pembuatan/,'Contact page should have a descriptive H1');
assert.match(contactMarkup,/perkiraan anggaran, dan target waktu/,'Contact page should explain what to prepare');
assert.match(contactMarkup,/href="\/harga\/">pelajari paket dan biaya/,'Contact page should link to pricing');
const instagramMarkup=await getHtml('jasa/kelola-instagram');
assert.match(instagramMarkup,/<title>Jasa Kelola Instagram Bulanan untuk UMKM &amp; Brand/);
assert.match(instagramMarkup,/<meta name="robots" content="index,follow/);
assert.match(instagramMarkup,/<h1[^>]*id="ig-hero-title"/,'Instagram page must render its main heading');
for(const packageName of ['Starter','Growth','Premium'])assert.ok(instagramMarkup.includes('Pilih paket '+packageName),'Instagram page must show a working CTA for '+packageName);
for(const price of ['1.290.000','2.490.000','3.990.000'])assert.ok(instagramMarkup.includes(price),'Instagram package price missing: '+price);
assert.ok(instagramMarkup.includes('META ADS MANAGEMENT'),'Instagram page must explain optional Meta Ads management');
assert.ok(instagramMarkup.includes('https://wa.me/'),'Instagram page must provide a consultation destination');


const sitemap=await readFile('site-dist/sitemap.xml','utf8');
const locations=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.equal(new Set(locations).size,locations.length,'Sitemap contains duplicate URLs');
assert.ok(!locations.includes(origin+'/domain/order/'),'Domain order checkout must stay out of the public sitemap because it is noindex.');
assert.ok(locations.every(url=>url.startsWith(origin+'/')),'Sitemap must not include other hosts');
const indexedLocations=new Set(locations);
const nationalPage=await getHtml('jasa-bikin-web-indonesia');
assert.equal(first(nationalPage,/<title>([^<]+)<\/title>/),'Jasa Bikin Web Indonesia | BisaBikinWeb Indonesia','National service landing title must match its buying intent.');
assert.match(first(nationalPage,/<meta name="description" content="([^"]+)"/),/Paket mulai Rp1,49 juta/,'National service snippet should expose the verified starting package price.');
assert.match(nationalPage,/<h1>Jasa Bikin Web Indonesia untuk/,'National service page must render its dedicated H1.');
assert.match(nationalPage,/Paket pembuatan website tersedia mulai Rp1\.490\.000/,'National service FAQ must answer price intent with the current entry package.');
assert.ok(nationalPage.includes('href="/harga/"'),'National service page must link to the detailed pricing page.');
assert.ok(nationalPage.includes('href="/kontak/?estimate='),'National service page must provide a consultation route.');
assert.ok(scripts(nationalPage).some(schema=>schema['@type']==='Service'),'National service page must publish one matching Service entity.');
const nationalServiceSchema=scripts(nationalPage).find(schema=>schema['@type']==='Service');
assert.deepEqual(nationalServiceSchema.areaServed,{'@type':'Country',name:'Indonesia'},'National service schema must not claim worldwide service coverage.');
assert.ok(indexedLocations.has(origin+'/jasa-bikin-web-indonesia/'),'National service page must be present in the generated sitemap.');

for(const route of indexable){
 const html=await getHtml(route);
 if(['jasa','portfolio','artikel','berita'].includes(route))assertHeadingOrder(html,route);
 const url=origin+'/'+(route?route+'/':'');
 const title=first(html,/<title>([^<]+)<\/title>/);
 const description=first(html,/<meta name="description" content="([^"]+)"/);
 const canonical=[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1]);
 const robots=first(html,/<meta name="robots" content="([^"]+)"/);
 assert.ok(title.length>15,route+' has a weak or empty title');
 assert.ok(description.length>=55,route+' has a weak or empty meta description');
 assert.ok(!titleSet.has(title),route+' repeats another core menu title');
 assert.ok(!descriptionSet.has(description),route+' repeats another core menu description');
 titleSet.add(title);descriptionSet.add(description);
 assert.equal(canonical.length,1,route+' must have exactly one canonical');
 assert.equal(canonical[0],url,route+' must self-canonicalize');
 assert.ok(!robots.includes('noindex'),route+' should be indexable');
 assert.ok(indexedLocations.has(url),route+' missing from sitemap');
 const schemas=scripts(html);
 assert.equal(schemas.filter(s=>s['@type']==='WebPage'||s['@type']==='CollectionPage').length,1,route+' needs one WebPage or CollectionPage');
 assert.ok(schemas.every(s=>s['@context']==='https://schema.org'),route+' has invalid JSON-LD context');
 assert.ok(schemas.filter(s=>s['@type']==='Organization').length<2,route+' repeats Organization markup');
 assert.ok(schemas.filter(s=>s['@type']==='WebSite').length<2,route+' repeats WebSite markup');
 if(route){
  const breadcrumb=schemas.find(s=>s['@type']==='BreadcrumbList');
  assert.ok(breadcrumb,route+' missing BreadcrumbList');
  assert.equal(breadcrumb.itemListElement[0].item,origin+'/');
  assert.equal(breadcrumb.itemListElement.at(-1).item,url);
 }
}
for(const route of privateRoutes){
 const html=await getHtml(route);
 assert.match(html,/<meta name="robots" content="noindex,nofollow"/,route+' needs noindex');
 assert.ok(!html.includes('rel="canonical"'),route+' must not send conflicting canonical');
 assert.ok(!indexedLocations.has(origin+'/'+route+'/'),route+' must not be in sitemap');
 assert.equal(scripts(html).length,0,route+' must not publish marketing/organization schema');
}
const editorialIndexMarkup=await getHtml('artikel');
const {seoPages20261216}=await import('../static-source/lib/seo-pages-20261216.mjs');
const {seoPages20261216b}=await import('../static-source/lib/seo-pages-20261216b.mjs');
const featuredSeoGuides=[...seoPages20261216,...seoPages20261216b];
for(const guide of featuredSeoGuides){
 const route='artikel/'+guide.id;
 const url=origin+'/'+route+'/';
 const html=await getHtml(route);
 assert.ok(editorialIndexMarkup.includes('href="/artikel/'+guide.id+'/'+'"'),guide.id+' must be linked from the initial server-rendered education index');
 assert.ok(indexedLocations.has(url),guide.id+' must be included in the canonical sitemap');
 assert.equal(first(html,/<link rel="canonical" href="([^"]+)"/),url,guide.id+' must self-canonicalize');
 assert.match(first(html,/<meta name="robots" content="([^"]+)"/),/^index,follow/,guide.id+' must pass the editorial indexability gate');
 assert.ok(first(html,/<meta name="description" content="([^"]+)"/).length>=55,guide.id+' needs a useful unique meta description');
 assert.ok(html.includes('Pertanyaan yang sering diajukan'),guide.id+' needs a visible FAQ section');
 assert.ok([...html.matchAll(/<h3>/g)].length>=2,guide.id+' needs at least two question headings');
}
assert.equal(featuredSeoGuides.length,20,'The two December SEO batches should contain exactly 20 unique guide records');
const exportArticleHtml=await getHtml('artikel/website-ekspor-bisnis-internasional');
assertHeadingOrder(exportArticleHtml,'website export article detail');
assert.ok(exportArticleHtml.includes('<h2>Punya ide untuk bisnis kamu?</h2>'),'Article consultation CTA must be a section-level H2');
for(const route of ['jasa/landing-page','portfolio/berbeda','artikel/website-ekspor-bisnis-internasional']){
 const html=await getHtml(route),url=origin+'/'+route+'/';
 assert.ok(indexedLocations.has(url),route+' detail URL must be retained');
 assert.equal(first(html,/<link rel="canonical" href="([^"]+)"/),url);
 const graph=scripts(html);
 assert.equal(graph.filter(s=>s['@type']==='BreadcrumbList').length,1,route+' requires one breadcrumb');
 if(route.startsWith('artikel/'))assert.equal(graph.filter(s=>['NewsArticle','BlogPosting'].includes(s['@type'])).length,1,'Article markup must not be duplicated');
 if(route.startsWith('jasa/'))assert.equal(graph.filter(s=>s['@type']==='Service').length,1,'Each service detail needs one Service markup');
}
// The language button translates the current page; no standalone /en/ pages or
// alternate hreflang URLs may be advertised after removing the old route tree.
assert.ok(!locations.some(url=>url.startsWith(origin+'/en/')),'Old English routes must be absent from sitemap');
for(const route of ['','jasa','harga','portfolio','kontak']){
 const html=await getHtml(route);
 assert.match(html,/<html lang="id">/,'Canonical source remains Indonesian for '+route);
 assert.ok(!html.includes('hreflang="en"'),'Removed English routes must not be linked in SEO metadata');
 assert.match(html,/class="icon-button language-switch"/,'Language toggle should exist on current page: '+route);
 assert.ok(!html.includes('href="/en/'),'Language toggle must never navigate to /en: '+route);
}
await assert.rejects(getHtml('en'),{code:'ENOENT'},'Standalone /en/ must not be published');
const robots=await readFile('site-dist/robots.txt','utf8');
assert.ok(robots.includes('User-agent: OpenSEO-Audit\nDisallow: /cart\nDisallow: /checkout\nDisallow: /payment'),'SEO audit may skip transactional routes but must crawl public service pages');
assert.ok(robots.includes('User-agent: *\nAllow: /'),'Google, Bing and other public search crawlers must retain full access');
assert.match(robots,/Allow: \//);
assert.doesNotMatch(robots,/User-agent: OpenSEO-Audit[\s\S]*?Disallow: \/(jasa|harga|wilayah|portfolio|kontak)\//,'SEO audit must not block public money and location pages');
assert.doesNotMatch(robots,/User-agent: \*[\s\S]*?Disallow:/,'Public search crawlers must not be blocked');
assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));
assert.ok(!sitemap.includes('https://media.bisabikinweb.site')&&!sitemap.includes('https://shop.bisabikinweb.site'));
console.log('SEO output verified:',indexable.length,'unique core menus,',privateRoutes.length,'noindex areas,',locations.length,'canonical sitemap URLs.');

const nationwideHome=await getHtml('');
const nationwide=await getHtml('wilayah');
assert.match(nationwideHome, /href="\/wilayah\//, 'Homepage must link to nationwide coverage');
assert.match(nationwideHome, /Jasa bikin web/, 'Homepage must mention national website development service');
assert.match(nationwide, /38 provinsi/, 'Coverage page must specify all 38 provinces');
const {serviceAreaGroups}=await import('../static-source/lib/service-areas.mjs');
assert.equal(serviceAreaGroups.reduce((sum,group)=>sum+group.provinces.length,0),38,'All provinces must be represented');
for(const group of serviceAreaGroups)for(const province of group.provinces){
 assert.ok(nationwide.includes(province.name),province.name+' missing from coverage page');
 assert.ok(province.places.every(city=>nationwide.includes(city)),province.name+' missing city/region');
}
assert.equal(scripts(nationwide).filter(schema=>schema['@type']==='Service'&&schema.areaServed?.name==='Indonesia').length,1,'Nationwide page must have one national Service schema');
console.log('National coverage SEO verified: 38 provinces and selected major cities.');

const {cityLandingPages}=await import('../static-source/lib/city-pages.mjs');
assert.equal(cityLandingPages.length,17,'Create 17 priority city pages with unique content');
assert.equal(new Set(cityLandingPages.map(city=>city.title)).size,17,'City titles must be unique');
assert.equal(new Set(cityLandingPages.map(city=>city.description)).size,17,'City meta descriptions must be unique');
assert.equal(new Set(cityLandingPages.map(city=>city.scenario)).size,17,'City scenarios must be unique');
const purworejo=cityLandingPages.find(city=>city.slug==='purworejo');
assert.ok(purworejo?.isRegency,'Purworejo must be marked as a regency');
assert.equal(purworejo?.localDetails?.districts.length,16,'List all 16 Purworejo districts');
assert.ok(purworejo?.localDetails?.sourceUrl.includes('purworejokab.bps.go.id'),'Official local evidence required');
for(const city of cityLandingPages){
 const route='wilayah/'+city.slug;
 const html=await getHtml(route);
 const url=origin+'/'+route+'/';
 assert.ok(indexedLocations.has(url),route+' missing from sitemap');
 assert.equal(first(html,/<link rel="canonical" href="([^"]+)"/),url,route+' needs self canonical');
 assert.match(html,/<meta name="robots" content="index,follow/,route+' indexable');
 assert.ok(html.includes(city.city)&&html.includes(city.scenarioTitle),route+' lacks local useful content');
 assert.ok(html.includes(city.tip),route+' lacks specific business recommendation');
 assert.ok(html.includes(city.faq[0][0])&&html.includes(city.faq[1][0]),route+' lacks local FAQ');
 assert.ok(nationwide.includes('href="/wilayah/'+city.slug+'/'),route+' not linked from national area hub');
 const graph=scripts(html);
 const service=graph.find(s=>s['@type']==='Service');
 assert.equal(service?.areaServed?.name,city.city,route+' must describe the city served');
 const breadcrumb=graph.find(s=>s['@type']==='BreadcrumbList');
 assert.ok(breadcrumb?.itemListElement.some(el=>el.item===origin+'/wilayah/'),route+' missing hub in breadcrumb');
}

const purworejoHtml=await getHtml('wilayah/purworejo');
const purworejoUrl=origin+'/wilayah/purworejo/';
assert.ok(sitemap.includes('<loc>'+purworejoUrl+'</loc><lastmod>'+purworejo.lastmod+'</lastmod>'),'Purworejo sitemap entry needs accurate lastmod');
assert.ok(homeMarkup.includes('href="/wilayah/purworejo/"'),'Homepage should link directly to Purworejo priority page');
assert.ok(purworejoHtml.includes('Kutoarjo')&&purworejoHtml.includes('Banyuurip'),'Purworejo guide needs relevant local context');
assert.ok(purworejoHtml.includes('https://purworejokab.bps.go.id/'),'Purworejo guide should cite BPS regional reference');
assert.equal(scripts(purworejoHtml).find(s=>s['@type']==='Service')?.areaServed?.['@type'],'AdministrativeArea','Regency service must not be marked as a city or fake physical office');
assert.ok(purworejoHtml.includes('href="/harga/"')&&purworejoHtml.includes('href="/portfolio/"'),'Purworejo guide must provide commercial next steps');

console.log('City SEO output verified:',cityLandingPages.length,'unique pages, self canonical, index, schema, hub links and Purworejo lastmod.');


const {provincePages,localityPages,placeLink}=await import('../static-source/lib/geo-pages.mjs');
assert.equal(provincePages.length,38,'Must have 38 province guides');
assert.equal(localityPages.length,174,'Must cover 174 additional places');
assert.equal(new Set([...provincePages,...localityPages].map(page=>page.path)).size,212,'All added URLs unique');
for(const province of serviceAreaGroups.flatMap(group=>group.provinces)){
 for(const place of province.places){
  const path=placeLink(place,province.name);
  assert.ok(nationwide.includes('href="'+path),place+' must appear as linked location');
 }
}
for(const page of provincePages){
 const url=origin+page.path+'/';
 const html=await getHtml(page.path.slice(1));
 assert.ok(indexedLocations.has(url),page.path+' missing sitemap');
 assert.equal(first(html,/<link rel="canonical" href="([^"]+)"/),url,page.path+' canonical mismatch');
 assert.equal(first(html,/<title>([^<]+)<\/title>/),page.title,page.path+' title mismatch');
 assert.ok(!first(html,/<meta name="robots" content="([^"]+)"/).includes('noindex'),page.path+' noindex');
 const graph=scripts(html),service=graph.find(s=>s['@type']==='Service'),breadcrumbs=graph.find(s=>s['@type']==='BreadcrumbList');
 assert.equal(graph.filter(s=>s['@type']==='Service').length,1,page.path+' service schema duplicates');
 assert.ok(breadcrumbs?.itemListElement.some(c=>c.item===origin+'/wilayah/'),page.path+' breadcrumb missing');
 assert.equal(service?.areaServed?.name,page.name);
 assert.ok(html.includes(page.name)&&html.includes(page.locations[0]),page.path+' directory missing');
}
let readyCount=0;
for(const page of localityPages){
 const html=await getHtml(page.path.slice(1));
 const url=origin+page.path+'/';
 assert.equal(first(html,/<title>([^<]+)<\/title>/),page.title,page.path+' title mismatch');
 assert.ok(page.editorial.scenario.length>=80,page.path+' needs a substantial location-specific scenario');
 assert.ok(page.editorial.assets.length>=3,page.path+' needs a practical local brief checklist');
 assert.ok(html.includes(page.editorial.scenario),page.path+' must show its distinctive scenario');
 assert.ok(html.includes(page.provinceEditorial.journey),page.path+' must show regional context');
 assert.ok(html.includes(page.topic.name)&&html.includes(page.topic.steps[0]),page.path+' must contain useful visible guide');
 if(page.indexReady){
  readyCount++;
  assert.ok(page.source,'Only source-backed locality guides may be enabled at this stage');
  assert.ok(indexedLocations.has(url),page.path+' must be in the sitemap');
  assert.equal(first(html,/<link rel="canonical" href="([^"]+)"/),url,page.path+' canonical mismatch');
  assert.match(html,/<meta name="robots" content="index,follow/,page.path+' should be indexable');
  assert.ok(scripts(html).some(schema=>schema['@type']==='Service'),page.path+' needs Service schema');
 }else{
  assert.equal(first(html,/<meta name="robots" content="([^"]+)"/),'noindex,nofollow',page.path+' draft remains noindex');
  assert.ok(!html.includes('rel="canonical"'),page.path+' draft should not claim canonical');
  assert.ok(!indexedLocations.has(url),page.path+' draft must stay out of sitemap');
  assert.equal(scripts(html).length,0,page.path+' draft should not expose marketing schema');
 }
}
assert.equal(readyCount,14,'Expected 14 individually curated, source-backed locality guides');
assert.equal(new Set([...provincePages,...localityPages].map(page=>page.title)).size,212,'Generated titles should be unique');
console.log('National coverage SEO verified: 38 provinces, 14 source-backed localities, 160 remaining drafts, plus 17 priority cities.');

const {sitelinkTargets}=await import('../static-source/lib/sitelinks.mjs');
assert.match(nationwideHome,/class="reference-main-nav"/,'Desktop reference navigation must render');
for(const label of ['Beranda','Beli Website','Portofolio','FAQ']){
 assert.ok(nationwideHome.includes('>'+label+'</a>'),'Main navigation is missing '+label);
}
for(const label of ['Layanan','Tentang']){
 assert.match(nationwideHome,new RegExp('<summary[^>]*>'+label+'(?:\\s|<)'),'Main navigation is missing grouped menu '+label);
}
assert.match(nationwideHome,/<details class="site-nav-dropdown">/,'Layanan must offer a dropdown');
assert.match(nationwideHome,/href="\/jasa\/company-profile\/"/,'Service flyout must link to company profile');
assert.match(nationwideHome,/href="https:\/\/media\.bisabikinweb\.site\/">Media<\/a>/,'Media must link directly to the newsroom subdomain');
assert.match(nationwideHome,/<section class="section faq-section" id="faq">/,'FAQ should target the homepage FAQ anchor');
assert.equal(sitelinkTargets.length,11,'Homepage should expose eleven intent-focused service destinations, including the corporate profile');
assert.equal(new Set(sitelinkTargets.map(item=>item.href)).size,sitelinkTargets.length,'Sitelink URLs must be unique');
assert.ok(nationwideHome.includes('<title>Jasa Pembuatan Website | BisaBikinWeb Indonesia</title>'),'Homepage title must prioritize service keywords, selected brand, and stay concise');
assert.match(nationwideHome,/<meta property="og:site_name" content="BisaBikinWeb Indonesia"\/>/,'Open Graph site name should use the chosen brand');
assert.match(nationwideHome,/<meta name="application-name" content="BisaBikinWeb Indonesia"\/>/,'Application name should use the chosen brand');
assert.equal(scripts(nationwideHome).find(s=>s['@type']==='WebSite')?.name,'BisaBikinWeb Indonesia','Google WebSite structured data should use the chosen site name');
assert.match(nationwideHome,/aria-label="Halaman utama layanan BisaBikinWeb"/,'Homepage must have a clearly labelled priority navigation section');
assert.match(nationwideHome,/class="bbw-hero-mini-slider"[^>]*aria-label="5 solusi website unggulan"/,'Homepage must expose the five-solution carousel');
assert.equal((nationwideHome.match(/class="bbw-hero-dot(?: is-active)?"/g)||[]).length,5,'Homepage hero must offer five directly selectable solutions');
assert.match(nationwideHome,/aria-label="Slide 5: Dukungan Setelah Online"/,'All five hero solutions must offer direct navigation');
assert.doesNotMatch(nationwideHome,/aria-label="(?:Slide sebelumnya|Slide berikutnya|Jeda slide otomatis)"/,'Hero must not show previous, next, or pause buttons');
assert.match(nationwideHome,/<h1 id="bbw-hero-title" class="bbw-hero-primary-title">Website profesional yang bikin bisnis/,'Hero primary headline should remain steady without rapid text rotation');
for(const target of sitelinkTargets){
 const url=origin+target.href;
 const route=target.href.replace(/^\/+|\/+$/g,'');
 const html=await getHtml(route);
 assert.ok(indexedLocations.has(url),'Sitelink destination must be in sitemap: '+url);
 assert.ok(nationwideHome.includes('href="'+target.href+'"'),'Homepage must have crawlable href: '+target.href);
 assert.ok(nationwideHome.includes(target.label.replace(/&/g,'&amp;')),'Homepage must show descriptive sitelink label: '+target.label);
 assert.ok((nationwideHome.match(new RegExp('href="'+target.href.replace(/\//g,'\\/')+'"','g'))||[]).length>=2,'Homepage and footer should link to '+target.href);
 assert.match(html,/<meta name="robots" content="index,follow/,'Sitelink destination must be indexable: '+route);
 assert.equal(first(html,/<link rel="canonical" href="([^"]+)"/),url,'Sitelink destination needs self-canonical: '+route);
}
console.log('Sitelink navigation verified: nine crawlable homepage and footer destinations with indexable pages.');

const conciseTitleRoutes=['artikel','beli-website','berita','harga-website','jasa','kontak','portfolio','redaksi','refund','wilayah'];
for(const route of conciseTitleRoutes){
 const html=await getHtml(route);
 const title=first(html,/<title>([^<]+)<\/title>/).replaceAll('&amp;','&');
 assert.ok(title.length<=60,route+' title should stay within 60 characters: '+title);
}



// Commercial SEO and on-page bilingual QA.
const jasaHtml=await getHtml('jasa');
const hargaHtml=await getHtml('harga');
const portfolioHtml=await getHtml('portfolio');
const kontakHtml=await getHtml('kontak');
assert.ok(kontakHtml.includes('<title>Konsultasi Jasa Website | BisaBikinWeb Indonesia</title>'),'Contact title should match website-service consultation intent');
assert.ok(kontakHtml.includes('Konsultasikan pembuatan website untuk bisnis atau UMKM.'),'Contact description should explain the commercial next step');
assert.ok(jasaHtml.includes('<title>Jasa Pembuatan Website Bisnis | BisaBikinWeb Indonesia</title>'),'Jasa page must use the exact website-development search intent');
assert.ok(hargaHtml.includes('<title>Harga Jasa Pembuatan Website | BisaBikinWeb Indonesia</title>'),'Harga page must use the pricing-intent commercial title');
for(const href of ['/harga/','/portfolio/','/artikel/struktur-website-company-profile-b2b-rfq/','/artikel/biaya-website-bisnis-domain-hosting-maintenance/']){
 assert.ok(jasaHtml.includes('href="'+href+'"'),'Jasa page should link to '+href);
}
for(const href of ['/jasa/','/kontak/','/artikel/biaya-website-bisnis-domain-hosting-maintenance/']){
 assert.ok(hargaHtml.includes('href="'+href+'"'),'Harga page should link to '+href);
}
assert.ok(portfolioHtml.includes('href="/jasa/ecommerce/"'),'Portfolio should link to e-commerce service');
assert.ok(portfolioHtml.includes('href="/jasa/company-profile/"'),'Portfolio should link to company profile service');
assert.match(kontakHtml,/class="consult-form"/,'Same lead form is kept for both client-side languages');
for(const field of ['name','company','phone','email','type','budget','domain','deadline','features','reference','message']){
 assert.ok(kontakHtml.includes('name="'+field+'"'),'Contact form lacks '+field);
}
assert.match(jasaHtml,/aria-label=".*language|aria-label="Change this page to English without navigation"/i,'Language control must describe non-navigation intent');
const service=scripts(await getHtml('jasa/company-profile')).find(schema=>schema['@type']==='Service');
assert.equal(service?.areaServed?.name,'Worldwide','Remote client coverage belongs to the original URL');
console.log('Inline bilingual SEO checks passed: no /en routes, canonical ID pages, live switch, public form and commercial links.');

// Commercial service pages must describe an actual service, not six generic headings.
// Keep one URL per service topic, with an indexable canonical and helpful crosslinks.
for(const [slug,seo] of Object.entries(serviceSeoById)){
 const route='jasa/'+slug;
 const html=await getHtml(route);
 const url=origin+'/'+route+'/';
 const title=first(html,/<title>([^<]+)<\/title>/);
 const description=first(html,/<meta name="description" content="([^"]+)"/);
 const service=scripts(html).find(schema=>schema['@type']==='Service');
 const expectedTitle=(seo.title.toLowerCase().includes('bisabikinweb')?seo.title:seo.title+' | BisaBikinWeb Indonesia').replaceAll('&','&amp;');
 assert.equal(title,expectedTitle,route+' must target real buying intent');
 assert.ok(description.startsWith(seo.description.slice(0,80)),route+' needs a service-specific summary');
 assert.equal(first(html,/<link rel="canonical" href="([^"]+)"/),url,route+' canonical mismatch');
 assert.ok(indexedLocations.has(url),route+' is missing from the public sitemap');
 assert.equal(service?.name,seo.title,route+' must advertise the matching Service schema');
 if(slug==='all-in-one') assert.ok(html.includes('<h1 id="aio-title">Satu paket untuk <em>website, branding, dan promosi.</em></h1>'),route+' must render its dedicated campaign H1');
 else assert.ok(html.includes(seo.heading.replaceAll('&','&amp;')),route+' must render a descriptive H1');
 for(const related of seo.related){
  assert.ok(html.includes('href="'+related.href+'"'),route+' missing meaningful internal link: '+related.href);
  assert.ok(indexedLocations.has(origin+related.href),route+' references a non-indexable sitemap target: '+related.href);
 }
}
console.log('Commercial SEO verified: six focused service pages and crawlable relevant internal links.');

// Editorial SEO batch 2026-12-12: every guide must be built, indexable and internally connected.
const editorialBatchIds=["google-crawling-indexing-ranking","sitemap-robots-canonical-perbedaan","domain-bisnis-registrant-renewal-dns","email-domain-bisnis-spf-dkim-dmarc","checklist-sebelum-website-bisnis-diluncurkan","cms-atau-custom-web-app-panduan-memilih","redesign-website-tanpa-kehilangan-seo","shared-vps-cloud-hosting-untuk-website"];
const editorialBatchSitemap=await readFile('site-dist/sitemap.xml','utf8');
assert.equal(new Set(editorialBatchIds).size,8,'Editorial SEO batch must use unique slugs');
for(const id of editorialBatchIds){
 const guide=geoGuideArticles.find(item=>item.id===id);
 assert.ok(guide,'Missing editorial guide data: '+id);
 const route='artikel/'+id;
 const html=await getHtml(route);
 const url=origin+'/'+route+'/';
 assert.ok(html.includes('<title>'+guide.title+'</title>'),'Editorial guide title mismatch: '+id);
 assert.ok(html.includes('<meta name="robots" content="index,follow'),'Editorial guide must be indexable: '+id);
 assert.ok(html.includes('<link rel="canonical" href="'+url+'"/>'),'Editorial guide canonical mismatch: '+id);
 assert.ok(editorialBatchSitemap.includes('<loc>'+url+'</loc>'),'Editorial guide missing from sitemap: '+id);
 assert.ok(html.includes('<h1>')&&html.includes(guide.title),'Editorial guide H1 missing: '+id);
 assert.ok(html.includes('href="/artikel/')||html.includes('href="/jasa/')||html.includes('href="/partner/'),'Editorial guide must contain a relevant internal link: '+id);
}
console.log('Editorial SEO batch 2026-12-12: 8 guides passed title, indexability, canonical, sitemap and internal-link output checks; sitemap total is reported separately because offline and CMS-backed builds differ.');

// SEO solution drafts must not advertise a stale package price.
const seoSolutionSource=await readFile('static-source/features/SeoSolutions.tsx','utf8');
assert.ok(seoSolutionSource.includes('Paket pembuatan website BisaBikinWeb saat ini mulai dari Rp1,49 juta'),'SEO solution pages must match the verified published starting price.');
assert.ok(!seoSolutionSource.includes('Rp800 ribuan'),'SEO solution pages must not publish the outdated Rp800 ribuan starting price.');

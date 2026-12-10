'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,ArrowRight,Check,Search,Monitor,Globe2,ShieldCheck,LayoutTemplate,Clock3} from 'lucide-react';
import {websiteCategories,websitePackages,websiteConcepts,websiteStatusLabel,rupiah} from '../lib/website-store';
import {maintenancePlans,priceAddons,commercialRules} from '../lib/commercial-offers';
import './pricing-policy.css';
import {getWebsiteCatalog,websiteStoreApi} from '../lib/website-store-api';
import {customerGetSession} from '../lib/customer';
import {whatsapp} from '../lib/client';
import {websiteDemos} from '../lib/website-demos.mjs';
import {publicDemoUrl,TEMPLATE_SUBDOMAINS_READY} from '../lib/template-subdomains.mjs';
import {creativeFor} from '../lib/demo-creative.mjs';
import {buildIndustryBlueprint,blueprintCssVariables} from '../lib/industry-design-system.mjs';
import './industry-blueprint.css';
import IndustrySitePreview from '../components/IndustrySitePreview';
import DokuPaymentChannels from '../components/DokuPaymentChannels';

type Template={slug:string;title:string;category:string;description:string;features?:string[];image_url?:string;demo_url?:string;theme?:string;concept?:boolean};
 const legacyConcepts:Template[]=websiteConcepts.map(x=>({...x,concept:true}));
const conceptTemplates:Template[]=websiteDemos.map(d=>({slug:d.slug,title:d.title,category:d.category,description:d.description,features:d.highlights,image_url:d.image,demo_url:publicDemoUrl(d.slug,{subdomainsReady:TEMPLATE_SUBDOMAINS_READY}),concept:false,theme:d.category}));
 const pendingConsultationKey='bbweb_pending_website_consultation';
function rememberPaidConsultation(orderId:string){try{sessionStorage.setItem(pendingConsultationKey,orderId)}catch{}}
function websitePaidConsultationMessage(order:any){
 const category=websiteCategories.find(c=>c.slug===order.category)?.label||order.category||'-';
 const design=websiteDemos.find(d=>d.slug===order.template_slug)?.title||order.template_slug||'Desain custom';
 const selectedPackage=order.order_total_breakdown?.package?.term_months?'Website BisaBikinWeb ('+order.order_total_breakdown.package.term_months+' bulan)':websitePackages.find(p=>p.slug===order.package_slug)?.name||order.package_slug||'-';
 return [
  'Halo tim BisaBikinWeb, saya ingin melanjutkan konsultasi desain website setelah pembayaran terverifikasi.',
  '',
  '*Nomor pesanan:* '+order.order_no,
  '*Nama klien:* '+(order.full_name||'-'),
  '*Nama bisnis:* '+(order.company||'-'),
  '*Email:* '+(order.email||'-'),
  '*WhatsApp klien:* '+(order.phone||'-'),
  '*Industri:* '+category,
  '*Paket website:* '+selectedPackage,
  '*Desain dipilih:* '+design,
  '*Domain yang diinginkan:* '+(order.requested_domain||'Belum ditentukan'),
  '*Total pembayaran:* '+(order.quoted_total==null?'-':rupiah(Number(order.quoted_total))),
  '',
  'Pembayaran sudah diverifikasi oleh sistem. Mohon bantuan untuk konsultasi desain dan pengurusan domain.'
 ].join('\n');
}
function safeUrl(raw:any){try{const u=new URL(String(raw||''));return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
// Render the actual demo's first-fold design from its shared content and visual tokens.
// External iframes can fail to load or be blocked, leaving broken gray rectangles.
function LiveSitePreview({slug}:{slug:string}){
 const d=websiteDemos.find(demo=>demo.slug===slug);
 if(!d)return null;
 const creative=creativeFor(d.slug);
 const blueprint=buildIndustryBlueprint(d,{demo:true});
 const style=blueprintCssVariables(blueprint) as React.CSSProperties;
 return <div className="ws-live-canvas" aria-label={'Pratinjau website '+d.title+' untuk industri '+d.category}>
  <div className="ws-demo-mini-site ws-demo-industry-shell">
   <div className={'wd-root wd-layout-'+d.layout+' wd-sector-'+d.category} data-design-industry={blueprint.industry} data-hero-composition={blueprint.hero.composition} style={style}>
    <IndustrySitePreview demo={d} creative={creative}/>
   </div>
  </div>
 </div>;
}
function Preview({item}:{item:Template}){
 const src=safeUrl(item.image_url);
 const demoUrl=safeUrl(item.demo_url);
 const liveDemo=websiteDemos.find(d=>d.slug===item.slug);
 const hasLivePreview=Boolean(liveDemo&&demoUrl===publicDemoUrl(item.slug,{subdomainsReady:TEMPLATE_SUBDOMAINS_READY}));
 return <div className={'ws-preview ws-preview-'+(item.theme||'graphite')}>
  {hasLivePreview?<LiveSitePreview slug={item.slug}/>:
  src?<img src={src} alt={'Pratinjau '+item.title} loading="lazy" width="700" height="420"/>:
  <div className="ws-faux-browser" aria-label="Ilustrasi konsep desain, bukan screenshot situs jadi">
   <span className="ws-browser-chrome"><i/><i/><i/><b>DESIGN CONCEPT</b></span>
   <div className="ws-browser-body"><span className="ws-mini-brand">YOUR BRAND <span>↗</span></span><div className="ws-shapes"><div><strong>Make your<br/>mark online.</strong><small>Professional digital presence</small><em/></div><div className="ws-art-shape"><span>WEB</span></div></div><div className="ws-mini-cards"><span/><span/><span/></div></div>
  </div>}
  {item.concept?<span className="ws-concept-tag">Ilustrasi konsep</span>:demoUrl&&<span className="ws-concept-tag ws-demo-tag">LIVE DEMO TERSEDIA</span>}
 </div>
}
const websiteTermPrices:Record<string,number>={12:1500000,24:2000000,36:2800000};
const WEBSITE_EDITING_ADDON=350000;
const WEBSITE_PROMO_CODE='BISABIKINWEB700';
const WEBSITE_PROMO_DISCOUNT=700000;
function PriceCards(){
 return <div className="ws-package-grid"><article className="ws-package ws-standard-package">
  <small>PAKET WEBSITE / STANDAR</small><h2>Website BisaBikinWeb</h2>
  <p>Satu paket website profesional yang dapat dipilih berdasarkan masa layanan. Pilih durasi yang paling sesuai dengan rencana bisnismu.</p>
  <div className="ws-term-price-list"><div><span>1 tahun</span><strong>Rp1.500.000</strong></div><div><span>2 tahun</span><strong>Rp2.000.000</strong></div><div><span>3 tahun</span><strong>Rp2.800.000</strong></div></div>
  <ul>{['Website responsif desktop dan mobile','Penyesuaian template dan identitas bisnis','SEO on-page dasar','Konsultasi dan pengerjaan sesuai brief'].map(f=><li key={f}><Check size={14}/>{f}</li>)}</ul>
  <a className="btn primary" href="/pesan-website/">Pilih paket website <ArrowUpRight size={16}/></a>
 </article></div>;
}
function WebsitePricingDetails(){
 return <>
 <section className="section bbw-policy-section" aria-label="Layanan maintenance dan SEO">
  <div className="bbw-policy-heading"><small>BERLANGGANAN BULANAN</small><h2>Website sudah jadi? Tetap kami rawat.</h2><p>Langganan terpisah dari biaya pembuatan. Pilih dukungan sesuai kebutuhan, tanpa menyisipkan biaya tersembunyi ke paket awal.</p></div>
  <div className="bbw-care-grid">{maintenancePlans.map(p=><article className="bbw-care-card" key={p.id}><small>{p.name.toUpperCase()}</small><h3>{p.name}</h3><strong>{rupiah(p.price)} <small>/ bulan</small></strong><p>{p.desc}</p><ul>{p.features.map(feature=><li key={feature}>{feature}</li>)}</ul><a className="btn" href={'/kontak/?estimate='+encodeURIComponent('Saya ingin berlangganan '+p.name)}>Konsultasi layanan <ArrowUpRight size={15}/></a></article>)}</div>
 </section>
 <section className="section bbw-policy-section" aria-label="Harga fitur tambahan">
  <div className="bbw-policy-heading"><small>ADD-ON</small><h2>Fitur tambahan dengan biaya terpisah.</h2><p>Pilih hanya fitur yang diperlukan. Harga bersifat mulai dari dan dapat berubah menurut kompleksitas teknis.</p></div>
  <div className="bbw-addons"><div className="bbw-addon-row"><span>Editing website (opsional)</span><strong>{rupiah(WEBSITE_EDITING_ADDON)}</strong></div>{priceAddons.map(([label,price])=><div className="bbw-addon-row" key={label}><span>{label}</span><strong>Mulai {rupiah(price)}</strong></div>)}</div>
 </section>
 <section className="section bbw-policy-section" aria-label="Syarat paket pembuatan website">
  <div className="bbw-policy-heading"><small>SYARAT LAYANAN</small><h2>Scope jelas. Biaya terukur.</h2></div>
  <ol className="bbw-terms">{commercialRules.map(rule=><li key={rule}>{rule}</li>)}</ol><a className="btn" href="/terms/">Syarat dan ketentuan lengkap <ArrowUpRight size={15}/></a>
 </section>
 </>;
}
export default function WebsiteStore({path}:{path:string}){
 const [templates,setTemplates]=useState<Template[]>(conceptTemplates);
   const [search,setSearch]=useState(''),[category,setCategory]=useState(websiteCategories.some(c=>c.slug===path.split('/')[2])?path.split('/')[2]:'semua');
 useEffect(()=>{let active=true;getWebsiteCatalog().then(rows=>{
  if(!active||!rows)return;
  if(rows.templates.length)setTemplates(()=>{const remote=rows.templates.filter(t=>/^[a-z0-9-]+$/.test(String(t.slug||''))).map(t=>({...t,concept:false}));const remoteBySlug=new Map(remote.map(t=>[t.slug,t]));return [...conceptTemplates.map(local=>({...local,...(remoteBySlug.get(local.slug)||{}),title:local.title,description:local.description,features:local.features,image_url:local.image_url,demo_url:local.demo_url,category:local.category})),...remote.filter(t=>!conceptTemplates.some(local=>local.slug===t.slug))];});
  });return()=>{active=false}},[]);
 const match=path.match(/^\/desain\/([a-z0-9-]+)$/);
 const item=match?(templates.find(t=>t.slug===match[1])||legacyConcepts.find(t=>t.slug===match[1])):null;
 const categorySlug=path.startsWith('/beli-website/')?path.split('/')[2]:null;
 useEffect(()=>{if(categorySlug&&websiteCategories.some(c=>c.slug===categorySlug))setCategory(categorySlug)},[categorySlug]);
 const visible=useMemo(()=>templates.filter(t=>(category==='semua'||t.category===category)&&[t.title,t.description,t.category].join(' ').toLowerCase().includes(search.toLowerCase().trim())),[templates,category,search]);
 if(path==='/harga-website')return <div className="ws-root"><section className="ws-hero section"><small>PAKET WEBSITE / TRANSPARAN</small><h1>Harga website.<br/><em>Jelas dari awal.</em></h1><p>Satu paket website profesional dengan tiga pilihan masa layanan. Harga transparan berdasarkan durasi, sedangkan domain dan layanan editing ditampilkan terpisah sebelum pembayaran.</p><div className="ws-actions"><a className="btn primary" href="/beli-website/">Jelajahi desain <ArrowRight size={17}/></a></div></section><section className="section ws-section"><PriceCards/><p className="ws-disclaimer">Harga website: 1 tahun Rp1.500.000, 2 tahun Rp2.000.000, dan 3 tahun Rp2.800.000. Editing website opsional Rp350.000. Gunakan kode BISABIKINWEB700 untuk diskon Rp700.000. Domain, hosting, biaya transaksi, dan perpanjangan ditampilkan atau ditagihkan terpisah sesuai ketentuan.</p></section><WebsitePricingDetails/></div>;
 if(match){
  if(!item)return <section className="section ws-root"><h1>Desain belum tersedia.</h1><p>Desain ini mungkin belum dipublikasikan. Silakan kembali ke katalog.</p><a className="btn primary" href="/beli-website/">Lihat katalog</a></section>;
  const cat=websiteCategories.find(c=>c.slug===item.category);
  return <div className="ws-root"><section className="section ws-detail"><nav aria-label="Breadcrumb" className="ws-breadcrumb"><a href="/beli-website/">Beli Website</a><span>/</span>{cat?.label||item.category}</nav><div className="ws-detail-grid"><div><small>DESAIN / {String(item.category).toUpperCase()}</small><h1>{item.title}<em>.</em></h1>{safeUrl(item.demo_url)&&<div className="ws-live-status"><span/> Website demo aktif — bisa dibuka di browser</div>}<p>{item.description}</p><ul className="ws-feature-list">{(item.features?.length?item.features:cat?.features||[]).map(f=><li key={f}><Check size={16}/>{f}</li>)}</ul><div className="ws-actions"><a className="btn primary" href={'/pesan-website/?desain='+encodeURIComponent(item.slug)}>Pilih desain <ArrowUpRight size={17}/></a>{safeUrl(item.demo_url)&&<a className="btn ws-live-button" href={safeUrl(item.demo_url)} target="_blank" rel="noopener noreferrer">Buka website demo <ArrowUpRight size={16}/></a>}</div>{item.concept&&<p className="ws-disclaimer">Ini ilustrasi konsep, bukan template siap pakai atau situs live. Detail desain dan ruang lingkup disepakati saat pemesanan.</p>}</div><Preview item={item}/></div></section><section className="section ws-section"><h2>Pilih durasi website</h2><PriceCards/></section></div>;
 }
 return <div className="ws-root"><section className="section ws-hero"><div className="ws-hero-layout"><div><small>BISABIKINWEB.ID / 60 LIVE WEBSITE DEMOS</small><h1>Website impianmu.<br/><em>Pilih, pesan, jadi.</em></h1><p>Jelajahi 60 konsep website multipage dalam delapan industri. Setiap demo memperlihatkan struktur navigasi dan layanan yang relevan dengan cara bisnis bekerja, lalu pilih desain untuk mengirim brief. Pilih durasi layanan, isi data bisnis, lalu langsung diarahkan ke pembayaran DOKU.</p><div className="ws-actions"><a className="btn primary" href="/pesan-website/?mulai=domain">Mulai dari domain <ArrowRight size={17}/></a><a className="btn" href="#koleksi">Pilih dari 60 desain</a><a className="btn" href="/harga-website/">Bandingkan paket</a></div></div><div className="ws-hero-visual"><Preview item={conceptTemplates[1]}/><span>DESIGN FOR YOUR BUSINESS</span></div></div></section>
 {path==='/produk'&&<section className="section ws-international" aria-label="International website services and contact"><div className="ws-section-heading"><div><small>INTERNATIONAL CLIENTS · USD</small><h2>Website services for<br/><em>global businesses.</em></h2><p>Starting prices for international projects. Final quotation depends on scope, content, integrations, and delivery requirements.</p></div></div><div className="ws-international-grid">{[{name:'Landing Page',price:'$99',desc:'Single-page campaign or lead-generation website.'},{name:'Company Profile',price:'$199',desc:'Professional multi-section business website.'},{name:'E-Commerce',price:'$399',desc:'Online storefront with product catalogue and agreed commerce features.'},{name:'Media Website',price:'$499',desc:'Editorial website with content and publishing workflows.'},{name:'Custom Website',price:'$699+',desc:'Tailored website, web application, or advanced integrations.'}].map(p=><article className="ws-international-card" key={p.name}><small>STARTING FROM</small><h3>{p.name}</h3><strong>{p.price} <span>USD</span></strong><p>{p.desc}</p><a href={'https://wa.me/62882003740969?text='+encodeURIComponent('Hello BisaBikinWeb, I am interested in your '+p.name+' service for an international project. Please send me a quotation.')} target="_blank" rel="noopener noreferrer">Request a quote <ArrowUpRight size={15}/></a></article>)}</div><p className="ws-international-note">USD prices are indicative starting prices for international enquiries, not an online payment quote. International invoices and payment methods are confirmed individually. Indonesian checkout continues to use the displayed IDR price and DOKU.</p><div className="ws-official-contact"><div><small>OFFICIAL WHATSAPP</small><a href="https://wa.me/62882003740969" target="_blank" rel="noopener noreferrer">+62 882-0037-40969 <ArrowUpRight size={15}/></a></div><div><small>BUSINESS &amp; INTERNATIONAL ENQUIRIES</small><a href="mailto:bussines@bisabikinweb.site">bussines@bisabikinweb.site</a></div><div><small>WEBSITE EMAIL</small><a href="mailto:bisabikinw3b@gmail.com">bisabikinw3b@gmail.com</a></div></div></section>}
 <section className="ws-steps section" aria-label="Cara memesan website">{[['01','Domain atau desain','Mulai dari domain atau 60 demo website.'],['02','Paket & data bisnis','Pilih paket, durasi, dan isi kebutuhan.'],['03','Konfirmasi nominal','Tinjau harga paket standar dan biaya yang belum termasuk.'],['04','DOKU & progres','Langsung bayar lalu pantau pesanan di akun.']].map(step=><article key={step[0]}><small>{step[0]}</small><h2>{step[1]}</h2><p>{step[2]}</p></article>)}</section>
 <section className="section ws-section" id="koleksi"><div className="ws-section-heading"><div><small>KATALOG DESAIN WEBSITE</small><h2>Desain untuk<br/><em>setiap bisnis.</em></h2><p>60 konsep ini ditata sebagai website multipage sesuai industrinya, dengan halaman katalog, layanan, cerita usaha dan inquiry simulasi. Fitur produksi dan integrasi dijelaskan pada penawaran.</p></div><a className="text-link" href="/harga-website/">Lihat daftar harga <ArrowUpRight size={17}/></a></div><div className="ws-category-quick" role="group" aria-label="Pilih tipe desain website">
   <button type="button" className={category==='semua'?'active':''} aria-pressed={category==='semua'} onClick={()=>setCategory('semua')}><span>SEMUA DESAIN</span><strong>60 Website</strong><small>Jelajahi delapan industri</small></button>
   <button type="button" className={category==='company-profile'?'active':''} aria-pressed={category==='company-profile'} onClick={()=>setCategory('company-profile')}><span>PROFIL PERUSAHAAN</span><strong>Company Profile</strong><small>Layanan · Proyek · Tentang Perusahaan</small></button>
   <button type="button" className={category==='toko-online'?'active':''} aria-pressed={category==='toko-online'} onClick={()=>setCategory('toko-online')}><span>TOKO ONLINE</span><strong>E-Commerce</strong><small>Produk · Harga · Keranjang Belanja</small></button>
  </div><div className="ws-toolbar"><label><Search size={18}/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari desain atau industri..." aria-label="Cari desain website"/></label><select value={category} onChange={e=>setCategory(e.target.value)} aria-label="Filter kategori website"><option value="semua">Semua kategori</option>{websiteCategories.map(c=><option value={c.slug} key={c.slug}>{c.label}</option>)}</select></div><div className="ws-template-grid">{visible.map(t=><article className="ws-template" key={t.slug}><div className="ws-template-visual"><Preview item={t}/><a className="ws-template-visual-link" href={safeUrl(t.demo_url)||'/desain/'+t.slug+'/'} target={safeUrl(t.demo_url)?'_blank':undefined} rel={safeUrl(t.demo_url)?'noopener noreferrer':undefined} aria-label={(safeUrl(t.demo_url)?'Buka website demo ':'Detail desain ')+t.title}><span>Buka website <ArrowUpRight size={16}/></span></a></div><div className="ws-template-copy"><span className={"ws-type-badge ws-type-"+t.category}>{t.category==='company-profile'?'COMPANY PROFILE':t.category==='toko-online'?'E-COMMERCE':websiteCategories.find(c=>c.slug===t.category)?.label||t.category}</span><h3>{t.title}</h3><p>{t.description}</p><div>{safeUrl(t.demo_url)&&<a className="ws-live-link" href={safeUrl(t.demo_url)} target="_blank" rel="noopener noreferrer">Buka demo <ArrowUpRight size={15}/></a>}<a href={'/desain/'+t.slug+'/'}>Detail desain <ArrowUpRight size={15}/></a><a href={'/pesan-website/?desain='+encodeURIComponent(t.slug)}>Pesan <ArrowRight size={15}/></a></div></div></article>)}</div>{!visible.length&&<p className="ws-empty">Belum ada desain di kategori ini. Coba kategori lain atau <a href="/kontak/">konsultasikan desain custom.</a></p>}</section>
 <section className="section ws-categories"><div className="ws-section-heading"><div><small>PILIH BERDASARKAN INDUSTRI</small><h2>Website sesuai<br/><em>cara bisnismu bekerja.</em></h2></div></div><div className="ws-category-grid">{websiteCategories.map(c=><a href={'/beli-website/'+c.slug+'/'} key={c.slug}><span>{c.label}</span><p>{c.lead}</p><ArrowUpRight size={19}/></a>)}</div></section>
 <section className="section ws-section"><div className="ws-section-heading"><div><small>PAKET WEBSITE / DURASI</small><h2>Pilih masa layanan<br/><em>sesuai rencanamu.</em></h2></div></div><PriceCards/></section>
 <section className="section ws-closing"><Globe2 size={28}/><h2>Masih belum menemukan desain yang cocok?</h2><p>Website custom selalu bisa dibicarakan. Jelaskan kebutuhanmu, kami bantu susun scope dan penawarannya.</p><a className="btn primary" href="/pesan-website/?paket=custom">Pesan website custom <ArrowUpRight size={17}/></a></section></div>;
}

export function WebsiteCheckout(){
 const [templateSlug,setTemplateSlug]=useState('');
 const [fields,setFields]=useState({full_name:'',email:'',phone:'',company:'',category:'umkm',domain:'',reference_url:'',brief:''});
 const [domainProduct,setDomainProduct]=useState<any>(null),[domainManualReview,setDomainManualReview]=useState(false),[domainChecking,setDomainChecking]=useState(false),[domainMessage,setDomainMessage]=useState('');
 const [domainRegistrant,setDomainRegistrant]=useState({country:'ID',address:'',city:'',state:'',zip:''});
 const [step,setStep]=useState(0);
 const [serviceTerm,setServiceTerm]=useState('12'),[editingAddon,setEditingAddon]=useState(false),[promoCode,setPromoCode]=useState(''),[phoneCountryCode,setPhoneCountryCode]=useState('+62'),[acceptedTerms,setAcceptedTerms]=useState(false),[domainLater,setDomainLater]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[paymentError,setPaymentError]=useState(''),[result,setResult]=useState<any>(null),[logged,setLogged]=useState<boolean|null>(null);
 useEffect(()=>{
  const query=new URLSearchParams(location.search);
  const design=query.get('desain'),startingPoint=query.get('mulai')==='domain'?'domain':'design';
  const requestedDomain=(query.get('domain')||'').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
  // The legacy package query is ignored: checkout now has one standard website offer.
  if(requestedDomain&&requestedDomain.length<=253)setFields(f=>({...f,domain:requestedDomain}));
  if(startingPoint==='domain')setStep(0);else if(design)setStep(1);
  if(design&&/^[a-z0-9-]+$/.test(design)){
   setTemplateSlug(design);
   const chosen=websiteDemos.find(d=>d.slug===design);
   if(chosen)setFields(f=>({...f,category:chosen.category}))
  }
  customerGetSession().then(s=>{
   setLogged(Boolean(s));
   if(s?.user?.email)setFields(f=>({...f,email:s.user.email||f.email,full_name:s.user.user_metadata?.full_name||f.full_name,phone:s.user.user_metadata?.phone||f.phone}));
  }).catch(()=>setLogged(false));
  // Checkout prices are fixed and validated by the server.
 },[]);
  const websiteBasePrice=websiteTermPrices[serviceTerm as keyof typeof websiteTermPrices]||0;
 const promoApplied=promoCode.trim().toUpperCase()===WEBSITE_PROMO_CODE;
 const promoDiscount=promoApplied?Math.min(WEBSITE_PROMO_DISCOUNT,websiteBasePrice):0;
 const checkoutSubtotal=websiteBasePrice+(editingAddon?WEBSITE_EDITING_ADDON:0);
 const checkoutTotal=checkoutSubtotal-promoDiscount+Number(domainProduct?.sale_price_idr||0);
 const directCheckout=websiteBasePrice>0;
 const selectedDesign=websiteDemos.find(d=>d.slug===templateSlug);
 const safeDokuUrl=(raw:unknown,mode:string)=>{try{const u=new URL(String(raw||''));return u.protocol==='https:'&&!u.username&&!u.password&&(mode==='production'?['checkout.doku.com','jokul.doku.com']:['sandbox.doku.com']).includes(u.hostname)?u.href:''}catch{return ''}};
 const setField=(key:keyof typeof fields,value:string)=>setFields(p=>({...p,[key]:value}));
 const normalizedDomain=fields.domain.trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
 const normalizedPhone=fields.phone.trim().startsWith('+')?'+'+fields.phone.replace(/\D/g,''):phoneCountryCode+fields.phone.replace(/\D/g,'').replace(/^0/,'');
 const domainValid=!normalizedDomain||/^(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalizedDomain);
 const stepNames=['Domain','Template website','Paket website','Data bisnis','Tinjau pesanan'];
 function validate(index:number){
  if(index===0){
   if(!domainValid)return 'Format domain tidak valid. Contoh: bisnisanda.com.';
   if(!normalizedDomain&&!domainLater)return 'Pilih domain atau tandai bahwa domain akan ditentukan nanti.';
   if(normalizedDomain&&!domainProduct&&!domainManualReview)return 'Periksa domain terlebih dahulu. Jika belum mendukung pembayaran otomatis, sistem akan mencatatnya untuk konsultasi manual.';
   if(domainProduct&&(!domainRegistrant.address.trim()||!domainRegistrant.city.trim()||!domainRegistrant.state.trim()||!domainRegistrant.zip.trim()))return 'Lengkapi alamat pemilik domain untuk pendaftaran.';
  }
  if(index===1&&!templateSlug)return 'Pilih salah satu template website.';
  if(index===3){
   if(fields.full_name.trim().length<2||fields.company.trim().length<2)return 'Nama lengkap dan nama bisnis wajib diisi.';
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()))return 'Email akun belum valid.';
   if(!/^\+[0-9]{7,16}$/.test(normalizedPhone))return 'Nomor WhatsApp belum valid. Periksa kode negara dan nomor telepon.';
   if(fields.brief.trim().length<20)return 'Jelaskan kebutuhan website minimal 20 karakter.';
   if(fields.reference_url){try{const u=new URL(fields.reference_url);if(u.protocol!=='https:')return 'Link referensi harus menggunakan HTTPS.'}catch{return 'Link referensi tidak valid.'}}
  }
  if(index===2){
   if(!websiteTermPrices[serviceTerm as keyof typeof websiteTermPrices])return 'Pilih durasi website yang tersedia.';
   if(promoCode.trim()&&!promoApplied)return 'Kode promo tidak valid. Gunakan BISABIKINWEB700 untuk diskon Rp700.000.';
  }
  return '';
 }
 function goNext(){
  const message=validate(step);
  if(message){setError(message);return}
  setError('');setStep(s=>Math.min(s+1,4));
  if(typeof window!=='undefined')window.scrollTo({top:0,behavior:'smooth'});
 }
 function goBack(){setError('');setStep(s=>Math.max(s-1,0))}
 async function openDokuCheckout(orderId:string){
  const payment=await websiteStoreApi('create_payment',{id:orderId});
  const url=safeDokuUrl(payment.redirect_url,payment.environment);
  if(!url)throw Error('DOKU belum memberikan tautan pembayaran yang valid. Lihat pesanan atau hubungi admin.');
  rememberPaidConsultation(orderId);
  window.location.assign(url);
 }
 async function retryPayment(){
  if(busy||!result?.id||!result.checkout_ready)return;
  setBusy(true);setPaymentError('');
  try{await openDokuCheckout(result.id)}
  catch(e:any){setPaymentError(String(e.message||'Gagal membuka DOKU. Pesanan tetap tersimpan.'))}
  finally{setBusy(false)}
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy||result)return;
  for(let i=0;i<4;i++){const message=validate(i);if(message){setStep(i);setError(message);return}}
  if(!acceptedTerms){setError('Setujui syarat layanan dan kebijakan privasi sebelum memesan.');return}
  if(!logged){setError('Silakan masuk ke akun pembeli terlebih dahulu.');return}
  setBusy(true);setError('');setPaymentError('');
  try{
   const brief=fields.brief.trim()+'\n\nDurasi layanan: '+serviceTerm+' bulan. Editing website: '+(editingAddon?'Ya':'Tidak')+'. Kode promo: '+(promoApplied?WEBSITE_PROMO_CODE:'Tidak digunakan')+'.';
   const response=await websiteStoreApi('create_order',{
    checkout_mode:'instant',
    expected_base_price:websiteBasePrice,service_term_months:Number(serviceTerm),editing_addon:editingAddon,promo_code:promoApplied?WEBSITE_PROMO_CODE:'',
    package_slug:'starter',template_slug:templateSlug||null,
    ...fields,phone:normalizedPhone,domain:normalizedDomain,domain_purchase:Boolean(domainProduct),domain_registrant:domainRegistrant,brief
   });
   const order=response.order;
   setResult(order);
   if(order.checkout_ready){
    try{await openDokuCheckout(order.id)}
    catch(e:any){setPaymentError(String(e.message||'Checkout DOKU tidak dapat dibuka. Pesanan tetap tersimpan dan bisa dilanjutkan dari dashboard pelanggan.'))}
   }
  }catch(e:any){setError(String(e.message||'Permintaan gagal disimpan.'))}
  finally{setBusy(false)}
 }
 if(result)return <section className="section ws-root ws-confirmation"><ShieldCheck size={42}/><small>PESANAN BERHASIL DIBUAT</small><h1>{result.checkout_ready?'Lanjut ke pembayaran DOKU.':'Pesanan Custom diterima.'}</h1>
  <p>Nomor pesanan: <strong>{result.order_no}</strong>. {result.checkout_ready?'Total paket website'+(domainProduct?' dan registrasi domain':'')+' telah dikunci pada pesanan. '+(domainManualReview?'Nama domain dicatat untuk konsultasi manual dan tidak termasuk pembayaran ini. ':'')+'Setelah pembayaran terverifikasi, tim akan menindaklanjuti pesanan dan mengirim email konfirmasi.':'Tim akan meninjau kebutuhan website Custom dan mengirim penawaran sebelum pembayaran.'}</p>
  {result.checkout_ready&&<p role="status">{busy?'Menyiapkan halaman pembayaran DOKU...':'Apabila belum dialihkan, lanjutkan pembayaran dari tombol berikut.'}</p>}
  {paymentError&&<p className="ws-error" role="alert">{paymentError}</p>}
  <div className="ws-actions">
   {result.checkout_ready&&<button className="btn primary" type="button" disabled={busy} onClick={()=>void retryPayment()}>{busy?'Membuka DOKU...':'Lanjutkan pembayaran DOKU'} <ArrowUpRight size={17}/></button>}
   <a className={result.checkout_ready?'btn':'btn primary'} href="/client/dashboard/">Lihat pesanan saya <ArrowUpRight size={17}/></a>
  </div>
 </section>;
 return <div className="ws-root"><section className="section ws-order">
  <nav aria-label="Breadcrumb" className="ws-breadcrumb"><a href="/beli-website/">Beli Website</a><span>/</span>Checkout website</nav>
  <small>WEBSITE ORDER / 5 LANGKAH</small><h1>Pesan website.<br/><em>Lebih mudah.</em></h1>
  <p>Pilih domain, durasi website, template, lalu isi data bisnismu. Setelah konfirmasi, kamu langsung diarahkan ke pembayaran resmi DOKU. Harga website mengikuti durasi yang dipilih; domain dan layanan editing ditampilkan terpisah dalam rincian checkout.</p>
  <ol className="ws-checkout-progress" aria-label="Tahapan pemesanan website">{stepNames.map((name,index)=><li key={name} className={step===index?'current':step>index?'done':''} aria-current={step===index?'step':undefined}><span>{step>index?<Check size={15}/>:String(index+1).padStart(2,'0')}</span><strong>{name}</strong></li>)}</ol>
  <div className="ws-order-layout"><form className="ws-form ws-checkout-wizard" onSubmit={submit} noValidate>
   {logged===false&&<div className="ws-notice">Untuk menyimpan nomor pesanan dan melihat status proyek, <a href="/account/">login atau daftar akun pembeli</a> terlebih dahulu. Kembali ke halaman ini setelah login.</div>}
   {step===0&&<div className="ws-wizard-panel"><span className="ws-wizard-eyebrow">LANGKAH 01 / PILIH DOMAIN</span><h2>Tentukan alamat website.</h2><p>Cari domain langsung melalui sistem BisaBikinWeb. Jika tersedia dan mendukung registrasi otomatis, harganya akan masuk ke total checkout website.</p>
    <div className="ws-form-grid">
     <label className="wide">Nama domain yang diinginkan <div className="ws-domain-check-row"><input type="text" maxLength={253} inputMode="url" autoComplete="off" value={fields.domain} onChange={e=>{setField('domain',e.target.value.toLowerCase());setDomainProduct(null);setDomainManualReview(false);setDomainMessage('');setDomainLater(false)}} placeholder="namabisnis.com"/><button type="button" className="btn" disabled={domainChecking||!normalizedDomain} onClick={async()=>{setDomainChecking(true);setDomainMessage('Memeriksa ketersediaan dan harga domain…');setDomainProduct(null);try{const r=await fetch('https://kdlrobdzlxpjlkxbvzsd.supabase.co/functions/v1/bbweb-domain-sales',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'check',domain:normalizedDomain})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.message||'Pengecekan domain gagal.');if(d.status!=='available')throw Error('Domain sudah terdaftar.');if(!d.product)throw Error('Domain tersedia, tetapi harga belum tersedia di katalog.');if(d.product.auto_registration_enabled!==true){setDomainProduct(null);setDomainManualReview(true);setDomainMessage('Domain tersedia. Harga katalog saat ini '+rupiah(Number(d.product.sale_price_idr))+', tetapi belum mendukung pembayaran otomatis. Nama domain akan dicatat untuk konsultasi; biaya domain tidak termasuk checkout ini dan akan dikonfirmasi tim secara terpisah.');return}setDomainManualReview(false);setDomainProduct(d.product);setDomainMessage('Domain tersedia dan siap ditambahkan ke checkout.')}catch(err:any){setDomainMessage(err.message||'Pengecekan domain gagal.')}finally{setDomainChecking(false)}}}>{domainChecking?'Memeriksa…':'Cek domain'}</button></div><small>Ketersediaan domain diperiksa langsung melalui sistem kami dan akan dicek ulang saat pesanan dibuat. Jika domain ditentukan nanti, domain tetap perlu verifikasi sebelum pembelian.</small></label>
     {domainMessage&&<div className="wide ws-domain-check-result" role="status">{domainProduct?'✓ ':''}{domainMessage}</div>}
     {domainProduct&&<div className="wide ws-selected-design"><strong>{normalizedDomain}</strong><span>Registrasi {domainProduct.registration_years} tahun · {rupiah(Number(domainProduct.sale_price_idr))}</span></div>}
     {domainProduct&&<div className="wide ws-form-grid"><label>Negara pemilik (ISO 2 huruf)<input maxLength={2} value={domainRegistrant.country} onChange={e=>setDomainRegistrant(p=>({...p,country:e.target.value.toUpperCase()}))}/></label><label>Alamat lengkap pemilik domain<input maxLength={240} value={domainRegistrant.address} onChange={e=>setDomainRegistrant(p=>({...p,address:e.target.value}))} placeholder="Jalan dan nomor"/></label><label>Kota<input maxLength={100} value={domainRegistrant.city} onChange={e=>setDomainRegistrant(p=>({...p,city:e.target.value}))}/></label><label>Provinsi<input maxLength={100} value={domainRegistrant.state} onChange={e=>setDomainRegistrant(p=>({...p,state:e.target.value}))}/></label><label>Kode pos<input maxLength={24} value={domainRegistrant.zip} onChange={e=>setDomainRegistrant(p=>({...p,zip:e.target.value}))}/></label></div>}
     <label className="wide ws-domain-later"><input type="checkbox" checked={domainLater} onChange={e=>{setDomainLater(e.target.checked);if(e.target.checked){setField('domain','');setDomainProduct(null);setDomainManualReview(false);setDomainMessage('')}}}/><span>Saya ingin menentukan domain nanti, tanpa biaya domain di checkout ini.</span></label>
    </div>
   </div>}
   {step===2&&<div className="ws-wizard-panel"><span className="ws-wizard-eyebrow">LANGKAH 03 / PAKET WEBSITE</span><h2>Tentukan durasi website.</h2><p>Pilih masa layanan website standar. Harga sudah ditetapkan berdasarkan durasi dan total akhir akan diperiksa serta dikunci oleh server.</p>
    <div className="ws-wizard-packages ws-term-packages">{[['12','1 tahun','Rp1.500.000'],['24','2 tahun','Rp2.000.000'],['36','3 tahun','Rp2.800.000']].map(([months,label,price])=><button key={months} type="button" className={serviceTerm===months?'active':''} aria-pressed={serviceTerm===months} onClick={()=>setServiceTerm(months)}><span>{label}</span><strong>{price}</strong><small>Website standar BisaBikinWeb</small></button>)}</div>
    <div className="ws-form-grid"><label>Jenis industri<select value={fields.category} onChange={e=>setField('category',e.target.value)}>{websiteCategories.map(c=><option key={c.slug} value={c.slug}>{c.label}</option>)}</select></label><label className="wide ws-domain-later"><input type="checkbox" checked={editingAddon} onChange={e=>setEditingAddon(e.target.checked)}/><span>Tambahkan layanan editing website (+Rp350.000)</span></label><label className="wide">Kode promo BisaBikinWeb<input value={promoCode} onChange={e=>setPromoCode(e.target.value.toUpperCase())} maxLength={40} placeholder="Masukkan kode promo"/><small>{promoApplied?'Kode promo aktif: diskon Rp700.000.':'Gunakan kode BISABIKINWEB700 untuk diskon Rp700.000.'}</small></label></div>
   </div>}
   {step===1&&<div className="ws-wizard-panel"><span className="ws-wizard-eyebrow">LANGKAH 02 / PILIH TEMPLATE</span><h2>Pilih tampilan website.</h2><p>Pilih satu template dari katalog 60 desain website yang tersedia. Pilihan ini menjadi referensi awal pengerjaan.</p>
    <label className="wide">Template website<select value={templateSlug} onChange={e=>{const v=e.target.value;setTemplateSlug(v);const d=websiteDemos.find(x=>x.slug===v);if(d)setField('category',d.category)}}><option value="">Pilih template website</option>{websiteDemos.map(d=><option value={d.slug} key={d.slug}>{d.title} — {websiteCategories.find(c=>c.slug===d.category)?.label||d.category}</option>)}</select></label>
    {selectedDesign&&<div className="ws-selected-template-preview"><div className="ws-selected-design"><strong>{selectedDesign.title}</strong><span>{selectedDesign.category} · Template BisaBikinWeb</span><a href={publicDemoUrl(selectedDesign.slug,{subdomainsReady:TEMPLATE_SUBDOMAINS_READY})} target="_blank" rel="noopener noreferrer">Lihat website demo <ArrowUpRight size={15}/></a></div><Preview item={{slug:selectedDesign.slug,title:selectedDesign.title,category:selectedDesign.category,description:selectedDesign.description,features:selectedDesign.highlights,image_url:selectedDesign.image,demo_url:publicDemoUrl(selectedDesign.slug,{subdomainsReady:TEMPLATE_SUBDOMAINS_READY}),theme:selectedDesign.category}}/></div>}
   </div>}
   {step===3&&<div className="ws-wizard-panel"><span className="ws-wizard-eyebrow">LANGKAH 04 / INFORMASI PELANGGAN</span><h2>Ceritakan bisnismu.</h2><p>Informasi pesanan akan tersimpan di akun pembeli; notifikasi transaksional dapat dikirim melalui email resmi BisaBikinWeb.</p>
    <div className="ws-form-grid">
     <label>Nama lengkap *<input maxLength={120} value={fields.full_name} onChange={e=>setField('full_name',e.target.value)} autoComplete="name"/></label>
     <label>Email akun *<input type="email" maxLength={254} value={fields.email} onChange={e=>setField('email',e.target.value)} autoComplete="email" readOnly={logged===true}/><small>Order disimpan menggunakan email akun yang sedang login.</small></label>
     <div className="ws-phone-field"><label>Kode negara<select value={phoneCountryCode} onChange={e=>setPhoneCountryCode(e.target.value)}><option value="+62">Indonesia (+62)</option><option value="+60">Malaysia (+60)</option><option value="+65">Singapura (+65)</option><option value="+1">Amerika/Kanada (+1)</option><option value="+44">Inggris (+44)</option><option value="+61">Australia (+61)</option><option value="+91">India (+91)</option><option value="+971">Uni Emirat Arab (+971)</option></select></label><label>Nomor WhatsApp *<input maxLength={32} value={fields.phone} onChange={e=>setField('phone',e.target.value)} placeholder="81234567890" autoComplete="tel"/></label></div>
     <label>Nama perusahaan / bisnis *<input maxLength={160} value={fields.company} onChange={e=>setField('company',e.target.value)} autoComplete="organization"/></label>
     <label className="wide">Contoh website referensi (opsional)<input type="url" maxLength={500} value={fields.reference_url} onChange={e=>setField('reference_url',e.target.value)} placeholder="https://..."/></label>
     <label className="wide">Brief kebutuhan website *<textarea rows={6} maxLength={3200} value={fields.brief} onChange={e=>setField('brief',e.target.value)} placeholder="Tujuan website, halaman, fitur, target pelanggan, kebutuhan integrasi, dan estimasi deadline..."/></label>
    </div>
   </div>}
   {step===4&&<div className="ws-wizard-panel"><span className="ws-wizard-eyebrow">LANGKAH 05 / KONFIRMASI</span><h2>Periksa sebelum bayar.</h2><p>Rincian harga mengikuti durasi, add-on, kode promo, dan katalog domain. Pembayaran dilakukan dalam satu transaksi DOKU.</p>
    <dl className="ws-wizard-review"><div><dt>Domain</dt><dd>{domainProduct?normalizedDomain:domainManualReview?normalizedDomain+' (konsultasi manual)':'Akan ditentukan nanti'}</dd></div>{domainProduct&&<div><dt>Registrasi domain ({domainProduct.registration_years} tahun)</dt><dd>{rupiah(Number(domainProduct.sale_price_idr))}</dd></div>}{domainManualReview&&<div><dt>Biaya domain</dt><dd>Belum ditagihkan · konfirmasi terpisah</dd></div>}<div><dt>Template</dt><dd>{selectedDesign?.title||'-'}</dd></div><div><dt>Paket website</dt><dd>Website BisaBikinWeb</dd></div><div><dt>Durasi layanan</dt><dd>{serviceTerm==='12'?'1 tahun':serviceTerm==='24'?'2 tahun':'3 tahun'}</dd></div><div><dt>Pelanggan</dt><dd>{fields.full_name} · {fields.company}</dd></div><div><dt>Kontak</dt><dd>{fields.email} · {normalizedPhone}</dd></div><div><dt>Harga website</dt><dd>{rupiah(websiteBasePrice)}</dd></div>{editingAddon&&<div><dt>Editing website</dt><dd>{rupiah(WEBSITE_EDITING_ADDON)}</dd></div>}{promoApplied&&<div><dt>Promo {WEBSITE_PROMO_CODE}</dt><dd>-{rupiah(promoDiscount)}</dd></div>}<div><dt>Total pembayaran</dt><dd><strong>{rupiah(checkoutTotal)}</strong></dd></div></dl>
    <label className="ws-wizard-agreement"><input type="checkbox" checked={acceptedTerms} onChange={e=>setAcceptedTerms(e.target.checked)}/><span>Saya setuju membayar total website'+(domainProduct?' dan registrasi domain':'')+' di atas melalui DOKU.'+(domainManualReview?' Saya memahami domain dicatat untuk konsultasi manual dan tidak termasuk pembayaran ini.':'')+' Saya menyetujui <a href="/terms/" target="_blank" rel="noopener noreferrer">Syarat & Ketentuan</a> serta <a href="/privacy/" target="_blank" rel="noopener noreferrer">Kebijakan Privasi</a>.</span></label>
   </div>}
   {error&&<p className="ws-error" role="alert">{error}</p>}
   <div className="ws-wizard-actions">{step>0&&<button type="button" className="btn" onClick={goBack} disabled={busy}>Kembali</button>}
    {step<4?<button type="button" className="btn primary" onClick={goNext}>Lanjut ke {stepNames[step+1]} <ArrowRight size={16}/></button>:
    <button type="submit" className="btn primary" disabled={busy||!logged}>{busy?'Memproses pesanan...':directCheckout?'Konfirmasi & bayar dengan DOKU':'Kirim permintaan penawaran Custom'} <ArrowUpRight size={16}/></button>}</div>
  </form>
  <aside className="ws-order-summary"><small>RINGKASAN PESANAN</small><h3>Website BisaBikinWeb · {Number(serviceTerm)/12} tahun</h3><strong>{rupiah(websiteBasePrice)}</strong>{domainProduct&&<p>Domain {normalizedDomain}: <strong>{rupiah(Number(domainProduct.sale_price_idr))}</strong></p>}{domainManualReview&&<p>Domain {normalizedDomain}: <strong>Konsultasi manual, belum termasuk checkout</strong></p>}<p>Total website, add-on, promo, dan domain ditagihkan dalam satu transaksi DOKU. Hosting dan perpanjangan domain tidak termasuk.</p>{editingAddon&&<p>Editing website: <strong>{rupiah(WEBSITE_EDITING_ADDON)}</strong></p>}{promoApplied&&<p>Diskon promo: <strong>-{rupiah(promoDiscount)}</strong></p>}<strong className="ws-summary-total">Total: {rupiah(checkoutTotal)}</strong><ul>{['Website responsif','Penyesuaian template dan identitas bisnis','SEO on-page dasar','Konsultasi dan pengerjaan sesuai brief'].map(f=><li key={f}><Check size={14}/>{f}</li>)}</ul><div className="ws-summary-note"><Clock3 size={18}/> Bayar langsung setelah konfirmasi.</div><div className="ws-summary-note"><ShieldCheck size={18}/> Nominal DOKU selalu dibuat dan dikunci oleh server.</div></aside></div>
 </section></div>;
}

export function WebsiteClientProjects({whatsappNumber}:{whatsappNumber:string}){
 const redirectedToConsultation=useRef(false);
 const [consultOrderId]=useState<string>(()=>{
  if(typeof window==='undefined')return '';
  const fromReturn=new URLSearchParams(window.location.search).get('consult')||'';
  let fromCheckout='';
  try{fromCheckout=sessionStorage.getItem(pendingConsultationKey)||''}catch{}
  const id=fromReturn||fromCheckout;
  return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)?id:'';
 });
 const [orders,setOrders]=useState<any[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState(''),[logged,setLogged]=useState<boolean|null>(null);
 const [selected,setSelected]=useState(''),[note,setNote]=useState(''),[sending,setSending]=useState(false),[notice,setNotice]=useState('');
 const [payingId,setPayingId]=useState('');
 const [approvingId,setApprovingId]=useState(''),[acceptedQuoteId,setAcceptedQuoteId]=useState('');
 const safeDokuUrl=(raw:unknown,mode:string)=>{try{const u=new URL(String(raw||''));return u.protocol==='https:'&&!u.username&&!u.password&&(mode==='production'?['checkout.doku.com','jokul.doku.com']:['sandbox.doku.com']).includes(u.hostname)?u.href:''}catch{return ''}};
 async function payNow(id:string){setPayingId(id);setError('');setNotice('');try{const result=await websiteStoreApi('create_payment',{id});const url=safeDokuUrl(result.redirect_url,result.environment);if(!url)throw Error('Tautan DOKU tidak valid.');rememberPaidConsultation(id);location.assign(url);}catch(e:any){setError(String(e.message||'Pembayaran DOKU belum dapat dibuka.'));setPayingId('');}}
 async function approveQuote(order:any){
  if(approvingId||acceptedQuoteId!==order.id)return;
  setApprovingId(order.id);setError('');setNotice('');
  try{
   await websiteStoreApi('approve_quote',{id:order.id,expected_total:Number(order.quoted_total)});
   setAcceptedQuoteId('');
   await loadOrders();
   setNotice('Penawaran disetujui dan tersimpan. Kamu bisa melanjutkan pembayaran resmi DOKU.');
  }catch(e:any){setError(String(e.message||'Persetujuan penawaran belum dapat disimpan.'))}
  finally{setApprovingId('')}
 }
 async function loadOrders(){const session=await customerGetSession();setLogged(Boolean(session));if(!session)return;const r=await websiteStoreApi('my_orders',{},session.access_token);setOrders(r.orders||[]);}
 useEffect(()=>{let alive=true;(async()=>{try{if(alive)await loadOrders()}catch(e:any){if(alive)setError(String(e.message||'Gagal memuat proyek.'))}finally{if(alive)setBusy(false)}})();return()=>{alive=false}},[]);
 // DOKU redirects back here; the webhook, not the callback query, must confirm payment.
 useEffect(()=>{
  if(!consultOrderId||!logged||busy||redirectedToConsultation.current)return;
  const paidOrder=orders.find(order=>order.id===consultOrderId&&order.payment_status==='paid');
  if(!paidOrder)return;
  const digits=whatsappNumber.replace(/\D/g,'');
  if(digits.length<10||digits.length>15){setError('Nomor WhatsApp konsultasi belum valid. Hubungi admin BisaBikinWeb.');return;}
  redirectedToConsultation.current=true;
  try{
   sessionStorage.removeItem(pendingConsultationKey);
   const cleanUrl=new URL(window.location.href);
   cleanUrl.searchParams.delete('consult');
   history.replaceState(history.state,'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
  }catch{}
  window.location.assign(whatsapp(whatsappNumber,websitePaidConsultationMessage(paidOrder)));
 },[consultOrderId,logged,busy,orders,whatsappNumber]);
 // Provider notifications can arrive after the browser returns; retry status briefly.
 useEffect(()=>{
  if(!consultOrderId||!logged||redirectedToConsultation.current)return;
  let polls=0;
  const timer=window.setInterval(()=>{
   if(redirectedToConsultation.current||++polls>40){window.clearInterval(timer);return;}
   void loadOrders().catch((e:any)=>setError(String(e.message||'Gagal memeriksa status pembayaran.')));
  },3000);
  return()=>window.clearInterval(timer);
 },[consultOrderId,logged]);
 async function requestRevision(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!selected)return;setSending(true);setError('');setNotice('');try{await websiteStoreApi('request_revision',{id:selected,note});setNotice('Permintaan revisi berhasil disimpan.');setSelected('');setNote('');await loadOrders();}catch(e:any){setError(String(e.message||'Revisi belum tersimpan.'))}finally{setSending(false)}}
 return <section className="section ws-root ws-projects">
  <small>CLIENT AREA / WEBSITE PROJECTS</small><h1>Website yang<br/><em>sedang dibangun.</em></h1>
  <p>Pantau permintaan dan progres pengerjaan website, terpisah dari pesanan merchandise.</p>
  <div className="ws-actions"><a href="/pesan-website/" className="btn primary">Buat pesanan baru <ArrowUpRight size={15}/></a><a href="/account/" className="btn">Akun pembeli</a><button type="button" className="btn" onClick={()=>{setBusy(true);loadOrders().catch((e:any)=>setError(String(e.message))).finally(()=>setBusy(false))}}>Perbarui status pembayaran</button></div>
  {busy&&<p>Memuat data...</p>}{!busy&&!logged&&<div className="ws-notice">Masuk melalui <a href="/account/">akun pembeli</a> untuk melihat proyek.</div>}
  {error&&<p className="ws-error" role="alert">{error}</p>}{notice&&<p className="ws-notice" role="status">{notice}</p>}
  {!busy&&logged&&orders.length===0&&<div className="ws-empty">Belum ada permintaan website yang tersimpan.</div>}
  <div className="ws-project-list">{orders.map(o=><article key={o.id}>
   <small>{o.order_no} · {new Date(o.created_at).toLocaleDateString('id-ID')}</small>
   <h3>{o.company||'Website bisnis'} — Website BisaBikinWeb{o.order_total_breakdown?.package?.term_months?' · '+(Number(o.order_total_breakdown.package.term_months)/12)+' tahun':''}</h3>
   <p>{websiteStatusLabel[o.status]||o.status}</p>
   <span>Status pembayaran: {o.payment_status==='not_invoiced'?'Belum ada invoice':o.payment_status}</span>
   <p>Domain yang diminta: {o.requested_domain||'Belum ditentukan'} (status: {o.domain_status==='manual_review'?'Perlu diperiksa':o.domain_status})</p>
   {o.id===consultOrderId&&o.payment_status!=='paid'&&<p className="ws-notice">Menunggu konfirmasi pembayaran DOKU. Setelah pembayaran benar-benar terverifikasi, WhatsApp konsultasi akan terbuka otomatis.</p>}
   {o.quoted_total!=null&&<strong>Total pesanan: {rupiah(Number(o.quoted_total))}</strong>}{o.order_total_breakdown?.editing_addon&&<p>Editing website: {rupiah(Number(o.order_total_breakdown.editing_addon.price))}</p>}{o.order_total_breakdown?.promo&&<p>Promo {o.order_total_breakdown.promo.code}: diskon {rupiah(Number(o.order_total_breakdown.promo.discount))}</p>}
   {o.status==='proposal'&&Number(o.quoted_total)>0&&o.payment_status==='not_invoiced'&&<section className="ws-quote-approval" aria-label="Persetujuan penawaran website">
    <h4>Penawaran resmi siap ditinjau</h4><p>Admin telah menetapkan harga final untuk pesanan ini. Tidak ada pembayaran yang diproses sebelum persetujuanmu.</p>
    <strong>{rupiah(Number(o.quoted_total))}</strong>
    {o.requested_domain&&!['available','registered'].includes(o.domain_status)&&<p>Domain masih perlu verifikasi manual. Tunggu admin menyelesaikan pemeriksaan sebelum menyetujui.</p>}
    <label className="ws-wizard-agreement"><input type="checkbox" checked={acceptedQuoteId===o.id} onChange={e=>setAcceptedQuoteId(e.target.checked?o.id:'')}/><span>Saya telah meninjau dan menyetujui nominal final di atas, paket, serta kebutuhan domain yang tertera.</span></label>
    <button type="button" className="btn primary" disabled={approvingId===o.id||acceptedQuoteId!==o.id||(!!o.requested_domain&&!['available','registered'].includes(o.domain_status))} onClick={()=>void approveQuote(o)}>{approvingId===o.id?'Menyimpan persetujuan...':'Setujui penawaran & lanjut pembayaran'} <ArrowUpRight size={16}/></button>
   </section>}
   <div className="ws-client-payment">
     <small>PEMBAYARAN WEBSITE VIA DOKU</small>
     {o.payment_status==='paid'?<p className="ws-payment-paid"><Check size={16}/> Pembayaran DOKU terkonfirmasi. {o.id===consultOrderId?'Membuka WhatsApp konsultasi secara otomatis...':'Pengerjaan dapat dilanjutkan.'}</p>:
      o.payment_status==='refunded'?<p>Pembayaran dikembalikan. Hubungi admin bila perlu konfirmasi.</p>:
      o.payment?.status==='unknown'||o.payment?.status==='expired'?<p>Status invoice perlu diverifikasi admin sebelum pembayaran ulang.</p>:
      o.status==='awaiting_payment'&&Number(o.quoted_total)>0?<>
       <p>Nominal final: <strong>{rupiah(Number(o.quoted_total))}</strong>. Pilih metode pembayaran yang aktif langsung di halaman resmi DOKU Checkout.</p>
        <DokuPaymentChannels/>
       {safeDokuUrl(o.payment?.redirect_url,o.payment?.environment)?<a className="btn primary" href={safeDokuUrl(o.payment.redirect_url,o.payment.environment)} onClick={()=>rememberPaidConsultation(o.id)} rel="noopener noreferrer">Lanjutkan pembayaran DOKU <ArrowUpRight size={16}/></a>:
        o.payment?.status==='created'||o.payment?.status==='authorized'?<p>Invoice sedang diproses. Segarkan status atau hubungi admin.</p>:
        <button type="button" className="btn primary" disabled={payingId===o.id} onClick={()=>void payNow(o.id)}>{payingId===o.id?'Mempersiapkan pembayaran...':'Bayar dengan DOKU'} <ArrowUpRight size={16}/></button>}
      </>:<p>Menunggu admin menyetujui penawaran dan menetapkan invoice.</p>}
   </div>
   <div className="ws-timeline"><h4>Riwayat progres</h4><ol>{(o.events||[]).map((ev:any,i:number)=><li key={i}><small>{new Date(ev.created_at).toLocaleString('id-ID')}</small><strong>{websiteStatusLabel[ev.event_type]||ev.event_type}</strong>{ev.note&&<p>{ev.note}</p>}</li>)}</ol></div>
   {o.status==='client_review'&&<div className="ws-revision">
    {selected===o.id?<form onSubmit={requestRevision}><label htmlFor={'revision-'+o.id}>Tulis permintaan revisi</label><textarea id={'revision-'+o.id} minLength={10} maxLength={1200} rows={3} required value={note} onChange={e=>setNote(e.target.value)} placeholder="Bagian mana yang perlu diubah?"/><div className="ws-actions"><button type="submit" disabled={sending} className="btn primary">{sending?'Mengirim...':'Kirim revisi'}</button><button type="button" className="btn" onClick={()=>{setSelected('');setNote('')}}>Batal</button></div></form>:<button type="button" className="btn primary" onClick={()=>setSelected(o.id)}>Ajukan revisi</button>}
   </div>}
  </article>)}</div>
 </section>;
}

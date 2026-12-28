import {createHash} from 'node:crypto';
import {indexNowKey} from './static-source/lib/indexnow-key.mjs';
import {build} from 'vite';
import {isNewsArticle,makeNewsSitemap,getFreshNewsArticles} from './static-source/lib/news.mjs';
import {mergeEditorialPosts} from './static-source/lib/editorial-posts.mjs';
import {assessEditorialIndexReadiness} from './static-source/lib/editorial-quality.mjs';
import {approvedAiNewsExifDescriptions,patchWebpExifDisclosure,readWebpExifMetadata} from './static-source/lib/editorial-webp-metadata.mjs';
import {geoGuideArticles} from './static-source/lib/geo-guides.mjs';
// Source-backed evergreen SEO guides share the existing editorial article route, metadata and sitemap pipeline.
import {cityLandingPages} from './static-source/lib/city-pages.mjs';
import {provincePages,localityPages,provinceBySlug,localityByPath} from './static-source/lib/geo-pages.mjs';
import {industryPages,industryByPath} from './static-source/lib/industry-pages.mjs';
import {keywordPages,keywordPageByPath} from './static-source/lib/seo-solutions.mjs';
import {serviceSeoById} from './static-source/lib/service-seo.mjs';
import {editorialSeoMap} from './static-source/lib/editorial-seo-map.mjs';
import {websiteDemos} from './static-source/lib/website-demos.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const configFile=new URL('./vite.pages.mjs',import.meta.url).pathname;
await build({configFile});
await build({configFile,publicDir:false,build:{ssr:'render.tsx',outDir:'../.pages-ssr',emptyOutDir:true}});
const {render,defaults}=await import('./.pages-ssr/render.js');

async function fetchPublishedArticles(){
  // Reproducible SEO validation can use repository articles without a database request.
  if(process.env.BBWEB_OFFLINE_BUILD==='1'){
    console.log('Offline build: using repository articles; Supabase is not contacted.');
    return null;
  }
  try{
    const source=await readFile('static-source/lib/supabase.ts','utf8');
    const supabaseUrl=source.match(/const SUPABASE_URL='([^']+)'/)?.[1];
    const publishableKey=source.match(/const SUPABASE_KEY='([^']+)'/)?.[1];
    if(!supabaseUrl||!publishableKey)throw new Error('Konfigurasi Supabase publik tidak ditemukan');
    const endpoint=new URL('/rest/v1/bbweb_articles',supabaseUrl);
    endpoint.searchParams.set('select','id,title,category,read_time,summary,body,cover_image_url,image_alt,image_caption,image_credit,image_license,image_source_url,source_urls,editorial_checked_at,views_count,sort_order,status,is_active,published_at,updated_at,created_at,seller_id,author_store_name,author_type');
    endpoint.searchParams.set('is_active','eq.true');
    endpoint.searchParams.set('status','eq.published');
    endpoint.searchParams.set('order','sort_order.asc,published_at.desc');
    const response=await fetch(endpoint,{headers:{apikey:publishableKey,Accept:'application/json'},signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('Supabase merespons HTTP '+response.status);
    const rows=await response.json();
    if(!Array.isArray(rows))throw new Error('Data artikel Supabase bukan array');
    const seen=new Set();
    return rows.map(row=>({
      id:String(row.id||'').trim().toLowerCase(),
      title:String(row.title||'').trim(),
      category:String(row.category||'Business').trim()||'Business',
      read:String(row.read_time||'3 menit').trim()||'3 menit',
      summary:String(row.summary||'').trim(),
      body:Array.isArray(row.body)?row.body.map(p=>String(p??'').trim()).filter(Boolean):[],
      image:String(row.cover_image_url||'').trim(),
      cover_image_url:String(row.cover_image_url||'').trim(),
      image_alt:String(row.image_alt||'').trim(),
      image_caption:String(row.image_caption||'').trim(),
      image_credit:String(row.image_credit||'').trim(),
      image_license:String(row.image_license||'').trim(),
      image_source_url:String(row.image_source_url||'').trim(),
      source_urls:Array.isArray(row.source_urls)?row.source_urls:[],
      editorial_checked_at:row.editorial_checked_at||null,
      views_count:Number(row.views_count||0),
      published_at:row.published_at||null,
      updated_at:row.updated_at||row.published_at||null,
      created_at:row.created_at||row.published_at||null,
      seller_id:row.seller_id||null,
      author_store_name:String(row.author_store_name||'BisaBikinWeb').trim(),
      author_type:row.author_type==='seller'?'seller':'editorial',
      sort_order:row.sort_order??100
    })).filter(article=>{
      if(!/^[a-z0-9][a-z0-9_-]{0,159}$/.test(article.id)||!article.title||seen.has(article.id))return false;
      seen.add(article.id);
      return true;
    });
  }catch(error){
    console.warn('Artikel live belum bisa dimuat saat build; memakai artikel bawaan.',error instanceof Error?error.message:String(error));
    return null;
  }
}
const liveArticles=await fetchPublishedArticles();
let buildArticles=mergeEditorialPosts(liveArticles?.length?liveArticles:defaults.articles);
// Panduan editorial bermutu tetap tersedia pada hasil build, termasuk saat fetch Supabase gagal.
for(const guide of geoGuideArticles){
  if(!buildArticles.some(article=>article.id===guide.id))buildArticles.push(guide);
}
// Reject malformed article records before route metadata generation. A missing title must not break the full site build.
const invalidBuildArticles=buildArticles.filter(article=>!article||typeof article.id!=='string'||!article.id.trim()||typeof article.title!=='string'||!article.title.trim());
if(invalidBuildArticles.length){
 console.warn('Excluded malformed article records from prerender:',invalidBuildArticles.map(article=>String(article?.id||'(missing id)')).join(', '));
 buildArticles=buildArticles.filter(article=>article&&typeof article.id==='string'&&article.id.trim()&&typeof article.title==='string'&&article.title.trim());
}
// Artikel SEO baru: website ekspor untuk bisnis Indonesia.
const exportArticle={"id":"website-ekspor-bisnis-internasional","title":"Website Ekspor: Cara Bisnis Indonesia Menjangkau Buyer Internasional","category":"Bisnis dan Teknologi","read":"8 menit","summary":"Website ekspor membantu buyer internasional memeriksa profil, katalog, kapasitas, dan mengirim RFQ. Pelajari struktur halaman, SEO, dan checklist sebelum diluncurkan.","body":["Website ekspor adalah pusat informasi digital yang membantu calon buyer memeriksa perusahaan, produk, kapasitas pasokan, dan cara meminta penawaran dari pemasok Indonesia. Website yang baik membuat informasi penting mudah ditemukan dan diverifikasi, tetapi tidak menjamin pesanan datang otomatis.","## Informasi yang harus dapat diperiksa buyer","### Profil perusahaan dan legalitas","Tampilkan nama badan usaha atau nama dagang yang konsisten, alamat dan kontak bisnis, lokasi fasilitas, jenis usaha, serta penjelasan singkat tentang pengalaman dan proses produksi. Cantumkan nomor izin, sertifikasi, atau keanggotaan hanya jika masih berlaku dan dapat dibuktikan. Hindari memakai logo sertifikasi yang tidak dimiliki atau klaim kapasitas yang belum pernah diuji.","### Katalog dan spesifikasi produk","Setiap produk sebaiknya memiliki halaman sendiri dengan nama dagang dan nama umum, bahan atau komposisi, grade, ukuran, variasi, pilihan kemasan, foto aktual, negara asal, serta spesifikasi yang relevan. Untuk komoditas, jelaskan bentuk produk, kadar air atau parameter mutu bila memang diukur, metode pengemasan, dan toleransi yang disepakati. Jangan mengisi angka teknis dengan perkiraan.","### Kapasitas, MOQ, dan waktu pemenuhan","Buyer perlu mengetahui apakah pemasok mampu memenuhi volume dan jadwal yang diminta. Jelaskan minimum order quantity, kapasitas bulanan yang realistis, waktu produksi, musim pasokan jika relevan, dan pelabuhan atau titik pengiriman yang biasa digunakan. Bedakan kapasitas terpasang dari kapasitas yang benar-benar tersedia untuk pesanan baru.","## Struktur halaman website ekspor","### Beranda dan company profile","Beranda harus menjawab tiga hal dalam beberapa detik: perusahaan menjual apa, siapa calon pembelinya, dan bagaimana menghubungi pemasok. Company profile kemudian menjelaskan fasilitas, proses kendali mutu, tim, lokasi, dan bukti usaha yang relevan. Gunakan foto fasilitas dan produk milik sendiri bila tersedia.","### Halaman produk dan katalog","Jangan menumpuk semua barang dalam satu halaman panjang. Buat kategori yang mudah dipindai dan URL yang deskriptif untuk produk utama. Sediakan lembar spesifikasi yang bisa diunduh jika buyer membutuhkan dokumen teknis, tetapi pastikan informasi pada PDF sama dengan informasi di halaman web.","### Formulir inquiry atau Request for Quotation","Formulir RFQ sebaiknya meminta nama perusahaan, negara, email bisnis, produk yang diminati, volume, spesifikasi, tujuan pengiriman, dan perkiraan waktu pembelian. Jangan meminta data yang tidak diperlukan. Kirim konfirmasi setelah formulir diterima dan tetapkan siapa di tim yang bertanggung jawab membalas.","## SEO dan versi bahasa untuk pasar sasaran","### Halaman yang fokus pada kebutuhan buyer","Gunakan satu halaman untuk satu produk atau kelompok produk yang benar-benar berbeda. Tulis judul dan deskripsi yang menjelaskan produk, spesifikasi, dan asal pemasok. Hubungkan halaman produk dengan company profile, sertifikasi yang relevan, FAQ, dan formulir RFQ. Foto perlu dikompresi, diberi teks alternatif yang akurat, dan tidak mengandung klaim yang tidak didukung.","### Versi bahasa dan hreflang","Jika perusahaan melayani buyer berbahasa Inggris, siapkan terjemahan yang diperiksa manusia, bukan sekadar mengganti navigasi. Pastikan spesifikasi, satuan, istilah perdagangan, dan kontak tetap konsisten. Jika ada versi bahasa atau wilayah yang setara, Google Search Central menyarankan penggunaan anotasi hreflang agar mesin pencari memahami hubungan antarversi. Setiap versi perlu menunjuk dirinya sendiri dan versi alternatif yang relevan.","## Gunakan Inaexport sebagai kanal pendukung","Website perusahaan tidak harus menjadi satu-satunya tempat calon buyer menemukan pemasok. Inaexport merupakan direktori B2B resmi Direktorat Jenderal Pengembangan Ekspor Nasional, Kementerian Perdagangan. Perusahaan yang memenuhi persyaratan ekspor dapat menyiapkan profil dan informasi produk agar dapat ditemukan buyer melalui platform tersebut. Profil di direktori dan website perusahaan sebaiknya saling konsisten, tetapi keduanya memiliki fungsi berbeda: direktori membantu penemuan, sedangkan website menjadi pusat informasi milik perusahaan.","## Checklist sebelum website dipromosikan","- Nama perusahaan, alamat, email, dan nomor WhatsApp konsisten di seluruh halaman.","- Foto produk dan fasilitas benar-benar mewakili barang yang dapat dipasok.","- Spesifikasi, kapasitas, MOQ, sertifikasi, dan waktu produksi sudah diperiksa pemilik proses.","- Formulir RFQ diuji dari ponsel dan email pemberitahuan diterima tim yang tepat.","- Halaman produk memiliki judul, deskripsi, URL, alt text, dan tautan internal yang relevan.","- Versi bahasa diperiksa penutur atau editor yang memahami istilah produk dan perdagangan.","- Kebijakan privasi menjelaskan data inquiry yang dikumpulkan dan tujuan penggunaannya.","## Kesalahan yang perlu dihindari","Kesalahan yang sering merusak kepercayaan buyer adalah foto stok yang seolah-olah dokumentasi pabrik, klaim sertifikasi tanpa bukti, spesifikasi yang berbeda antara halaman dan katalog PDF, formulir yang tidak pernah dibalas, serta halaman bahasa Inggris yang hanya menerjemahkan menu. Lebih baik menampilkan informasi yang lebih sedikit tetapi akurat daripada memenuhi website dengan klaim yang tidak bisa dipertanggungjawabkan.","## FAQ: Apakah website otomatis mendatangkan buyer internasional?","Tidak. Website membantu buyer menemukan dan memeriksa informasi pemasok, tetapi hasil penjualan tetap dipengaruhi mutu produk, harga, kesiapan dokumen, kecocokan pasar, promosi, dan kecepatan tindak lanjut. Gabungkan website dengan direktori B2B, pameran, jaringan dagang, dan proses penjualan yang terukur.","## Referensi resmi","Referensi diperiksa pada 1 Desember 2026: [Inaexport — About](https://inaexport.id/about), [Google Search Central — Localized Versions](https://developers.google.com/search/docs/specialty/international/localized-versions), dan [Google Search Central — SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide).","## Artikel terkait","Lanjutkan dengan [panduan katalog digital untuk ekspor](https://bisabikinweb.site/artikel/katalog-digital-untuk-ekspor/), [company profile untuk UMKM](https://bisabikinweb.site/artikel/panduan-company-profile-umkm/), dan [SEO lokal untuk UMKM](https://bisabikinweb.site/artikel/seo-lokal-umkm-2026/).","## Konsultasi website ekspor","Jika bisnis membutuhkan company profile, katalog produk, atau formulir RFQ yang disusun untuk buyer internasional, BisaBikinWeb dapat membantu merancang struktur website dan alur inquiry. Kunjungi [BisaBikinWeb](https://bisabikinweb.site/jasa/) untuk melihat layanan dan menyiapkan kebutuhan proyek."],"image":"https://bisabikinweb.site/editorial-covers/website-ekspor-bisnis-internasional.webp","cover_image_url":"https://bisabikinweb.site/editorial-covers/website-ekspor-bisnis-internasional.webp","image_alt":"Pemilik usaha Indonesia menyiapkan katalog produk ekspor melalui laptop di area gudang dengan palet dan kontainer pengiriman di latar.","image_caption":"Ilustrasi AI — pemilik usaha menyiapkan katalog produk dan inquiry ekspor di gudang; bukan dokumentasi perusahaan atau transaksi tertentu.","image_credit":"Ilustrasi AI orisinal: OpenAI Image Generation; dikurasi Redaksi BisaBikinWeb Indonesia.","image_license":"Ilustrasi AI orisinal yang dibuat untuk BisaBikinWeb Indonesia dan dapat digunakan untuk keperluan editorial serta komersial; bukan foto pihak ketiga atau dokumentasi peristiwa.","image_source_url":"https://bisabikinweb.site/editorial-covers/website-ekspor-bisnis-internasional.webp","source_urls":["https://inaexport.id/about","https://developers.google.com/search/docs/specialty/international/localized-versions","https://developers.google.com/search/docs/fundamentals/seo-starter-guide"],"editorial_checked_at":"2026-12-01T18:44:05+07:00","published_at":"2026-10-21T00:00:00+07:00","updated_at":"2026-12-01T18:44:05+07:00","created_at":"2026-10-21T00:00:00+07:00","seller_id":null,"author_store_name":"BisaBikinWeb","author_type":"editorial","sort_order":0};
if(!buildArticles.some(article=>article.id===exportArticle.id))buildArticles.unshift(exportArticle);

const buildData={...defaults,articles:buildArticles};
// Automated length/source checks are only a minimum gate; editors still review originality and factual accuracy.
const editorialReadiness=new Map(buildArticles.map(article=>[article.id,assessEditorialIndexReadiness(article)]));
const editorialIndexReady=article=>editorialReadiness.get(article.id)?.indexReady===true;
const editorialNewsNoindexFollow=article=>isNewsArticle(article)&&!editorialIndexReady(article);
const freshNewsArticles=getFreshNewsArticles(buildArticles.filter(editorialIndexReady));
const origin='https://bisabikinweb.site';
const brand='BisaBikinWeb Indonesia';
const logo=origin+'/brand/bisabikinweb-logo-compact.svg';
const phone='+62882003740969';
const email='bisabikinw3b@gmail.com';
const pages={
  '/':['Jasa Pembuatan Website | BisaBikinWeb Indonesia','Jasa bikin website profesional untuk UMKM dan bisnis Indonesia. Desain responsif, SEO-ready, harga transparan mulai Rp1,49 juta.'],
  '/jasa':['Jasa Pembuatan Website Bisnis','Butuh jasa pembuatan website untuk bisnis atau UMKM? Pilih landing page, company profile, toko online, atau web app. Paket mulai Rp1,49 juta.'],
  '/wilayah':['Jasa Website di Seluruh Indonesia','Lihat daftar layanan jasa bikin web BisaBikinWeb untuk Jakarta, Bandung, Surabaya, Medan, Makassar, seluruh 38 provinsi dan kota/kabupaten lainnya di Indonesia.'],
  '/harga':['Harga Jasa Pembuatan Website','Paket jasa pembuatan website mulai Rp1,49 juta. Bandingkan landing page, company profile, toko online, dan web app; domain serta hosting terpisah.'],
  '/portfolio':['Portofolio Website Bisnis & Brand','Jelajahi contoh website nyata BisaBikinWeb untuk Berbeda, Karpenter, Mejavi Skin+, GoO Ninks, dan GoJogja Travel. Lihat studi kasus dan layanan terkait.'],
  '/partner':['Produk Partner BisaBikinWeb Indonesia','Jelajahi layanan domain, web hosting, VPS, dan email bisnis dari partner BisaBikinWeb. Temukan pilihan infrastruktur digital untuk website dan operasional bisnis.'],
  '/layanan-digital':['Layanan Digital: Pulsa, Data, Token & Travel','Rencana layanan digital BisaBikinWeb meliputi pulsa, paket data, token listrik, dan kebutuhan perjalanan. Fitur masih dalam tahap persiapan.'],
  '/merch':['Merchandise & Koleksi Apparel BisaBikinWeb','Jelajahi koleksi merchandise BisaBikinWeb, desain apparel, dan produk kreatif. Lihat pilihan produk, informasi stok, varian, serta cara pemesanan.'],
  '/tentang':['Tentang Studio Digital BisaBikinWeb di Yogyakarta','Kenali pendekatan dan proses kerja BisaBikinWeb dalam merancang website bisnis. Dari kebutuhan UMKM hingga solusi web khusus untuk perusahaan.'],
  '/perusahaan/pt-ghazali-digital-indonesia':['Profil PT Ghazali Digital Indonesia','PT GHAZALI DIGITAL INDONESIA adalah perusahaan pengembangan solusi digital yang menaungi BisaBikinWeb. Kenali profil perusahaan, layanan teknologi dan digital marketing, serta founder Bondan Bani Ghazali.'],
  '/kontak':['Konsultasi Jasa Website','Konsultasikan pembuatan website untuk bisnis atau UMKM. Sampaikan jenis usaha, fitur, anggaran, dan target waktu untuk penawaran yang sesuai.'],
  '/artikel':['Pusat Edukasi Digital BisaBikinWeb','Baca panduan praktis dan orisinal tentang domain, hosting, keamanan website, SEO teknis, Google Search Console, dan pengembangan bisnis digital.'],
  '/berita':['Berita Bisnis, Ekonomi & Teknologi','Ikuti berita terkurasi BisaBikinWeb seputar ekonomi, bisnis, politik, teknologi, dan perkembangan dalam maupun luar negeri dengan rujukan sumber.'],
  '/redaksi':['Redaksi & Kebijakan Koreksi Berita','Ketahui standar editorial BisaBikinWeb: penggunaan sumber, verifikasi fakta, koreksi berita, hak penggunaan gambar, dan informasi kontak redaksi.'],
  '/privacy':['Kebijakan Privasi & Penggunaan Data','Baca bagaimana BisaBikinWeb mengumpulkan, memproses, dan melindungi data saat konsultasi website, berlangganan konten, dan transaksi.'],
  '/terms':['Syarat & Ketentuan Layanan Website','Pelajari syarat penggunaan website BisaBikinWeb, layanan digital, ketentuan pemesanan, dan tanggung jawab pengguna.'],
  '/refund':['Kebijakan Refund & Pembatalan','Informasi kebijakan pengembalian, pembatalan, serta penanganan permintaan refund untuk produk dan layanan BisaBikinWeb.'],
  '/shipping':['Informasi Pengiriman Merchandise','Temukan informasi proses pengiriman merchandise BisaBikinWeb, konfirmasi alamat dan ongkir, serta pemantauan status pesanan.'],
  '/cart':['Keranjang','Tinjau wishlist dan produk Anda.'],
  '/checkout':['Checkout Merchandise','Selesaikan detail pengiriman dan lanjutkan pembayaran merchandise Bisabikinweb.'],
  '/payment':['Pengalihan Pembayaran DOKU — BisaBikinWeb','Pengalihan aman tautan pembayaran lama ke DOKU Checkout resmi.'],
  '/domain/order':['Status Pesanan Domain — BisaBikinWeb','Periksa status pembayaran dan registrasi domain yang dipesan melalui BisaBikinWeb.'],
  '/track-order':['Lacak Pesanan Merchandise','Periksa status pembayaran dan pengiriman pesanan Bisabikinweb.'],
  '/account':['Akun Pembeli — BisaBikinWeb','Login pembeli, profil, riwayat pesanan, dan status pembayaran merchandise BisaBikinWeb.'],
  '/admin':['Admin Bisabikinweb','Panel admin Bisabikinweb untuk lead, portfolio, dan pengaturan website.'],
  '/admin/sellers':['Seller Operations — Bisabikinweb','Panel admin untuk menyetujui seller, meninjau produk marketplace, dan mengelola permintaan withdraw.'],
  '/seller':['Seller Dashboard — Bisabikinweb','Dashboard seller untuk mengelola produk, pesanan, saldo penjualan, dan permintaan pencairan.'],
  '/admin/iklan':['Ads Manager Bisabikinweb','Panel admin untuk mengatur iklan homepage Bisabikinweb.'],
  '/admin/payments':['Payment Gateway — BisaBikinWeb','Dashboard transaksi DOKU, status pembayaran, rekonsiliasi, dan monitoring checkout merchandise.']
};
pages['/beli-website']=['Katalog Desain Website untuk Bisnis','Jelajahi desain website untuk UMKM, company profile, ekspor, toko online, fashion, travel, restoran, dan pendidikan. Pilih desain dan minta penawaran.'];
pages['/harga-website']=['Paket Harga Website & Fitur','Lihat harga mulai dan fitur jasa pembuatan website BisaBikinWeb. Bandingkan paket sebelum memesan website online.'];
pages['/jasa-bikin-web-indonesia']=['Jasa Bikin Web Indonesia | BisaBikinWeb Indonesia','Jasa bikin web profesional untuk UMKM, brand, dan perusahaan di Indonesia. Paket mulai Rp1,49 juta; website responsif, SEO-ready, sesuai kebutuhan bisnis.'];
pages['/pesan-website']=['Formulir Pemesanan Website','Isi brief website dan pilih paket untuk menerima penawaran dari BisaBikinWeb.'];
pages['/cek-domain']=['Cek Domain & Harga Domain Hostinger | BisaBikinWeb','Cari ketersediaan nama domain dan bandingkan harga ekstensi domain yang terhubung dengan katalog Hostinger melalui BisaBikinWeb.'];
pages['/admin/digital-store']=['Admin Layanan Digital — BisaBikinWeb','Pantau permintaan pembelian game, pulsa, data, PLN, dan voucher di dashboard admin.'];
pages['/admin/website-store']=['Website Store Admin','Kelola desain, paket, dan pesanan website melalui dashboard admin yang aman.'];
pages['/client/dashboard']=['Proyek Website Saya','Dashboard pribadi untuk memantau progres permintaan dan proyek website.'];
for(const [slug,label] of [['umkm','UMKM'],['company-profile','Company Profile'],['toko-online','Toko Online'],['ekspor','Ekspor'],['travel','Travel dan Tour'],['restoran','Restoran dan Kafe'],['fashion','Fashion'],['pendidikan','Sekolah dan Pendidikan']])pages['/beli-website/'+slug]=['Desain Website '+label+' | Katalog BisaBikinWeb','Inspirasi desain website '+label+' dan layanan pembuatan website untuk bisnis profesional. Pilih desain dan minta penawaran.'];
for(const demo of websiteDemos){
 pages['/desain/'+demo.slug]=['Desain Website '+demo.title+' | BisaBikinWeb',demo.description+' Lihat dan coba live demo '+demo.title+' sebelum memesan website.'];
 pages['/demo/'+demo.slug]=['Live Demo Website '+demo.title, 'Demo website interaktif '+demo.title+' untuk contoh desain '+demo.tagline+'. Pilih desain melalui katalog BisaBikinWeb.'];
}
for(const [slug,label] of [['studio-umkm','Studio UMKM'],['corporate-grid','Corporate Grid'],['shop-essentials','Shop Essentials'],['global-trade','Global Trade'],['tour-story','Tour Story'],['cafe-menu','Cafe Menu'],['atelier','Atelier'],['campus-info','Campus Info']])pages['/desain/'+slug]=['Konsep Desain Website '+label,'Lihat konsep desain '+label+' untuk menentukan kebutuhan website, fitur, dan paket pembuatan website profesional.'];
pages['/solusi']=['Solusi Website Bisnis','Temukan layanan website, paket harga, contoh proyek fashion, skincare, travel, dan cakupan layanan online BisaBikinWeb sesuai kebutuhan bisnis Anda.'];
for(const page of industryPages){pages[page.path]=[page.title,page.description];}
for(const item of keywordPages){pages[item.path]=[item.keyword[0].toUpperCase()+item.keyword.slice(1)+' | BisaBikinWeb.id',item.keyword+'. Panduan kebutuhan, fitur, persiapan materi, estimasi biaya, dan konsultasi website online.'];}
for(const city of cityLandingPages){pages['/wilayah/'+city.slug]=[city.title,city.description];}
for(const province of provincePages){pages[province.path]=[province.title,province.description];}
for(const locality of localityPages){pages[locality.path]=[locality.title,locality.description];}
for(const [kind,prefix] of [['services','jasa'],['portfolio','portfolio'],['products','merch']]){
 for(const p of defaults[kind]){
  const name=String(p.name||p.title||'').trim();
  const title=kind==='services'?(serviceSeoById[p.id]?.title||'Layanan '+name):kind==='portfolio'?'Studi Kasus Website '+name:'Merchandise '+name;
  const description=kind==='services'?(serviceSeoById[p.id]?.description||name+': '+(p.description||'')+' Fitur yang tersedia: '+(p.features||[]).slice(0,3).join(', ')+'.'):kind==='portfolio'?'Studi kasus '+name+'. '+(p.goal||p.description||'')+' '+(p.solution||''):'Lihat '+name+' di katalog merchandise BisaBikinWeb. '+(p.description||p.summary||'');
  pages['/'+prefix+'/'+p.id]=[title,description];
 }
}
pages['/jasa/kelola-instagram']=['Jasa Kelola Instagram Bulanan untuk UMKM & Brand','Layanan admin Instagram dan desain konten bisnis: feed, Story, Reels sederhana, caption, penjadwalan, laporan insight, serta opsi pengelolaan Meta Ads.'];
for(const article of buildArticles){
 const firstParagraph=Array.isArray(article.body)?article.body.find(line=>typeof line==='string'&&line.trim()&&!/^#+\s/.test(line)):null;
 const seo=editorialSeoMap[article.id]||{};
 pages['/artikel/'+article.id]=[seo.title||article.title,seo.description||article.summary||firstParagraph||'Baca artikel '+article.title+' dari '+(article.author_store_name||'redaksi BisaBikinWeb')+'.'];
}
const articleByPath=new Map(buildArticles.map(article=>['/artikel/'+article.id,article]));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot',"'":'&#39;'}[c]));
const jsonLd=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const buildDate=new Date().toISOString().slice(0,10);
const plain=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const snippet=s=>{const value=plain(s);return value.length>155?value.slice(0,152).trimEnd()+'…':value};
const isoDate=value=>{if(!value)return null;const date=new Date(value);return Number.isNaN(date.getTime())?null:date.toISOString()};
const dateOnly=value=>isoDate(value)?.slice(0,10)||buildDate;
const safeHttpsUrl=value=>{try{const url=new URL(String(value||''));return url.protocol==='https:'&&!url.username&&!url.password?url.href:''}catch{return ''}};
const organization={
  '@context':'https://schema.org','@type':'Organization','@id':origin+'/#organization',name:brand,url:origin+'/',logo:{'@type':'ImageObject',url:logo},image:logo,email,telephone:phone,
  description:'Jasa pembuatan website profesional untuk UMKM, bisnis, personal brand, toko online, dan perusahaan.',alternateName:['BisaBikinWeb','Bisabikinweb'],
  contactPoint:{'@type':'ContactPoint',telephone:phone,email,contactType:'customer service',areaServed:'ID',availableLanguage:['id','en']}
};
const website={'@context':'https://schema.org','@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:brand,alternateName:'BisaBikinWeb',description:'Situs resmi BisaBikinWeb untuk jasa pembuatan website dan panduan bisnis digital.',inLanguage:'id-ID',publisher:{'@id':origin+'/#organization'}};
const adsenseClient='ca-pub-9568884120945028';
const adsenseScriptUrl='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+adsenseClient;
function protectHtml(html){
 const hasAdsense=html.includes(adsenseScriptUrl);
 const adScripts=hasAdsense?' https://pagead2.googlesyndication.com https://tpc.googlesyndication.com':'';
 const adConnections=hasAdsense?' https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://www.google.com':'';
 const adFrames=hasAdsense?' https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com https://ep2.adtrafficquality.google':'';
 const hashes=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].filter(m=>m[1].trim()).map(m=>"'sha256-"+createHash('sha256').update(m[1]).digest('base64')+"'");
 const policy=["default-src 'none'","base-uri 'none'","object-src 'none'","script-src 'self' "+hashes.join(' ')+adScripts,"script-src-attr 'none'","style-src 'self' 'unsafe-inline'","img-src 'self' data: https:","font-src 'self' data:","connect-src 'self' https://kdlrobdzlxpjlkxbvzsd.supabase.co"+adConnections,"frame-src https://www.instagram.com https://instagram.com https://berbeda.co.id https://www.berbeda.co.id https://karpenter.co.id https://www.karpenter.co.id https://mejaviskincare.co.id https://www.mejaviskincare.co.id https://gooninks.co.id https://www.gooninks.co.id https://gojogjatravel.web.id https://www.gojogjatravel.web.id"+adFrames,"media-src 'self'","form-action 'none'","upgrade-insecure-requests"].join('; ');
 return html.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="'+policy+'"/><meta name="referrer" content="no-referrer"/>');
}
const template=await readFile('site-dist/index.html','utf8');
await writeFile('site-dist/assets/article-views.js',"(()=>{const path=location.pathname.split('/').filter(Boolean);if(path[0]!=='artikel'||!path[1])return;const id=decodeURIComponent(path[1]);if(!/^[a-z0-9][a-z0-9_-]{0,159}$/.test(id))return;const h=document.querySelector('main h1');if(!h)return;const el=document.createElement('span');el.className='article-views-count';el.style.cssText='display:inline-flex;align-items:center;gap:6px;margin:10px 0 16px;padding:5px 10px;border:1px solid #e5e7eb;border-radius:999px;color:#64748b;font-size:12px;font-weight:700';el.textContent='Memuat views…';el.setAttribute('aria-label','Jumlah pembaca artikel');h.insertAdjacentElement('afterend',el);function visitor(){const k='bbweb-article-viewer-v1';try{let v=localStorage.getItem(k);if(v&&/^[0-9a-f-]{36}$/i.test(v))return v;v=crypto.randomUUID();localStorage.setItem(k,v);return v;}catch{return crypto.randomUUID();}}fetch('https://kdlrobdzlxpjlkxbvzsd.supabase.co/rest/v1/rpc/track_article_view',{method:'POST',headers:{apikey:'sb_publishable_Xy3TI3nbOGglkk5xy6uAsA_ytlPYhv-','Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_site_key:'bisabikinweb',p_article_id:id,p_visitor_key:visitor()})}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(n=>{el.textContent=new Intl.NumberFormat('id-ID').format(Number(n||0))+' views'}).catch(()=>{el.textContent='Views belum tersedia'});})();");
for(const [path,[name,description]] of Object.entries(pages)){
  const article=articleByPath.get(path);
  const title=article?(name.length<=30?name+' | '+brand:name):(path==='/'?name:(name.toLowerCase().includes('bisabikinweb')?name:name+' | '+brand));
  const url=origin+(path==='/'?'/':path+'/');
  const isService=path.startsWith('/jasa/')||Boolean(industryByPath[path])||path==='/jasa-bikin-web-indonesia';
  const cityPage=cityLandingPages.find(city=>path==='/wilayah/'+city.slug);
  const geoProvince=path.startsWith('/wilayah/provinsi/')&&path.split('/').length===4?provinceBySlug[path.split('/')[3]]:null;
  const geoLocality=localityByPath[path]||null;
  const noindex=Boolean((geoLocality&&!geoLocality.indexReady)||keywordPageByPath[path]||(article&&!editorialIndexReady(article)))||path==='/cart'||path==='/checkout'||path==='/payment'||path==='/domain/order'||path==='/track-order'||path==='/account'||path==='/seller'||path==='/layanan-digital'||path==='/pesan-website'||path==='/client/dashboard'||path.startsWith('/demo/')||path.startsWith('/admin');
  const robotsDirective=editorialNewsNoindexFollow(article)?'noindex,follow':noindex?'noindex,nofollow':'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1';
  const metaDescription=snippet(description);
  const articleImage=safeHttpsUrl(article?.image);
  const imageUrl=articleImage||origin+'/og.svg';
  const publishedAt=isoDate(article?.published_at);
  const modifiedAt=isoDate(article?.updated_at||article?.published_at);
  // Prerender adalah satu-satunya sumber JSON-LD agar tidak bentrok dengan React.
  const schemas=[];
  if(!noindex){
    if(path==='/'||path==='/tentang')schemas.push(organization);
    if(path==='/perusahaan/pt-ghazali-digital-indonesia')schemas.push({'@context':'https://schema.org','@type':'Corporation','@id':origin+'/#pt-ghazali-digital-indonesia','name':'PT GHAZALI DIGITAL INDONESIA','legalName':'PT GHAZALI DIGITAL INDONESIA','url':url,'description':'Perusahaan pengembangan solusi digital yang menaungi brand BisaBikinWeb Indonesia.','brand':{'@type':'Brand','name':'BisaBikinWeb Indonesia'},'founder':{'@type':'Person','name':'Bondan Bani Ghazali'},'address':{'@type':'PostalAddress','streetAddress':'Jl Jogja Purworejo km 5, Cengkawakrejo','addressLocality':'Banyuurip','addressRegion':'Jawa Tengah','postalCode':'54171','addressCountry':'ID'}});
    if(path==='/')schemas.push(website);
    if(path==='/')schemas.push({'@context':'https://schema.org','@type':'ProfessionalService','@id':origin+'/#professional-service',name:'BisaBikinWeb',url:origin+'/',description:'Jasa pembuatan website profesional untuk UMKM dan bisnis di Indonesia, termasuk company profile, landing page, toko online, dan web app custom.',provider:{'@id':origin+'/#organization'},areaServed:{'@type':'Country',name:'Indonesia'},priceRange:'Rp1.490.000–Rp12.500.000+',availableLanguage:['Indonesian','English'],hasOfferCatalog:{'@type':'OfferCatalog',name:'Layanan pembuatan website',itemListElement:defaults.services.map(service=>({'@type':'Offer',itemOffered:{'@type':'Service','name':service.name,'description':service.description,'provider':{'@id':origin+'/#organization'}}}))}});
    // Pertanyaan dan jawaban ini tampil sebagai teks di beranda dan halaman harga.
    if(path==='/'||path==='/harga')schemas.push({'@context':'https://schema.org','@type':'FAQPage','@id':url+'#faq',mainEntity:buildData.faq.map(([question,answer])=>({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}))});
    if(path==='/'||path==='/wilayah')schemas.push({'@context':'https://schema.org','@type':'Service','@id':url+'#nationwide-web-development',name:'Jasa Bikin Website Seluruh Indonesia',serviceType:'Jasa pembuatan website',description:metaDescription,url,provider:{'@id':origin+'/#organization'},areaServed:{'@type':'Country',name:'Indonesia'},availableLanguage:['id','en']});
    const section=article?(isNewsArticle(article)?'/berita':'/artikel'):(cityPage||geoProvince||geoLocality)?'/wilayah':(path.startsWith('/jasa/')||industryByPath[path]||path==='/jasa-bikin-web-indonesia')?'/jasa':path.startsWith('/portfolio/')?'/portfolio':path.startsWith('/merch/')?'/merch':path.startsWith('/perusahaan/')?'/tentang':null;
    const crumbs=path==='/'?[]:[{name:'Beranda',url:origin+'/'}];
    if(section)crumbs.push({name:pages[section][0],url:origin+section+'/'});
    if(geoLocality)crumbs.push({name:geoLocality.province,url:origin+geoLocality.provincePath+'/'});
    if(path!=='/')crumbs.push({name:article?.title||name,url});
    const breadcrumbId=url+'#breadcrumb';
    const pageType=(['/jasa','/portfolio','/artikel','/berita','/merch','/wilayah','/solusi'].includes(path)||geoProvince)?'CollectionPage':'WebPage';
    schemas.push({'@context':'https://schema.org','@type':pageType,'@id':url+'#webpage',url,name:title,description:metaDescription,inLanguage:'id-ID',isPartOf:{'@id':origin+'/#website'},publisher:{'@id':origin+'/#organization'},...(crumbs.length>1?{breadcrumb:{'@id':breadcrumbId}}:{})});
    if(crumbs.length>1)schemas.push({'@context':'https://schema.org','@type':'BreadcrumbList','@id':breadcrumbId,itemListElement:crumbs.map((crumb,i)=>({'@type':'ListItem',position:i+1,name:crumb.name,item:crumb.url}))});
    if(isService)schemas.push({'@context':'https://schema.org','@type':'Service','@id':url+'#service',name,description:metaDescription,url,provider:{'@id':origin+'/#organization'},areaServed:path==='/jasa-bikin-web-indonesia'?{'@type':'Country',name:'Indonesia'}:{'@type':'Place',name:'Worldwide'},serviceType:name});
    if(cityPage)schemas.push({'@context':'https://schema.org','@type':'Service','@id':url+'#service',name:'Jasa Pembuatan Website '+cityPage.city,description:metaDescription,url,provider:{'@id':origin+'/#organization'},serviceType:'Website Development',areaServed:{'@type':cityPage.isRegency?'AdministrativeArea':'City',name:cityPage.city,containedInPlace:{'@type':'AdministrativeArea',name:cityPage.province}}});
    if(geoProvince)schemas.push({'@context':'https://schema.org','@type':'Service','@id':url+'#service',name:'Jasa Website '+geoProvince.name,description:metaDescription,url,provider:{'@id':origin+'/#organization'},serviceType:'Website Development',areaServed:{'@type':'AdministrativeArea',name:geoProvince.name}});
    if(geoLocality)schemas.push({'@context':'https://schema.org','@type':'Service','@id':url+'#service',name:'Jasa Website '+geoLocality.city,description:metaDescription,url,provider:{'@id':origin+'/#organization'},serviceType:'Website Development',areaServed:{'@type':'Place',name:geoLocality.city,containedInPlace:{'@type':'AdministrativeArea',name:geoLocality.province}}});
  }
  if(article&&!noindex){
    const words=[article.title,article.summary,...(Array.isArray(article.body)?article.body:[])].join(' ').trim().split(/\s+/).filter(Boolean).length;
    const articleSchema={'@context':'https://schema.org','@type':isNewsArticle(article)?'NewsArticle':'BlogPosting','@id':url+'#article',mainEntityOfPage:{'@id':url+'#webpage'},headline:article.title,description:metaDescription,url,author:article.author_type==='seller'&&article.author_store_name?{'@type':'Organization',name:article.author_store_name}: {'@type':'Organization','@id':origin+'/#organization',name:brand},publisher:{'@id':origin+'/#organization'},inLanguage:'id-ID',articleSection:article.category,wordCount:words};
    if(articleImage)articleSchema.image=[articleImage];
    if(publishedAt)articleSchema.datePublished=publishedAt;
    if(modifiedAt)articleSchema.dateModified=modifiedAt;
    const minutes=Number(String(article.read||'').match(/\d+/)?.[0]||0);
    if(minutes>0)articleSchema.timeRequired='PT'+minutes+'M';
    schemas.push(articleSchema);
  }
  const structured=path==='/'?'<script type="application/ld+json">'+jsonLd({'@context':'https://schema.org','@graph':schemas})+'</script>':schemas.map(s=>'<script type="application/ld+json">'+jsonLd(s)+'</script>').join('');
  const canonicalMarkup=noindex?'':'<link rel="canonical" href="'+esc(url)+'"/><link rel="alternate" hreflang="id-ID" href="'+esc(url)+'"/><link rel="alternate" hreflang="x-default" href="'+esc(url)+'"/><link rel="sitemap" type="application/xml" href="'+origin+'/sitemap.xml"/>';
  const articleMeta=article?(publishedAt?'<meta property="article:published_time" content="'+esc(publishedAt)+'"/>':'')+(modifiedAt?'<meta property="article:modified_time" content="'+esc(modifiedAt)+'"/>':''):'';
  const seo=`<title>${esc(title)}</title><meta name="description" content="${esc(metaDescription)}"/><meta name="application-name" content="${brand}"/><meta name="author" content="${brand}"/><meta name="robots" content="${robotsDirective}"/><meta name="googlebot" content="${robotsDirective}"/>${canonicalMarkup}<meta property="og:type" content="${article?'article':'website'}"/><meta property="og:locale" content="id_ID"/><meta property="og:site_name" content="${brand}"/><meta property="og:title" content="${esc(title)}"/><meta property="og:description" content="${esc(metaDescription)}"/><meta property="og:url" content="${url}"/><meta property="og:image" content="${esc(imageUrl)}"/><meta property="og:image:alt" content="${esc(article?.title||'Bisabikinweb — jasa pembuatan website profesional')}"/>${articleMeta}<meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="${esc(title)}"/><meta name="twitter:description" content="${esc(metaDescription)}"/><meta name="twitter:image" content="${esc(imageUrl)}"/>${structured}`;
 const monetized=!noindex&&Boolean(article&&article.author_type!=='seller'); // Ads only beside reviewed, substantive editorial detail pages; commercial and navigation pages stay ad-free.
 const adsense=monetized?'<meta name="google-adsense-account" content="'+adsenseClient+'"/><script async src="'+adsenseScriptUrl+'" crossorigin="anonymous"></script>':'';
 const html=template.replace('<!--SEO-->',seo+adsense).replace('<!--APP-->',render(path,buildData)+(article?'<script src="/assets/article-views.js" defer></script>':''));
 const dir='site-dist'+(path==='/'?'':path);await mkdir(dir,{recursive:true});await writeFile(dir+'/index.html',protectHtml(html));
}
await writeFile('site-dist/404.html',protectHtml(template.replace('<!--SEO-->','<title>Halaman Tidak Ditemukan | Bisabikinweb</title><meta name="robots" content="noindex,nofollow"/>').replace('<!--APP-->',render('/404',buildData))));
// Preserve the previously discovered English landing-page URL and send visitors/crawlers to the live Indonesian equivalent.
const legacyEnglishLanding='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Landing Page Website Services | BisaBikinWeb Indonesia</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://bisabikinweb.site/jasa/landing-page/"><meta http-equiv="refresh" content="0;url=https://bisabikinweb.site/jasa/landing-page/"></head><body><p>This page has moved. <a href="https://bisabikinweb.site/jasa/landing-page/">Visit our landing page website service.</a></p></body></html>';
await mkdir('site-dist/en/jasa/landing-page',{recursive:true});
await writeFile('site-dist/en/jasa/landing-page/index.html',protectHtml(legacyEnglishLanding));
const legacyNews='<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Berita BisaBikinWeb</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://bisabikinweb.site/berita/"><meta http-equiv="refresh" content="0;url=/berita/"></head><body><p>Berita sudah pindah. <a href="/berita/">Buka berita terbaru</a>.</p></body></html>';
await writeFile('site-dist/berita.html',protectHtml(legacyNews));
const legacyPartner='<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Produk Partner | BisaBikinWeb Indonesia</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://bisabikinweb.site/partner/"><meta http-equiv="refresh" content="0;url=/partner/"></head><body><p>Produk Partner telah dipindahkan. <a href="/partner/">Buka Produk Partner BisaBikinWeb</a>.</p></body></html>';
await writeFile('site-dist/partner.html',protectHtml(legacyPartner));
const coverPart1=await readFile('.article-image-parts/gojogja-cover-1.b64','utf8');
const coverPart2=await readFile('.article-image-parts/gojogja-cover-2.b64','utf8');
const coverBytes=Buffer.from(coverPart1+coverPart2,'base64');
const coverHash=createHash('sha256').update(coverBytes).digest('hex');
if(coverHash!=='1fbaee73e936ba6064cc24c86137184f7ae165be32d7845f5e1c5d06b64ca662')throw new Error('GoJogja collaboration cover integrity check failed');
await writeFile('site-dist/bisabikinweb-gojogja-travel-collaboration.webp',coverBytes);
const editorialCoverSpecs=[
  ['hpe-desember-2026-cpo-kakao-getah-pinus-kayu.webp',512,288],
  ['hpe-emas-periode-i-desember-2026-eksportir.webp',480,270],
  ['google-search-console-ai-search-insights-2026.webp',480,270],
  ['strategi-bi-pemerintah-industri-padat-karya-umkm-2026.webp',480,270],
  ['ica-cepa-berlaku-eksportir-indonesia-kanada-2026.webp',640,360],
  ['banda-aceh-kota-parfum-nilam-ekspor-2026.webp',800,450],
  ['bimtek-k3l-kemendag-surabaya-206-peserta-2026.webp',480,270],
  ['bi-kemendag-mou-umkm-ekspor-2031-2026.webp',480,270]
];
await mkdir('site-dist/editorial-covers',{recursive:true});
for(const [file,expectedWidth,expectedHeight] of editorialCoverSpecs){
  let coverBytes=await readFile('public-assets/editorial-covers/'+file);
  const approvedAiDisclosure=approvedAiNewsExifDescriptions[file];
  if(approvedAiDisclosure)coverBytes=patchWebpExifDisclosure(coverBytes,approvedAiDisclosure);
  if(coverBytes.subarray(0,4).toString()!=='RIFF'||coverBytes.subarray(8,12).toString()!=='WEBP')throw new Error(file+' is not a repository-backed WebP');
  if(coverBytes.subarray(12,16).toString()!=='VP8X')throw new Error(file+' must retain its WebP metadata container');
  const width=1+coverBytes[24]+(coverBytes[25]<<8)+(coverBytes[26]<<16);
  const height=1+coverBytes[27]+(coverBytes[28]<<8)+(coverBytes[29]<<16);
  if(width!==expectedWidth||height!==expectedHeight||width*9!==height*16)throw new Error(file+' has unexpected dimensions or is not 16:9');
  const chunkTypes=[];
  for(let offset=12;offset+8<=coverBytes.length;){
    const type=coverBytes.subarray(offset,offset+4).toString();
    const size=coverBytes.readUInt32LE(offset+4);
    chunkTypes.push(type);
    offset+=8+size+(size%2);
  }
  if(!chunkTypes.includes('EXIF'))throw new Error(file+' is missing its EXIF metadata chunk');
  if(approvedAiDisclosure){
    const metadata=readWebpExifMetadata(coverBytes);
    if(metadata.userComment!==approvedAiDisclosure)throw new Error(file+' is missing the exact Unicode AI-news disclosure in EXIF UserComment');
  }
  const hash=createHash('sha256').update(coverBytes).digest('hex');
  await writeFile('site-dist/editorial-covers/'+file,coverBytes);
  console.log('Verified editorial cover '+file+': '+width+'x'+height+' WebP, EXIF '+(approvedAiDisclosure?'exact AI disclosure':'present')+', SHA-256 '+hash);
}
await writeFile('site-dist/robots.txt',`User-agent: OpenSEO-Audit\nDisallow: /cart\nDisallow: /checkout\nDisallow: /payment\nDisallow: /track-order\nDisallow: /account\nDisallow: /seller\nDisallow: /admin\nDisallow: /client/dashboard\nDisallow: /demo/\nDisallow: /layanan-digital\nDisallow: /pesan-website\n\nUser-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n${freshNewsArticles.length?`Sitemap: ${origin}/news-sitemap.xml\n`:''}`);
await writeFile('site-dist/'+indexNowKey+'.txt',indexNowKey+'\n');
const excludedRoutes=new Set(['/cart','/checkout','/payment','/domain/order','/track-order','/seller','/account','/layanan-digital','/pesan-website','/client/dashboard']);
const sitemapEntries=Object.keys(pages).filter(path=>!excludedRoutes.has(path)&&!(localityByPath[path]&&!localityByPath[path].indexReady)&&!keywordPageByPath[path]&&!(articleByPath.has(path)&&!editorialIndexReady(articleByPath.get(path)))&&!path.startsWith('/admin')&&!path.startsWith('/demo/')&&!path.startsWith('/seller/')).map(path=>{
 const article=articleByPath.get(path);
 const loc=origin+(path==='/'?'/':path+'/');
 const lastmod=article?isoDate(article.updated_at||article.published_at)?.slice(0,10):cityLandingPages.find(city=>path==='/wilayah/'+city.slug)?.lastmod||null;
 return `  <url><loc>${esc(loc)}</loc>${lastmod?'<lastmod>'+lastmod+'</lastmod>':''}</url>`;
});
await writeFile('site-dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemapEntries.join('\n')+'\n</urlset>\n');
// Avoid exposing an empty News sitemap. Google's parser can report missing <url> tags.
// A future hourly build will recreate and advertise this file when genuine fresh news exists.
if(freshNewsArticles.length){
  await writeFile('site-dist/news-sitemap.xml',makeNewsSitemap(freshNewsArticles,{origin,publicationName:brand}));
}else{
  console.log('No editorial news in the past 48 hours; News Sitemap omitted.');
}
// Auto Artikel dashboard: public, read-only editorial metadata generated on every deploy.
await mkdir('site-dist/auto-artikel',{recursive:true});
const publicEditorial=buildArticles.filter(article=>article.author_type!=='seller').map(article=>{
 const body=Array.isArray(article.body)?article.body:[];
 return {
  slug:String(article.id||''),title:String(article.title||''),category:String(article.category||''),
  publishedAt:article.published_at||null,updatedAt:article.updated_at||null,
  image:String(article.image||article.cover_image_url||''),
  imageAlt:String(article.image_alt||''),imageCaption:String(article.image_caption||''),
  imageCredit:String(article.image_credit||''),imageLicense:String(article.image_license||''),
  imageSourceUrl:String(article.image_source_url||''),news:isNewsArticle(article),
  sourceRecorded:body.some(line=>/sumber gambar asli\s*:/i.test(String(line)))
 };
}).filter(article=>/^[a-z0-9][a-z0-9_-]{0,159}$/.test(article.slug)&&article.title);
await writeFile('site-dist/auto-artikel/content.json',JSON.stringify({schema:1,generatedAt:new Date().toISOString(),source:'GitHub Pages editorial build',targetDaily:20,articles:publicEditorial},null,2));
// Strict site CSP with a narrowly-scoped read-only connection to the public GitHub API.
const monitorHtml=protectHtml(await readFile('site-dist/auto-artikel/index.html','utf8'));
const monitorGithubApi=monitorHtml.replace('connect-src \'self\' https://kdlrobdzlxpjlkxbvzsd.supabase.co','connect-src \'self\' https://kdlrobdzlxpjlkxbvzsd.supabase.co https://api.github.com');
if(monitorGithubApi===monitorHtml)throw new Error('Auto Artikel CSP connection rule not found');
await writeFile('site-dist/auto-artikel/index.html',monitorGithubApi);

// Generate ads.txt from the same publisher ID as the verification tag.
await writeFile('site-dist/ads.txt',`google.com, ${adsenseClient.replace(/^ca-/,'')}, DIRECT, f08c47fec0942fa0\n`);
// Publish the separately authenticated infrastructure dashboard (kept out of the public sitemap).
await mkdir('site-dist/control-center',{recursive:true});
await writeFile('site-dist/control-center/index.html',protectHtml(await readFile('public-assets/control-center/index.html','utf8')));
await writeFile('site-dist/.nojekyll','');await writeFile('site-dist/CNAME','bisabikinweb.site\n');
// Apply the same security policy to the retained standalone invitation demo.
const invitationPath='site-dist/undangan-jawa-tengah/index.html';
const invitationHtml=protectHtml(await readFile(invitationPath,'utf8'))
  .replace("style-src 'self' 'unsafe-inline'","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com")
  .replace("font-src 'self' data:","font-src 'self' data: https://fonts.gstatic.com");
await writeFile(invitationPath,invitationHtml);
// Isolated, noindex portfolio preview. Never alter the main-site CNAME or demo routing.
const veloraPreview=await readFile('portfolio-demos/template01/index.html','utf8');
if(!veloraPreview.includes('<title>VELORA Travel')||!veloraPreview.includes('noindex,nofollow'))throw new Error('VELORA portfolio preview missing or not marked noindex');
await mkdir('site-dist/template01',{recursive:true});
const securedVeloraPreview=protectHtml(veloraPreview)
  .replace("style-src 'self' 'unsafe-inline'","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com")
  .replace("font-src 'self' data:","font-src 'self' data: https://fonts.gstatic.com");
await writeFile('site-dist/template01/index.html',securedVeloraPreview);

console.log('Prerendered',Object.keys(pages).length,'pages with SEO metadata and structured data, including',buildArticles.length,'published articles.');
const editorialNeedsReview=buildArticles.filter(article=>!editorialIndexReady(article));
const editorialIssueCounts=new Map();
for(const article of editorialNeedsReview){
 const audit=editorialReadiness.get(article.id);
 for(const issue of audit?.issues||[])editorialIssueCounts.set(issue,(editorialIssueCounts.get(issue)||0)+1);
}
console.log('Editorial audit:',editorialNeedsReview.length,'articles need review and are excluded from search sitemaps and AdSense scripts.');
console.log('Editorial audit issue counts:',JSON.stringify([...editorialIssueCounts.entries()].sort((a,b)=>b[1]-a[1])));
console.log('Editorial audit sample (first 30):',JSON.stringify(editorialNeedsReview.slice(0,30).map(article=>({id:article.id,title:article.title,issues:editorialReadiness.get(article.id)?.issues||[]}))))
console.log('Non-news short-content backlog:',JSON.stringify(editorialNeedsReview.filter(article=>!isNewsArticle(article)&&(editorialReadiness.get(article.id)?.issues||[]).includes('teks utama terlalu singkat untuk peninjauan otomatis')).map(article=>({id:article.id,title:article.title,bodyWords:editorialReadiness.get(article.id)?.bodyWords,paragraphs:editorialReadiness.get(article.id)?.paragraphs}))));;
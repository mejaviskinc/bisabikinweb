import test from 'node:test';
import assert from 'node:assert/strict';
import {editorialPosts,mergeEditorialPosts} from '../static-source/lib/editorial-posts.mjs';
import {isNewsArticle} from '../static-source/lib/news.mjs';
import {editorialSeoMap} from '../static-source/lib/editorial-seo-map.mjs';
import {splitEditorialLinks} from '../static-source/lib/editorial-links.mjs';

test('published SEO article has a stable slug, date and substantive content',()=>{
 const post=editorialPosts.find(p=>p.id==='jasa-pembuatan-website-profesional');
 assert.ok(post);
 assert.ok(post.title.includes('Jasa Pembuatan Website'));
 assert.equal(post.category,'Bisnis dan Teknologi');
 assert.ok(post.body.length>=20);
 assert.ok(new Date(post.published_at).getTime()>0);
 assert.equal(isNewsArticle(post),false);
});
test('bundled editorial article survives Supabase payload without duplicate slugs',()=>{
 const remote=[{id:'remote-article',title:'Remote article'}];
 const combined=mergeEditorialPosts(remote);
 assert.ok(combined.some(article=>article.id==='remote-article'));
 assert.equal(combined.filter(article=>article.id==='jasa-pembuatan-website-profesional').length,1);
 const override={id:'jasa-pembuatan-website-profesional',title:'Edit from CMS'};
 const merged=mergeEditorialPosts([override]);
 assert.equal(merged.find(article=>article.id===override.id).title,'Edit from CMS');
 assert.equal(merged.filter(article=>article.id===override.id).length,1);
});


test('cover map preserves CMS image provenance instead of replacing captions',()=>{
 const draft={
  id:'ekspor-manufaktur-indonesia-peluang-rantai-pasok-ikm',
  title:'Ekspor Manufaktur Indonesia: Peluang IKM',
  image_alt:'Ilustrasi AI: pekerja memeriksa komponen di fasilitas manufaktur.',
  image_caption:'Ilustrasi AI — bukan dokumentasi perusahaan atau pengiriman tertentu.',
  image_credit:'OpenAI Image Generation, dibuat khusus pada 28 November 2026.',
  image_license:'Ilustrasi AI orisinal; tidak menggunakan foto pihak ketiga.',
  image_source_url:''
 };
 const merged=mergeEditorialPosts([draft]).find(article=>article.id===draft.id);
 assert.ok(merged.image.endsWith('/ekspor-manufaktur-indonesia-peluang-rantai-pasok-ikm.webp'));
 assert.equal(merged.image_caption,draft.image_caption);
 assert.equal(merged.image_credit,draft.image_credit);
 assert.equal(merged.image_license,draft.image_license);
 assert.equal(merged.image_alt,draft.image_alt);
});

test('all 40 Instagram-referenced news have unique locally-hosted SVG covers',async()=>{
 assert.ok(editorialSeoMap['prosedur-serah-terima-akses-website'].title.length<=30,'Keep the BisaBikinWeb brand suffix on the website handover article title');
 const {readFile}=await import('node:fs/promises');
 const {fileURLToPath}=await import('node:url');
 const titles=new Set();
 const items=editorialPosts.filter(p=>p.id==='bnpb-delapan-langkah-siaga-musim-hujan-2026'||(p.sort_order>=200&&p.sort_order<240));
 assert.equal(items.length,40);
 for(const post of items){
  assert.equal(isNewsArticle(post),true);
  assert.ok(post.image.startsWith('https://bisabikinweb.site/berita-covers/'));
  assert.ok(post.image.endsWith('/'+post.id+'.svg'));
  assert.equal(post.cover_image_url,post.image);
  assert.ok(!titles.has(post.title)); titles.add(post.title);
  const rel='public-assets/'+new URL(post.image).pathname.slice(1);
  const svg=await readFile(rel,'utf8');
  assert.ok(svg.includes('<svg')&&svg.includes('Ilustrasi editorial'));
  assert.ok(!svg.includes('<script')&&!svg.includes('onload='));
 }
});


test('all 40 local news covers are shown in cards and article detail, independently of Instagram embeds', async()=>{
 const {readFile}=await import('node:fs/promises');
 const ui=await readFile('static-source/features/Studio.tsx','utf8');
 assert.match(ui,/className="article-cover" src=\{articleImage\(a\)\}/);
 assert.match(ui,/className="article-detail-cover" src=\{articleImage\(a\)\}/);
 assert.match(ui,/instagramPostUrl\(a\)&&<InstagramOriginal article=\{a\}\/>/);
 assert.doesNotMatch(ui,/instagramPostUrl\(a\)\?<InstagramOriginal article=\{a\}\/>:/);
});

test('editorial quality does not count repeated prose, headings or credit lines as unique content',async()=>{
 const {assessEditorialQuality}=await import('../static-source/lib/editorial-quality.mjs');
 const paragraph='Pelanggan perlu membaca informasi layanan yang jelas, meninjau cakupan pekerjaan, membandingkan pilihan dengan kebutuhan mereka, dan memahami proses pemesanan sebelum membuat keputusan pembelian.';
 const article={title:'Panduan memilih layanan',summary:'Panduan praktis untuk memahami cakupan pekerjaan, harga dan layanan sebelum memesan.',body:Array(12).fill(paragraph).concat(['## '+paragraph,'Keterangan gambar: '+paragraph.repeat(12)])};
 const result=assessEditorialQuality(article);
 assert.equal(result.indexReady,false);
 assert.equal(result.paragraphs,1);
 assert.ok(result.bodyWords<180);
});

test('CMS image alt, caption and rights metadata reach public article pages',async()=>{
 const {readFile}=await import('node:fs/promises');
 const [build,supabase,ui]=await Promise.all([
  readFile('build-pages.mjs','utf8'),
  readFile('static-source/lib/supabase.ts','utf8'),
  readFile('static-source/features/Studio.tsx','utf8')
 ]);
 for(const field of ['image_alt','image_caption','image_credit','image_license','image_source_url']){
  assert.ok(build.includes(field),`build-pages must fetch/map ${field}`);
  assert.ok(supabase.includes(field),`client query must fetch/map ${field}`);
 }
 assert.match(ui,/alt=\{a\.image_alt\|\|a\.title\}/);
 assert.match(ui,/a\.image_caption/);
 assert.match(ui,/a\.image_credit/);
 assert.match(ui,/articleImageSource\(a\)/);
});


test('daily editorial drafts have concise SEO title and description overrides wired into the page build',async()=>{
 const ids=[
  'persiapan-eksportir-indonesia-ieu-cepa',
  'peluang-ekspor-ikan-haji-umrah-indonesia',
  'ekspor-manufaktur-indonesia-peluang-rantai-pasok-ikm',
  'ekspor-kayu-manis-jambi-rp275-miliar-2026',
  'logistik-ekspor-2027-biaya-keandalan-integrasi',
  'campuspreneur-kemendag-ui-akses-ekspor-2026',
  'barantin-periksa-ikan-beku-ekspor-tiongkok-2026',
  'knmp-katapiang-layanan-perizinan-kusuka-2026',
  'studi-kasus-srg-bantul-kedelai-modal-petani',
  'perpres-98-2026-umkm-digitalisasi-akses-pasar',
  'brief-website-sebelum-memilih-vendor',
  'audit-halaman-layanan-seo-lokal',
  'menghitung-biaya-penawaran-ekspor-per-unit',
  'prosedur-serah-terima-akses-website',
  'perbedaan-purchase-order-dan-potensi-transaksi-ekspor',
  'produksi-perikanan-jateng-1-2-juta-ton-kkp-offtaker-2026',
  'banda-aceh-kota-parfum-nilam-ekspor-2026'
 ];
 for(const id of ids)assert.ok(editorialSeoMap[id],id+' needs an SEO override');
 assert.ok(Object.keys(editorialSeoMap).length>=ids.length,'Additional published article title overrides are allowed');
 for(const [id,seo] of Object.entries(editorialSeoMap))assert.ok(seo.title.length<=60,id+' SEO title must stay concise');
 for(const id of ids){
  const seo=editorialSeoMap[id];
  assert.ok(seo.title.length>=25&&seo.title.length<=60,id+' needs a concise SEO title');
  assert.ok(seo.description.length>=120&&seo.description.length<=160,id+' needs a useful search description');
 }
 const {readFile}=await import('node:fs/promises');
 const build=await readFile('build-pages.mjs','utf8');
 assert.match(build,/editorialSeoMap\[article\.id\]/,'Build must apply per-article SEO overrides');
 assert.match(build,/const title=article\?\(name\.length<=30\?/,'Article title tags should avoid appending a long brand suffix');
 assert.match(build,/name:article\?\.title\|\|name/,'Breadcrumbs should retain the article H1, not the SEO title');
});



test('30 November KUR draft is classified as news and has concise SEO metadata',()=>{
 const id='rasio-kewirausahaan-kur-2026';
 const seo=editorialSeoMap[id];
 assert.ok(seo);
 assert.ok(seo.title.length>=25&&seo.title.length<=60);
 assert.ok(seo.description.length>=120&&seo.description.length<=160);
 assert.equal(isNewsArticle({id,category:'Berita Bisnis',author_type:'editorial'}),true);
});

test('30 November Jateng fisheries draft is classified as NewsArticle with concise SEO metadata',()=>{
 const seo=editorialSeoMap['produksi-perikanan-jateng-1-2-juta-ton-kkp-offtaker-2026'];
 assert.ok(seo);
 assert.ok(seo.title.length>=25&&seo.title.length<=60);
 assert.ok(seo.description.length>=120&&seo.description.length<=160);
 assert.equal(isNewsArticle({id:'produksi-perikanan-jateng-1-2-juta-ton-kkp-offtaker-2026',category:'Berita Bisnis',author_type:'editorial'}),true);
});

test('landing-page guide meets indexability and concise SEO metadata',async()=>{
 const post=editorialPosts.find(item=>item.id==='landing-page-konversi-bisnis');
 assert.ok(post);
 const {assessEditorialQuality}=await import('../static-source/lib/editorial-quality.mjs');
 const result=assessEditorialQuality(post,new Date('2026-11-30T00:00:00+07:00').getTime());
 assert.equal(result.indexReady,true,result.issues.join('; '));
 assert.ok(result.bodyWords>=180);
 assert.ok(post.body.some(line=>line.startsWith('### ')));
 assert.ok(post.body.some(line=>line.includes('/artikel/panduan-company-profile-umkm/')));
 const seo=editorialSeoMap[post.id];
 assert.ok(seo.title.length>=25&&seo.title.length<=60);
 assert.ok(seo.description.length>=120&&seo.description.length<=160);
});


test('article detail cover reserves a 16:9 layout for verified editorial WebP assets',async()=>{
 const {readFile}=await import('node:fs/promises');
 const ui=await readFile('static-source/features/Studio.tsx','utf8');
 const start=ui.indexOf('className="article-detail-cover"');
 assert.ok(start>=0,'article detail cover image must exist');
 const imageMarkup=ui.slice(start,start+420);
 assert.match(imageMarkup,/width="1200" height="675"/);
 assert.doesNotMatch(imageMarkup,/height="750"/);
});


test('1 December Banda Aceh patchouli news draft has concise SEO metadata and NewsArticle classification',()=>{
 const id='banda-aceh-kota-parfum-nilam-ekspor-2026';
 const seo=editorialSeoMap[id];
 assert.ok(seo);
 assert.ok(seo.title.length>=25&&seo.title.length<=60);
 assert.ok(seo.description.length>=120&&seo.description.length<=160);
 assert.equal(isNewsArticle({id,category:'Berita Bisnis',author_type:'editorial'}),true);
});

test('K3L news no longer reconstructs an unapproved AI cover in the Pages build',async()=>{
 const {readFile}=await import('node:fs/promises');
 const build=await readFile('build-pages.mjs','utf8');
 assert.doesNotMatch(build,/registrasi-k3l-umkm-2026/);
});


test('only the two owner-approved news IDs may index with fully disclosed AI illustrations',async()=>{
 const {assessEditorialIndexReadiness}=await import('../static-source/lib/editorial-quality.mjs');
 const disclosure='Ilustrasi AI — bukan dokumentasi peristiwa';
 const body=[
  'Kementerian dan mitra terkait menyelenggarakan kegiatan resmi di Indonesia pada akhir November 2026 untuk memperkuat kesiapan pelaku usaha. Informasi waktu, lokasi, pihak yang terlibat, dan tujuan kegiatan dijelaskan dalam rilis primer lembaga penyelenggara.',
  'Kegiatan tersebut melibatkan pelaku usaha, instansi pemerintah, serta mitra yang relevan dengan isu perdagangan. Rangkaian acara membahas ketentuan, akses pasar, pembiayaan, digitalisasi, dan langkah praktis yang dapat dipersiapkan oleh perusahaan sesuai bidang usahanya.',
  'Bagi pembaca, informasi yang paling penting adalah membedakan keputusan yang sudah berlaku, program yang sedang berjalan, dan rencana kebijakan yang masih memerlukan proses lanjutan. Setiap angka harus dibaca sesuai periode dan definisi yang diterangkan sumber primer.',
  'Pelaku usaha dapat memakai informasi tersebut untuk memeriksa dokumen, kesiapan produk, kapasitas pasokan, arus kas, dan kebutuhan mitra sebelum mengambil keputusan. Artikel tidak menjanjikan izin, kredit, pesanan, ataupun hasil ekspor secara otomatis.',
  'Sumber primer digunakan untuk memeriksa tanggal, pihak, isi kegiatan, dan konteks kebijakan. Ilustrasi AI hanya menggambarkan suasana generik dan tidak membuktikan lokasi, peserta, penandatangan, atau kejadian tertentu.',
  'Informasi yang disampaikan lembaga harus dipisahkan dari penilaian redaksi. Angka agregat tidak boleh dianggap sebagai hasil setiap perusahaan, dan rencana program tidak boleh ditulis sebagai kewajiban yang telah berlaku. Pembaca perlu memeriksa tanggal efektif serta ruang lingkup ketentuan sebelum menerapkannya.',
  'Pelaku usaha sebaiknya menyimpan dokumen yang relevan, mencatat pihak yang bertanggung jawab, dan meminta klarifikasi melalui kanal resmi bila terdapat perbedaan informasi. Langkah tersebut membantu mengurangi risiko kesalahan administrasi dan keputusan komersial yang dibuat berdasarkan asumsi.'
 ];
 const makeArticle=id=>{
  const image='https://bisabikinweb.site/editorial-covers/'+id+'.webp';
  return {
   id,title:'Berita Bisnis: Informasi Resmi untuk Pelaku Usaha',
   category:'Berita Bisnis',author_type:'editorial',
   summary:'Ringkasan informatif tentang perkembangan resmi, konteks kebijakan, dan dampak praktis bagi pelaku usaha Indonesia.',
   body,source_urls:['https://www.kemendag.go.id/','https://www.bi.go.id/'],
   image,cover_image_url:image,image_source_url:image,
   image_alt:disclosure+'. Visualisasi generik kegiatan bisnis.',
   image_caption:disclosure+'. Visualisasi generik, bukan foto kegiatan sebenarnya.',
   image_credit:disclosure+'. Ilustrasi AI orisinal: OpenAI Image Generation; dikurasi Redaksi BisaBikinWeb Indonesia.',
   image_license:disclosure+'. Ilustrasi AI orisinal dibuat untuk BisaBikinWeb Indonesia; bukan foto pihak ketiga.',
   editorial_checked_at:'2026-12-01T22:30:00+07:00',
   published_at:'2026-12-01T22:30:00+07:00'
  };
 };
 for(const id of [
  'bimtek-k3l-kemendag-surabaya-206-peserta-2026',
  'bi-kemendag-mou-umkm-ekspor-2031-2026'
 ]){
  const result=assessEditorialIndexReadiness(makeArticle(id));
  assert.equal(result.indexReady,true,result.issues.join('; '));
  assert.equal(result.visualReady,true);
 }
 const approved=makeArticle('bimtek-k3l-kemendag-surabaya-206-peserta-2026');
 assert.equal(assessEditorialIndexReadiness({...approved,id:'news-lainnya'}).indexReady,false);
 assert.equal(assessEditorialIndexReadiness({...approved,image_caption:'Visualisasi kegiatan bisnis.'}).indexReady,false);
 assert.equal(assessEditorialIndexReadiness({...approved,image_source_url:'https://example.com/photo.webp'}).indexReady,false);
});


test('same-origin HTTPS article links are rendered as internal anchors',()=>{
 const urls=[
  'https://bisabikinweb.site/artikel/checklist-kesiapan-ekspor-makanan-olahan-umkm/',
  'https://bisabikinweb.site/artikel/matriks-risiko-ekspor-umkm-dari-penilaian-ke-tindakan/',
  'https://bisabikinweb.site/artikel/mengelola-risiko-kurs-dan-arus-kas-pada-transaksi-ekspor/',
  'https://bisabikinweb.site/artikel/marketplace-b2b-untuk-ekspor-menulis-profil-supplier-yang-kredibel/'
 ];
 for(const url of urls){
  const parts=splitEditorialLinks('[Baca artikel]('+url+')');
  const link=parts.find(part=>part.type==='link');
  assert.ok(link,'same-origin article link should be parsed');
  assert.equal(link.href,url);
  assert.equal(link.external,false);
 }
});

test('owner-approved AI news WebP covers carry the exact Unicode disclosure in EXIF UserComment',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {approvedAiNewsExifDescriptions,patchWebpExifDisclosure,readWebpExifMetadata}=await import('../static-source/lib/editorial-webp-metadata.mjs');
 const readChunk=(buffer,name)=>{
  for(let offset=12;offset+8<=buffer.length;){
   const type=buffer.subarray(offset,offset+4).toString();
   const size=buffer.readUInt32LE(offset+4);
   if(type===name)return buffer.subarray(offset+8,offset+8+size);
   offset+=8+size+(size%2);
  }
  return null;
 };
 for(const [file,disclosure] of Object.entries(approvedAiNewsExifDescriptions)){
  const source=await readFile('public-assets/editorial-covers/'+file);
  const output=patchWebpExifDisclosure(source,disclosure);
  const metadata=readWebpExifMetadata(output);
  assert.equal(metadata.userComment,disclosure);
  assert.ok(metadata.imageDescription.includes('Ilustrasi AI - bukan dokumentasi peristiwa'));
  assert.equal(metadata.artist,'OpenAI Image Generation');
  assert.deepEqual(readChunk(output,'VP8 '),readChunk(source,'VP8 '),'pixel payload must remain unchanged');
  assert.equal(output.subarray(0,4).toString(),'RIFF');
  assert.equal(output.subarray(8,12).toString(),'WEBP');
 }
});



test('2 December HPE gold analysis has index-ready editorial quality, concise SEO and a verified original 16:9 WebP cover',async()=>{
 const id='hpe-emas-periode-i-desember-2026-eksportir';
 const seo=editorialSeoMap[id];
 assert.ok(seo);
 assert.ok(seo.title.length>=25&&seo.title.length<=60);
 assert.ok(seo.description.length>=120&&seo.description.length<=160);
 const {assessEditorialQuality}=await import('../static-source/lib/editorial-quality.mjs');
 const article={
  id,title:'HPE Emas Periode I Desember 2026 Turun 5,02%: Panduan Eksportir',
  category:'Tren & Analisis Pasar',
  summary:'Kemendag menetapkan HPE emas US$123.539,80/kg dan HR US$3.842,52/troy ounce untuk 1–14 Desember 2026. Pahami beda HPE dan HR, dasar penetapan, serta checklist eksportir.',
  body:[
   'Per 1–14 Desember 2026, Kementerian Perdagangan menetapkan HPE emas sebesar US$123.539,80 per kilogram dan HR sebesar US$3.842,52 per troy ounce. Kedua acuan turun 5,02 persen dibandingkan periode II November 2026. Bagi eksportir, perubahan ini menjadi pengingat untuk memeriksa periode, klasifikasi produk, dan ketentuan bea keluar sebelum menghitung biaya transaksi. HPE dan HR bukan otomatis harga jual ritel atau harga kontrak setiap perusahaan.',
   'HPE emas ditetapkan US$123.539,80 per kilogram, turun dari US$130.075,60 per kilogram pada periode II November. HR emas ditetapkan US$3.842,52 per troy ounce, turun dari US$4.045,81 per troy ounce pada periode sebelumnya. Kedua angka turun 5,02 persen dan berlaku untuk periode 1–14 Desember 2026.',
   'Menurut penjelasan Kemendag, pelemahan harga emas global pada periode pengumpulan data dipengaruhi penguatan mata uang global dan kenaikan imbal hasil obligasi internasional. Kondisi tersebut mendorong sebagian investor mengalihkan dana ke instrumen keuangan dengan tingkat pengembalian yang dinilai lebih menarik dibandingkan emas. Ini merupakan alasan yang disampaikan pemerintah dalam rilis, bukan prediksi bahwa harga emas akan terus turun.',
   'Kemendag menyebut penetapan HPE dan HR menggunakan data serta masukan teknis dari Kementerian Energi dan Sumber Daya Mineral, dengan referensi harga dari publikasi London Bullion Market Association (LBMA). Prosesnya juga melibatkan koordinasi dengan kementerian dan lembaga terkait. Karena itu, eksportir sebaiknya merujuk keputusan untuk periode yang tepat, bukan mengambil angka dari berita pasar atau kutipan harga harian yang berbeda dasar perhitungannya.',
   'HPE adalah harga patokan ekspor yang ditetapkan pemerintah untuk kelompok produk yang diatur. HR adalah harga referensi yang ditetapkan untuk keperluan kebijakan terkait. Keduanya merupakan acuan regulasi, sedangkan harga transaksi mengikuti kontrak penjual dan pembeli, kadar atau mutu, bentuk produk, volume, waktu penyerahan, biaya pemurnian, serta kondisi pasar.',
   'Perhatikan juga perbedaan satuan. HPE dalam keputusan ini dinyatakan per kilogram, sedangkan HR dinyatakan per troy ounce. Angka tersebut tidak bisa dibandingkan langsung tanpa menyamakan satuan, dan tidak boleh disalin begitu saja ke invoice sebagai harga jual. Nilai acuan juga tidak memberi tahu berapa laba bersih yang diterima eksportir.',
   'Periksa bentuk produk, kadar, proses pengolahan, dan kode HS berdasarkan dokumen teknis serta ketentuan kepabeanan. Jangan menganggap semua produk yang mengandung emas otomatis masuk ke kelompok dan perlakuan yang sama. Cocokkan klasifikasi dengan ruang lingkup keputusan dan ketentuan ekspor yang berlaku.',
   'Jangan menyamakan HPE atau HR dengan jumlah bea keluar yang harus dibayar. Periksa tarif, dasar pengenaan, klasifikasi barang, dan ketentuan teknis yang berlaku untuk produk yang benar-benar diekspor. Bila ada perbedaan interpretasi, mintalah konfirmasi kepada PPJK, Bea Cukai, atau instansi berwenang sebelum pengiriman.'
  ],
  source_urls:['https://www.kemendag.go.id/berita/siaran-pers/harga-emas-melemah-di-periode-i-desember-2026-hpe-turun-502-persen','https://jdih.kemendag.go.id/peraturan/keputusan-menteri-perdagangan-republik-indonesia-nomor-2187-tahun-2026-tentang-harga-patokan-ekspor-dan-harga-referensi-atas-produk-pertambangan-yang-dikenakan-bea-keluar'],
  image:'https://bisabikinweb.site/editorial-covers/hpe-emas-periode-i-desember-2026-eksportir.webp',
  cover_image_url:'https://bisabikinweb.site/editorial-covers/hpe-emas-periode-i-desember-2026-eksportir.webp',
  image_alt:'Ilustrasi AI: emas batangan di atas timbangan digital pada meja kerja laboratorium logam mulia.',
  image_caption:'Ilustrasi AI — visualisasi umum penimbangan emas; bukan dokumentasi kegiatan eksportir atau penetapan HPE.',
  image_credit:'Ilustrasi AI orisinal: OpenAI Image Generation; dikurasi Redaksi BisaBikinWeb Indonesia.',
  image_license:'Ilustrasi AI orisinal dibuat untuk BisaBikinWeb Indonesia; bukan foto pihak ketiga atau dokumentasi peristiwa. Penggunaan output mengikuti ketentuan OpenAI yang berlaku; hak pihak ketiga tetap dihormati.',
  image_source_url:'https://bisabikinweb.site/editorial-covers/hpe-emas-periode-i-desember-2026-eksportir.webp'
 };
 const quality=assessEditorialQuality(article,new Date('2026-12-02T01:01:45+07:00').getTime());
 assert.equal(quality.indexReady,true,quality.issues.join('; '));
 assert.ok(quality.bodyWords>=180);
 assert.equal(isNewsArticle(article),false);
 const {readFile}=await import('node:fs/promises');
 const {readWebpExifMetadata}=await import('../static-source/lib/editorial-webp-metadata.mjs');
 const cover=await readFile('public-assets/editorial-covers/hpe-emas-periode-i-desember-2026-eksportir.webp');
 assert.equal(cover.subarray(0,4).toString(),'RIFF');
 assert.equal(cover.subarray(8,12).toString(),'WEBP');
 const width=1+cover[24]+(cover[25]<<8)+(cover[26]<<16);
 const height=1+cover[27]+(cover[28]<<8)+(cover[29]<<16);
 assert.equal(width,480); assert.equal(height,270); assert.equal(width*9,height*16);
 const metadata=readWebpExifMetadata(cover);
 assert.match(metadata.imageDescription,/Ilustrasi AI orisinal/);
 assert.match(metadata.artist,/OpenAI Image Generation/);
 assert.match(metadata.software,/OpenAI Image Generation/);
});


test('2 December 2026 labor-intensive industry analysis has concise SEO metadata and is not misclassified as news',()=>{
 const id='strategi-bi-pemerintah-industri-padat-karya-umkm-2026';
 const seo=editorialSeoMap[id];
 assert.ok(seo);
 assert.ok(seo.title.length>=25&&seo.title.length<=60);
 assert.ok(seo.description.length>=120&&seo.description.length<=160);
 assert.equal(isNewsArticle({id,category:'Analisis Bisnis',author_type:'editorial'}),false);
});

test('2 December 2026 labor-intensive industry cover is a verified 16:9 WebP with AI provenance',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {readWebpExifMetadata}=await import('../static-source/lib/editorial-webp-metadata.mjs');
 const cover=await readFile('public-assets/editorial-covers/strategi-bi-pemerintah-industri-padat-karya-umkm-2026.webp');
 assert.equal(cover.subarray(0,4).toString(),'RIFF');
 assert.equal(cover.subarray(8,12).toString(),'WEBP');
 const width=1+cover[24]+(cover[25]<<8)+(cover[26]<<16);
 const height=1+cover[27]+(cover[28]<<8)+(cover[29]<<16);
 assert.equal(width,480); assert.equal(height,270); assert.equal(width*9,height*16);
 const metadata=readWebpExifMetadata(cover);
 assert.match(metadata.imageDescription,/Ilustrasi AI - visualisasi generik/);
 assert.match(metadata.artist,/OpenAI Image Generation/);
 assert.match(metadata.software,/BisaBikinWeb Indonesia/);
 assert.equal(metadata.userComment,'Ilustrasi AI — visualisasi generik lini produksi industri padat karya; bukan dokumentasi program BI atau fasilitas tertentu.');
});

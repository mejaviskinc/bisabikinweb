import test from 'node:test';
import assert from 'node:assert/strict';
import {isNewsArticle,isFreshNewsArticle,getFreshNewsArticles,makeNewsSitemap} from '../static-source/lib/news.mjs';
import {assessEditorialQuality,assessEditorialIndexReadiness} from '../static-source/lib/editorial-quality.mjs';

const now=Date.parse('2026-10-27T12:00:00Z');
const news={id:'contoh-kabar',title:'Kabar ekonomi & bisnis <Indonesia>',category:'Berita: Ekonomi',author_type:'editorial',published_at:'2026-10-27T10:00:00Z'};
test('berita redaksi dan kategori berita diidentifikasi dengan tepat',()=>{
  assert.equal(isNewsArticle(news),true);
  assert.equal(isNewsArticle({...news,category:'Website Bisnis'}),false);
  assert.equal(isNewsArticle({...news,author_type:'seller'}),false);
});
test('hanya berita terbit 48 jam terakhir yang masuk sitemap',()=>{
  assert.equal(isFreshNewsArticle(news,now),true);
  assert.equal(isFreshNewsArticle({...news,published_at:'2026-10-24T10:00:00Z'},now),false);
  assert.equal(isFreshNewsArticle({...news,published_at:'2026-10-28T10:00:00Z'},now),false);
  assert.equal(isFreshNewsArticle({...news,published_at:null},now),false);
});
test('format sitemap news aman dan tidak memuat seller atau artikel edukasi',()=>{
 const xml=makeNewsSitemap([news,{...news,id:'seller',author_type:'seller'},{...news,id:'panduan',category:'SEO'},{...news,id:'lama',published_at:'2026-10-22T10:00:00Z'}],{origin:'https://bisabikinweb.site',now});
 assert.match(xml,/xmlns:news="http:\/\/www.google.com\/schemas\/sitemap-news\/0.9"/);
 assert.match(xml,/<news:language>id<\/news:language>/);
 assert.match(xml,/2026-10-27T10:00:00.000Z/);
 assert.match(xml,/Kabar ekonomi &amp; bisnis &lt;Indonesia&gt;/);
 assert.match(xml,/https:\/\/bisabikinweb.site\/artikel\/contoh-kabar\//);
 assert.doesNotMatch(xml,/seller|panduan|lama/);
});

test('only eligible news articles cause a News Sitemap to be published',()=>{
 const nonNews={id:'seo',title:'Jasa pembuatan website',category:'Bisnis dan Teknologi',published_at:'2026-10-27T10:00:00Z'};
 assert.equal(getFreshNewsArticles([nonNews],now).length,0);
 assert.equal(getFreshNewsArticles([news,nonNews],now).length,1);
 assert.equal(getFreshNewsArticles([{...news,published_at:'2026-10-24T10:00:00Z'}],now).length,0);
});

const meaningfulParagraphs=[
  "Pemilik usaha perlu menentukan tujuan website sebelum membeli layanan pengembangan. Jika tujuan utamanya menerima pesanan, catat informasi yang diperlukan pelanggan sebelum memesan, metode pembayaran yang tersedia, serta siapa yang akan menindaklanjuti pertanyaan. Pisahkan kebutuhan wajib dari fitur tambahan agar biaya dapat dibandingkan secara wajar. Buat contoh alur pelanggan mulai dari halaman produk hingga konfirmasi pesanan, kemudian bahas bagian yang belum jelas bersama pengembang.",
  "Setelah tujuan ditentukan, siapkan materi yang dibutuhkan untuk setiap halaman. Kumpulkan deskripsi produk, foto yang memiliki izin penggunaan, identitas usaha, dan informasi kontak yang benar. Tentukan siapa yang dapat memperbarui harga dan stok setelah website diluncurkan. Periksa juga apakah biaya domain, hosting, pemeliharaan, dan perubahan desain telah dijelaskan secara terpisah dalam penawaran. Dengan begitu, pemilik usaha dapat memahami kewajiban jangka panjang sebelum menyetujui proyek.",
  "Sebelum menerima hasil pekerjaan, lakukan uji coba melalui perangkat ponsel dan komputer. Coba membuka katalog, mengirim formulir, menggunakan navigasi, serta membaca kebijakan privasi tanpa harus masuk akun. Jika ada transaksi, gunakan lingkungan uji agar pelanggan tidak terkena tagihan nyata. Dokumentasikan masalah yang ditemukan, tentukan penanggung jawab perbaikan, dan lakukan pengujian ulang setelah perubahan diterapkan. Simpan akses administrasi dengan aman untuk menjaga kelangsungan operasional usaha."
];
const reviewedArticle={
  id:'panduan-bisnis-lengkap',
  title:'Panduan menyiapkan website bisnis yang jelas',
  category:'Bisnis',
  summary:'Uraian praktis tentang kebutuhan website, dokumen usaha, alur pesanan dan biaya yang harus dibandingkan.',
  body:meaningfulParagraphs,
  published_at:'2026-11-10T08:00:00+07:00',
  author_type:'editorial'
};
test('artikel dengan penjelasan substantif lolos gerbang indeks awal',()=>{
  const quality=assessEditorialQuality(reviewedArticle,Date.parse('2026-11-20T00:00:00Z'));
  assert.equal(quality.indexReady,true,quality.issues.join(', '));
});
test('berita singkat tetap terbaca tetapi tidak diindeks atau dimonetisasi sebelum revisi',()=>{
  const short={...reviewedArticle,category:'Berita Bisnis',body:[
    'Kegiatan dihadiri pelaku usaha dan pemerintah daerah. Informasi acara tersedia di rilis resmi, tetapi laporan ini belum menyajikan konteks tambahan bagi pembaca.',
    'Pihak penyelenggara mengumumkan langkah dan rencana kerja berikutnya. Detail hasil pelaksanaan belum bisa disimpulkan berdasarkan pengumuman awal.',
    'Pelaku usaha perlu memeriksa persyaratan resmi dan membedakan rencana program dari kegiatan yang telah diselesaikan.',
    'Sumber: https://example.org/siaran-pers'
  ]};
  const quality=assessEditorialQuality(short,Date.parse('2026-11-20T00:00:00Z'));
  assert.equal(quality.indexReady,false);
  assert.ok(quality.issues.some(issue=>issue.includes('terlalu singkat')));
});
test('berita tanpa sumber dan artikel terjadwal belum siap masuk indeks',()=>{
  const newsNoSource={...reviewedArticle,category:'Berita Bisnis'};
  assert.equal(assessEditorialQuality(newsNoSource,Date.parse('2026-11-20T00:00:00Z')).indexReady,false);
  const newsWithSource={...newsNoSource,source_urls:['https://example.org/berita']};
  assert.equal(assessEditorialQuality(newsWithSource,Date.parse('2026-11-20T00:00:00Z')).indexReady,true);
  assert.equal(assessEditorialQuality({...newsWithSource,published_at:'2026-11-25T08:00:00Z'},Date.parse('2026-11-20T00:00:00Z')).indexReady,false);
});


const licensedNews={
  ...reviewedArticle,
  category:'Berita Bisnis',
  source_urls:['https://example.org/siaran-pers'],
  cover_image_url:'https://bisabikinweb.site/editorial-covers/contoh-berita.webp',
  image:'https://bisabikinweb.site/editorial-covers/contoh-berita.webp',
  image_alt:'Foto dokumentasi kegiatan usaha di lokasi acara.',
  image_caption:'Foto dokumentasi kegiatan usaha, bukan foto arsip dari acara lain.',
  image_credit:'Nama fotografer / pemegang hak',
  image_license:'CC BY 4.0 — penggunaan komersial dengan atribusi.',
  image_source_url:'https://commons.wikimedia.org/wiki/File:Contoh_foto.jpg',
  editorial_checked_at:'2026-11-19T12:00:00Z'
};
test('berita baru hanya siap indeks setelah foto, sumber, kredit, lisensi komersial dan pemeriksaan visual lengkap',()=>{
  const ready=assessEditorialIndexReadiness(licensedNews,Date.parse('2026-11-20T00:00:00Z'));
  assert.equal(ready.visualReady,true,ready.issues.join(', '));
  assert.equal(ready.indexReady,true,ready.issues.join(', '));
  const missing=assessEditorialIndexReadiness({...licensedNews,cover_image_url:'',image:'',image_source_url:'',image_credit:'',image_license:'',editorial_checked_at:null},Date.parse('2026-11-20T00:00:00Z'));
  assert.equal(missing.visualReady,false);
  assert.equal(missing.indexReady,false);
  assert.ok(missing.issues.some(issue=>issue.includes('foto berita')));
  assert.ok(missing.issues.some(issue=>issue.includes('lisensi/izin')));
});
test('lisensi nonkomersial dan ilustrasi AI tidak lolos gerbang visual berita',()=>{
  const nonCommercial=assessEditorialIndexReadiness({...licensedNews,image_license:'CC BY-NC 4.0'},Date.parse('2026-11-20T00:00:00Z'));
  assert.equal(nonCommercial.visualReady,false);
  assert.ok(nonCommercial.issues.some(issue=>issue.includes('lisensi/izin')));
  const ai=assessEditorialIndexReadiness({...licensedNews,image_caption:'Ilustrasi AI — bukan dokumentasi peristiwa.'},Date.parse('2026-11-20T00:00:00Z'));
  assert.equal(ai.visualReady,false);
  assert.ok(ai.issues.some(issue=>issue.includes('ilustrasi AI')));
});
test('artikel nonberita tidak diwajibkan memiliki foto jurnalistik',()=>{
  const result=assessEditorialIndexReadiness({...reviewedArticle,category:'Tren & Analisis Pasar'},Date.parse('2026-11-20T00:00:00Z'));
  assert.equal(result.visualReady,true);
  assert.equal(result.indexReady,true,result.issues.join(', '));
});
test('page build applies visual readiness to indexing and News Sitemap, with noindex follow for news',async()=>{
  const {readFile}=await import('node:fs/promises');
  const build=await readFile('build-pages.mjs','utf8');
  assert.match(build,/assessEditorialIndexReadiness/);
  assert.match(build,/buildArticles\.filter\(editorialIndexReady\)/);
  assert.match(build,/editorialNewsNoindexFollow\(article\)\?'noindex,follow'/);
});

test('CMS article mapping retains source and editorial review metadata for the indexing gate',async()=>{
 const {readFile}=await import('node:fs/promises');
 const build=await readFile('build-pages.mjs','utf8');
 assert.match(build,/source_urls,editorial_checked_at/);
 assert.match(build,/source_urls:Array\.isArray\(row\.source_urls\)\?row\.source_urls:\[\]/);
 assert.match(build,/editorial_checked_at:row\.editorial_checked_at\|\|null/);
});

test('archive or stock context images do not qualify as news photojournalism',()=>{
 const archive=assessEditorialIndexReadiness({...licensedNews,image_caption:'Foto arsip gedung kantor tahun 2017; bukan dokumentasi acara.'},Date.parse('2026-11-20T00:00:00Z'));
 assert.equal(archive.visualReady,false);
 assert.ok(archive.issues.some(issue=>issue.includes('foto arsip/ilustrasi konteks')));
 const stock=assessEditorialIndexReadiness({...licensedNews,image_caption:'Foto ilustrasi stok untuk konteks umum.'},Date.parse('2026-11-20T00:00:00Z'));
 assert.equal(stock.visualReady,false);
});


test("published editorial analysis covers are committed 16:9 WebP files with EXIF and build-time verification",async()=>{
 const {readFile}=await import('node:fs/promises');
 const build=await readFile('build-pages.mjs','utf8');
 const specs=[
  ['hpe-desember-2026-cpo-kakao-getah-pinus-kayu.webp',512,288],
  ['ica-cepa-berlaku-eksportir-indonesia-kanada-2026.webp',640,360],
  ['banda-aceh-kota-parfum-nilam-ekspor-2026.webp',800,450]
 ];
 assert.match(build,/readFile\('public-assets\/editorial-covers\/'\+file\)/);
 assert.match(build,/chunkTypes\.includes\('EXIF'\)/);
 assert.match(build,/writeFile\('site-dist\/editorial-covers\/'\+file/);
 assert.doesNotMatch(build,/ica-cepa-cover-\\d+\\.b64/);
 for(const [file,width,height] of specs){
  const cover=await readFile('public-assets/editorial-covers/'+file);
  assert.equal(cover.subarray(0,4).toString(),'RIFF',file+' RIFF header');
  assert.equal(cover.subarray(8,12).toString(),'WEBP',file+' WEBP header');
  assert.equal(cover.subarray(12,16).toString(),'VP8X',file+' extended WebP header');
  const actualWidth=1+cover[24]+(cover[25]<<8)+(cover[26]<<16);
  const actualHeight=1+cover[27]+(cover[28]<<8)+(cover[29]<<16);
  assert.equal(actualWidth,width,file+' width');
  assert.equal(actualHeight,height,file+' height');
  assert.equal(actualWidth*9,actualHeight*16,file+' 16:9 ratio');
  const chunks=[];
  for(let offset=12;offset+8<=cover.length;){
   const type=cover.subarray(offset,offset+4).toString();
   const size=cover.readUInt32LE(offset+4);
   chunks.push(type);
   offset+=8+size+(size%2);
  }
  assert.ok(chunks.includes('EXIF'),file+' EXIF chunk');
 }
});

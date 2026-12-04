import React from 'react';
import {ArrowUpRight,Check,Globe2,MonitorSmartphone,Search,ShieldCheck,Zap} from 'lucide-react';

const styles = `
.national-web-page{max-width:1180px;margin:0 auto;padding:54px 24px 90px;color:var(--text,#f5f5f5)}
.national-web-page a{color:inherit}
.national-web-crumb{display:flex;gap:10px;flex-wrap:wrap;color:var(--muted,#9ca3af);font-size:13px;margin-bottom:38px}
.national-web-crumb a{text-decoration:none}.national-web-crumb a:hover{color:#b6ff00}
.national-web-hero{display:grid;grid-template-columns:1.2fr .8fr;gap:42px;align-items:center;padding:clamp(28px,6vw,68px);border:1px solid rgba(182,255,0,.22);border-radius:28px;background:radial-gradient(circle at 85% 20%,rgba(182,255,0,.13),transparent 36%),linear-gradient(135deg,#111827,#080d16);overflow:hidden}
.national-web-eyebrow{color:#b6ff00;font-size:12px;font-weight:800;letter-spacing:.16em;text-transform:uppercase}
.national-web-hero h1{font-size:clamp(36px,5.6vw,66px);line-height:1.04;letter-spacing:-.045em;margin:18px 0}
.national-web-hero h1 em{font-style:normal;color:#b6ff00}
.national-web-hero p{color:#cbd5e1;line-height:1.8;font-size:16px;max-width:650px}
.national-web-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}
.national-web-btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:14px 19px;border-radius:999px;text-decoration:none;font-weight:800;background:#b6ff00;color:#10140b!important}
.national-web-btn.secondary{background:transparent;border:1px solid rgba(255,255,255,.25);color:#fff!important}
.national-web-art{min-height:260px;display:grid;place-items:center;position:relative}
.national-web-screen{width:min(100%,390px);padding:12px;border:1px solid rgba(255,255,255,.22);border-radius:17px;background:#0b1220;box-shadow:0 30px 80px #0008;transform:rotate(-3deg)}
.national-web-screen-top{display:flex;gap:5px;padding:5px 4px 12px}.national-web-screen-top i{width:7px;height:7px;border-radius:50%;background:#64748b}
.national-web-screen-body{padding:22px;border-radius:10px;background:linear-gradient(135deg,#f8fafc,#dbeafe);color:#111827}
.national-web-screen-brand{font-size:10px;font-weight:900;letter-spacing:.12em;color:#334155}
.national-web-screen-title{font-size:25px;font-weight:900;line-height:1.05;margin:24px 0 9px;max-width:240px}
.national-web-screen-line{height:7px;border-radius:9px;background:#94a3b8;width:75%;margin:6px 0}.national-web-screen-line.short{width:48%}
.national-web-screen-cta{display:inline-block;margin-top:14px;padding:9px 13px;border-radius:5px;background:#b6ff00;font-size:9px;font-weight:900}
.national-web-proof{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:22px 0 54px}
.national-web-proof div{padding:20px;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:16px}
.national-web-proof strong{display:block;font-size:15px;margin-bottom:7px}.national-web-proof span{font-size:13px;color:var(--muted,#9ca3af)}
.national-web-section{padding:54px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.12))}
.national-web-section h2{font-size:clamp(26px,3.6vw,40px);letter-spacing:-.035em;margin:12px 0}
.national-web-section>p{max-width:820px;color:var(--muted,#aab3c2);line-height:1.85}
.national-web-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:26px}
.national-web-card{padding:24px;border:1px solid var(--border,rgba(255,255,255,.13));border-radius:18px;background:var(--surface,rgba(255,255,255,.035))}
.national-web-card svg{color:#b6ff00}.national-web-card h3{font-size:18px;margin:16px 0 9px}.national-web-card p{font-size:14px;line-height:1.75;color:var(--muted,#aab3c2);margin:0}
.national-web-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;list-style:none;padding:0;margin:26px 0 0;counter-reset:steps}
.national-web-steps li{counter-increment:steps;padding:20px;border-radius:16px;background:var(--surface,rgba(255,255,255,.04));border:1px solid var(--border,rgba(255,255,255,.12))}
.national-web-steps li:before{content:'0' counter(steps);display:block;color:#b6ff00;font-weight:900;margin-bottom:16px}
.national-web-steps strong{display:block;margin-bottom:8px}.national-web-steps p{font-size:13px;line-height:1.7;color:var(--muted,#aab3c2);margin:0}
.national-web-faq{display:grid;gap:10px;margin-top:24px}.national-web-faq details{padding:18px 20px;border:1px solid var(--border,rgba(255,255,255,.13));border-radius:14px}.national-web-faq summary{cursor:pointer;font-weight:800}.national-web-faq p{color:var(--muted,#aab3c2);line-height:1.8;margin:12px 0 0}
.national-web-final{margin-top:48px;padding:clamp(26px,5vw,48px);border-radius:22px;background:#b6ff00;color:#10140b;display:flex;align-items:center;justify-content:space-between;gap:22px}.national-web-final h2{font-size:clamp(25px,3.6vw,38px);margin:8px 0}.national-web-final p{max-width:650px;line-height:1.7}.national-web-final .national-web-btn{background:#10140b;color:#fff!important;white-space:nowrap}
@media(max-width:760px){.national-web-page{padding:32px 17px 64px}.national-web-hero{grid-template-columns:1fr;gap:18px;padding:27px 22px}.national-web-art{min-height:190px}.national-web-proof{grid-template-columns:repeat(2,1fr);margin-bottom:28px}.national-web-grid{grid-template-columns:1fr}.national-web-steps{grid-template-columns:repeat(2,1fr)}.national-web-final{align-items:flex-start;flex-direction:column}}
@media(prefers-reduced-motion:no-preference){.national-web-card{transition:transform .2s ease,border-color .2s ease}.national-web-card:hover{transform:translateY(-3px);border-color:rgba(182,255,0,.5)}}
`;

const questions=[
 ['Apakah BisaBikinWeb melayani bisnis di seluruh Indonesia?','Ya. Konsultasi, pengumpulan brief, pembahasan desain, dan review dapat dilakukan secara online. Halaman ini tidak menyatakan bahwa BisaBikinWeb memiliki kantor cabang di setiap kota.'],
 ['Jenis website apa yang bisa dibuat?','Layanan mencakup landing page, company profile, katalog dan toko online, website portofolio, serta web app atau dashboard khusus sesuai ruang lingkup proyek.'],
 ['Berapa biaya pembuatan website?','Paket pembuatan website tersedia mulai Rp1.490.000 untuk kebutuhan dasar. Harga akhir bergantung pada jenis website, jumlah halaman, fitur, integrasi, materi konten, domain, hosting, dan dukungan yang diperlukan. Periksa rincian paket dan komponen biaya di halaman harga sebelum meminta penawaran.'],
 ['Apakah website dibuat responsif dan SEO-friendly?','Struktur halaman dapat disiapkan agar nyaman digunakan di ponsel dan desktop, dengan elemen SEO teknis seperti judul, deskripsi, canonical, heading, tautan internal, dan data terstruktur yang relevan. Hasil peringkat Google tidak dapat dijamin.'],
 ['Apa yang perlu disiapkan sebelum memesan?','Siapkan gambaran bisnis, tujuan website, layanan atau produk utama, referensi desain, materi foto dan teks yang tersedia, serta fitur yang dibutuhkan. Jika belum lengkap, kebutuhan dapat dibahas saat konsultasi.'],
 ['Berapa lama proses pengerjaan?','Durasi mengikuti kompleksitas, kesiapan materi, jumlah halaman, dan proses persetujuan. Jadwal dan tahapan ditetapkan dalam penawaran sebelum pekerjaan dimulai.']
];

export default function NationalServiceLanding(){
 const quote='Saya ingin konsultasi jasa bikin web Indonesia untuk bisnis saya.';
 return <main className="national-web-page">
  <style>{styles}</style>
  <nav className="national-web-crumb" aria-label="Breadcrumb"><a href="/">Beranda</a><span>/</span><a href="/jasa/">Jasa Website</a><span>/</span><span>Jasa Bikin Web Indonesia</span></nav>
  <header className="national-web-hero">
   <div><span className="national-web-eyebrow">BISABIKINWEB INDONESIA · WEBSITE DEVELOPMENT</span>
    <h1>Jasa Bikin Web Indonesia untuk <em>Bisnis yang Ingin Tumbuh.</em></h1>
    <p>BisaBikinWeb Indonesia membantu UMKM, brand, profesional, dan perusahaan membangun website yang rapi, responsif, mudah dikelola, serta disusun berdasarkan tujuan bisnis. Konsultasi dan proses pengerjaan tersedia secara online untuk berbagai daerah di Indonesia.</p>
    <div className="national-web-actions"><a className="national-web-btn" href={'/kontak/?estimate='+encodeURIComponent(quote)}>Konsultasi Website <ArrowUpRight size={17}/></a><a className="national-web-btn secondary" href="/portfolio/">Lihat Portofolio <ArrowUpRight size={16}/></a></div>
   </div>
   <div className="national-web-art" aria-label="Ilustrasi tampilan website pada layar desktop"><div className="national-web-screen"><div className="national-web-screen-top"><i/><i/><i/></div><div className="national-web-screen-body"><div className="national-web-screen-brand">YOUR BRAND / INDONESIA</div><div className="national-web-screen-title">A better website for your business.</div><div className="national-web-screen-line"/><div className="national-web-screen-line short"/><span className="national-web-screen-cta">LET'S GET STARTED ↗</span></div></div></div>
  </header>
  <div className="national-web-proof" aria-label="Fokus pengembangan website"><div><strong>Mobile-first</strong><span>Nyaman di ponsel dan desktop</span></div><div><strong>SEO-ready</strong><span>Fondasi teknis dan konten terarah</span></div><div><strong>Business-focused</strong><span>Fitur mengikuti kebutuhan usaha</span></div><div><strong>Online nationwide</strong><span>Konsultasi dari berbagai daerah</span></div></div>
  <section className="national-web-section"><span className="national-web-eyebrow">LAYANAN WEBSITE</span><h2>Satu website, disusun sesuai kebutuhan bisnis.</h2><p>Setiap bisnis memiliki tujuan yang berbeda. Karena itu, jenis website, struktur halaman, dan fitur dipilih berdasarkan kebutuhan pengunjung dan proses kerja bisnis, bukan sekadar mengikuti tren.</p>
   <div className="national-web-grid">
    <article className="national-web-card"><MonitorSmartphone/><h3>Landing Page</h3><p>Halaman promosi yang fokus menjelaskan satu produk, layanan, atau campaign dengan alur informasi dan tombol tindakan yang jelas.</p><a href="/jasa/landing-page/">Pelajari landing page <ArrowUpRight size={14}/></a></article>
    <article className="national-web-card"><Globe2/><h3>Company Profile</h3><p>Website resmi untuk memperkenalkan perusahaan, layanan, portofolio, informasi kontak, dan identitas bisnis.</p><a href="/jasa/company-profile/">Pelajari company profile <ArrowUpRight size={14}/></a></article>
    <article className="national-web-card"><Search/><h3>Toko Online & Katalog</h3><p>Susun produk, kategori, detail, dan alur pemesanan agar calon pelanggan lebih mudah menemukan informasi yang dibutuhkan.</p><a href="/jasa/ecommerce/">Pelajari toko online <ArrowUpRight size={14}/></a></article>
    <article className="national-web-card"><ShieldCheck/><h3>Website Custom</h3><p>Bangun fitur khusus seperti dashboard, formulir, booking, manajemen data, atau integrasi sesuai kebutuhan yang disepakati.</p><a href="/jasa/custom-website/">Pelajari website custom <ArrowUpRight size={14}/></a></article>
    <article className="national-web-card"><Zap/><h3>Redesign & Optimasi</h3><p>Perbarui struktur, tampilan, pengalaman pengguna, dan fondasi teknis website yang sudah berjalan.</p><a href="/kontak/?estimate=Redesign%20Website">Konsultasikan redesign <ArrowUpRight size={14}/></a></article>
    <article className="national-web-card"><Check/><h3>Maintenance Website</h3><p>Dukungan pembaruan, perbaikan, dan pemeliharaan berdasarkan ruang lingkup layanan yang dipilih.</p><a href="/jasa/maintenance/">Pelajari maintenance <ArrowUpRight size={14}/></a></article>
   </div>
  </section>
  <section className="national-web-section"><span className="national-web-eyebrow">KENAPA BISABIKINWEB</span><h2>Website bukan hanya tampilan. Website harus membantu pekerjaan.</h2><p>Kami memulai dari tujuan website dan kebutuhan pengunjung. Desain, konten, dan fitur kemudian disusun agar pengunjung dapat memahami bisnis dan mengambil langkah berikutnya.</p>
   <div className="national-web-grid"><article className="national-web-card"><h3>Struktur informasi jelas</h3><p>Pengunjung dapat memahami layanan, produk, keunggulan, dan cara menghubungi bisnis tanpa harus menebak-nebak.</p></article><article className="national-web-card"><h3>Pengalaman lintas perangkat</h3><p>Layout dan navigasi dirancang agar tetap mudah digunakan di layar ponsel, tablet, maupun desktop.</p></article><article className="national-web-card"><h3>Fondasi SEO yang sehat</h3><p>Setiap halaman dapat dilengkapi metadata, heading terstruktur, canonical, internal link, sitemap, dan schema yang sesuai konten.</p></article></div>
  </section>
  <section className="national-web-section"><span className="national-web-eyebrow">PROSES KERJA</span><h2>Dari ide sampai website siap digunakan.</h2><p>Alur kerja dibuat transparan agar kebutuhan, jadwal, biaya, dan tanggung jawab setiap tahap dipahami sebelum proyek berjalan.</p>
   <ol className="national-web-steps"><li><strong>Konsultasi & brief</strong><p>Bahas tujuan, target pengguna, jenis website, fitur, referensi, dan prioritas.</p></li><li><strong>Penawaran & ruang lingkup</strong><p>Tentukan jumlah halaman, fitur, biaya, jadwal, materi, dan batas revisi.</p></li><li><strong>Desain & pengembangan</strong><p>Bangun tampilan dan fungsi sesuai brief yang telah disetujui.</p></li><li><strong>Review & peluncuran</strong><p>Periksa tampilan, tautan, formulir, dan elemen teknis sebelum website dipublikasikan.</p></li></ol>
  </section>
  <section className="national-web-section"><span className="national-web-eyebrow">AREA LAYANAN</span><h2>Melayani kebutuhan website dari berbagai daerah di Indonesia.</h2><p>Proses online memungkinkan tim berkoordinasi dengan bisnis di Jakarta, Bandung, Surabaya, Yogyakarta, Semarang, Medan, Makassar, Denpasar, dan kota lainnya. Penyebutan kota menunjukkan cakupan layanan online, bukan alamat kantor atau cabang fisik.</p><p><a href="/wilayah/">Lihat cakupan wilayah layanan <ArrowUpRight size={15}/></a> · <a href="/portfolio/">Lihat contoh pekerjaan <ArrowUpRight size={15}/></a></p>
  </section>
  <section className="national-web-section"><span className="national-web-eyebrow">FAQ</span><h2>Pertanyaan sebelum memilih jasa bikin web.</h2><div className="national-web-faq">{questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
  <aside className="national-web-final"><div><span className="national-web-eyebrow">MULAI PROJECT</span><h2>Butuh website untuk bisnis di Indonesia?</h2><p>Ceritakan tujuan dan kebutuhan website. BisaBikinWeb membantu membahas jenis website, fitur, struktur halaman, dan ruang lingkup proyek sebelum penawaran dibuat.</p></div><a className="national-web-btn" href={'/kontak/?estimate='+encodeURIComponent(quote)}>Mulai Konsultasi <ArrowUpRight size={17}/></a></aside>
  <p style={{fontSize:12,color:'var(--muted,#9ca3af)',lineHeight:1.7,marginTop:24}}>BisaBikinWeb Indonesia · PT Ghazali Digital Indonesia. Layanan dan konsultasi dilakukan secara online. Estimasi harga dan jadwal ditetapkan berdasarkan brief serta ruang lingkup yang disepakati.</p>
 </main>;
}

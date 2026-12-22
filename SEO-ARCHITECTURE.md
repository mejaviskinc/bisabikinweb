# Arsitektur SEO BisaBikinWeb

## Domain kanonis

**Semua URL publik yang saat ini diindeks tetap menggunakan `https://bisabikinweb.site/`.** Jangan memindahkan artikel, berita, atau transaksi ke subdomain hanya karena subdomain baru sudah berhasil dibuat. Perpindahan URL memerlukan redirect permanen di sisi server, perbaikan canonical + sitemap, update publikasi otomatis, dan validasi Search Console.

| Area | URL kanonis | Tujuan pencarian |
| --- | --- | --- |
| Beranda | `/` | Jasa bikin web profesional di seluruh Indonesia |
| Jasa | `/jasa/` | Pilihan layanan: landing page, company profile, ecommerce, web app |
| Wilayah | `/wilayah/` | Cakupan layanan online di 38 provinsi dan kota/kabupaten utama Indonesia |
| Kota prioritas | `/wilayah/:kota/` | Panduan kebutuhan website yang spesifik per kota, FAQ, layanan terkait, kontak |
| Detail jasa | `/jasa/:slug/` | Kebutuhan spesifik setiap jenis website |
| Harga | `/harga/` | Daftar paket dan transparansi biaya |
| Portofolio | `/portfolio/` | Karya dan pengalaman proyek |
| Detail portofolio | `/portfolio/:slug/` | Studi kasus brand/proyek tertentu |
| Tentang | `/tentang/` | Identitas studio dan cara kerja |
| Kontak | `/kontak/` | Konsultasi dan pengajuan project |
| Artikel | `/artikel/` | Panduan SEO, website, bisnis digital non-berita |
| Berita | `/berita/` | Indeks berita politik, ekonomi, teknologi dan bisnis |
| Detail konten | `/artikel/:slug/` | Satu URL artikel untuk panduan **dan** berita, tidak diduplikasi di /berita/:slug |
| Redaksi | `/redaksi/` | Kebijakan editorial, koreksi, transparansi |
| Merchandise | `/merch/` | Katalog produk |
| Detail merchandise | `/merch/:slug/` | Produk masing-masing |
| Kebijakan | `/privacy/`, `/terms/`, `/refund/`, `/shipping/` | Privasi dan transparansi transaksi |
| Persiapan layanan digital | `/layanan-digital/` | Tetap bisa dibuka namun **noindex** sampai fitur siap |
| Halaman privat/transaksi | `/admin/`, `/seller/`, `/account/`, `/cart/`, `/checkout/`, `/track-order/` | **noindex**, tidak ada di sitemap |

## Pencegahan tumpang tindih

- Judul dan deskripsi masing-masing menu memiliki fokus berbeda. Artikel yang belum memiliki deskripsi mengambil ringkasan dari isi, bukan deskripsi generik yang identik.
- Setiap URL indexable punya satu `rel=canonical` ke diri sendiri, satu `WebPage` atau `CollectionPage`, serta satu jalur `BreadcrumbList` untuk halaman selain beranda.
- JSON-LD dikonsolidasikan pada build SSR, bukan disalin lagi pada React Client.
- `Service` hanya diberikan pada halaman detail jasa, bukan beranda/harga sekaligus.
- Berita dan artikel edukatif dipisah sebagai **daftar** yang berbeda, tetapi URL detail berita tetap `/artikel/:slug/` untuk mencegah kehilangan indeks lama.
- Sitemap hanya memuat URL utama yang indexable, dengan `lastmod` pada artikel ketika benar-benar ada tanggal perubahan (jangan mengesankan semua halaman diperbarui setiap jam).
- `robots.txt` membolehkan crawler membaca tag `noindex`. Tidak boleh memakai `Disallow` untuk menghalangi Google melihat `noindex`.

## Subdomain

- `app.bisabikinweb.site`: dashboard admin/seller; noindex, bukan hasil pencarian.
- `media.bisabikinweb.site`: salinan tampilan artikel/berita dari database dan source utama; **noindex** selama migrasi. Homepage mengarah ke `/artikel/`; tidak menjadi CMS independen.
- `shop.bisabikinweb.site`: salinan toko untuk verifikasi checkout; **noindex** selama migrasi serta integrasi CORS, Auth, dan Midtrans belum diuji.
- Build GitHub Pages subdomain tidak menyertakan sitemap domain utama. Jangan publikasikan sitemap ganda untuk konten yang sama.

## Pengujian

```sh
npm ci
npm test
npm run build
npm run test:output
npm run build:all-subdomains
```

`tests/seo-output.test.mjs` memeriksa title/description tiap menu, canonical, structured data JSON-LD, noindex, dan URL sitemap.

## Tindak lanjut di Google Search Console

1. Periksa properti `https://bisabikinweb.site/` (dan domain property jika tersedia).
2. Kirim `https://bisabikinweb.site/sitemap.xml`.
3. Periksa halaman terindeks: Beranda, Jasa, Harga, Portofolio, Artikel, Berita, dan detail artikel utama.
4. Pantau laporan **Page indexing**: Duplicate without user-selected canonical, Crawled - currently not indexed, Not found (404), serta perangkat dan Core Web Vitals.
5. Jangan mengklaim peringkat/traffic meningkat hanya dari perubahan metadata; ukur impresi, klik, CTR, dan kueri 2–4 minggu setelah Google merayapi ulang.

Rujukan: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls dan https://developers.google.com/search/docs/appearance/title-link

## SEO nasional dan nama daerah

- Homepage menargetkan "jasa bikin web" secara nasional; halaman `/jasa/` fokus kategori layanan.
- Halaman `/wilayah/` menyebut 38 provinsi dan contoh kota/kabupaten; daftar berasal dari `static-source/lib/service-areas.mjs` agar tidak berbeda antara halaman dan pengujian.
- Tidak membuat ratusan halaman kota serupa tanpa studi kasus, testimoni, atau informasi layanan yang benar-benar spesifik. Halaman seperti itu berisiko masuk kebijakan doorway abuse Google.
- Lokasi-lokasi yang tercantum adalah **jangkauan layanan jarak jauh**, bukan lokasi kantor atau cabang yang tidak diverifikasi.
- URL kanonis tetap `https://bisabikinweb.site/`; "BisaBikinWeb.id" adalah identitas brand yang ditampilkan, bukan klaim bahwa domain .id adalah URL kanonis.

## Halaman kota prioritas (2026-11-07)

- 17 halaman berisi informasi kebutuhan bisnis yang berbeda untuk Jakarta, Bandung, Surabaya, Yogyakarta, Semarang, Medan, Tangerang, Bekasi, Bogor, Depok, Malang, Denpasar, Batam, Palembang, Balikpapan, dan Makassar.
- Sumber konten terstruktur: `static-source/lib/city-pages.mjs`. Kategorinya ilustrasi kebutuhan, bukan bukti proyek atau cabang fisik di kota tersebut.
- URL mengikuti `/wilayah/:kota/`, ditautkan langsung dari `/wilayah/`, serta menyertakan tautan ke halaman jasa, harga, portofolio, dan kota terkait.
- Meta title, meta description, H1, skenario, checklist, catatan praktis dan FAQ spesifik setiap kota berbeda.
- Structured data `Service` menunjukkan wilayah yang dapat dilayani secara online, tidak menambahkan `PostalAddress`, `LocalBusiness`, cabang, peta, atau testimoni palsu.
- SEO multi-kota harus diperluas secara bertahap hanya setelah ada data Search Console, kebutuhan unik, dan bukti layanan yang relevan. Jangan menggandakan halaman dengan mengganti nama lokasi.

## Direktori wilayah nasional tambahan
- `/wilayah/` memiliki direktori responsif dengan pencarian untuk 38 provinsi dan 189 contoh lokasi, serta 16 kota dengan panduan khusus.
- 38 halaman `/wilayah/provinsi/:provinsi/` berisi contoh jasa, tautan seluruh lokasi tercantum, proses proyek, dan FAQ.
- 174 halaman `/wilayah/provinsi/:provinsi/:lokasi/` melengkapi 15 lokasi yang sudah masuk halaman prioritas pada direktori 189 lokasi. Kota Jakarta adalah halaman prioritas yang terpisah dari 189 lokasi dalam direktori.
- Metadata, canonical, sitemap, BreadcrumbList, dan Service schema ditambahkan untuk seluruh URL. Semua mengacu ke `https://bisabikinweb.site/`, bukan mengganti domain.
- Konten baru adalah contoh penerapan website, bukan bukti proyek lokal. Jangan menganggap banyaknya halaman otomatis meningkatkan ranking; tambahkan studi kasus nyata dan informasi spesifik setelah verifikasi.
- UI dirancang dengan tipografi premium, ringkasan cakupan, pencarian wilayah, daftar tautan daerah, CTA, dan tampilan responsif.

## Pengamanan indeksasi untuk halaman kota otomatis

- Seluruh 174 halaman lokasi tambahan tetap tersedia dan bisa dibuka dari direktori wilayah.
- Sebelum ditambahkan studi kasus atau informasi lokal unik yang terverifikasi, halaman-halaman tersebut memiliki tag `noindex,nofollow` dan tidak dimasukkan sitemap. Ini mencegah direktori template menjadi ratusan landing page serupa yang dioptimasi terutama untuk mesin pencari.
- Halaman beranda, /wilayah/, 38 halaman provinsi, dan 16 halaman kota prioritas tetap indexable dengan canonical dan sitemap.
- Google Search Console perlu digunakan untuk memilih lokasi yang punya permintaan nyata, kemudian memperkaya konten lokal dan mengubah indeksasi melalui review editorial yang disengaja.

## Konsolidasi 600 keyword — 7 November 2026

600 keyword dipetakan ke 61 URL utama: beranda, harga, layanan, halaman industri, studi kasus, kota prioritas dan provinsi. Semua tetap dalam domain `bisabikinweb.site`. Detail pemetaan ada pada `seo/README-600-KEYWORDS.md` dan `seo/target-summary.json`.

- `/solusi/` sekarang direktori tujuan utama, dengan pencarian terhadap variasi keyword dan filter kategori. Kartu tidak lagi mengarah ke 600 brief terpisah.
- Beranda menjadi tujuan frasa jasa nasional; seluruh intent biaya mengarah ke harga.
- Tiga halaman industri `/industri/fashion/`, `/industri/skincare/`, `/industri/travel/` menghubungkan kebutuhan usaha dengan GoO Ninks, Mejavi Skin+, dan GoJogja Travel yang sudah ada dalam portofolio. Halaman memiliki isi, metadata, canonical, Service schema, breadcrumb, dan sitemap.
- Enam detail jasa mendapat penjelasan kecocokan, persiapan, batas ruang lingkup, dan tautan lanjutan. Halaman harga menjelaskan biaya awal, berulang, serta maintenance.
- Portofolio menampilkan tautan studi kasus internal di samping kartu website live.
- 600 URL brief sebelumnya tetap tersedia dengan desain dan cerita ilustratif lama; status noindex dipertahankan. Tautan terkait mengarah ke halaman tujuan utama. Tidak diterapkan atau diklaim redirect HTTP 301 pada GitHub Pages.
- Tidak membuat proyek lokal, cabang, testimoni, atau angka hasil bisnis yang tidak tersedia.
- Indeksasi wilayah mengikuti data editorial terbaru pada `geo-pages.mjs`; halaman draft tidak otomatis dibuka untuk indeks.

Perubahan ini merapikan arsitektur dan kesesuaian konten; bukan laporan keberhasilan ranking. Penilaian traffic dilakukan dari Search Console setelah perayapan ulang.

## Fokus Purworejo (15 November 2026)

- `/wilayah/purworejo/` adalah halaman Kabupaten Purworejo yang ditambahkan sebagai halaman prioritas ke-17, melayani konsultasi online tanpa klaim kantor fisik.
- Konten unik mencakup bisnis Kutoarjo, katalog UMKM, layanan rental/antar-jemput, jasa pindahan, dan pertanyaan pembayaran/SEO. Referensi administratif: BPS Kabupaten Purworejo Dalam Angka 2026.
- Tautan dari homepage dan direktori wilayah, canonical dan sitemap otomatis mengikuti sistem build. Schema `Service.areaServed` memakai `AdministrativeArea` untuk kabupaten, tidak memalsukan alamat usaha.
- Direktori 189 lokasi tidak diubah agar data editorial dan halaman draft yang telah diaudit tetap konsisten. Halaman Purworejo hadir sebagai prioritas baru di luar daftar contoh tersebut.

## Kebijakan batch build halaman SEO (mulai 5 Desember 2026)

Setiap batch produksi SEO wajib memuat **minimal 1 dan maksimal 10 halaman**. Batas ini berlaku untuk halaman baru atau revisi halaman yang ditargetkan dalam satu batch; jangan membuat ratusan URL sekaligus hanya karena daftar keyword tersedia.

### Aturan pemilihan
- Pilih 1–10 halaman berdasarkan intent pencarian, potensi leads, kecocokan layanan, dan kemampuan menyediakan informasi yang benar-benar berbeda.
- Satu halaman harus memiliki satu intent utama, keyword primer, judul, meta description, H1, isi yang menjawab kebutuhan, CTA konsultasi, canonical, internal link, dan status index yang disengaja.
- Jangan menerbitkan halaman lokasi/industri yang hanya mengganti nama kota atau kata kunci. Gunakan noindex sampai konten unik dan bukti pendukung layak.
- Jangan mengubah 600 brief noindex menjadi halaman indexable massal. Daftar keyword adalah peta target, bukan izin untuk membuat doorway pages.

### Gate sebelum selesai
1. Build HTML statis berhasil.
2. Tes title, description, H1, canonical, robots, sitemap, internal links, dan JSON-LD lulus.
3. Tidak ada slug duplikat, title/description duplikat, klaim cabang/testimoni/hasil palsu, atau harga yang tidak sesuai paket aktif.
4. Status deploy diverifikasi dari workflow/deployment; jika belum, tulis **belum deploy**.
5. Status indeks Google hanya boleh disebut setelah diperiksa di Search Console; build dan deploy bukan bukti sudah terindeks.

### Laporan wajib per batch
Setiap batch menghasilkan seo/reports/SEO-BATCH-YYYY-MM-DD.md berisi:
- ID batch, tanggal, branch/PR/commit, jumlah halaman (1–10), dan tujuan bisnis.
- Tabel per halaman: URL, keyword primer, intent, title, meta description, status konten, canonical, index/noindex, dan CTA.
- Hasil build dan setiap tes (pass/fail), jumlah URL sitemap, serta pemeriksaan duplikasi.
- Status deploy dan bukti workflow; status indeks Search Console ditulis terpisah atau **belum diperiksa**.
- Leads/klik/impresi/CTR hanya diisi dari sumber analitik aktual; jangan mengarang angka.
- Daftar blocker dan tindakan batch berikutnya.

Batch tidak boleh ditandai selesai jika laporan tidak tersedia. Jika tidak ada halaman baru yang lolos gate, laporan tetap dibuat dan menjelaskan alasan batch tertahan; jangan memaksakan halaman tipis demi mengejar kuota.

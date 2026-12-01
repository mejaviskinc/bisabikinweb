# Kebijakan gambar Media BisaBikinWeb

Berlaku untuk konten di `media.bisabikinweb.site` yang berasal dari repository utama ini.

## Berita aktual Indonesia

- Gunakan **foto dokumentasi asli** yang relevan dengan peristiwa dan judul, bukan gambar generatif yang diperlakukan sebagai bukti peristiwa.
- Utamakan foto milik lembaga/penyelenggara atau fotografer yang secara jelas mengizinkan penggunaan ulang **di situs bisnis**. Gambar dari detikcom, Kompas, ANTARA, atau media lain **tidak otomatis bebas pakai**.
- Sebelum disalin ke repository atau CMS, pastikan secara spesifik pemilik hak, cakupan izin/lisensi, tanggal akses, URL asli, dan kredit yang diwajibkan. Atribusi saja tidak menggantikan izin.
- Jika foto tidak memiliki izin penggunaan, jangan mengunggah, hotlink, mengakali pembatasan, atau menerbitkan foto itu; cari alternatif legal yang benar-benar cocok atau ganti kandidat beritanya.
- Foto harus cocok dengan peristiwa, tanggal, lokasi, dan tokoh; jangan menampilkan foto peristiwa lain seolah dokumentasi dari berita tersebut.
- Simpan metadata sumber, izin/lisensi dan bukti izin dalam arsip editorial. Tampilkan kredit di bawah gambar atau bagian sumber jika persyaratan lisensi mewajibkan.
- Tidak ada teks `AI` atau `Ilustrasi` yang ditanamkan pada piksel foto.

## Ilustrasi AI untuk berita (pengecualian berlabel)

Atas arahan editorial eksplisit, berita dapat memakai ilustrasi AI orisinal hanya ketika foto dokumentasi berizin tidak tersedia. Ilustrasi harus fotorealistis namun generik, tidak menyerupai dokumentasi peristiwa, tokoh nyata, merek, atau logo. Caption, alt text, dan metadata wajib menyatakan **"Ilustrasi AI — bukan dokumentasi peristiwa"**.
Untuk dua ID berita yang secara eksplisit disetujui pada situs utama, hasil build juga wajib menyimpan frasa Unicode yang sama persis di EXIF `UserComment`. `ImageDescription` EXIF menggunakan fallback ASCII; helper build hanya menormalkan dua file allowlist tersebut dan tidak mengubah payload piksel. Ketentuan ini tidak mengubah kewajiban memverifikasi fakta dan sumber berita.



### Pengendalian pengecualian AI untuk berita

- Persetujuan AI untuk gambar berita tidak boleh disimpulkan hanya dari alt text, caption, kredit, atau metadata CMS.
- Pipeline MediaWeb saat ini memakai allowlist ID artikel yang harus diubah melalui commit kode terpisah setelah persetujuan pemilik/editor. Allowlist produksi saat ini kosong.
- Tanpa ID yang tercantum pada allowlist tersebut, ilustrasi AI untuk berita tetap ditolak oleh gerbang indeksasi meskipun labelnya lengkap.
- Perubahan allowlist harus disertai alasan editorial, bukti bahwa foto dokumentasi berizin tidak tersedia, serta tes regresi.
- Persetujuan pemilik untuk dua ID berita di situs utama pada 1 Desember 2026 hanya berlaku pada `bisabikinweb.site`; persetujuan itu **tidak** mengubah allowlist MediaWeb yang tetap kosong dan tidak memberi hak indeksasi pada `media.bisabikinweb.site`.

## Artikel edukasi dan SEO

- Buat gambar orisinal untuk masing-masing judul menggunakan generator gambar yang benar-benar tersedia, bukan menggunakan foto berita tanpa lisensi.
- Gunakan tampilan fotorealistis, spesifik sesuai isi, rasio horizontal, file terkompresi dan alt text yang sesuai.
- Jangan menambahkan tulisan `AI`, `Ilustrasi`, judul, atau watermark pada piksel gambar.
- Rekam asal-usul pembuatan pada metadata editorial dengan jujur. Jangan mengaku gambar hasil generasi sebagai foto kejadian asli.
- Generator `scripts/generate-editorial-covers.mjs` hanya boleh memproses artikel **nonberita**. Perlu API key gambar tersendiri jika workflow GitHub Actions digunakan; jangan membuat klaim sukses jika key/akses tidak tersedia.

## Publikasi dan pemeriksaan

- Jangan ubah judul, isi, atau URL artikel saat memperbarui gambar.
- Pastikan slug unik, URL gambar HTTPS, tidak ada file rusak, dan gambar utama muncul pada kartu, detail, serta metadata SEO jika tersedia.
- Perhatikan bahwa data Supabase dapat mengesampingkan artikel bawaan dan subdomain Media dibangun ulang dari repository utama.
- Catat status faktual secara terpisah: gambar disiapkan, committed, deployed, dan terverifikasi live.


## Gerbang indexing berita pada MediaWeb

Status `media_original=true` hanya menyatakan orisinalitas editorial dan tidak menggantikan pemeriksaan visual. Untuk dapat masuk sitemap MediaWeb, berita harus memakai WebP 16:9 yang lolos QA manual, dengan alt text, caption, kredit, URL sumber, serta bukti izin/lisensi yang sesuai.

- Foto dokumentasi harus benar-benar relevan dengan peristiwa dan izin penggunaannya mencakup penerbitan pada situs bisnis.
- Pengecualian ilustrasi AI hanya boleh dipakai bila foto dokumentasi berizin tidak tersedia dan editor menyetujuinya secara eksplisit. Alt dan caption wajib menyatakan **Ilustrasi AI — bukan dokumentasi peristiwa**, dengan kredit dan metadata asal-usul yang jujur.
- Foto stok konteks umum, grafik SVG, atau ilustrasi yang tidak memenuhi label pengecualian tidak boleh diperlakukan sebagai foto jurnalistik.
- Berita yang belum memenuhi gerbang visual tetap dapat dibaca, tetapi harus `noindex,follow` dan dikeluarkan dari `sitemap.xml` serta `news-sitemap.xml` sampai visualnya lolos QA.
- Status original tetap dipertahankan; kegagalan visual tidak mengubah artikel original menjadi mirror.


## Pencegahan duplikasi pada subdomain Media

- Paket Media saat ini menyalin halaman `/artikel/` dan `/berita/` dari hasil build situs utama. Halaman tersebut adalah salinan, bukan publikasi original MediaWeb.
- Semua halaman salinan di `media.bisabikinweb.site/artikel/` dan `/berita/` wajib memakai `noindex,follow`, tanpa canonical, dan tidak dimasukkan ke sitemap Media.
- Baris `media_articles` dengan `media_original=false` tidak boleh menjadi halaman indeks Media hanya karena statusnya `published`.
- Halaman artikel Media yang boleh diindeks harus berasal dari renderer terpisah yang membaca hanya baris `media_original=true`, `status=published`, `is_active=true`, serta telah lolos QA editorial, visual, sumber, dan lisensi.
- Selama renderer original tersebut belum tersedia, halaman homepage dan redaksi Media tetap dapat diindeks, sedangkan halaman artikel/berita salinan tetap noindex. Draft original tidak otomatis dipublikasikan.

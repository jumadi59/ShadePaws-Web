# Shade Paws — Official Landing Page

Situs statis resmi untuk **Shade Paws** karya **Jumbox Studio**, dipisahkan dari repositori Unity `ShadePaws` agar build game tetap bersih dan situs dapat di-deploy langsung ke Cloudflare tanpa proses build tambahan.

## Fitur Utama

- **Dwibahasa (`/id/` & `/en/`)** dengan deteksi bahasa browser otomatis di `index.html`, tombol ganti bahasa di header/footer, dan tag `hreflang`.
- **Hero Interaktif Sun-Dial:** 26 frame render Unity asli (`00..25.webp`) yang bereaksi secara real-time saat pengunjung memutar dial matahari atau menggeser slider, menampilkan sudut matahari dan status jalur teduh Umbra.
- **Teaser Trailer 1 (`https://youtu.be/5l8VpNNWCjc`):** embed YouTube hemat data (`youtube-nocookie.com`) yang baru dimuat saat diklik, baik di bagian Trailer maupun modal dari Hero.
- **Cara Bermain 3 Langkah:** 3 klip gameplay MP4 tanpa suara (looping, ramah baterai, dan menghormati `prefers-reduced-motion`).
- **Mekanik, Lima Dunia (Peta Bab), Kenali Umbra & Koleksi, serta Galeri** (tab 16:9 & 9:16 + lightbox).
- **Halaman Wajib Toko & AdMob:**
  - Kebijakan Privasi: `/id/privacy/` & `/en/privacy/` (siap untuk Google Play Console & Google AdMob/UMP)
  - Syarat Layanan: `/id/terms/` & `/en/terms/`
  - Press Kit: `/press/`
  - Verifikasi AdMob: `/app-ads.txt` (`pub-9680986753260928`)

## Pratinjau Lokal

Jalankan server statis lokal dari root repo ini:

```powershell
python -m http.server 8080
```

Lalu buka `http://localhost:8080/id/` atau `http://localhost:8080/en/`.

## Memperbarui Tautan Toko & Status Rilis

Edit `assets/js/site-config.js`:

- Isi URL `stores.googlePlay`, `stores.steam`, `stores.appStore`, atau `stores.microsoftStore` saat halaman toko sudah aktif. Tombol akan otomatis berubah dari status *Coming Soon* menjadi tombol aktif.
- Daftarkan toko yang sudah rilis publik di `releasedStores` (sekarang `googlePlay` dan `microsoftStore`); tombolnya berlabel "Unduh di Google Play" dan "Dapatkan di Microsoft Store". Ubah `releaseStage` dari `"coming-soon"` ke `"released"` saat semua toko sudah rilis.
- Perbarui `trailerYoutubeId` & `trailerYoutubeUrl` bila ingin mengganti ke Trailer 2 (Rilis Final).

## Menyinkronkan Ulang Aset dari Repo Unity

Jika screenshot atau render trailer di `../ShadePaws` diperbarui, jalankan:

```powershell
python scripts/sync_assets.py
```

Skrip memerlukan Python dengan `Pillow` dan `imageio-ffmpeg`.

## Deploy (Tanpa Build Step)

Seluruh tautan internal memakai path relatif sehingga langsung berjalan baik di root domain maupun subpath (mis. `https://jumadi59.github.io/ShadePaws-Web/`).

- **Cloudflare Workers (`shadepaws-web`):** setiap push ke `main` dibangun dan diterbitkan otomatis ke `https://shadepaws.jumboxstudio.com/`. Pengaturannya ada di `wrangler.jsonc`; berkas yang tidak ikut diterbitkan didaftar di `.assetsignore`. GitHub Pages tidak dipakai.

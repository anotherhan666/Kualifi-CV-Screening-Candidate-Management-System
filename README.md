# Kualifi HR • aplikasi mandiri
React, Node.js, SQLite. Versi ini memakai akun lokal dan database sendiri. Tidak ada akun atau CV bawaan.

## Jalankan
1. Ekstrak seluruh ZIP. Pastikan Node.js 24 atau lebih baru terpasang dari https://nodejs.org/.
2. Buka folder yang berisi package.json di VS Code. Pilih Terminal → New Terminal. Jalankan `npm start`. Tidak perlu npm install untuk memakai aplikasi. Di Mac bisa juga menjalankan `bash Mulai.command`.
3. Buka http://127.0.0.1:8765 di Chrome terbaru dan buat akun admin pertama. Gunakan alamat yang aktif dan password unik minimal 12 karakter. Simpan password dalam pengelola kata sandi. Belum ada reset lewat email.
4. Buka Admin untuk membuat akun staf atau mencabut akses. Keluar dengan ikon di kanan atas. Sesi berlaku 8 jam.
5. Klik Lowongan, isi nama dan kata kunci keahlian dengan pemisah koma. Unggah satu atau beberapa CV PDF teks, DOCX, TXT atau tempel teks. Periksa nama hasil ekstraksi. Batas per file 10 MB dan 80.000 karakter, maksimal 50 halaman PDF. Pindai PDF gambar dengan OCR lebih dahulu.
6. Pilih kandidat, klik Review CV lalu Update status. Hasil hanya menunjukkan kemunculan istilah. Verifikasi konteks dan putuskan secara manual. Ikon unduh mengekspor rekap sesuai filter. Hanya admin dapat menghapus atau mengubah lowongan serta menghapus kandidat. Klik muat ulang untuk mengambil perubahan rekan.
7. Tekan Ctrl+C di terminal untuk berhenti. Jalankan npm start dari folder yang sama untuk membuka kembali.

## Penyimpanan
File, data akun, sesi dan rekrutmen ada di data/kualifi.db. Matikan server sebelum menyalin seluruh folder data untuk pencadangan. Batasi akses berkas ke pengelola server. Cadangan dapat memuat sesi aktif. Jangan membagikan folder data atau memasukkannya ke Git. Sediakan enkripsi perangkat dan kebijakan retensi perusahaan sebelum memakai CV asli. Data browser Kualifi lama dan situs privat tidak disinkronkan. Impor kembali dari file asli bila diperlukan.

## Jaringan internal
Secara bawaan server hanya mendengarkan komputer ini. Untuk tim, buat admin dahulu lalu tempatkan satu server di belakang reverse proxy HTTPS internal dengan domain perusahaan. Contoh menjalankan di macOS atau Linux dengan proxy di mesin yang sama

    ORIGIN=https://hr.contoh.internal npm start

Ganti alamat dengan domain internal. Teruskan ke 127.0.0.1 port 8765, pertahankan header Origin dan Cookie, izinkan body 12 MB. Batasi jaringan ke VPN/intranet perusahaan. Jangan membuka port langsung ke internet. Konfigurasi jaringan dan pemulihan cadangan perlu diuji sendiri oleh pengelola. Batas login berlaku per IP yang dilihat Node, termasuk IP proxy.

## Opsional
Untuk ringkasan, aktifkan Ollama di komputer server dan jalankan `ollama pull qwen2.5:3b`. Di Review CV pilih Ringkas dengan Ollama. Hanya 12.000 karakter pertama yang diproses model lokal. Model bisa keliru. Pencarian kata kunci tetap berfungsi tanpa Ollama.

## Struktur proyek

| Lokasi | Isi |
| --- | --- |
| frontend/src | Komponen React dan titik masuk aplikasi |
| frontend/public | Halaman siap pakai, CSS, font Poppins, dan pembaca CV |
| backend | Server Node.js, login, sesi, dan API rekrutmen |
| backend/database | Skema awal SQLite |
| data | Database kerja yang dibuat otomatis saat aplikasi dijalankan |
| licenses | Lisensi pustaka yang disertakan |

Untuk memperbarui React, edit frontend/src/Client.jsx lalu jalankan `npm install` dan `npm run build` dari folder utama. Untuk mengubah gaya, edit frontend/public/style.css.

## Jika sudah memakai versi sebelumnya

Matikan server lama dan cadangkan folder data. Salin folder data dari versi lama ke folder utama versi baru di sebelah package.json sebelum menjalankan aplikasi. Jangan menimpa database yang sudah berisi data. Gunakan akun yang sama untuk masuk.

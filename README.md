# Ujian Sumatif HTML — Halaman Biodata (PPLG)

Web app ujian praktik HTML. Siswa melihat **gambar contoh tampilan** halaman biodata, lalu menulis kode HTML sampai hasilnya sama. Jawaban **dinilai otomatis** dan masuk ke **Google Sheet** guru.

Materi yang diujikan: struktur dasar HTML, heading (`h1`, `h2`), paragraf (`p`), list (`ul`, `ol`, `li`), serta format teks (`strong`, `i`, `u`).

## Fitur

- Kotak kode dengan warna kode, tag penutup otomatis, indentasi rapi (Enter/Tab = 4 spasi), dan tombol **Rapikan**. Bisa dipakai dengan keyboard laptop maupun HP.
- Halaman ujian tersusun dari atas ke bawah: **1 Petunjuk → 2 Soal → 3 Kode → 4 Tag**, dengan tombol navigasi cepat di bilah atas.
- Petunjuk interaktif: 6 langkah yang tercentang otomatis saat dikerjakan, serta aturan, bantuan, dan aspek penilaian yang bisa dibuka-tutup.
- Soal: tab **Contoh**, **Hasil Kodeku** (pratinjau langsung), dan **Bandingkan** (berdampingan).
- Kartu tag di paling bawah: hijau ✓ bila tag sudah dipakai, klik untuk menyisipkan tag ke kode. Bilah kemajuan "Tag dipakai x/14" di atas.
- Jawaban tersimpan otomatis di browser. Kalau halaman tertutup atau ter-refresh, kode tidak hilang.
- Penilaian otomatis (nilai 0–100) beserta rincian per bagian dan catatan kesalahan.
- Kalau internet bermasalah saat mengumpulkan, siswa bisa mengunduh jawabannya sebagai file `.html`.

## Rubrik penilaian (total 100)

| Bagian | Bobot | Yang dinilai |
|---|---|---|
| Struktur dasar HTML | 20 | `<!DOCTYPE html>`, `<html>`, `<head>` berisi `<title>`, isi title "Biodata Siswa", `<body>` |
| Heading | 15 | Teks dan level `h1`/`h2` sesuai contoh |
| Paragraf | 10 | Teks `p` sesuai contoh |
| Jenis list | 10 | `ul` dan `ol` dipakai di tempat yang benar, jumlah item sesuai |
| Isi list | 20 | Teks setiap `li` |
| Format teks | 15 | Tebal (`strong`/`b`), miring (`i`/`em`), garis bawah (`u`) pada teks yang tepat |
| Penulisan tag | 10 | Dikurangi 2 per kesalahan (tag tidak ditutup, tag tidak dikenal), sebanding dengan kelengkapan isi |

Salah ketik kecil masih mendapat sebagian poin. `strong`/`b` dan `i`/`em` sama-sama dianggap benar karena tampilannya sama. Perbedaan indentasi dan huruf besar/kecil pada tag tidak mengurangi nilai.

## Cara memasang (sekali saja)

Ujian ini memakai **Google Sheet dan Apps Script yang sama dengan MPI** (URL yang sama dengan `js/cloud.js` di repo MPI). Hasil ujian masuk ke tab baru **"Ujian HTML"**, jadi data MPI tidak tersentuh.

### 1. Aktifkan GitHub Pages

Repo → **Settings → Pages** → Source: **Deploy from a branch**, branch **main**, folder **/ (root)** → **Save**.
Setelah 1–2 menit, aplikasi bisa dibuka di `https://smks-sentosa.github.io/project-pplg/`.

### 2. Tambahkan ujian ke Apps Script MPI

1. Buka Google Sheet MPI → **Ekstensi → Apps Script** (proyek yang sudah ada).
2. Klik **+ → Skrip**, beri nama `UjianHTML`, lalu salin isi [`apps-script/UjianHTML.gs`](apps-script/UjianHTML.gs).
3. Klik **+ → Skrip** lagi, beri nama `Kunci`, lalu salin isi file **`Kunci.gs`** (kunci jawaban; file ini dibagikan terpisah dan **tidak** ada di repo karena repo ini publik).
4. Buka `Code.gs` MPI. Di **baris pertama** di dalam `function doPost(e) {`, tambahkan:

   ```js
   var hasilUjian = ujianHTML_tangani(e); if (hasilUjian) return hasilUjian;
   ```

   Baris ini hanya menangani kiriman ujian HTML. Kiriman MPI tetap diproses seperti biasa.
5. Klik **Simpan**. Untuk menguji, pilih fungsi `ujianHTML_coba` lalu klik **Jalankan**. Log harus menampilkan nilai 100.
6. **Perbarui deployment tanpa mengganti URL:** klik **Terapkan → Kelola deployment** → ikon pensil (**Edit**) → Versi: **Versi baru** → **Terapkan**.
   Jangan memilih "Deployment baru", karena itu akan membuat URL baru dan MPI ikut berubah alamat.

URL Apps Script sudah terisi di [`config.js`](config.js). Di file yang sama bisa diatur juga:

- `kelas`: kelas peserta (bawaan **X PPLG**)
- `tampilkanNilai`: tampilkan nilai ke siswa setelah mengumpulkan (`true`/`false`)
- `tombolRapikan`: tampilkan tombol Rapikan (`true`/`false`)

## Saat ujian

- Siswa membuka alamat GitHub Pages, mengisi nama, lalu mulai. Contoh tampilan ada di atas, kotak kode di bawah.
- Setiap jawaban yang dikumpulkan menjadi satu baris di tab **Ujian HTML**, lengkap dengan nilai, rincian, durasi, catatan kesalahan, dan kodenya.
- Untuk kembali ke halaman isi nama: tombol **Keluar** saat mengerjakan (kode dihapus), atau **Kembali ke halaman awal** setelah mengumpulkan. Bisa juga dengan membuka alamatnya ditambah `?reset`.

## Mengganti soal

1. Buat halaman contoh baru (HTML).
2. Ambil screenshot tampilannya dan simpan sebagai `assets/contoh-tampilan.png`.
3. Ganti isi `KUNCI_UJIAN_HTML` di `Kunci.gs` (di Apps Script) dengan kode HTML contoh yang baru. Kalau judul tab berubah, ubah juga `JUDUL_HALAMAN` di `UjianHTML.gs`.
4. Setelah mengubah Apps Script, perbarui deployment yang ada (**Kelola deployment → Edit → Versi baru**).

## Struktur file

```
index.html               halaman ujian
config.js                pengaturan ujian
assets/app.js            alur ujian (masuk, simpan otomatis, kumpulkan)
assets/editor.js         kotak kode (CodeMirror + tag otomatis + indentasi)
assets/vendor/codemirror pustaka CodeMirror 5 (disimpan di repo agar tidak bergantung CDN)
assets/style.css         tampilan
assets/contoh-tampilan.png  gambar soal
apps-script/UjianHTML.gs penilaian otomatis + simpan ke Google Sheet (tambahan untuk Apps Script MPI)
```

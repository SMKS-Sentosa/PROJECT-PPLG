# Ujian Sumatif HTML — Halaman Biodata (PPLG)

Web app ujian praktik HTML. Siswa melihat **gambar contoh tampilan** halaman biodata, lalu menulis kode HTML sampai hasilnya sama. Jawaban **dinilai otomatis** dan masuk ke **Google Sheet** guru.

Materi yang diujikan: struktur dasar HTML, heading (`h1`, `h2`), paragraf (`p`), list (`ul`, `ol`, `li`), serta format teks (`strong`, `i`, `u`).

## Fitur

- Kotak kode dengan warna kode, tag penutup otomatis, indentasi rapi (Enter/Tab = 4 spasi), dan tombol **Rapikan**. Bisa dipakai dengan keyboard laptop maupun HP.
- Tab **Contoh Tampilan** dan **Hasil Kode Saya** untuk membandingkan hasil.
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

### 1. Aktifkan GitHub Pages

Repo → **Settings → Pages** → Source: **Deploy from a branch**, branch **main**, folder **/ (root)** → **Save**.
Setelah 1–2 menit, aplikasi bisa dibuka di `https://smks-sentosa.github.io/project-pplg/`.

### 2. Siapkan Google Sheet + Apps Script

1. Buat Google Sheet baru, misalnya **"Nilai Ujian HTML"**.
2. Buka menu **Ekstensi → Apps Script**.
3. Hapus isi `Code.gs`, lalu salin seluruh isi [`apps-script/Code.gs`](apps-script/Code.gs) ke sana.
4. Klik **+ → Skrip**, beri nama `Kunci`, lalu salin isi file **`Kunci.gs`** (kunci jawaban; file ini dibagikan terpisah dan **tidak** ada di repo karena repo ini publik).
5. Klik **Simpan**. Untuk menguji, pilih fungsi `cobaPenilaian` lalu klik **Jalankan**. Log harus menampilkan nilai 100.
6. Klik **Terapkan (Deploy) → Deployment baru**, jenis **Aplikasi web**:
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
7. Klik **Terapkan**, beri izin akses, lalu salin **URL aplikasi web** (berakhiran `/exec`).

### 3. Masukkan URL ke aplikasi

Buka [`config.js`](config.js), tempel URL tadi di `urlAppsScript`, lalu commit. Di file yang sama bisa diatur juga:

- `daftarKelas`: pilihan kelas
- `tampilkanNilai`: tampilkan nilai ke siswa setelah mengumpulkan (`true`/`false`)
- `tombolRapikan`: tampilkan tombol Rapikan (`true`/`false`)

## Saat ujian

- Siswa membuka alamat GitHub Pages, mengisi nama, kelas, dan no. absen, lalu mulai.
- Setiap jawaban yang dikumpulkan menjadi satu baris di lembar **Jawaban**, lengkap dengan nilai, rincian, durasi, catatan kesalahan, dan kodenya.
- Untuk menyiapkan perangkat yang sama bagi siswa berikutnya, buka alamatnya dengan tambahan `?reset` (misalnya `.../project-pplg/?reset`).

## Mengganti soal

1. Buat halaman contoh baru (HTML).
2. Ambil screenshot tampilannya dan simpan sebagai `assets/contoh-tampilan.png`.
3. Ganti isi `KUNCI_HTML` di `Kunci.gs` (di Apps Script) dengan kode HTML contoh yang baru. Kalau judul tab berubah, ubah juga `JUDUL_HALAMAN` di `Code.gs`.
4. Setelah mengubah Apps Script, buat **Deployment baru** atau perbarui deployment yang ada.

## Struktur file

```
index.html               halaman ujian
config.js                pengaturan ujian
assets/app.js            alur ujian (masuk, simpan otomatis, kumpulkan)
assets/editor.js         kotak kode (CodeMirror + tag otomatis + indentasi)
assets/style.css         tampilan
assets/contoh-tampilan.png  gambar soal
apps-script/Code.gs      penilaian otomatis + simpan ke Google Sheet
```

# Ujian Sumatif HTML — Halaman Biodata (PPLG)

Web app ujian praktik HTML. Siswa melihat **gambar contoh tampilan** halaman biodata, lalu menulis kode HTML dengan bentuk yang sama, tetapi berisi **data pribadinya sendiri**. Jawaban **dinilai otomatis** dan masuk ke **Google Sheet** guru.

Materi yang diujikan: struktur dasar HTML, heading (`h1`, `h2`), paragraf (`p`), list (`ul`, `ol`, `li`), serta format teks (`strong`, `i`, `u`).

## Fitur

- Kotak kode dengan warna kode, tag penutup otomatis, indentasi rapi (Enter/Tab = 4 spasi), dan tombol **Rapikan**. Bisa dipakai dengan keyboard laptop maupun HP.
- Halaman ujian tersusun dari atas ke bawah: **1 Petunjuk → 2 Soal → 3 Kode → 4 Tag**, dengan tombol navigasi cepat di bilah atas.
- Petunjuk interaktif: 6 kartu langkah yang bisa dicentang, serta aturan dan bantuan yang bisa dibuka-tutup.
- Soal: tab **Contoh**, **Hasil Kodeku** (pratinjau langsung), dan **Bandingkan** (berdampingan).
- Kartu tag di paling bawah: klik untuk menyisipkan tag ke kode.
- Jawaban tersimpan otomatis di browser. Kalau halaman tertutup atau ter-refresh, kode tidak hilang.
- Penilaian otomatis (nilai 0–100) berbasis indikator. Rincian dan catatan kesalahan hanya tercatat untuk guru di Google Sheet.
- Kalau internet bermasalah saat mengumpulkan, siswa bisa mengunduh jawabannya sebagai file `.html`.

## Mode Guru

Buka **`guru.html`** (misalnya `https://smks-sentosa.github.io/PROJECT-PPLG/guru.html`, atau lewat tautan 🔒 Mode Guru di bawah halaman siswa), lalu masukkan **kunci guru**. Kunci ini diatur di `Kunci.gs` pada Apps Script (`KUNCI_GURU_UJIAN_HTML`) dan tidak tersimpan di repo.

Isi Mode Guru:
- **Ringkasan:** jumlah siswa, rata-rata, nilai tertinggi/terendah, jumlah tuntas (KKM diatur di `config.js`, bawaan 75).
- **Sebaran nilai** dalam 5 rentang.
- **Daftar nilai:** skor aspek A–G, durasi, dan nilai (hijau = tuntas). Bisa dicari, diurutkan per kolom, dan diatur hanya kiriman terakhir tiap siswa atau semua kiriman.
- **Rincian siswa** (klik baris): skor per aspek dan per indikator, tampilan halaman buatan siswa, kode siswa, dan gambar contoh.
- **Ketercapaian indikator:** persentase rata-rata tiap indikator, diurutkan dari yang paling sulit, untuk bahan remedial.
- **Unduh CSV** (rapi di Excel), tautan ke Google Sheet, dan perbarui otomatis tiap 1 menit selama ujian.

## Indikator penilaian (khusus guru)

Siswa **membuat biodata dirinya sendiri** dengan bentuk yang sama seperti contoh. Karena isinya berbeda-beda, teks hanya dicocokkan untuk bagian yang memang harus sama: `<title>`, judul (h1/h2), dan label Data Diri. Isi data dinilai dari struktur, jumlah item, dan letak format teks.

Penilaian otomatis memakai **32 indikator**. Siswa **tidak** melihat indikator, aspek, maupun rincian skor; nilai akhir juga **tidak** ditampilkan ke siswa (bawaan `tampilkanNilai: false` di `config.js`; ubah ke `true` bila nilai akhir boleh dilihat siswa). Rinciannya ada di Mode Guru dan di Google Sheet, tab **Ujian HTML**.

| Kode | Indikator | Skor maks |
|---|---|---|
| **A** | **Struktur dasar HTML** | **20** |
| A1 | `<!DOCTYPE html>` ditulis di baris paling awal | 4 |
| A2 | `<html>` membungkus seluruh halaman, ditutup dengan benar | 4 |
| A3 | `<head>` berisi `<title>`, ditutup dengan benar | 4 |
| A4 | Isi `<title>` adalah "Biodata Siswa" | 4 |
| A5 | `<body>` berisi seluruh isi halaman, ditutup dengan benar | 4 |
| **B** | **Heading** (teks harus sama dengan contoh) | **15** |
| B1 | `<h1>` "Biodata Siswa" | 2,5 |
| B2–B6 | `<h2>` "Data Diri", "Hobi", "Keahlian", "Riwayat Pendidikan", "Cita-cita" | 2,5 per heading |
| **C** | **Paragraf** (boleh kalimat sendiri, minimal 6 kata) | **10** |
| C1 | Paragraf `<p>` pembuka | 5 |
| C2 | Paragraf `<p>` di bagian Cita-cita | 5 |
| **D** | **Jenis list & jumlah item** | **12** |
| D1 | Data Diri memakai `<ul>` dengan 7 item | 3 |
| D2 | Hobi memakai `<ul>` dengan 4 item | 3 |
| D3 | Keahlian memakai `<ol>` dengan 3 item | 3 |
| D4 | Riwayat Pendidikan memakai `<ol>` dengan 4 item | 3 |
| **E** | **Isi list & data pribadi** | **18** |
| E1 | 7 item Data Diri: label sama dengan contoh ("Nama Lengkap:", …) dan datanya terisi | 3 |
| E2 | 4 item Hobi terisi | 3 |
| E3 | 3 item Keahlian terisi | 3 |
| E4 | 4 item Riwayat Pendidikan terisi | 3 |
| E5 | Data contoh sudah diganti dengan data pribadi (penuh bila ≥ 60% data berbeda dari data Andi) | 6 |
| **F** | **Format teks** (letaknya sama dengan contoh) | **15** |
| F1 | 7 label Data Diri dicetak tebal | 5 |
| F2 | Teks miring `<i>` di paragraf pembuka | 1,67 |
| F3 | Teks miring `<i>` di list Hobi | 1,67 |
| F4 | Teks tebal `<strong>` di list Keahlian | 1,67 |
| F5 | Garis bawah `<u>` di list Riwayat Pendidikan | 1,67 |
| F6 | Teks tebal `<strong>` di paragraf Cita-cita | 1,67 |
| F7 | Garis bawah `<u>` di paragraf Cita-cita | 1,67 |
| **G** | **Penulisan tag** | **10** |
| G1 | Semua tag ditutup & bersarang dengan benar (−1 per kesalahan) | 6 |
| G2 | Tidak ada salah ketik nama tag | 2 |
| G3 | Urutan bagian sama dengan contoh | 2 |
| | **Total** | **100** |

**Aturan penskoran:**
- Judul dan label dibandingkan tanpa memperhatikan spasi, indentasi, dan huruf besar/kecil tag. Teks persis/hampir persis mendapat skor penuh, sedikit salah ketik 70%, banyak salah ketik 40%.
- `<strong>`/`<b>` dan `<i>`/`<em>` dianggap sama.
- Heading dengan teks benar tetapi level salah (misalnya `h3` untuk `h2`) mendapat 50%.
- List dan paragraf dicari per bagian (di bawah `h2` yang sama). Jenis list benar tetapi jumlah item berbeda mendapat 80%.
- Skor aspek G dikalikan kelengkapan isi (rata-rata B, C, dan E1–E4), supaya halaman yang belum selesai tidak mendapat poin penulisan penuh.

**Contoh hasil uji otomatis:** data pribadi lengkap dan benar 100; Hobi memakai `ol` 97; label Data Diri tidak tebal 95; menyalin data contoh persis 94; `<li>` tidak pernah ditutup 94; tanpa format teks 85; semua `h2` ditulis `h3` 81; baru setengah halaman 63; kosong 0.

Indikator tersusun otomatis dari kunci jawaban. Kalau soal diganti, indikator ikut menyesuaikan. Untuk melihat daftarnya, jalankan `ujianHTML_daftarIndikator` di editor Apps Script.

## Cara memasang (sekali saja)

Ujian ini memakai **Google Sheet dan Apps Script yang sama dengan MPI** (URL yang sama dengan `js/cloud.js` di repo MPI). Hasil ujian masuk ke tab baru **"Ujian HTML"**, jadi data MPI tidak tersentuh.

### 1. Aktifkan GitHub Pages

Repo → **Settings → Pages** → Source: **Deploy from a branch**, branch **main**, folder **/ (root)** → **Save**.
Setelah 1–2 menit, aplikasi bisa dibuka di `https://smks-sentosa.github.io/PROJECT-PPLG/`.

### 2. Tambahkan ujian ke Apps Script MPI

1. Buka Google Sheet MPI → **Ekstensi → Apps Script** (proyek yang sudah ada).
2. Klik **+ → Skrip**, beri nama `UjianHTML`, lalu salin isi [`apps-script/UjianHTML.gs`](apps-script/UjianHTML.gs).
3. Klik **+ → Skrip** lagi, beri nama `Kunci`, lalu salin isi file **`Kunci.gs`**. File ini berisi kunci jawaban dan kunci guru, dibagikan terpisah, dan **tidak** ada di repo karena repo ini publik.
4. Buka `Code.gs` MPI. Di **baris pertama** di dalam `function doPost(e) {`, tambahkan:

   ```js
   var hasilUjian = ujianHTML_tangani(e); if (hasilUjian) return hasilUjian;
   ```

   Baris ini hanya menangani kiriman ujian HTML. Kiriman MPI tetap diproses seperti biasa.
5. Klik **Simpan**. Untuk menguji, pilih fungsi `ujianHTML_coba` lalu klik **Jalankan**. Log menampilkan nilai 94 beserta skor tiap indikator. Nilainya 94, bukan 100, karena kunci memakai data contoh, sehingga indikator E5 (data pribadi) tidak terpenuhi.
6. **Perbarui deployment tanpa mengganti URL:** klik **Terapkan → Kelola deployment** → ikon pensil (**Edit**) → Versi: **Versi baru** → **Terapkan**.
   Jangan memilih "Deployment baru", karena itu akan membuat URL baru dan MPI ikut berubah alamat.

URL Apps Script sudah terisi di [`config.js`](config.js). Di file yang sama bisa diatur juga:

- `kelas`: kelas peserta (bawaan **X PPLG**)
- `tampilkanNilai`: tampilkan nilai ke siswa setelah mengumpulkan (`true`/`false`)
- `tombolRapikan`: tampilkan tombol Rapikan (`true`/`false`)

## Saat ujian

- Siswa membuka alamat GitHub Pages, mengisi nama, lalu mulai. Contoh tampilan ada di atas, kotak kode di bawah.
- Setiap jawaban yang dikumpulkan menjadi satu baris di tab **Ujian HTML**: nilai, skor per aspek (A–G), durasi, rincian indikator, catatan kesalahan, dan kodenya.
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
guru.html                Mode Guru (rekap nilai)
assets/guru.js, guru.css logika & tampilan Mode Guru
assets/style.css         tampilan
assets/contoh-tampilan.png  gambar soal
apps-script/UjianHTML.gs penilaian otomatis + simpan ke Google Sheet (tambahan untuk Apps Script MPI)
```

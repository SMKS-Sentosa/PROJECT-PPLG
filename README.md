# Ujian Sumatif HTML — Halaman Biodata (PPLG)

Web app ujian praktik HTML. Siswa melihat **gambar contoh tampilan** halaman biodata, lalu menulis kode HTML sampai hasilnya sama. Jawaban **dinilai otomatis** dan masuk ke **Google Sheet** guru.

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

Buka **`guru.html`** (misalnya `https://smks-sentosa.github.io/project-pplg/guru.html`, atau lewat tautan 🔒 Mode Guru di bawah halaman siswa), lalu masukkan **kunci guru**. Kunci ini diatur di `Kunci.gs` pada Apps Script (`KUNCI_GURU_UJIAN_HTML`) dan tidak tersimpan di repo.

Isi Mode Guru:
- **Ringkasan:** jumlah siswa, rata-rata, nilai tertinggi/terendah, jumlah tuntas (KKM diatur di `config.js`, bawaan 75).
- **Sebaran nilai** dalam 5 rentang.
- **Daftar nilai:** skor aspek A–G, durasi, dan nilai (hijau = tuntas). Bisa dicari, diurutkan per kolom, dan diatur hanya kiriman terakhir tiap siswa atau semua kiriman.
- **Rincian siswa** (klik baris): skor per aspek dan per indikator, tampilan halaman buatan siswa, kode siswa, dan gambar contoh.
- **Ketercapaian indikator:** persentase rata-rata tiap indikator, diurutkan dari yang paling sulit, untuk bahan remedial.
- **Unduh CSV** (rapi di Excel), tautan ke Google Sheet, dan perbarui otomatis tiap 1 menit selama ujian.

## Indikator penilaian (khusus guru)

Penilaian otomatis berbasis **27 indikator** yang disusun dari kunci jawaban. Siswa **tidak** melihat indikator, aspek, maupun rincian skor; siswa hanya melihat nilai akhir (bisa dimatikan lewat `tampilkanNilai` di `config.js`). Rincian per aspek dan per indikator tercatat di Google Sheet, tab **Ujian HTML**.

| Kode | Indikator | Skor maks |
|---|---|---|
| **A** | **Struktur dasar HTML** | **20** |
| A1 | `<!DOCTYPE html>` ditulis di baris paling awal | 4 |
| A2 | `<html>` membungkus seluruh halaman, ditutup dengan benar | 4 |
| A3 | `<head>` berisi `<title>`, ditutup dengan benar | 4 |
| A4 | Isi `<title>` adalah "Biodata Siswa" | 4 |
| A5 | `<body>` berisi seluruh isi halaman, ditutup dengan benar | 4 |
| **B** | **Heading** | **15** |
| B1 | Heading `<h1>` "Biodata Siswa" | 2,5 |
| B2–B6 | Heading `<h2>` "Data Diri", "Hobi", "Keahlian", "Riwayat Pendidikan", "Cita-cita" | 2,5 per heading |
| **C** | **Paragraf** | **10** |
| C1 | Paragraf `<p>` pembuka ("Halo! Perkenalkan, …") | 5 |
| C2 | Paragraf `<p>` bagian "Cita-cita" | 5 |
| **D** | **Jenis list** | **12** |
| D1 | Bagian "Data Diri" memakai `<ul>` | 3 |
| D2 | Bagian "Hobi" memakai `<ul>` | 3 |
| D3 | Bagian "Keahlian" memakai `<ol>` | 3 |
| D4 | Bagian "Riwayat Pendidikan" memakai `<ol>` | 3 |
| **E** | **Isi list** (teks tiap `<li>`) | **18** |
| E1 | 7 item "Data Diri" | 7 |
| E2 | 4 item "Hobi" | 4 |
| E3 | 3 item "Keahlian" | 3 |
| E4 | 4 item "Riwayat Pendidikan" | 4 |
| **F** | **Format teks** | **15** |
| F1 | Teks tebal `<strong>`/`<b>` di 9 tempat (label Data Diri, "HTML", "programmer") | 5 |
| F2 | Teks miring `<i>`/`<em>` di 2 tempat ("halaman biodata", "game") | 5 |
| F3 | Garis bawah `<u>` di 2 tempat ("SMK Negeri 2 Bandung", "aplikasi bermanfaat") | 5 |
| **G** | **Penulisan tag** | **10** |
| G1 | Semua tag ditutup & bersarang dengan benar (−1 per kesalahan) | 6 |
| G2 | Tidak ada salah ketik nama tag | 2 |
| G3 | Urutan bagian sama dengan contoh | 2 |
| | **Total** | **100** |

**Aturan penskoran:**
- Teks dibandingkan tanpa memperhatikan spasi, indentasi, dan huruf besar/kecil tag. Teks persis/hampir persis mendapat skor penuh, sedikit salah ketik 70%, banyak salah ketik 40%.
- Heading dengan teks benar tetapi level salah (misalnya `h3` untuk `h2`) mendapat 50%.
- List dicocokkan per bagian (di bawah `h2` yang sama). Jenis list benar tetapi jumlah item berbeda mendapat 80%.
- Paragraf yang benar tetapi berada di bagian lain mendapat 70%.
- Skor aspek G dikalikan kelengkapan isi (rata-rata aspek B, C, E), supaya halaman yang belum selesai tidak mendapat poin penulisan penuh.

**Contoh hasil uji otomatis:** jawaban sama persis 100; semua `ol` diganti `ul` 94; `<li>` tidak pernah ditutup 94; tanpa `<!DOCTYPE>` dan `<head>` 88; tanpa format teks 85; baru setengah halaman 63; kosong 0.

Indikator otomatis mengikuti kunci jawaban. Kalau soal diganti, indikator ikut tersusun ulang. Untuk melihat daftarnya, jalankan fungsi `ujianHTML_daftarIndikator` di editor Apps Script.

## Cara memasang (sekali saja)

Ujian ini memakai **Google Sheet dan Apps Script yang sama dengan MPI** (URL yang sama dengan `js/cloud.js` di repo MPI). Hasil ujian masuk ke tab baru **"Ujian HTML"**, jadi data MPI tidak tersentuh.

### 1. Aktifkan GitHub Pages

Repo → **Settings → Pages** → Source: **Deploy from a branch**, branch **main**, folder **/ (root)** → **Save**.
Setelah 1–2 menit, aplikasi bisa dibuka di `https://smks-sentosa.github.io/project-pplg/`.

### 2. Tambahkan ujian ke Apps Script MPI

1. Buka Google Sheet MPI → **Ekstensi → Apps Script** (proyek yang sudah ada).
2. Klik **+ → Skrip**, beri nama `UjianHTML`, lalu salin isi [`apps-script/UjianHTML.gs`](apps-script/UjianHTML.gs).
3. Klik **+ → Skrip** lagi, beri nama `Kunci`, lalu salin isi file **`Kunci.gs`**. File ini berisi kunci jawaban dan kunci guru, dibagikan terpisah, dan **tidak** ada di repo karena repo ini publik.
4. Buka `Code.gs` MPI. Di **baris pertama** di dalam `function doPost(e) {`, tambahkan:

   ```js
   var hasilUjian = ujianHTML_tangani(e); if (hasilUjian) return hasilUjian;
   ```

   Baris ini hanya menangani kiriman ujian HTML. Kiriman MPI tetap diproses seperti biasa.
5. Klik **Simpan**. Untuk menguji, pilih fungsi `ujianHTML_coba` lalu klik **Jalankan**. Log harus menampilkan nilai 100 beserta skor tiap indikator.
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

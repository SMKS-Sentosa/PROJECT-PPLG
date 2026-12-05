/* ================================================================
 * PENGATURAN UJIAN — ubah bagian ini sesuai kebutuhan.
 * ================================================================ */
window.CONFIG_UJIAN = {
  judul: 'Ujian Sumatif HTML — Halaman Biodata',
  mapel: 'Produktif PPLG',

  // URL Web App Apps Script — SAMA dengan yang dipakai MPI (js/cloud.js).
  // Hasil ujian masuk ke tab "Ujian HTML" di Google Sheet yang sama.
  urlAppsScript: 'https://script.google.com/macros/s/AKfycbwEqOfsTaFDzQypfbRzGOq5_FiHdo5mDoSher2qaVmQW2WcP0-Rv4a8OvUijo2IEMtd/exec',

  // Kelas peserta ujian (tidak perlu dipilih siswa).
  kelas: 'X PPLG',

  // Kriteria Ketuntasan Minimal (dipakai di Mode Guru).
  kkm: 75,

  // Tampilkan nilai akhir ke siswa setelah mengumpulkan? (rincian indikator tidak pernah ditampilkan)
  tampilkanNilai: false,

  // Tampilkan tombol "Rapikan" (merapikan indentasi otomatis)?
  tombolRapikan: true,

  // Gambar contoh tampilan yang harus ditiru siswa.
  gambarContoh: 'assets/contoh-tampilan.png'
};

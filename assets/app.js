(function () {
  var C = window.CONFIG_UJIAN || {};
  var KUNCI_DRAF = 'ujianHTML.draf';
  var KUNCI_SELESAI = 'ujianHTML.selesai';
  var $ = function (id) { return document.getElementById(id); };

  // ---------- Penyimpanan lokal (aman bila localStorage tidak tersedia) ----------
  function baca(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function hapus(k) { try { localStorage.removeItem(k); } catch (e) {} }

  // Guru bisa mengosongkan perangkat siswa dengan membuka ...?reset
  if (/[?&]reset\b/.test(location.search)) {
    hapus(KUNCI_DRAF); hapus(KUNCI_SELESAI);
    history.replaceState(null, '', location.pathname);
  }

  // ---------- Isi teks dari config ----------
  document.title = C.judul || document.title;
  $('teks-judul').textContent = C.judul || 'Ujian HTML';
  $('teks-judul-2').textContent = C.judul || 'Ujian HTML';
  $('teks-mapel').textContent = C.mapel || '';
  $('teks-kelas').textContent = C.kelas || 'X PPLG';
  $('gambar-contoh').src = $('tautan-contoh').href = C.gambarContoh || 'assets/contoh-tampilan.png';
  if (C.tombolRapikan === false) $('btn-rapikan').hidden = true;

  // ---------- Petunjuk (dipakai di halaman isi nama dan tab Petunjuk) ----------
  ['slot-petunjuk-masuk', 'tab-petunjuk'].forEach(function (id) {
    $(id).appendChild(document.importNode($('tpl-petunjuk').content, true));
  });

  // ---------- Navigasi layar ----------
  function tampilkanLayar(id) {
    document.querySelectorAll('.layar').forEach(function (l) { l.classList.toggle('aktif', l.id === id); });
  }

  // ---------- Dialog ----------
  function dialog(judul, isi, tombol) {
    $('dialog-judul').textContent = judul;
    $('dialog-isi').textContent = isi;
    var aksi = $('dialog-aksi'); aksi.innerHTML = '';
    tombol.forEach(function (t) {
      var b = document.createElement('button');
      b.className = 'tombol ' + (t.kelas || 'garis');
      b.textContent = t.teks;
      b.onclick = function () { $('dialog').hidden = true; if (t.aksi) t.aksi(); };
      aksi.appendChild(b);
    });
    $('dialog').hidden = false;
  }

  // ---------- Editor ----------
  var editor = null, siswa = null, waktuMulai = null;

  function mulaiUjian(draf) {
    siswa = draf.siswa;
    waktuMulai = draf.waktuMulai;
    $('teks-identitas').textContent = siswa.nama + ' • ' + siswa.kelas;
    tampilkanLayar('layar-ujian');
    if (!editor) {
      try { editor = window.buatEditorHTML($('kode')); }
      catch (e) { editor = editorSederhana($('kode')); }
      editor.on('change', simpanNanti);
    }
    editor.setValue(draf.kode || '');
    editor.refresh();
    editor.focus();
  }

  // Cadangan bila pustaka editor gagal dimuat: kotak teks biasa (ujian tetap bisa jalan)
  function editorSederhana(ta) {
    ta.style.cssText = 'width:100%;height:65vh;border:0;padding:12px;font:15px/1.5 monospace;background:#282a36;color:#f8f8f2;resize:vertical;';
    ta.spellcheck = false;
    return {
      getValue: function () { return ta.value; },
      setValue: function (v) { ta.value = v; },
      on: function (ev, fn) { if (ev === 'change') ta.addEventListener('input', fn); },
      refresh: function () {}, focus: function () { ta.focus(); },
      rapikanSemua: function () {}
    };
  }

  var timerSimpan = null;
  function simpanNanti() {
    $('status-simpan').textContent = 'Menyimpan…';
    clearTimeout(timerSimpan);
    timerSimpan = setTimeout(function () {
      var ok = tulis(KUNCI_DRAF, { siswa: siswa, waktuMulai: waktuMulai, kode: editor.getValue() });
      $('status-simpan').textContent = ok ? 'Tersimpan otomatis' : '';
    }, 500);
  }

  // ---------- Tab contoh / hasil ----------
  function bukaTab(nama) {
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('aktif', t.dataset.tab === nama); });
    ['contoh', 'hasil', 'petunjuk'].forEach(function (t) { $('tab-' + t).classList.toggle('aktif', nama === t); });
    if (nama === 'hasil') $('frame-hasil').srcdoc = editor ? editor.getValue() : '';
  }
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { bukaTab(t.dataset.tab); });
  });
  $('btn-lihat').addEventListener('click', function () {
    bukaTab('hasil');
    $('panel-soal').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('btn-rapikan').addEventListener('click', function () { editor.rapikanSemua(); });

  // ---------- Masuk ----------
  $('form-masuk').addEventListener('submit', function (e) {
    e.preventDefault();
    var draf = {
      siswa: {
        nama: $('in-nama').value.trim().replace(/\s+/g, ' '),
        kelas: C.kelas || 'X PPLG'
      },
      waktuMulai: new Date().toISOString(),
      kode: ''
    };
    if (!draf.siswa.nama) return;
    tulis(KUNCI_DRAF, draf);
    mulaiUjian(draf);
  });

  // ---------- Kumpulkan ----------
  $('btn-kumpulkan').addEventListener('click', function () {
    var kode = editor.getValue();
    if (!kode.trim()) {
      dialog('Kode masih kosong', 'Tulis kode HTML terlebih dahulu sebelum mengumpulkan.', [{ teks: 'Oke', kelas: 'utama' }]);
      return;
    }
    dialog('Kumpulkan jawaban?', 'Setelah dikumpulkan, kode tidak bisa diubah lagi. Pastikan hasilnya sudah sama dengan contoh.', [
      { teks: 'Periksa lagi' },
      { teks: 'Ya, kumpulkan', kelas: 'utama', aksi: kirim }
    ]);
  });

  function kirim() {
    var btn = $('btn-kumpulkan');
    var data = {
      action: 'ujianHTML',
      nama: siswa.nama, kelas: siswa.kelas,
      kode: editor.getValue(),
      waktuMulai: waktuMulai,
      waktuSelesai: new Date().toISOString()
    };
    if (!C.urlAppsScript) {
      gagal(data, 'Alamat penyimpanan (Google Apps Script) belum diatur oleh guru.');
      return;
    }
    btn.disabled = true; btn.textContent = 'Mengirim…';
    // Content-Type text/plain agar tidak perlu "preflight" CORS ke Apps Script
    fetch(C.urlAppsScript, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'text/plain;charset=utf-8' } })
      .then(function (r) { return r.json(); })
      .then(function (hasil) {
        if (!hasil || !hasil.ok) throw new Error((hasil && (hasil.error || hasil.pesan)) || 'Server menolak jawaban');
        selesai(data, hasil);
      })
      .catch(function (err) { gagal(data, 'Jawaban gagal terkirim (' + err.message + '). Periksa koneksi internet lalu coba lagi.'); })
      .then(function () { btn.disabled = false; btn.textContent = 'Kumpulkan'; });
  }

  function gagal(data, pesan) {
    dialog('Belum terkirim', pesan + ' Jawabanmu tetap tersimpan di perangkat ini.', [
      { teks: 'Unduh jawaban', aksi: function () { unduh(data); } },
      { teks: 'Coba lagi', kelas: 'utama', aksi: kirim }
    ]);
  }

  function unduh(data) {
    var nama = (data.kelas + '_' + data.nama).replace(/[^\w\- ]+/g, '').replace(/\s+/g, '_');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data.kode], { type: 'text/html' }));
    a.download = nama + '.html';
    document.body.appendChild(a); a.click(); a.remove();
  }

  function selesai(data, hasil) {
    var rekam = { nama: data.nama, kelas: data.kelas, nilai: hasil.nilai, rincian: hasil.rincian };
    tulis(KUNCI_SELESAI, rekam);
    hapus(KUNCI_DRAF);
    tampilkanSelesai(rekam);
  }

  function tampilkanSelesai(r) {
    $('teks-selesai').textContent = 'Terima kasih, ' + r.nama + ' (' + r.kelas + '). Jawabanmu sudah diterima.';
    if (C.tampilkanNilai !== false && typeof r.nilai === 'number') {
      $('kotak-nilai').hidden = false;
      $('angka-nilai').textContent = r.nilai;
      var t = $('tabel-rincian'); t.innerHTML = '';
      (r.rincian || []).forEach(function (x) {
        var tr = document.createElement('tr');
        var a = document.createElement('td'); a.textContent = x.bagian;
        var b = document.createElement('td'); b.textContent = x.skor + ' / ' + x.maks;
        tr.appendChild(a); tr.appendChild(b); t.appendChild(tr);
      });
    }
    tampilkanLayar('layar-selesai');
  }

  // ---------- Kembali ke halaman isi nama ----------
  function keHalamanAwal() {
    hapus(KUNCI_DRAF); hapus(KUNCI_SELESAI);
    siswa = null;
    if (editor) editor.setValue('');
    $('form-masuk').reset();
    $('kotak-nilai').hidden = true;
    tampilkanLayar('layar-masuk');
    window.scrollTo(0, 0);
  }
  $('btn-keluar').addEventListener('click', function () {
    dialog('Keluar dari ujian?', 'Kode yang sudah kamu tulis akan dihapus dan kamu kembali ke halaman isi nama.', [
      { teks: 'Batal' },
      { teks: 'Ya, keluar', kelas: 'merah', aksi: keHalamanAwal }
    ]);
  });
  $('btn-awal').addEventListener('click', keHalamanAwal);

  // ---------- Saat halaman dibuka ----------
  var sudah = baca(KUNCI_SELESAI);
  var draf = baca(KUNCI_DRAF);
  if (sudah) tampilkanSelesai(sudah);
  else if (draf && draf.siswa) mulaiUjian(draf);

  // Peringatan bila menutup halaman sebelum mengumpulkan
  window.addEventListener('beforeunload', function (e) {
    if (editor && $('layar-ujian').classList.contains('aktif') && editor.getValue().trim()) {
      e.preventDefault(); e.returnValue = '';
    }
  });
})();

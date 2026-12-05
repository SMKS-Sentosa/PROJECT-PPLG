(function () {
  var C = window.CONFIG_UJIAN || {};
  var KUNCI_DRAF = 'ujianHTML.draf';
  var KUNCI_SELESAI = 'ujianHTML.selesai';
  var KUNCI_LIPAT = 'ujianHTML.petunjukDilipat';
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

  // ================================================================
  //  DATA: tag yang digunakan & langkah pengerjaan
  // ================================================================
  var GRUP = [
    { id: 'struktur', judul: 'Struktur dasar', kelas: 'g-struktur' },
    { id: 'teks', judul: 'Judul & paragraf', kelas: 'g-teks' },
    { id: 'list', judul: 'Daftar (list)', kelas: 'g-list' },
    { id: 'format', judul: 'Format teks', kelas: 'g-format' }
  ];
  var TAG = [
    { g: 'struktur', nama: '<!DOCTYPE html>', fungsi: 'Menandai dokumen HTML5. Baris paling atas, tidak ditutup.', sisip: '<!DOCTYPE html>', cek: /<!doctype\s+html/i },
    { g: 'struktur', nama: '<html>', fungsi: 'Pembungkus seluruh isi halaman.', sisip: '<html>', cek: /<html[\s>]/i },
    { g: 'struktur', nama: '<head>', fungsi: 'Informasi halaman, tidak tampil di layar.', sisip: '<head>', cek: /<head[\s>]/i },
    { g: 'struktur', nama: '<title>', fungsi: 'Judul di tab browser. Ditulis di dalam <head>.', sisip: '<title>', cek: /<title[\s>]/i },
    { g: 'struktur', nama: '<body>', fungsi: 'Tempat semua isi yang tampil di layar.', sisip: '<body>', cek: /<body[\s>]/i },
    { g: 'teks', nama: '<h1>', fungsi: 'Judul utama, ukuran paling besar.', sisip: '<h1>', cek: /<h1[\s>]/i },
    { g: 'teks', nama: '<h2>', fungsi: 'Judul bagian, lebih kecil dari h1.', sisip: '<h2>', cek: /<h2[\s>]/i },
    { g: 'teks', nama: '<p>', fungsi: 'Paragraf: kalimat atau teks biasa.', sisip: '<p>', cek: /<p[\s>]/i },
    { g: 'list', nama: '<ul>', fungsi: 'Unordered list: daftar bertanda titik (•).', sisip: '<ul>', cek: /<ul[\s>]/i },
    { g: 'list', nama: '<ol>', fungsi: 'Ordered list: daftar bernomor (1, 2, 3).', sisip: '<ol>', cek: /<ol[\s>]/i },
    { g: 'list', nama: '<li>', fungsi: 'List item: satu baris di dalam ul / ol.', sisip: '<li>', cek: /<li[\s>]/i },
    { g: 'format', nama: '<strong>', fungsi: 'Membuat teks tebal.', sisip: '<strong>', cek: /<(strong|b)[\s>]/i },
    { g: 'format', nama: '<i>', fungsi: 'Membuat teks miring.', sisip: '<i>', cek: /<(i|em)[\s>]/i },
    { g: 'format', nama: '<u>', fungsi: 'Memberi garis bawah pada teks.', sisip: '<u>', cek: /<u[\s>]/i }
  ];
  var CONTOH = {
    '<!DOCTYPE html>': '<!DOCTYPE html>\n<html> … </html>',
    '<html>': '<html>\n    <head> … </head>\n    <body> … </body>\n</html>',
    '<head>': '<head>\n    <title>Judul</title>\n</head>',
    '<title>': '<title>Judul Tab</title>',
    '<body>': '<body>\n    isi halaman …\n</body>',
    '<h1>': '<h1>Judul Utama</h1>',
    '<h2>': '<h2>Judul Bagian</h2>',
    '<p>': '<p>Ini sebuah paragraf.</p>',
    '<ul>': '<ul>\n    <li>Apel</li>\n    <li>Jeruk</li>\n</ul>',
    '<ol>': '<ol>\n    <li>Pertama</li>\n    <li>Kedua</li>\n</ol>',
    '<li>': '<li>Satu item</li>',
    '<strong>': '<strong>teks tebal</strong>',
    '<i>': '<i>teks miring</i>',
    '<u>': '<u>teks bergaris bawah</u>'
  };
  var LANGKAH = [
    { id: 'mulai', ikon: '✍️', judul: 'Isi nama & mulai', isi: 'Tulis nama lengkap lalu tekan Mulai Ujian.' },
    { id: 'amati', ikon: '👀', judul: 'Amati contoh', isi: 'Gulir gambar contoh sampai bawah. Perhatikan tag dan formatnya.' },
    { id: 'struktur', ikon: '🧱', judul: 'Tulis struktur dasar', isi: 'doctype, html, head, title "Biodata Siswa", body.' },
    { id: 'isi', ikon: '🪪', judul: 'Isi dengan data pribadimu', isi: 'Ganti data Andi dengan datamu. Tag, judul, label, dan format tetap seperti contoh.' },
    { id: 'banding', ikon: '⚖️', judul: 'Bandingkan hasil', isi: 'Buka Bandingkan: bentuknya harus sama, isinya datamu.' },
    { id: 'kumpul', ikon: '📤', judul: 'Kumpulkan', isi: 'Yakin sudah sama? Tekan Kumpulkan.' }
  ];

  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks != null) e.textContent = teks;
    return e;
  }

  function buatLangkah(wadah) {
    LANGKAH.forEach(function (l, i) {
      var li = el('li', 'langkah'); li.dataset.langkah = l.id;
      li.appendChild(el('span', 'langkah-ikon', l.ikon));
      var t = el('div'); t.appendChild(el('b', '', (i + 1) + '. ' + l.judul)); t.appendChild(el('span', 'isi', l.isi));
      li.appendChild(t); li.appendChild(el('span', 'cek', '✓'));
      if (wadah.id === 'langkah-ujian') {
        li.classList.add('bisa-klik'); li.title = 'Klik untuk mencentang';
        li.addEventListener('click', function () {
          if (l.id === 'mulai' || l.id === 'kumpul') return;
          langkah[l.id] = !langkah[l.id]; tandaiLangkah(); simpanDraf();
        });
      }
      wadah.appendChild(li);
    });
  }

  function buatKartuTag(wadah, bisaSisip) {
    GRUP.forEach(function (g) {
      var grup = el('div', 'grup-tag ' + g.kelas);
      grup.appendChild(el('h3', '', g.judul));
      var grid = el('div', 'grid-tag');
      TAG.filter(function (t) { return t.g === g.id; }).forEach(function (t) {
        var b = el('button', 'kartu-tag'); b.type = 'button'; b.dataset.tag = t.nama;
        b.title = bisaSisip ? 'Klik untuk menyisipkan ' + t.nama + ' ke kode' : 'Klik untuk melihat contoh';
        b.appendChild(el('span', 'nama-tag', t.nama));
        b.appendChild(el('span', 'fungsi', t.fungsi));
        b.appendChild(el('span', 'contoh-tag', CONTOH[t.nama]));
        b.addEventListener('click', function () {
          if (bisaSisip) sisipTag(t, b);
          else b.classList.toggle('buka');
        });
        grid.appendChild(b);
      });
      grup.appendChild(grid);
      wadah.appendChild(grup);
    });
  }

  // ---------- Isi teks dari config ----------
  document.title = C.judul || document.title;
  $('teks-judul').textContent = C.judul || 'Ujian HTML';
  $('teks-judul-2').textContent = C.judul || 'Ujian HTML';
  $('teks-mapel').textContent = C.mapel || '';
  $('teks-kelas').textContent = C.kelas || 'X PPLG';
  $('gambar-contoh').src = $('tautan-contoh').href = C.gambarContoh || 'assets/contoh-tampilan.png';
  if (C.tombolRapikan === false) $('btn-rapikan').hidden = true;
  document.querySelectorAll('.slot-pribadi').forEach(function (slot) {
    slot.appendChild(document.importNode($('tpl-pribadi').content, true));
  });
  buatLangkah($('langkah-masuk'));
  buatLangkah($('langkah-ujian'));
  buatKartuTag($('tag-masuk'), false);
  buatKartuTag($('tag-ujian'), true);

  // ---------- Deteksi mode "Situs desktop" di HP ----------
  // Di mode ini Chrome memakai lebar ~980px dan mengabaikan pengaturan tampilan HP,
  // sehingga halaman diperkecil lalu membesar sendiri saat kotak kode disentuh.
  function cekModeDesktop() {
    var sentuh = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    var lebarLayar = Math.min(screen.width, screen.height);
    var desktop = sentuh && lebarLayar < 600 && document.documentElement.clientWidth > lebarLayar * 1.5;
    $('peringatan-desktop').hidden = !desktop || sessionStorage.getItem('tutupPeringatanDesktop') === '1';
  }
  try { cekModeDesktop(); window.addEventListener('resize', cekModeDesktop); } catch (e) {}
  $('tutup-peringatan').addEventListener('click', function () {
    $('peringatan-desktop').hidden = true;
    try { sessionStorage.setItem('tutupPeringatanDesktop', '1'); } catch (e) {}
  });

  // ---------- Navigasi layar ----------
  function tampilkanLayar(id) {
    document.querySelectorAll('.layar').forEach(function (l) { l.classList.toggle('aktif', l.id === id); });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ---------- Dialog & toast ----------
  function dialog(judul, isi, tombol) {
    $('dialog-judul').textContent = judul;
    $('dialog-isi').textContent = isi;
    var aksi = $('dialog-aksi'); aksi.innerHTML = '';
    tombol.forEach(function (t) {
      var b = el('button', 'tombol ' + (t.kelas || 'garis'), t.teks);
      b.onclick = function () { $('dialog').hidden = true; if (t.aksi) t.aksi(); };
      aksi.appendChild(b);
    });
    $('dialog').hidden = false;
  }
  var timerToast = null;
  function toast(pesan) {
    var t = $('toast'); t.textContent = pesan; t.hidden = false;
    clearTimeout(timerToast); timerToast = setTimeout(function () { t.hidden = true; }, 2200);
  }

  // ================================================================
  //  UJIAN
  // ================================================================
  var editor = null, siswa = null, waktuMulai = null, langkah = {};

  function mulaiUjian(draf) {
    siswa = draf.siswa;
    waktuMulai = draf.waktuMulai;
    langkah = draf.langkah || {};
    langkah.mulai = true;
    $('teks-identitas').textContent = siswa.nama + ' • ' + siswa.kelas;
    tampilkanLayar('layar-ujian');
    if (!editor) {
      try { editor = window.buatEditorHTML($('kode')); }
      catch (e) { editor = editorSederhana($('kode')); }
      editor.on('change', saatKodeBerubah);
    }
    editor.setValue(draf.kode || '');
    editor.refresh();
    bukaTab('contoh');
    perbaruiStatus();
    lipatPetunjuk(!!baca(KUNCI_LIPAT));
  }

  // Cadangan bila pustaka editor gagal dimuat: kotak teks biasa (ujian tetap bisa jalan)
  function editorSederhana(ta) {
    ta.style.cssText = 'display:block;width:100%;height:62vh;border:0;padding:12px;font:15px/1.5 monospace;background:#282a36;color:#f8f8f2;resize:vertical;';
    ta.spellcheck = false;
    return {
      getValue: function () { return ta.value; },
      setValue: function (v) { ta.value = v; },
      on: function (ev, fn) { if (ev === 'change') ta.addEventListener('input', fn); },
      refresh: function () {}, focus: function () { ta.focus(); },
      rapikanSemua: function () {},
      sisip: function (teks) {
        var a = ta.selectionStart, b = ta.selectionEnd;
        ta.value = ta.value.slice(0, a) + teks + ta.value.slice(b);
        ta.selectionStart = ta.selectionEnd = a + teks.length; ta.focus();
        ta.dispatchEvent(new Event('input'));
      }
    };
  }

  // ---------- Perubahan kode: simpan, pratinjau langsung, status tag & langkah ----------
  var timerSimpan = null, timerPratinjau = null;
  function saatKodeBerubah() {
    $('status-simpan').textContent = 'Menyimpan…';
    clearTimeout(timerSimpan);
    timerSimpan = setTimeout(simpanDraf, 500);
    clearTimeout(timerPratinjau);
    timerPratinjau = setTimeout(function () { perbaruiPratinjau(); perbaruiStatus(); }, 400);
  }
  function simpanDraf() {
    if (!siswa) return;
    var ok = tulis(KUNCI_DRAF, { siswa: siswa, waktuMulai: waktuMulai, kode: editor.getValue(), langkah: langkah });
    $('status-simpan').textContent = ok ? '💾 Tersimpan' : '';
  }

  function perbaruiStatus() { tandaiLangkah(); }
  function tandaiLangkah() {
    document.querySelectorAll('#langkah-ujian .langkah').forEach(function (li) {
      li.classList.toggle('selesai', !!langkah[li.dataset.langkah]);
    });
  }

  // ---------- Soal: contoh / hasil / bandingkan ----------
  var modeSoal = 'contoh';
  function bukaTab(nama) {
    modeSoal = nama;
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('aktif', t.dataset.tab === nama); });
    $('area-soal').dataset.mode = nama;
    if (nama !== 'contoh') {
      perbaruiPratinjau(true);
      if (editor && editor.getValue().trim()) { langkah.banding = true; tandaiLangkah(); simpanDraf(); }
    }
  }
  function perbaruiPratinjau(paksa) {
    if (!editor || (modeSoal === 'contoh' && !paksa)) return;
    $('frame-hasil').srcdoc = editor.getValue();
  }
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { bukaTab(t.dataset.tab); });
  });
  $('gulir-contoh').addEventListener('scroll', function () {
    var g = this;
    if (!langkah.amati && g.scrollTop + g.clientHeight >= g.scrollHeight - 40) {
      langkah.amati = true; tandaiLangkah(); simpanDraf(); toast('👀 Contoh sudah diamati sampai bawah');
    }
  });
  $('btn-lihat').addEventListener('click', function () {
    bukaTab(window.innerWidth > 860 ? 'bandingkan' : 'hasil');
    $('bag-soal').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('btn-rapikan').addEventListener('click', function () { editor.rapikanSemua(); toast('✨ Kode dirapikan'); });

  // ---------- Petunjuk bisa dilipat ----------
  function lipatPetunjuk(lipat) {
    $('isi-petunjuk').hidden = lipat;
    $('btn-lipat-petunjuk').textContent = lipat ? 'Tampilkan' : 'Sembunyikan';
    $('btn-lipat-petunjuk').setAttribute('aria-expanded', String(!lipat));
  }
  $('btn-lipat-petunjuk').addEventListener('click', function () {
    var lipat = !$('isi-petunjuk').hidden;
    lipatPetunjuk(lipat); tulis(KUNCI_LIPAT, lipat);
  });

  // ---------- Kartu tag: sisipkan ke posisi kursor ----------
  function sisipTag(t, kartu) {
    if (!editor) return;
    if (editor.sisip) editor.sisip(t.sisip);
    else {
      editor.replaceSelection(t.sisip);
      // Tag pembungkus (html, head, body, ul, ol) langsung dibuka menjadi 3 baris
      if (/^<(html|head|body|ul|ol)>$/.test(t.sisip)) editor.replaceSelection('\n', 'end', '+enter');
      if (t.sisip === '<!DOCTYPE html>') editor.replaceSelection('\n', 'end', '+enter');
      editor.focus();
    }
    kartu.classList.add('buka');
    setTimeout(function () { kartu.classList.remove('buka'); }, 2500);
    toast('Tag ' + t.nama + ' disisipkan ke kode');
    if (window.innerWidth <= 860) $('bag-kode').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- Masuk ----------
  $('form-masuk').addEventListener('submit', function (e) {
    e.preventDefault();
    var nama = $('in-nama').value.trim().replace(/\s+/g, ' ');
    if (!nama) return;
    var draf = { siswa: { nama: nama, kelas: C.kelas || 'X PPLG' }, waktuMulai: new Date().toISOString(), kode: '', langkah: { mulai: true } };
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
    var pesan = 'Setelah dikumpulkan, kode tidak bisa diubah lagi. Pastikan bentuknya sudah sama dengan contoh dan isinya sudah memakai data pribadimu.';
    dialog('Kumpulkan jawaban?', pesan, [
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
      .catch(function (err) {
        var pesan = /mpi/i.test(err.message)
          ? 'Jawaban belum bisa diterima server (' + err.message + '). Beri tahu guru: Apps Script ujian belum diperbarui.'
          : 'Jawaban gagal terkirim (' + err.message + '). Periksa koneksi internet lalu coba lagi.';
        gagal(data, pesan);
      })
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
    var rekam = { nama: data.nama, kelas: data.kelas };
    // nilai hanya disimpan di browser bila memang boleh ditampilkan ke siswa
    if (C.tampilkanNilai !== false) rekam.nilai = hasil.nilai;
    tulis(KUNCI_SELESAI, rekam);
    hapus(KUNCI_DRAF);
    siswa = null;
    tampilkanSelesai(rekam);
  }

  function tampilkanSelesai(r) {
    $('teks-selesai').textContent = 'Terima kasih, ' + r.nama + ' (' + r.kelas + '). Jawabanmu sudah diterima.';
    if (C.tampilkanNilai !== false && typeof r.nilai === 'number') {
      $('kotak-nilai').hidden = false;
      $('angka-nilai').textContent = r.nilai;
    }
    tampilkanLayar('layar-selesai');
  }

  // ---------- Kembali ke halaman isi nama ----------
  function keHalamanAwal() {
    hapus(KUNCI_DRAF); hapus(KUNCI_SELESAI);
    siswa = null; langkah = {};
    if (editor) editor.setValue('');
    $('form-masuk').reset();
    $('kotak-nilai').hidden = true;
    tampilkanLayar('layar-masuk');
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
    if (siswa && editor && editor.getValue().trim()) { e.preventDefault(); e.returnValue = ''; }
  });
})();

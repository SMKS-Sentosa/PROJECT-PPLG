/**
 * ================================================================
 *  UJIAN HTML — tambahan untuk Apps Script MPI yang sudah ada
 *
 *  Pasang file ini di proyek Apps Script yang SAMA dengan MPI
 *  (Google Sheet yang sama), bersama Kunci.gs (KUNCI_UJIAN_HTML).
 *  Lalu tambahkan SATU baris di awal fungsi doPost(e) milik MPI:
 *
 *      var hasilUjian = ujianHTML_tangani(e); if (hasilUjian) return hasilUjian;
 *
 *  Baris itu hanya menangani kiriman ujian HTML (action "ujianHTML");
 *  kiriman MPI lain tetap diproses seperti biasa.
 *  Hasil ujian masuk ke lembar (tab) "Ujian HTML".
 *
 *  MODE GURU (guru.html) mengambil rekap nilai dengan action
 *  "ujianHTML_rekap" dan kunci guru KUNCI_GURU_UJIAN_HTML (di Kunci.gs).
 *
 *  PENILAIAN (nilai maksimal 90 — jumlah bobot ASPEK)
 *  Halaman contoh (KUNCI_UJIAN_HTML) dibagi menjadi 6 bagian menurut
 *  judulnya: Biodata Siswa, Data Diri, Hobi, Keahlian, Riwayat Pendidikan,
 *  Cita-cita. Nilai 90 hanya untuk jawaban yang paling mendekati contoh:
 *    A. Kelengkapan bagian (54) — tiap bagian ada judul + isi (tulisan bebas)
 *    B. Struktur dokumen   (9)  — doctype, html, head/title, isi di dalam body, tag ditutup
 *    C. Tag sesuai contoh  (15) — h1/h2, p, ul/ol, jumlah item tiap bagian
 *    D. Format teks        (8)  — tebal/miring/garis bawah di bagian yang sama
 *    E. Tulisan judul & label (4) — judul bagian dan label Data Diri mirip contoh
 *  Poin B–E dikalikan kelengkapan bagian, jadi halaman kosong tetap 0.
 *  Judul siswa dicocokkan dengan judul contoh yang mirip; bila berbeda,
 *  dicocokkan menurut urutannya. Data pribadi siswa tidak dibandingkan.
 *
 *  Bila susunan kolom lembar "Ujian HTML" berbeda dengan aturan ini,
 *  semua kiriman lama otomatis dinilai ulang. Bisa juga dijalankan
 *  manual: ujianHTML_nilaiUlang().
 * ================================================================
 */

/** Dipanggil dari doPost MPI. Mengembalikan balasan, atau null bila bukan kiriman ujian HTML. */
function ujianHTML_tangani(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); } catch (x) { return null; }
  if (!data) return null;
  if (data.action === 'ujianHTML') return UJIAN_HTML.simpan(data);
  if (data.action === 'ujianHTML_rekap') return UJIAN_HTML.rekap(data);
  return null;
}

/** Jalankan dari editor Apps Script: menilai kunci terhadap dirinya sendiri. Hasil wajar 90. */
function ujianHTML_coba() {
  var h = UJIAN_HTML.nilaiKode(KUNCI_UJIAN_HTML, KUNCI_UJIAN_HTML);
  Logger.log('Nilai: ' + h.nilai);
  h.indikator.forEach(function (i) { Logger.log(i.kode + ' ' + i.deskripsi + ': ' + i.skor + '/' + i.maks); });
}

/** Jalankan dari editor Apps Script: menilai ULANG semua kiriman di lembar "Ujian HTML" dengan aturan terbaru. */
function ujianHTML_nilaiUlang() {
  var n = UJIAN_HTML.nilaiUlang();
  Logger.log(n + ' kiriman sudah dinilai ulang.');
}

/** Jalankan dari editor Apps Script: menampilkan daftar bagian yang dinilai. */
function ujianHTML_daftarIndikator() {
  UJIAN_HTML.daftarIndikator(KUNCI_UJIAN_HTML).forEach(function (i) {
    Logger.log(i.kode + ' | ' + i.aspek + ' | ' + i.deskripsi + ' | ' + i.maks);
  });
}

var UJIAN_HTML = (function () {

  var NAMA_LEMBAR = 'Ujian HTML';
  var KOLOM_AKHIR = ['Durasi (menit)', 'Rincian Indikator', 'Catatan Kesalahan', 'Kode'];

  // ---------------------------------------------------------------
  //  Simpan ke Google Sheet
  // ---------------------------------------------------------------
  function simpan(data) {
    var lock = LockService.getScriptLock();
    try {
      var kode = String(data.kode || '').slice(0, 50000);
      var hasil = nilaiKode(kode, KUNCI_UJIAN_HTML);

      lock.waitLock(20000);
      var lembar = ambilLembar();
      var mulai = new Date(data.waktuMulai), selesai = new Date(data.waktuSelesai);
      var durasi = isNaN(mulai) || isNaN(selesai) ? '' : Math.round((selesai - mulai) / 60000);
      lembar.appendRow(susunBaris(new Date(), String(data.nama || '').slice(0, 80), String(data.kelas || '').slice(0, 30), durasi, kode, hasil));

      // Siswa hanya menerima nilai akhir; rincian hanya untuk guru
      return balasJSON({ ok: true, nilai: hasil.nilai });
    } catch (err) {
      return balasJSON({ ok: false, error: String(err && err.message || err) });
    } finally {
      try { lock.releaseLock(); } catch (x) {}
    }
  }

  function susunBaris(waktu, nama, kelas, durasi, kode, hasil) {
    var b = [waktu, nama, kelas, hasil.nilai];
    hasil.aspek.forEach(function (a) { b.push(a.skor); });
    // Tanda petik di depan kode supaya tidak pernah dianggap rumus oleh Sheet
    b.push(durasi,
      hasil.indikator.map(function (i) { return i.kode + ' ' + i.skor + '/' + i.maks; }).join('; '),
      hasil.catatan.join('; '), "'" + kode);
    return b;
  }

  // ---------------------------------------------------------------
  //  Mode guru: rekap nilai (butuh kunci guru)
  // ---------------------------------------------------------------
  function rekap(data) {
    try {
      var kunciGuru = typeof KUNCI_GURU_UJIAN_HTML === 'undefined' ? '' : String(KUNCI_GURU_UJIAN_HTML);
      if (!kunciGuru || String(data.kunci || '') !== kunciGuru) {
        Utilities.sleep(1500);   // perlambat tebakan kunci
        return balasJSON({ ok: false, error: 'Kunci guru salah' });
      }
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var lembar = ambilLembar();
      var nA = ASPEK.length;
      var baris = lembar.getLastRow() > 1
        ? lembar.getRange(2, 1, lembar.getLastRow() - 1, 8 + nA).getValues() : [];
      var rows = baris.map(function (r) {
        var aspek = {};
        ASPEK.forEach(function (a, i) { aspek[a.id] = Number(r[4 + i]) || 0; });
        var indikator = {};
        String(r[5 + nA] || '').split(';').forEach(function (x) {
          var m = x.trim().match(/^([A-Z]\d+)\s+([\d.]+)\/([\d.]+)$/);
          if (m) indikator[m[1]] = Number(m[2]);
        });
        return {
          waktu: Object.prototype.toString.call(r[0]) === '[object Date]' ? r[0].toISOString() : String(r[0]),
          nama: String(r[1]), kelas: String(r[2]), nilai: Number(r[3]) || 0,
          aspek: aspek, durasi: r[4 + nA] === '' ? null : Number(r[4 + nA]),
          indikator: indikator, catatan: String(r[6 + nA] || ''), kode: bersihkanKode(r[7 + nA])
        };
      });
      return balasJSON({
        ok: true, rows: rows, sheet: ss.getUrl(),
        aspek: ASPEK, indikator: daftarIndikator(KUNCI_UJIAN_HTML)
      });
    } catch (err) {
      return balasJSON({ ok: false, error: String(err && err.message || err) });
    }
  }

  function balasJSON(obj) {
    return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  }

  function bersihkanKode(v) {
    var k = String(v == null ? '' : v);
    return k.charAt(0) === "'" ? k.slice(1) : k;
  }

  function judulKolom() {
    var j = ['Waktu Kumpul', 'Nama', 'Kelas', 'Nilai'];
    ASPEK.forEach(function (a) { j.push(a.id + '. ' + a.nama + ' (' + a.bobot + ')'); });
    return j.concat(KOLOM_AKHIR);
  }

  /** Ambil lembar "Ujian HTML". Bila susunan kolomnya lama, semua kiriman dinilai ulang dulu. */
  function ambilLembar() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var lembar = ss.getSheetByName(NAMA_LEMBAR);
    var judul = judulKolom();
    if (!lembar) {
      lembar = ss.insertSheet(NAMA_LEMBAR);
      lembar.appendRow(judul);
      gayaJudul(lembar, judul.length);
      return lembar;
    }
    var lama = lembar.getRange(1, 1, 1, Math.max(lembar.getLastColumn(), 1)).getValues()[0]
      .map(String).filter(function (x, i, a) { return x !== '' || a.slice(i).some(Boolean); });
    if (lama.join('|') !== judul.join('|')) nilaiUlangLembar(lembar);
    return lembar;
  }

  function gayaJudul(lembar, n) {
    lembar.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#dbeafe');
    lembar.setFrozenRows(1);
  }

  /**
   * Nilai ulang semua baris dengan aturan terbaru. Kolom lama dibaca menurut judulnya
   * (Waktu, Nama, Kelas, Durasi, Kode), lalu lembar ditulis ulang dengan susunan kolom baru.
   */
  function nilaiUlangLembar(lembar) {
    var nBaris = lembar.getLastRow(), nKolom = lembar.getLastColumn();
    var judul = judulKolom();
    if (nBaris < 1 || nKolom < 1) { lembar.appendRow(judul); gayaJudul(lembar, judul.length); return 0; }
    var semua = lembar.getRange(1, 1, nBaris, nKolom).getValues();
    var kepala = semua[0].map(function (x) { return String(x).trim(); });
    var iDurasi = kepala.indexOf('Durasi (menit)'), iKode = kepala.indexOf('Kode');
    if (iKode < 0) iKode = nKolom - 1;
    var baru = semua.slice(1).filter(function (r) { return String(r[1]).trim() !== ''; }).map(function (r) {
      var kode = bersihkanKode(r[iKode]);
      return susunBaris(r[0], r[1], r[2], iDurasi >= 0 ? r[iDurasi] : '', kode, nilaiKode(kode, KUNCI_UJIAN_HTML));
    });
    lembar.clearContents();
    lembar.getRange(1, 1, 1, judul.length).setValues([judul]);
    if (baru.length) lembar.getRange(2, 1, baru.length, judul.length).setValues(baru);
    gayaJudul(lembar, judul.length);
    return baru.length;
  }

  function nilaiUlang() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var lembar = ss.getSheetByName(NAMA_LEMBAR);
    if (!lembar) { ambilLembar(); return 0; }
    return nilaiUlangLembar(lembar);
  }

  // ---------------------------------------------------------------
  //  Pembaca HTML sederhana (toleran terhadap kesalahan siswa)
  // ---------------------------------------------------------------
  var TAG_TUNGGAL = ['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr'];
  var TAG_DIKENAL = ('html head title body meta link style script h1 h2 h3 h4 h5 h6 p br hr ul ol li ' +
    'strong b i em u span div a img table tr td th thead tbody small mark sub sup s del ins blockquote pre code ' +
    'header footer main section article nav aside figure figcaption label input button form select option textarea').split(' ');

  function bacaHTML(html) {
    var akar = { tag: '#akar', anak: [], tertutup: true };
    var tumpukan = [akar];
    var info = { doctype: false, posDoctype: -1, tidakDitutup: [], tidakDikenal: [] };
    var re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>|[^<]+|</gi;
    var m, adaTagSebelumDoctype = false;
    while ((m = re.exec(html))) {
      var t = m[0];
      if (/^<!--/.test(t)) continue;
      if (/^<!doctype/i.test(t)) {
        info.doctype = /^<!doctype\s+html\s*>$/i.test(t.trim()) && !adaTagSebelumDoctype;
        continue;
      }
      var atas = tumpukan[tumpukan.length - 1];
      if (m[1]) {
        adaTagSebelumDoctype = true;
        var nama = m[1].toLowerCase();
        if (TAG_DIKENAL.indexOf(nama) < 0) info.tidakDikenal.push('<' + m[1] + '>');
        if (t.charAt(1) === '/') {
          var idx = -1;
          for (var i = tumpukan.length - 1; i > 0; i--) if (tumpukan[i].tag === nama) { idx = i; break; }
          if (idx < 0) { info.tidakDitutup.push('</' + nama + '> tanpa pembuka'); continue; }
          for (var j = tumpukan.length - 1; j > idx; j--) info.tidakDitutup.push('<' + tumpukan[j].tag + '> tidak ditutup');
          tumpukan[idx].tertutup = true;
          tumpukan.length = idx;
        } else {
          // Tutup otomatis seperti browser: <li> baru menutup <li> sebelumnya,
          // tag blok baru menutup <p> yang masih terbuka (tetap dicatat sebagai kesalahan).
          var tutupDulu = nama === 'li' ? ['li'] : /^(h[1-6]|p|ul|ol|div)$/.test(nama) ? ['p'] : [];
          if (tutupDulu.indexOf(atas.tag) >= 0) {
            info.tidakDitutup.push('<' + atas.tag + '> tidak ditutup');
            tumpukan.pop();
            atas = tumpukan[tumpukan.length - 1];
          }
          var el = { tag: nama, anak: [], tertutup: false, induk: atas };
          atas.anak.push(el);
          if (TAG_TUNGGAL.indexOf(nama) >= 0 || /\/>$/.test(t)) el.tertutup = true;
          else tumpukan.push(el);
        }
      } else {
        if (/\S/.test(t)) adaTagSebelumDoctype = true;
        atas.anak.push({ teks: t });
      }
    }
    for (var k = tumpukan.length - 1; k > 0; k--) info.tidakDitutup.push('<' + tumpukan[k].tag + '> tidak ditutup');
    info.jumlahTidakDitutup = info.tidakDitutup.length;
    info.tidakDitutup = unik(info.tidakDitutup);
    info.tidakDikenal = unik(info.tidakDikenal);
    info.akar = akar;
    return info;
  }

  function unik(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  function cariTag(node, nama, hasil) {
    hasil = hasil || [];
    (node.anak || []).forEach(function (a) {
      if (a.tag === nama) hasil.push(a);
      if (a.anak) cariTag(a, nama, hasil);
    });
    return hasil;
  }

  function teksDari(node) {
    if (node.teks !== undefined) return node.teks;
    if (node.tag === 'br') return ' ';
    return (node.anak || []).map(teksDari).join('');
  }

  function rapikanTeks(s) {
    return String(s)
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function teksAsli(node) { return teksDari(node).replace(/\s+/g, ' ').trim(); }

  // ---------------------------------------------------------------
  //  Aspek penilaian (total = nilai maksimal 90)
  // ---------------------------------------------------------------
  var ASPEK = [
    { id: 'A', nama: 'Kelengkapan bagian', bobot: 54 },   // 6 bagian ada (judul + isi)
    { id: 'B', nama: 'Struktur dokumen', bobot: 9 },      // doctype, html, head/title, body, penutupan tag
    { id: 'C', nama: 'Tag sesuai contoh', bobot: 15 },    // h1/h2, p, ul/ol, jumlah item per bagian
    { id: 'D', nama: 'Format teks', bobot: 8 },           // tebal, miring, garis bawah di tempat yang sama
    { id: 'E', nama: 'Tulisan judul & label', bobot: 4 }  // judul bagian dan label Data Diri mirip contoh
  ];

  // ---------------------------------------------------------------
  //  Pembagian halaman menjadi bagian (judul + isi + blok + format)
  // ---------------------------------------------------------------
  var LEWATI = ['head', 'title', 'style', 'script', 'meta', 'link'];
  var JENIS_FORMAT = { strong: 'tebal', b: 'tebal', i: 'miring', em: 'miring', u: 'garis bawah' };

  function bagianBaru(judul, asli, tag) { return { judul: judul, judulAsli: asli, tag: tag, isi: '', blok: [], format: [] }; }

  /** Hasil: { bagian: [...], info }. Bagian pertama = isi sebelum judul pertama (judul null). */
  function bagiBagian(html) {
    var info = bacaHTML(html);
    var bagian = [bagianBaru(null, '', null)];
    function kini() { return bagian[bagian.length - 1]; }
    // Seluruh dokumen dibaca (bukan hanya <body>), karena browser tetap menampilkan
    // judul/teks yang ditulis di luar <body>. Isi <head> tetap dilewati.
    (function jalan(node) {
      (node.anak || []).forEach(function (a) {
        if (a.teks !== undefined) { kini().isi += ' ' + a.teks; return; }
        if (LEWATI.indexOf(a.tag) >= 0) return;
        if (/^h[1-6]$/.test(a.tag)) {
          var asli = teksAsli(a);
          if (asli) bagian.push(bagianBaru(rapikanTeks(asli), asli, a.tag));
          return;
        }
        if (a.tag === 'br') { kini().isi += ' '; return; }
        if (a.tag === 'p') kini().blok.push({ jenis: 'p' });
        if (a.tag === 'ul' || a.tag === 'ol') {
          kini().blok.push({ jenis: a.tag, item: cariTag(a, 'li').map(function (li) { return rapikanTeks(teksDari(li)); }) });
        }
        if (JENIS_FORMAT[a.tag] && rapikanTeks(teksDari(a))) kini().format.push(JENIS_FORMAT[a.tag]);
        jalan(a);
      });
    })(info.akar);
    bagian.forEach(function (b) { b.isi = rapikanTeks(b.isi); });
    return { bagian: bagian, info: info };
  }

  /** Cek struktur dokumen: doctype, html, head+title, body membungkus seluruh isi. */
  function cekStruktur(info) {
    var akar = info.akar;
    var html = cariTag(akar, 'html')[0], head = cariTag(akar, 'head')[0], body = cariTag(akar, 'body')[0];
    var title = head ? cariTag(head, 'title')[0] : null;
    // Ada teks/tag tampil di luar <body>?
    var diLuar = false;
    (function jalan(node) {
      (node.anak || []).forEach(function (a) {
        if (a === body) return;
        if (a.teks !== undefined) { if (/\S/.test(a.teks)) diLuar = true; return; }
        if (a.tag === 'head' || LEWATI.indexOf(a.tag) >= 0) return;
        if (a.tag === 'html') { jalan(a); return; }
        diLuar = true;
      });
    })(akar);
    return {
      doctype: info.doctype,
      html: !!html && html.tertutup && !!body,
      head: !!head && head.tertutup && !!title && !!rapikanTeks(teksDari(title)),
      body: !!body && body.tertutup && !diLuar,
      tutup: Math.max(0, 1 - info.jumlahTidakDitutup / 5)
    };
  }

  function mirip(a, b) {
    if (a === b) return 1;
    if (!a || !b) return 0;
    var la = a.length, lb = b.length;
    if (Math.min(la, lb) / Math.max(la, lb) < 0.5) return 0;
    var sebelum = [], i, j;
    for (j = 0; j <= lb; j++) sebelum[j] = j;
    for (i = 1; i <= la; i++) {
      var kini = [i];
      for (j = 1; j <= lb; j++) {
        kini[j] = Math.min(sebelum[j] + 1, kini[j - 1] + 1, sebelum[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      sebelum = kini;
    }
    return 1 - sebelum[lb] / Math.max(la, lb);
  }

  /** Judul siswa cocok dengan judul contoh: mirip, atau salah satu memuat yang lain. */
  function judulCocok(a, b) {
    if (!a || !b) return false;
    if (mirip(a, b) >= 0.6) return true;
    var pendek = a.length < b.length ? a : b, panjang = a.length < b.length ? b : a;
    return pendek.length >= 3 && panjang.indexOf(pendek) >= 0;
  }

  function labelDari(teks) {
    var i = teks.indexOf(':');
    return i > 0 && i <= 40 ? teks.slice(0, i).trim() : null;
  }

  // ---------------------------------------------------------------
  //  Kunci: daftar indikator
  // ---------------------------------------------------------------
  var NAMA_JENIS = { p: '<p>', ul: '<ul>', ol: '<ol>' };
  var cacheKunci = { kode: null };

  function siapkanKunci(kodeKunci) {
    if (cacheKunci.kode === kodeKunci) return cacheKunci;
    var bagianK = bagiBagian(kodeKunci).bagian.filter(function (b) { return b.judul; });
    var ind = [];
    function tambah(aspek, deskripsi, unit, fn) { ind.push({ aspekId: aspek, deskripsi: deskripsi, unit: unit, fn: fn }); }

    // A. Kelengkapan: tiap bagian (judul + isi), tulisan bebas
    bagianK.forEach(function (b, k) {
      tambah('A', 'Bagian "' + b.judulAsli + '" ada (judul + isi)', 1, function (X) {
        var p = X.pasangan[k];
        var isi = p ? p.isi : (k === 0 ? X.S[0].isi : '');
        return ((p ? 1 : 0) + (isi.replace(/\s/g, '').length >= 2 ? 1 : 0)) / 2;
      });
    });

    // B. Struktur dokumen
    tambah('B', '<!DOCTYPE html> di baris paling awal', 1, function (X) { return X.st.doctype ? 1 : 0; });
    tambah('B', '<html> membungkus halaman dan ditutup', 1, function (X) { return X.st.html ? 1 : 0; });
    tambah('B', '<head> berisi <title>, ditutup', 1, function (X) { return X.st.head ? 1 : 0; });
    tambah('B', 'Semua isi halaman (termasuk <h1>) berada di dalam <body>', 2, function (X) { return X.st.body ? 1 : 0; });
    tambah('B', 'Semua tag ditutup dengan benar', 3, function (X) { return X.st.tutup; });

    // C. Tag sesuai contoh, per bagian
    bagianK.forEach(function (b, k) {
      var blokK = b.blok.filter(function (x) { return x.jenis; });
      var ket = '<' + b.tag + '>' + blokK.map(function (x) { return ' + ' + NAMA_JENIS[x.jenis] + (x.item ? ' ' + x.item.length + ' item' : ''); }).join('');
      tambah('C', 'Bagian "' + b.judulAsli + '" memakai ' + ket, 1, function (X) {
        var p = X.pasangan[k];
        if (!p) return 0;
        var cek = [p.tag === b.tag ? 1 : 0];
        blokK.forEach(function (bk, n) {
          var bs = p.blok.filter(function (x) { return x.jenis === bk.jenis; })[0];
          cek.push(bs ? 1 : 0);
          if (bk.item) cek.push(bs && bs.item.length === bk.item.length ? 1 : 0);
        });
        return cek.reduce(function (s, x) { return s + x; }, 0) / cek.length;
      });
    });

    // D. Format teks per bagian dan jenis
    bagianK.forEach(function (b, k) {
      var hitung = {};
      b.format.forEach(function (f) { hitung[f] = (hitung[f] || 0) + 1; });
      Object.keys(hitung).forEach(function (jenis) {
        var n = hitung[jenis];
        tambah('D', 'Teks ' + jenis + ' di bagian "' + b.judulAsli + '" (' + n + '×)', n >= 3 ? 3 : 1, function (X) {
          var p = X.pasangan[k];
          if (!p) return 0;
          var m = p.format.filter(function (f) { return f === jenis; }).length;
          return Math.min(m, n) / n;
        });
      });
    });

    // E. Tulisan judul bagian & label Data Diri
    tambah('E', 'Tulisan judul bagian sama dengan contoh', 1, function (X) {
      return bagianK.reduce(function (s, b, k) { var p = X.pasangan[k]; return s + (p ? mirip(b.judul, p.judul) : 0); }, 0) / bagianK.length;
    });
    var bagLabel = -1, labelK = [];
    bagianK.forEach(function (b, k) {
      if (bagLabel >= 0) return;
      b.blok.forEach(function (x) {
        if (bagLabel >= 0 || !x.item) return;
        var lab = x.item.map(labelDari).filter(Boolean);
        if (lab.length >= x.item.length / 2) { bagLabel = k; labelK = lab; }
      });
    });
    if (bagLabel >= 0) {
      tambah('E', 'Tulisan label "' + bagianK[bagLabel].judulAsli + '" sama dengan contoh (' + labelK.slice(0, 2).join(', ') + ', …)', 1, function (X) {
        var p = X.pasangan[bagLabel];
        if (!p) return 0;
        var labS = [];
        p.blok.forEach(function (x) { if (x.item) x.item.forEach(function (t) { var l = labelDari(t); if (l) labS.push(l); }); });
        var dipakai = [];
        return labelK.reduce(function (s, lk) {
          var terbaik = 0, idx = -1;
          labS.forEach(function (ls, i) { if (dipakai[i]) return; var m = mirip(lk, ls); if (m > terbaik) { terbaik = m; idx = i; } });
          if (idx >= 0) dipakai[idx] = true;
          return s + terbaik;
        }, 0) / labelK.length;
      });
    }

    // Bagi bobot aspek ke indikator sesuai unit, beri kode A1, A2, …
    ASPEK.forEach(function (a) {
      var milik = ind.filter(function (d) { return d.aspekId === a.id; });
      var tot = milik.reduce(function (s, d) { return s + d.unit; }, 0);
      milik.forEach(function (d, i) { d.kode = a.id + (i + 1); d.maks = Math.round(a.bobot * d.unit / tot * 100) / 100; d.maksPersis = a.bobot * d.unit / tot; });
    });
    cacheKunci = { kode: kodeKunci, bagian: bagianK, aspek: ASPEK, indikator: ind };
    return cacheKunci;
  }

  function daftarIndikator(kodeKunci) {
    return siapkanKunci(kodeKunci).indikator.map(function (d) {
      var a = ASPEK.filter(function (x) { return x.id === d.aspekId; })[0];
      return { kode: d.kode, aspekId: d.aspekId, aspek: a.nama, deskripsi: d.deskripsi, maks: d.maks };
    });
  }

  // ---------------------------------------------------------------
  //  Penilaian
  // ---------------------------------------------------------------
  function nilaiKode(kodeSiswa, kodeKunci) {
    var K = siapkanKunci(kodeKunci);
    var hasilS = bagiBagian(kodeSiswa), S = hasilS.bagian;
    var judulS = S.filter(function (b) { return b.judul; });
    var dipakai = [];
    // 1) cocokkan menurut judul yang mirip, 2) sisanya menurut urutan
    var pasangan = K.bagian.map(function (bk) {
      for (var i = 0; i < judulS.length; i++) {
        if (!dipakai[i] && judulCocok(bk.judul, judulS[i].judul)) { dipakai[i] = true; return judulS[i]; }
      }
      return null;
    }).map(function (p, k) {
      if (p) return p;
      if (judulS[k] && !dipakai[k]) { dipakai[k] = true; return judulS[k]; }
      return null;
    });
    var X = { S: S, pasangan: pasangan, st: cekStruktur(hasilS.info) };

    var hasilInd = K.indikator.map(function (d) {
      return { kode: d.kode, aspekId: d.aspekId, deskripsi: d.deskripsi, maks: d.maks, maksPersis: d.maksPersis, porsi: Math.max(0, Math.min(1, d.fn(X))) };
    });
    // Poin struktur, tag, format, dan tulisan sebanding dengan kelengkapan bagian
    var indA = hasilInd.filter(function (i) { return i.aspekId === 'A'; });
    var lengkap = indA.reduce(function (s, i) { return s + i.porsi; }, 0) / (indA.length || 1);
    hasilInd.forEach(function (i) {
      i.porsiMentah = i.porsi;
      if (i.aspekId !== 'A') i.porsi *= lengkap;
      i.skor = Math.round(i.porsi * i.maks * 100) / 100;
    });

    var aspek = ASPEK.map(function (a) {
      var skor = hasilInd.filter(function (i) { return i.aspekId === a.id; }).reduce(function (s, i) { return s + i.porsi * i.maksPersis; }, 0);
      return { kode: a.id, bagian: a.nama, skor: Math.round(skor * 10) / 10, maks: a.bobot };
    });
    var total = hasilInd.reduce(function (s, i) { return s + i.porsi * i.maksPersis; }, 0);
    var nilai = Math.round(total);

    var catatan = hasilInd.filter(function (i) { return i.porsiMentah < 0.999; })
      .map(function (i) { return i.kode + ' kurang: ' + i.deskripsi; });

    return {
      nilai: nilai, aspek: aspek,
      indikator: hasilInd.map(function (i) { return { kode: i.kode, deskripsi: i.deskripsi, skor: i.skor, maks: i.maks }; }),
      catatan: catatan
    };
  }

  return { simpan: simpan, rekap: rekap, nilaiKode: nilaiKode, daftarIndikator: daftarIndikator, nilaiUlang: nilaiUlang };
})();

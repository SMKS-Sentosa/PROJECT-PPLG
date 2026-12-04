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
 *  PENILAIAN BERBASIS INDIKATOR
 *  Indikator disusun otomatis dari kunci jawaban (KUNCI_UJIAN_HTML).
 *  Siswa MENGGANTI data contoh dengan data pribadi, maka yang dicocokkan
 *  teksnya hanya judul (heading), title, dan label Data Diri; isi data
 *  dinilai dari struktur, jumlah item, dan letak format teks. Jalankan ujianHTML_daftarIndikator() untuk melihat
 *  daftar lengkap beserta skor maksimalnya.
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

/**
 * Jalankan dari editor Apps Script: menilai kunci terhadap dirinya sendiri.
 * Hasil wajar 94: semua indikator penuh kecuali E5, karena kunci memakai data contoh (bukan data pribadi).
 */
function ujianHTML_coba() {
  var h = UJIAN_HTML.nilaiKode(KUNCI_UJIAN_HTML, KUNCI_UJIAN_HTML);
  Logger.log('Nilai: ' + h.nilai);
  h.indikator.forEach(function (i) { Logger.log(i.kode + ' ' + i.deskripsi + ': ' + i.skor + '/' + i.maks); });
}

/** Jalankan dari editor Apps Script: menampilkan daftar indikator penilaian. */
function ujianHTML_daftarIndikator() {
  UJIAN_HTML.daftarIndikator(KUNCI_UJIAN_HTML).forEach(function (i) {
    Logger.log(i.kode + ' | ' + i.aspek + ' | ' + i.deskripsi + ' | ' + i.maks);
  });
}

var UJIAN_HTML = (function () {

  var NAMA_LEMBAR = 'Ujian HTML';
  var JUDUL_HALAMAN = 'Biodata Siswa';   // isi <title> yang diharapkan

  // Bobot tiap aspek (total 100). Bobot dibagi ke indikator di dalam aspek itu.
  var ASPEK = [
    { id: 'A', nama: 'Struktur dasar HTML', bobot: 20 },
    { id: 'B', nama: 'Heading', bobot: 15 },
    { id: 'C', nama: 'Paragraf', bobot: 10 },
    { id: 'D', nama: 'Jenis list', bobot: 12 },
    { id: 'E', nama: 'Isi list', bobot: 18 },
    { id: 'F', nama: 'Format teks', bobot: 15 },
    { id: 'G', nama: 'Penulisan tag', bobot: 10 }
  ];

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
      var baris = [new Date(), String(data.nama || '').slice(0, 80), String(data.kelas || '').slice(0, 30), hasil.nilai];
      hasil.aspek.forEach(function (a) { baris.push(a.skor); });
      var rincian = hasil.indikator.map(function (i) { return i.kode + ' ' + i.skor + '/' + i.maks; }).join('; ');
      // Tanda petik di depan kode supaya tidak pernah dianggap rumus oleh Sheet
      baris.push(durasi, rincian, hasil.catatan.join('; '), "'" + kode);
      lembar.appendRow(baris);

      // Siswa hanya menerima nilai akhir; rincian indikator hanya untuk guru di Sheet
      return balasJSON({ ok: true, nilai: hasil.nilai });
    } catch (err) {
      return balasJSON({ ok: false, error: String(err && err.message || err) });
    } finally {
      try { lock.releaseLock(); } catch (x) {}
    }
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
      var lembar = ss.getSheetByName(NAMA_LEMBAR);
      var baris = lembar && lembar.getLastRow() > 1
        ? lembar.getRange(2, 1, lembar.getLastRow() - 1, lembar.getLastColumn()).getValues() : [];
      var nA = ASPEK.length;
      var rows = baris.map(function (r) {
        var aspek = {};
        ASPEK.forEach(function (a, i) { aspek[a.id] = Number(r[4 + i]) || 0; });
        var indikator = {};
        String(r[5 + nA] || '').split(';').forEach(function (x) {
          var m = x.trim().match(/^([A-Z]\d+)\s+([\d.]+)\/([\d.]+)$/);
          if (m) indikator[m[1]] = Number(m[2]);
        });
        var kode = String(r[7 + nA] || '');
        if (kode.charAt(0) === "'") kode = kode.slice(1);
        return {
          waktu: Object.prototype.toString.call(r[0]) === '[object Date]' ? r[0].toISOString() : String(r[0]),
          nama: String(r[1]), kelas: String(r[2]), nilai: Number(r[3]) || 0,
          aspek: aspek, durasi: r[4 + nA] === '' ? null : Number(r[4 + nA]),
          indikator: indikator, catatan: String(r[6 + nA] || ''), kode: kode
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

  function ambilLembar() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var lembar = ss.getSheetByName(NAMA_LEMBAR);
    if (!lembar) {
      lembar = ss.insertSheet(NAMA_LEMBAR);
      var judul = ['Waktu Kumpul', 'Nama', 'Kelas', 'Nilai'];
      ASPEK.forEach(function (a) { judul.push(a.id + '. ' + a.nama + ' (' + a.bobot + ')'); });
      judul.push('Durasi (menit)', 'Rincian Indikator', 'Catatan Kesalahan', 'Kode');
      lembar.appendRow(judul);
      lembar.getRange(1, 1, 1, judul.length).setFontWeight('bold').setBackground('#dbeafe');
      lembar.setFrozenRows(1);
    }
    return lembar;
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

  var JENIS_FORMAT = { strong: 'tebal', b: 'tebal', i: 'miring', em: 'miring', u: 'garis bawah' };

  /** Format teks (tebal/miring/garis bawah) di dalam sebuah node. */
  function formatDi(node) {
    var hasil = [];
    (function jalan(n) {
      (n.anak || []).forEach(function (a) {
        if (!a.tag) return;
        if (JENIS_FORMAT[a.tag]) hasil.push({ jenis: JENIS_FORMAT[a.tag], teks: rapikanTeks(teksDari(a)), asli: teksAsli(a) });
        jalan(a);
      });
    })(node);
    return hasil;
  }

  /** Pisahkan "Label: isi" pada item list. Label = teks sebelum titik dua pertama (maks. 40 huruf). */
  function pisahLabel(teks) {
    var i = teks.indexOf(':');
    if (i <= 0 || i > 40) return { label: null, nilai: teks };
    return { label: teks.slice(0, i + 1).trim(), nilai: teks.slice(i + 1).trim() };
  }

  /**
   * Ringkas dokumen menjadi: struktur dasar, daftar heading, dan "bagian".
   * Satu bagian = isi di bawah satu <h2> (bagian pertama = isi sebelum <h2> pertama).
   * Setiap blok (p / list) menyimpan teks dan format teks di dalamnya.
   */
  function ringkas(info) {
    var akar = info.akar;
    var body = cariTag(akar, 'body')[0] || akar;
    var R = { heading: [], bagian: [{ judul: null, blok: [] }], list: [] };

    (function jalan(node) {
      (node.anak || []).forEach(function (a) {
        if (!a.tag) return;
        var kini = R.bagian[R.bagian.length - 1];
        if (/^h[1-6]$/.test(a.tag)) {
          var teks = rapikanTeks(teksDari(a)), asli = teksAsli(a);
          R.heading.push({ tag: a.tag, teks: teks, asli: asli });
          if (a.tag === 'h2') R.bagian.push({ judul: teks, judulAsli: asli, blok: [] });
          return;
        }
        if (a.tag === 'p') {
          kini.blok.push({ jenis: 'p', teks: rapikanTeks(teksDari(a)), asli: teksAsli(a), format: formatDi(a) });
          return;
        }
        if (a.tag === 'ul' || a.tag === 'ol') {
          var item = cariTag(a, 'li').map(function (x) {
            var t = rapikanTeks(teksDari(x)), pl = pisahLabel(t), label = pl.label;
            return { teks: t, asli: teksAsli(x), label: label, nilai: pl.nilai, nilaiAsli: pisahLabel(teksAsli(x)).nilai, format: formatDi(x) };
          });
          var blok = { jenis: 'list', tag: a.tag, item: item, format: formatDi(a) };
          kini.blok.push(blok); R.list.push(blok);
          return;
        }
        jalan(a);
      });
    })(body);

    var head = cariTag(akar, 'head')[0];
    var title = head ? cariTag(head, 'title')[0] : null;
    var html = cariTag(akar, 'html')[0];
    R.struktur = {
      doctype: info.doctype,
      html: !!html && html.tertutup && !!cariTag(html, 'body').length,
      head: !!head && head.tertutup && !!title,
      title: !!title && rapikanTeks(teksDari(title)) === rapikanTeks(JUDUL_HALAMAN),
      body: body !== akar && body.tertutup && (body.anak || []).some(function (x) { return x.tag; })
    };
    return R;
  }

  // ---------------------------------------------------------------
  //  Kemiripan teks (toleransi salah ketik kecil)
  // ---------------------------------------------------------------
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

  /** Skor teks: persis/hampir persis = 1, sedikit salah ketik = 0.7, banyak salah = 0.4 */
  function skorTeks(a, b) { var s = mirip(a, b); return s >= 0.95 ? 1 : s >= 0.85 ? 0.7 : s >= 0.6 ? 0.4 : 0; }

  /** Pasangkan tiap unsur kunci dengan unsur siswa terbaik (tiap unsur siswa dipakai sekali). Hasil 0..1 */
  function pasangkan(kunci, siswa, skor) {
    var dipakai = [], total = 0;
    kunci.forEach(function (k) {
      var terbaik = 0, idx = -1;
      siswa.forEach(function (s, i) {
        if (dipakai[i]) return;
        var n = skor(k, s);
        if (n > terbaik) { terbaik = n; idx = i; }
      });
      if (idx >= 0) dipakai[idx] = true;
      total += terbaik;
    });
    return kunci.length ? total / kunci.length : 1;
  }

  /** Cari bagian siswa yang judulnya paling mirip dengan judul bagian kunci. */
  function cariBagian(S, judul) {
    if (judul === null) return S.bagian[0];
    var terbaik = null, nilai = 0.6;
    S.bagian.forEach(function (b) {
      if (b.judul === null) return;
      var m = mirip(judul, b.judul);
      if (m >= nilai) { nilai = m; terbaik = b; }
    });
    return terbaik;
  }

  /** List siswa untuk list kunci: di bagian (h2) yang sama; bila bagian tidak ada, list ke-n di halaman. */
  function cariList(S, judulBagian, urutan, urutanGlobal) {
    var bag = cariBagian(S, judulBagian);
    var calon = bag ? bag.blok.filter(function (b) { return b.jenis === 'list'; }) : [];
    if (calon[urutan]) return calon[urutan];
    return bag ? null : (S.list[urutanGlobal] || null);
  }

  /** Paragraf siswa di bagian yang sama (urutan ke-n), atau null. */
  function cariParagraf(S, judulBagian, urutan) {
    var bag = cariBagian(S, judulBagian);
    var p = bag ? bag.blok.filter(function (b) { return b.jenis === 'p'; }) : [];
    return p[urutan] || null;
  }

  function jumlahKata(t) { return t ? t.split(' ').filter(Boolean).length : 0; }

  function judulTampil(bag) { return bag.judul === null ? 'pembuka' : '"' + bag.judulAsli + '"'; }

  // ---------------------------------------------------------------
  //  Penyusunan indikator dari kunci jawaban
  // ---------------------------------------------------------------
  /**
   * Setiap indikator: { kode, aspek, deskripsi, unit, nilai(S, infoS) -> 0..1 }
   * unit = bobot relatif di dalam aspeknya.
   */
  function susunIndikator(K) {
    var daftar = [];
    function tambah(aspek, deskripsi, unit, fn) { daftar.push({ aspek: aspek, deskripsi: deskripsi, unit: unit, nilai: fn }); }

    // A. Struktur dasar
    tambah('A', '<!DOCTYPE html> ditulis di baris paling awal', 1, function (S) { return S.struktur.doctype ? 1 : 0; });
    tambah('A', '<html> membungkus seluruh halaman, ditutup dengan benar', 1, function (S) { return S.struktur.html ? 1 : 0; });
    tambah('A', '<head> berisi <title>, ditutup dengan benar', 1, function (S) { return S.struktur.head ? 1 : 0; });
    tambah('A', 'Isi <title> adalah "' + JUDUL_HALAMAN + '"', 1, function (S) { return S.struktur.title ? 1 : 0; });
    tambah('A', '<body> berisi seluruh isi halaman, ditutup dengan benar', 1, function (S) { return S.struktur.body ? 1 : 0; });

    // B. Heading: satu indikator per heading pada kunci
    K.heading.forEach(function (h) {
      tambah('B', 'Heading <' + h.tag + '> "' + h.asli + '"', 1, function (S) {
        var terbaik = 0;
        S.heading.forEach(function (s) { terbaik = Math.max(terbaik, skorTeks(h.teks, s.teks) * (s.tag === h.tag ? 1 : 0.5)); });
        return terbaik;
      });
    });

    // C, D, E, F: per bagian (paragraf dan list).
    // Siswa MENGGANTI data contoh dengan data pribadi, jadi isi data tidak dicocokkan
    // huruf per huruf. Yang dicocokkan teksnya hanya judul (heading) dan label Data Diri.
    var nGlobal = 0, dataContoh = [], formatLokasi = [], labelTebal = [];
    K.bagian.forEach(function (bag) {
      var nP = 0, nL = 0;
      bag.blok.forEach(function (blok) {
        if (blok.jenis === 'p') {
          var urutP = nP++;
          var minKata = Math.min(6, jumlahKata(blok.teks));
          tambah('C', 'Paragraf <p> bagian ' + judulTampil(bag) + ' ditulis (kalimat sendiri, min. ' + minKata + ' kata)', 1, function (S) {
            var p = cariParagraf(S, bag.judul, urutP);
            if (!p) return 0;
            return jumlahKata(p.teks) >= minKata ? 1 : jumlahKata(p.teks) > 0 ? 0.5 : 0;
          });
          if (bag.judul !== null) dataContoh.push({ teks: blok.teks, asli: blok.asli, cari: function (S) { var p = cariParagraf(S, bag.judul, urutP); return p ? [p.teks] : []; } });
          blok.format.forEach(function (f) { formatLokasi.push({ f: f, bag: bag, wadah: 'p', urut: urutP }); });
        } else {
          var urutL = nL++, urutG = nGlobal++;
          var nama = blok.tag === 'ul' ? '<ul> (bertitik)' : '<ol> (bernomor)';
          var berLabel = blok.item.filter(function (it) { return it.label; }).length >= blok.item.length / 2;
          tambah('D', 'Bagian ' + judulTampil(bag) + ' memakai ' + nama + ' dengan ' + blok.item.length + ' item', 1, function (S) {
            var l = cariList(S, bag.judul, urutL, urutG);
            if (!l) return 0;
            var n = l.tag === blok.tag ? 1 : 0;
            return l.item.length === blok.item.length ? n : n * 0.8;
          });
          if (berLabel) {
            tambah('E', 'Isi ' + blok.item.length + ' item bagian ' + judulTampil(bag) + ': label sama dengan contoh + data pribadi terisi', 1, function (S) {
              var l = cariList(S, bag.judul, urutL, urutG);
              if (!l) return 0;
              return pasangkan(blok.item, l.item, function (k, s) {
                if (!s.label) return 0;
                return skorTeks(k.label, s.label) * (s.nilai.length >= 1 ? 1 : 0.3);
              });
            });
            blok.item.forEach(function (it) {
              if (it.nilai) dataContoh.push({ teks: it.nilai, asli: it.nilaiAsli, cari: function (S) {
                var l = cariList(S, bag.judul, urutL, urutG);
                return l ? l.item.map(function (x) { return x.nilai; }) : [];
              } });
            });
          } else {
            tambah('E', 'Isi ' + blok.item.length + ' item bagian ' + judulTampil(bag) + ' terisi data pribadi', 1, function (S) {
              var l = cariList(S, bag.judul, urutL, urutG);
              if (!l) return 0;
              var terisi = l.item.filter(function (x) { return x.teks.length >= 2; }).length;
              return Math.min(terisi, blok.item.length) / blok.item.length;
            });
            blok.item.forEach(function (it) {
              dataContoh.push({ teks: it.teks, asli: it.asli, cari: function (S) {
                var l = cariList(S, bag.judul, urutL, urutG);
                return l ? l.item.map(function (x) { return x.teks; }) : [];
              } });
            });
          }
          blok.item.forEach(function (it) {
            it.format.forEach(function (f) {
              if (it.label && f.teks === it.label) labelTebal.push({ f: f, bag: bag, urutL: urutL, urutG: urutG });
              else formatLokasi.push({ f: f, bag: bag, wadah: 'list', urut: urutL, urutG: urutG });
            });
          });
        }
      });
    });

    // E. Data contoh harus diganti dengan data pribadi
    tambah('E', 'Data contoh sudah diganti dengan data pribadi (tidak menyalin "' + (dataContoh[0] ? dataContoh[0].asli : '') + '", dst.)', 2, function (S) {
      if (!dataContoh.length) return 1;
      var diganti = 0, ada = 0;
      dataContoh.forEach(function (d) {
        var calon = d.cari(S).filter(function (x) { return x && x.length >= 2; });
        if (!calon.length) return;
        ada++;
        var sama = calon.some(function (x) { return mirip(d.teks, x) >= 0.9; });
        if (!sama) diganti++;
      });
      // Sebagian data boleh sama dengan contoh (mis. sekolah, agama, kelas). Penuh bila >= 60% sudah diganti.
      return ada ? Math.min(1, (diganti / dataContoh.length) / 0.6) : 0;
    });
    daftar[daftar.length - 1].bukanIsi = true;   // tidak ikut menghitung kelengkapan isi

    // F. Format teks: label Data Diri tebal (teks dicocokkan) + format lain per lokasi
    if (labelTebal.length) {
      var bagLabel = labelTebal[0].bag;
      tambah('F', 'Label bagian ' + judulTampil(bagLabel) + ' dicetak tebal (' + labelTebal.length + ' label: "' +
        labelTebal.slice(0, 2).map(function (x) { return x.f.asli; }).join('", "') + '", …)', 3, function (S) {
        var l = cariList(S, bagLabel.judul, labelTebal[0].urutL, labelTebal[0].urutG);
        if (!l) return 0;
        var siswa = [];
        l.item.forEach(function (x) { x.format.forEach(function (f) { if (f.jenis === 'tebal' && x.label && f.teks === x.label) siswa.push(f.teks); }); });
        return pasangkan(labelTebal.map(function (x) { return x.f.teks; }), siswa, skorTeks);
      });
    }
    // Kelompokkan format lain per (jenis, bagian, wadah)
    var grup = {};
    formatLokasi.forEach(function (x) {
      var k = x.f.jenis + '|' + x.bag.judul + '|' + x.wadah + '|' + x.urut;
      (grup[k] = grup[k] || { jenis: x.f.jenis, bag: x.bag, wadah: x.wadah, urut: x.urut, urutG: x.urutG, contoh: [] }).contoh.push(x.f.asli);
    });
    Object.keys(grup).forEach(function (k) {
      var g = grup[k];
      var tag = g.jenis === 'tebal' ? '<strong>' : g.jenis === 'miring' ? '<i>' : '<u>';
      var tempat = (g.wadah === 'p' ? 'paragraf' : 'list') + ' bagian ' + judulTampil(g.bag);
      tambah('F', 'Teks ' + g.jenis + ' ' + tag + ' di ' + tempat + ' (seperti "' + g.contoh.join('", "') + '" pada contoh)', 1, function (S) {
        var wadah = g.wadah === 'p' ? cariParagraf(S, g.bag.judul, g.urut) : cariList(S, g.bag.judul, g.urut, g.urutG);
        if (!wadah) return 0;
        var semua = g.wadah === 'p' ? wadah.format : [].concat.apply([], wadah.item.map(function (it) {
          return it.format.filter(function (f) { return !(it.label && f.teks === it.label); });
        }));
        var jml = semua.filter(function (f) { return f.jenis === g.jenis && f.teks.length > 0; }).length;
        return Math.min(jml, g.contoh.length) / g.contoh.length;
      });
    });

    // G. Penulisan tag (dikalikan kelengkapan isi, lihat nilaiKode)
    tambah('G', 'Semua tag ditutup dan bersarang dengan benar (−1 per kesalahan)', 6, function (S, info) {
      return Math.max(0, 1 - info.jumlahTidakDitutup / 6);
    });
    tambah('G', 'Tidak ada salah ketik nama tag (tag dikenal HTML)', 2, function (S, info) {
      return Math.max(0, 1 - info.tidakDikenal.length * 0.5);
    });
    var urutanKunci = K.heading.filter(function (h) { return h.tag === 'h2'; }).map(function (h) { return h.teks; });
    tambah('G', 'Urutan bagian sama dengan contoh', 2, function (S) {
      var urutanSiswa = S.heading.filter(function (h) { return h.tag === 'h2'; }).map(function (h) { return h.teks; });
      // Panjang urutan bersama terpanjang (LCS) dibanding jumlah bagian pada kunci
      var t = [];
      for (var i = 0; i <= urutanKunci.length; i++) { t[i] = []; for (var j = 0; j <= urutanSiswa.length; j++) t[i][j] = 0; }
      for (i = 1; i <= urutanKunci.length; i++) for (j = 1; j <= urutanSiswa.length; j++) {
        t[i][j] = mirip(urutanKunci[i - 1], urutanSiswa[j - 1]) >= 0.85 ? t[i - 1][j - 1] + 1 : Math.max(t[i - 1][j], t[i][j - 1]);
      }
      return urutanKunci.length ? t[urutanKunci.length][urutanSiswa.length] / urutanKunci.length : 1;
    });

    // Bagi bobot aspek ke indikator sesuai unit, beri kode A1, A2, …
    ASPEK.forEach(function (a) {
      var milik = daftar.filter(function (d) { return d.aspek === a.id; });
      var totalUnit = milik.reduce(function (s, d) { return s + d.unit; }, 0);
      milik.forEach(function (d, i) { d.kode = a.id + (i + 1); d.maks = Math.round(a.bobot * d.unit / totalUnit * 100) / 100; });
    });
    return daftar;
  }

  var cacheKunci = { kode: null, K: null, indikator: null };
  function siapkanKunci(kodeKunci) {
    if (cacheKunci.kode !== kodeKunci) {
      var K = ringkas(bacaHTML(kodeKunci));
      cacheKunci = { kode: kodeKunci, K: K, indikator: susunIndikator(K) };
    }
    return cacheKunci;
  }

  function daftarIndikator(kodeKunci) {
    return siapkanKunci(kodeKunci).indikator.map(function (d) {
      var a = ASPEK.filter(function (x) { return x.id === d.aspek; })[0];
      return { kode: d.kode, aspekId: a.id, aspek: a.nama, deskripsi: d.deskripsi, maks: d.maks };
    });
  }

  // ---------------------------------------------------------------
  //  Penilaian
  // ---------------------------------------------------------------
  function nilaiKode(kodeSiswa, kodeKunci) {
    var siap = siapkanKunci(kodeKunci);
    var infoS = bacaHTML(kodeSiswa);
    var S = ringkas(infoS);

    var hasilInd = siap.indikator.map(function (d) {
      return { kode: d.kode, aspek: d.aspek, deskripsi: d.deskripsi, maks: d.maks, bukanIsi: !!d.bukanIsi, porsi: Math.max(0, Math.min(1, d.nilai(S, infoS))) };
    });

    // Poin penulisan tag sebanding dengan kelengkapan isi (heading, paragraf, isi list)
    function rata(id) {
      var m = hasilInd.filter(function (i) { return i.aspek === id && !i.bukanIsi; });
      var tot = m.reduce(function (s, i) { return s + i.maks; }, 0);
      return tot ? m.reduce(function (s, i) { return s + i.porsi * i.maks; }, 0) / tot : 1;
    }
    var kelengkapan = (rata('B') + rata('C') + rata('E')) / 3;
    hasilInd.forEach(function (i) {
      i.porsiMentah = i.porsi;
      if (i.aspek === 'G') i.porsi *= kelengkapan;
      i.skor = Math.round(i.porsi * i.maks * 10) / 10;
    });

    var aspek = ASPEK.map(function (a) {
      var skor = hasilInd.filter(function (i) { return i.aspek === a.id; }).reduce(function (s, i) { return s + i.porsi * i.maks; }, 0);
      return { kode: a.id, bagian: a.nama, skor: Math.round(skor * 10) / 10, maks: a.bobot };
    });
    var nilai = Math.round(aspek.reduce(function (s, a) { return s + a.skor; }, 0));

    var catatan = hasilInd.filter(function (i) { return i.porsiMentah < 0.999; })
      .map(function (i) { return i.kode + ' kurang: ' + i.deskripsi; })
      .concat(infoS.tidakDitutup.map(function (x) { return 'Tag ' + x; }))
      .concat(infoS.tidakDikenal.map(function (x) { return 'Tag tidak dikenal ' + x; }));

    return {
      nilai: nilai,
      aspek: aspek,
      indikator: hasilInd.map(function (i) { return { kode: i.kode, deskripsi: i.deskripsi, skor: i.skor, maks: i.maks }; }),
      catatan: catatan
    };
  }

  return { simpan: simpan, rekap: rekap, nilaiKode: nilaiKode, daftarIndikator: daftarIndikator };
})();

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
 *  PENILAIAN: KEBERADAAN BAGIAN
 *  Halaman contoh (KUNCI_UJIAN_HTML) dibagi menjadi bagian-bagian menurut
 *  judulnya (heading): Biodata Siswa, Data Diri, Hobi, Keahlian,
 *  Riwayat Pendidikan, Cita-cita = 6 bagian. Nilai maksimal NILAI_MAKS (85),
 *  dibagi rata ke tiap bagian.
 *  Sebuah bagian dibenarkan bila di halaman siswa ADA judulnya dan ADA
 *  isinya. Tulisan, tag, dan format tidak harus sama dengan contoh.
 *  Judul siswa dicocokkan dengan judul contoh yang mirip; bila siswa
 *  memakai judul lain, dicocokkan menurut urutannya.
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

/** Jalankan dari editor Apps Script: menilai kunci terhadap dirinya sendiri. Hasil wajar 85 (NILAI_MAKS). */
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
  var NILAI_MAKS = 85;   // nilai tertinggi bila semua bagian ada (bobot dibagi rata ke tiap bagian)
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
      var ASPEK = siapkanKunci(KUNCI_UJIAN_HTML).aspek, nA = ASPEK.length;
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
    siapkanKunci(KUNCI_UJIAN_HTML).aspek.forEach(function (a) { j.push(a.id + '. ' + a.nama + ' (' + a.bobot + ')'); });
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
  //  Pembagian halaman menjadi bagian (judul + isi)
  // ---------------------------------------------------------------
  var LEWATI = ['head', 'title', 'style', 'script', 'meta', 'link'];

  /** Hasil: [{ judul, judulAsli, tag, isi }]. Bagian pertama = isi sebelum judul pertama (judul null). */
  function bagiBagian(html) {
    var info = bacaHTML(html);
    // Seluruh dokumen dibaca (bukan hanya <body>), karena browser tetap menampilkan
    // judul/teks yang ditulis siswa di luar <body>. Isi <head> tetap dilewati.
    var body = info.akar;
    var bagian = [{ judul: null, judulAsli: '', tag: null, isi: '' }];
    (function jalan(node) {
      (node.anak || []).forEach(function (a) {
        if (a.teks !== undefined) { bagian[bagian.length - 1].isi += ' ' + a.teks; return; }
        if (LEWATI.indexOf(a.tag) >= 0) return;
        if (/^h[1-6]$/.test(a.tag)) {
          var asli = teksAsli(a);
          if (asli) bagian.push({ judul: rapikanTeks(asli), judulAsli: asli, tag: a.tag, isi: '' });
          return;
        }
        if (a.tag === 'br') { bagian[bagian.length - 1].isi += ' '; return; }
        jalan(a);
      });
    })(body);
    bagian.forEach(function (b) { b.isi = rapikanTeks(b.isi); });
    return bagian;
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

  // ---------------------------------------------------------------
  //  Kunci: daftar bagian, aspek (1 per bagian) dan indikator (judul + isi)
  // ---------------------------------------------------------------
  var cacheKunci = { kode: null };
  function siapkanKunci(kodeKunci) {
    if (cacheKunci.kode === kodeKunci) return cacheKunci;
    var bagianK = bagiBagian(kodeKunci).filter(function (b) { return b.judul; });
    var bobot = Math.round(NILAI_MAKS / bagianK.length * 100) / 100;
    var aspek = [], indikator = [];
    bagianK.forEach(function (b, i) {
      var id = String.fromCharCode(65 + i);
      aspek.push({ id: id, nama: b.judulAsli, bobot: bobot });
      indikator.push({ kode: id + '1', aspekId: id, aspek: b.judulAsli, deskripsi: 'Judul bagian "' + b.judulAsli + '" ada (tulisan bebas)', maks: Math.round(bobot / 2 * 100) / 100 });
      indikator.push({ kode: id + '2', aspekId: id, aspek: b.judulAsli, deskripsi: 'Isi bagian "' + b.judulAsli + '" ada', maks: Math.round(bobot / 2 * 100) / 100 });
    });
    cacheKunci = { kode: kodeKunci, bagian: bagianK, aspek: aspek, indikator: indikator };
    return cacheKunci;
  }

  function daftarIndikator(kodeKunci) {
    return siapkanKunci(kodeKunci).indikator.map(function (d) {
      return { kode: d.kode, aspekId: d.aspekId, aspek: d.aspek, deskripsi: d.deskripsi, maks: d.maks };
    });
  }

  // ---------------------------------------------------------------
  //  Penilaian
  // ---------------------------------------------------------------
  function nilaiKode(kodeSiswa, kodeKunci) {
    var K = siapkanKunci(kodeKunci);
    var S = bagiBagian(kodeSiswa);
    var judulS = S.filter(function (b) { return b.judul; });
    var dipakai = [];

    // 1) cocokkan menurut judul yang mirip
    var pasangan = K.bagian.map(function (bk) {
      for (var i = 0; i < judulS.length; i++) {
        if (!dipakai[i] && judulCocok(bk.judul, judulS[i].judul)) { dipakai[i] = true; return judulS[i]; }
      }
      return null;
    });
    // 2) bagian yang belum cocok: pakai judul siswa yang belum terpakai menurut urutan
    pasangan = pasangan.map(function (p, k) {
      if (p) return p;
      if (judulS[k] && !dipakai[k]) { dipakai[k] = true; return judulS[k]; }
      return null;
    });

    var hasilInd = [], catatan = [];
    var aspek = K.bagian.map(function (bk, k) {
      var a = K.aspek[k], p = pasangan[k];
      var adaJudul = !!p;
      var isi = p ? p.isi : (k === 0 ? S[0].isi : '');   // tanpa judul, isi pembuka tetap dihitung
      var adaIsi = isi.replace(/\s/g, '').length >= 2;
      var i1 = K.indikator[2 * k], i2 = K.indikator[2 * k + 1];
      hasilInd.push({ kode: i1.kode, deskripsi: i1.deskripsi, maks: i1.maks, skor: adaJudul ? i1.maks : 0 });
      hasilInd.push({ kode: i2.kode, deskripsi: i2.deskripsi, maks: i2.maks, skor: adaIsi ? i2.maks : 0 });
      if (!adaJudul && !adaIsi) catatan.push('Bagian "' + bk.judulAsli + '" tidak ada');
      else if (!adaJudul) catatan.push('Judul bagian "' + bk.judulAsli + '" tidak ada');
      else if (!adaIsi) catatan.push('Isi bagian "' + bk.judulAsli + '" kosong');
      var skor = a.bobot * ((adaJudul ? 1 : 0) + (adaIsi ? 1 : 0)) / 2;
      return { kode: a.id, bagian: a.nama, skor: Math.round(skor * 100) / 100, maks: a.bobot };
    });
    var total = aspek.reduce(function (s, a) { return s + a.skor; }, 0);
    var nilai = Math.min(NILAI_MAKS, Math.round(total));

    return { nilai: nilai, aspek: aspek, indikator: hasilInd, catatan: catatan };
  }

  return { simpan: simpan, rekap: rekap, nilaiKode: nilaiKode, daftarIndikator: daftarIndikator, nilaiUlang: nilaiUlang };
})();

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
 *  Semua nama di file ini diberi awalan / dibungkus agar tidak
 *  bentrok dengan fungsi di Code.gs MPI.
 * ================================================================
 */

/** Dipanggil dari doPost MPI. Mengembalikan balasan, atau null bila bukan kiriman ujian HTML. */
function ujianHTML_tangani(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); } catch (x) { return null; }
  if (!data || data.action !== 'ujianHTML') return null;
  return UJIAN_HTML.simpan(data);
}

/** Jalankan dari editor Apps Script untuk mencoba penilaian (harus 100). */
function ujianHTML_coba() {
  Logger.log(JSON.stringify(UJIAN_HTML.nilaiKode(KUNCI_UJIAN_HTML, KUNCI_UJIAN_HTML), null, 2));
}

var UJIAN_HTML = (function () {

  var NAMA_LEMBAR = 'Ujian HTML';
  var JUDUL_HALAMAN = 'Biodata Siswa';   // isi <title> yang diharapkan

  // Bobot tiap bagian penilaian (total 100)
  var BOBOT = {
    struktur: 20,   // doctype, html, head, title, body
    heading: 15,    // h1 dan h2
    paragraf: 10,   // p
    jenisList: 10,  // ul / ol yang tepat
    isiList: 20,    // li beserta teksnya
    format: 15,     // strong/b, i/em, u
    penulisan: 10   // tag ditutup & bersarang dengan benar
  };

  var LABEL = {
    struktur: 'Struktur dasar HTML',
    heading: 'Heading (h1, h2)',
    paragraf: 'Paragraf (p)',
    jenisList: 'Jenis list (ul / ol)',
    isiList: 'Isi list (li)',
    format: 'Format teks (strong, i, u)',
    penulisan: 'Penulisan tag'
  };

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
      hasil.rincian.forEach(function (r) { baris.push(r.skor); });
      // Tanda petik di depan kode supaya tidak pernah dianggap rumus oleh Sheet
      baris.push(durasi, hasil.catatan.join('; '), "'" + kode);
      lembar.appendRow(baris);

      return balasJSON({ ok: true, nilai: hasil.nilai, rincian: hasil.rincian });
    } catch (err) {
      return balasJSON({ ok: false, error: String(err && err.message || err) });
    } finally {
      try { lock.releaseLock(); } catch (x) {}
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
      Object.keys(BOBOT).forEach(function (k) { judul.push(LABEL[k] + ' (' + BOBOT[k] + ')'); });
      judul.push('Durasi (menit)', 'Catatan Kesalahan', 'Kode');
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
    var info = { doctype: false, kesalahan: [] };
    var re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>|[^<]+|</gi;
    var m;
    while ((m = re.exec(html))) {
      var t = m[0];
      if (/^<!--/.test(t)) continue;
      if (/^<!doctype/i.test(t)) { info.doctype = /^<!doctype\s+html\s*>$/i.test(t.trim()); continue; }
      var atas = tumpukan[tumpukan.length - 1];
      if (m[1]) {
        var nama = m[1].toLowerCase();
        if (TAG_DIKENAL.indexOf(nama) < 0) info.kesalahan.push('Tag <' + m[1] + '> tidak dikenal');
        if (t.charAt(1) === '/') {
          var idx = -1;
          for (var i = tumpukan.length - 1; i > 0; i--) if (tumpukan[i].tag === nama) { idx = i; break; }
          if (idx < 0) { info.kesalahan.push('Tag penutup </' + nama + '> tanpa pembuka'); continue; }
          for (var j = tumpukan.length - 1; j > idx; j--) {
            info.kesalahan.push('Tag <' + tumpukan[j].tag + '> tidak ditutup');
          }
          tumpukan[idx].tertutup = true;
          tumpukan.length = idx;
        } else {
          // Tutup otomatis seperti browser: <li> baru menutup <li> sebelumnya,
          // tag blok baru menutup <p> yang masih terbuka (tetap dicatat sebagai kesalahan).
          var tutupDulu = nama === 'li' ? ['li'] : /^(h[1-6]|p|ul|ol|div)$/.test(nama) ? ['p'] : [];
          if (tutupDulu.indexOf(atas.tag) >= 0) {
            info.kesalahan.push('Tag <' + atas.tag + '> tidak ditutup');
            atas.tertutup = false;
            tumpukan.pop();
            atas = tumpukan[tumpukan.length - 1];
          }
          var el = { tag: nama, anak: [], tertutup: false, induk: atas };
          atas.anak.push(el);
          if (TAG_TUNGGAL.indexOf(nama) >= 0 || /\/>$/.test(t)) el.tertutup = true;
          else tumpukan.push(el);
        }
      } else {
        atas.anak.push({ teks: t });
      }
    }
    for (var k = tumpukan.length - 1; k > 0; k--) info.kesalahan.push('Tag <' + tumpukan[k].tag + '> tidak ditutup');
    info.akar = akar;
    return info;
  }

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

  var JENIS_FORMAT = { strong: 'tebal', b: 'tebal', i: 'miring', em: 'miring', u: 'garis bawah' };

  /** Ambil semua unsur yang dinilai dari sebuah dokumen. */
  function ambilUnsur(info) {
    var akar = info.akar;
    var body = cariTag(akar, 'body')[0] || akar;
    var u = { heading: [], paragraf: [], list: [], li: [], format: [] };

    (function jalan(node) {
      (node.anak || []).forEach(function (a) {
        if (!a.tag) return;
        if (/^h[1-6]$/.test(a.tag)) u.heading.push({ tag: a.tag, teks: rapikanTeks(teksDari(a)) });
        else if (a.tag === 'p') u.paragraf.push({ teks: rapikanTeks(teksDari(a)) });
        else if (a.tag === 'ul' || a.tag === 'ol') {
          var item = (a.anak || []).filter(function (x) { return x.tag === 'li'; })
            .map(function (x) { return rapikanTeks(teksDari(x)); });
          u.list.push({ tag: a.tag, item: item });
        } else if (a.tag === 'li') {
          var p = a.induk, jenis = '';
          while (p && !jenis) { if (p.tag === 'ul' || p.tag === 'ol') jenis = p.tag; p = p.induk; }
          u.li.push({ tag: jenis, teks: rapikanTeks(teksDari(a)) });
        } else if (JENIS_FORMAT[a.tag]) {
          u.format.push({ jenis: JENIS_FORMAT[a.tag], teks: rapikanTeks(teksDari(a)) });
        }
        jalan(a);
      });
    })(body);

    var head = cariTag(akar, 'head')[0];
    var title = head ? cariTag(head, 'title')[0] : null;
    var html = cariTag(akar, 'html')[0];
    u.struktur = {
      doctype: info.doctype,
      html: !!html && html.tertutup,
      head: !!head && head.tertutup && !!title,
      title: !!title && rapikanTeks(teksDari(title)) === rapikanTeks(JUDUL_HALAMAN),
      body: body !== akar && body.tertutup && (body.anak || []).some(function (x) { return x.tag; })
    };
    return u;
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

  /** Nilai teks: persis/hampir persis = 1, sedikit salah ketik = 0.7, banyak salah = 0.4 */
  function skorTeks(s) { return s >= 0.95 ? 1 : s >= 0.85 ? 0.7 : s >= 0.6 ? 0.4 : 0; }

  /** Pasangkan tiap unsur kunci dengan unsur siswa terbaik (tiap unsur siswa dipakai sekali). */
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

  // ---------------------------------------------------------------
  //  Penilaian
  // ---------------------------------------------------------------
  function nilaiKode(kodeSiswa, kodeKunci) {
    var infoS = bacaHTML(kodeSiswa), infoK = bacaHTML(kodeKunci);
    var S = ambilUnsur(infoS), K = ambilUnsur(infoK);
    var catatan = [];
    var porsi = {};

    // 1. Struktur dasar
    var st = S.struktur, cek = ['doctype', 'html', 'head', 'title', 'body'];
    var nama = { doctype: '<!DOCTYPE html>', html: '<html>', head: '<head> berisi <title>', title: 'isi <title> "' + JUDUL_HALAMAN + '"', body: '<body>' };
    porsi.struktur = cek.filter(function (c) { if (!st[c]) catatan.push('Kurang/salah: ' + nama[c]); return st[c]; }).length / cek.length;

    // 2. Heading
    porsi.heading = pasangkan(K.heading, S.heading, function (k, s) {
      var t = skorTeks(mirip(k.teks, s.teks));
      return s.tag === k.tag ? t : t * 0.5;
    });

    // 3. Paragraf
    porsi.paragraf = pasangkan(K.paragraf, S.paragraf, function (k, s) { return skorTeks(mirip(k.teks, s.teks)); });

    // 4. Jenis list: list siswa yang isinya paling cocok harus bertipe sama
    porsi.jenisList = pasangkan(K.list, S.list, function (k, s) {
      var cocok = pasangkan(k.item, s.item, function (a, b) { return mirip(a, b) >= 0.85 ? 1 : 0; });
      if (cocok < 0.5) return 0;
      var n = (s.tag === k.tag ? 1 : 0.2);
      return s.item.length === k.item.length ? n : n * 0.7;
    });

    // 5. Isi list
    porsi.isiList = pasangkan(K.li, S.li, function (k, s) {
      var t = skorTeks(mirip(k.teks, s.teks));
      return s.tag === k.tag ? t : t * 0.8;
    });

    // 6. Format teks
    porsi.format = pasangkan(K.format, S.format, function (k, s) {
      return s.jenis === k.jenis ? skorTeks(mirip(k.teks, s.teks)) : 0;
    });

    // 7. Penulisan tag (−2 poin per kesalahan, kesalahan yang sama dihitung sekali)
    var unik = infoS.kesalahan.filter(function (x, i, a) { return a.indexOf(x) === i; });
    porsi.penulisan = Math.max(0, 1 - unik.length * 0.2);
    catatan = catatan.concat(unik);

    // Poin penulisan sebanding dengan kelengkapan isi (halaman setengah jadi = setengah poin)
    porsi.penulisan *= (porsi.heading + porsi.paragraf + porsi.isiList) / 3;

    var rincian = [], nilai = 0;
    Object.keys(BOBOT).forEach(function (k) {
      var skor = Math.round(porsi[k] * BOBOT[k] * 10) / 10;
      nilai += skor;
      rincian.push({ bagian: LABEL[k], skor: skor, maks: BOBOT[k] });
    });
    return { nilai: Math.round(nilai), rincian: rincian, catatan: catatan };
  }

  return { simpan: simpan, nilaiKode: nilaiKode };
})();

(function () {
  var C = window.CONFIG_UJIAN || {};
  var KKM = Number(C.kkm) || 75;
  var KUNCI_SESI = 'ujianHTML.kunciGuru';
  var $ = function (id) { return document.getElementById(id); };

  var data = null;            // balasan rekap terakhir
  var urut = { kolom: 'waktu', turun: true };
  var timerOtomatis = null;

  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks != null) e.textContent = teks;
    return e;
  }
  function bacaSesi() { try { return sessionStorage.getItem(KUNCI_SESI) || ''; } catch (e) { return ''; } }
  function tulisSesi(v) { try { if (v) sessionStorage.setItem(KUNCI_SESI, v); else sessionStorage.removeItem(KUNCI_SESI); } catch (e) {} }
  function jam(iso) {
    var d = new Date(iso);
    return isNaN(d) ? iso : d.toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  function bulat(x) { return Math.round(x * 10) / 10; }
  var normNama = function (s) { return String(s).trim().toLowerCase().replace(/\s+/g, ' '); };

  $('detail-gambar').src = C.gambarContoh || 'assets/contoh-tampilan.png';
  $('sub-judul').textContent = (C.judul || 'Ujian HTML') + ' • ' + (C.kelas || 'X PPLG') + ' • KKM ' + KKM;

  // ---------------------------------------------------------------
  //  Ambil data dari Apps Script
  // ---------------------------------------------------------------
  function ambil(kunci, dariForm) {
    if (!C.urlAppsScript) { tampilkanPesan('URL Apps Script belum diatur di config.js.'); return; }
    var btn = dariForm ? $('btn-masuk') : $('btn-segar');
    btn.disabled = true;
    $('status-ambil').textContent = '⏳ Mengambil data…';
    fetch(C.urlAppsScript, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'ujianHTML_rekap', kunci: kunci })
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || 'Gagal mengambil data');
        tulisSesi(kunci);
        j.indikator.sort(function (a, b) { return a.kode.charAt(0).localeCompare(b.kode.charAt(0)) || parseInt(a.kode.slice(1), 10) - parseInt(b.kode.slice(1), 10); });
        data = j;
        $('layar-kunci').hidden = true;
        $('layar-rekap').hidden = false;
        if (j.sheet) { $('tautan-sheet').href = j.sheet; $('tautan-sheet').hidden = false; }
        $('status-ambil').textContent = '✅ ' + j.rows.length + ' kiriman • diperbarui ' +
          new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        gambar();
      })
      .catch(function (e) {
        var pesan = e.message === 'Failed to fetch' ? 'Tidak bisa terhubung. Periksa internet.' : e.message;
        if (/mpi/i.test(pesan)) pesan = 'Apps Script belum mengenali ujian HTML (pesan server: "' + e.message + '"). ' +
          'Pastikan baris ujianHTML_tangani sudah menjadi baris pertama di doPost pada Code.gs, ' +
          'lalu perbarui deployment: Terapkan → Kelola deployment → Edit → Versi baru → Terapkan.';
        if (dariForm || $('layar-rekap').hidden) { tampilkanPesan(pesan); tulisSesi(''); }
        else $('status-ambil').textContent = '⚠️ ' + pesan;
      })
      .then(function () { btn.disabled = false; });
  }
  function tampilkanPesan(p) { $('pesan-kunci').textContent = p; $('pesan-kunci').hidden = false; }

  $('form-kunci').addEventListener('submit', function () {
    $('pesan-kunci').hidden = true;
    var k = $('in-kunci').value.trim();
    if (k) ambil(k, true);
  });
  $('btn-segar').addEventListener('click', function () { ambil(bacaSesi()); });
  $('cek-otomatis').addEventListener('change', function () {
    clearInterval(timerOtomatis);
    if (this.checked) { timerOtomatis = setInterval(function () { ambil(bacaSesi()); }, 60000); ambil(bacaSesi()); }
  });
  $('btn-keluar-guru').addEventListener('click', function () {
    tulisSesi(''); clearInterval(timerOtomatis); $('cek-otomatis').checked = false;
    data = null; $('in-kunci').value = '';
    $('layar-rekap').hidden = true; $('layar-kunci').hidden = false;
  });
  $('in-cari').addEventListener('input', gambar);
  $('cek-terakhir').addEventListener('change', gambar);

  // ---------------------------------------------------------------
  //  Olah data
  // ---------------------------------------------------------------
  function baris() {
    if (!data) return [];
    var rows = data.rows.slice();
    // jumlah kiriman per siswa
    var jumlah = {};
    rows.forEach(function (r) { var k = normNama(r.nama); jumlah[k] = (jumlah[k] || 0) + 1; });
    rows.forEach(function (r) { r.jumlahKirim = jumlah[normNama(r.nama)]; });
    if ($('cek-terakhir').checked) {
      var terakhir = {};
      rows.forEach(function (r) {
        var k = normNama(r.nama);
        if (!terakhir[k] || new Date(r.waktu) > new Date(terakhir[k].waktu)) terakhir[k] = r;
      });
      rows = Object.keys(terakhir).map(function (k) { return terakhir[k]; });
    }
    var cari = normNama($('in-cari').value);
    if (cari) rows = rows.filter(function (r) { return normNama(r.nama).indexOf(cari) >= 0; });
    var k = urut.kolom, arah = urut.turun ? -1 : 1;
    rows.sort(function (a, b) {
      var x = nilaiKolom(a, k), y = nilaiKolom(b, k);
      return (x < y ? -1 : x > y ? 1 : 0) * arah || normNama(a.nama).localeCompare(normNama(b.nama));
    });
    return rows;
  }
  function nilaiKolom(r, k) {
    if (k === 'nama') return normNama(r.nama);
    if (k === 'waktu') return new Date(r.waktu).getTime() || 0;
    if (k === 'durasi') return r.durasi == null ? -1 : r.durasi;
    if (k === 'nilai') return r.nilai;
    return r.aspek[k] || 0;
  }

  // ---------------------------------------------------------------
  //  Gambar halaman
  // ---------------------------------------------------------------
  function gambar() {
    var rows = baris();
    gambarStat(rows);
    gambarSebaran(rows);
    gambarTabel(rows);
    gambarGaleri(rows);
    gambarAnalisis(rows);
  }

  function gambarStat(rows) {
    var g = $('grid-stat'); g.innerHTML = '';
    var n = rows.length, nilai = rows.map(function (r) { return r.nilai; });
    var rata = n ? bulat(nilai.reduce(function (a, b) { return a + b; }, 0) / n) : '–';
    var tuntas = nilai.filter(function (x) { return x >= KKM; }).length;
    [
      { label: 'Siswa', angka: n, kecil: data.rows.length + ' kiriman total', w: '#2563eb' },
      { label: 'Rata-rata', angka: rata, kecil: 'dari 100', w: '#7c3aed' },
      { label: 'Tertinggi', angka: n ? Math.max.apply(null, nilai) : '–', kecil: n ? namaDari(rows, Math.max.apply(null, nilai)) : '', w: '#16a34a' },
      { label: 'Terendah', angka: n ? Math.min.apply(null, nilai) : '–', kecil: n ? namaDari(rows, Math.min.apply(null, nilai)) : '', w: '#dc2626' },
      { label: 'Tuntas (≥ ' + KKM + ')', angka: n ? tuntas + '/' + n : '–', kecil: n ? Math.round(tuntas / n * 100) + '% siswa' : '', w: '#0e7490' }
    ].forEach(function (s) {
      var d = el('div', 'stat'); d.style.setProperty('--w', s.w);
      d.appendChild(el('div', 'label', s.label));
      d.appendChild(el('div', 'angka', String(s.angka)));
      d.appendChild(el('div', 'kecil', s.kecil));
      g.appendChild(d);
    });
  }
  function namaDari(rows, nilai) {
    var r = rows.filter(function (x) { return x.nilai === nilai; });
    return r.length === 1 ? r[0].nama : r.length + ' siswa';
  }

  function gambarSebaran(rows) {
    var s = $('sebaran'); s.innerHTML = '';
    var rentang = [[0, 59, '#dc2626'], [60, 69, '#ea580c'], [70, 79, '#ca8a04'], [80, 89, '#2563eb'], [90, 100, '#16a34a']];
    var jml = rentang.map(function (r) { return rows.filter(function (x) { return x.nilai >= r[0] && x.nilai <= r[1]; }).length; });
    var maks = Math.max.apply(null, jml.concat([1]));
    rentang.forEach(function (r, i) {
      var b = el('div', 'batang'); b.style.setProperty('--w', r[2]);
      b.appendChild(el('div', 'jml', String(jml[i])));
      var isi = el('div', 'isi-batang'); isi.style.height = (jml[i] / maks * 110) + 'px';
      b.appendChild(isi);
      b.appendChild(el('div', 'rentang', r[0] + '–' + r[1]));
      s.appendChild(b);
    });
  }

  function gambarTabel(rows) {
    var kolom = [{ k: 'no', t: 'No' }, { k: 'nama', t: 'Nama' }, { k: 'waktu', t: 'Waktu kumpul' }, { k: 'durasi', t: 'Durasi', a: 1 }]
      .concat(data.aspek.map(function (a) { return { k: a.id, t: a.nama, a: 1, judul: a.id + '. ' + a.nama + ' (maks. ' + bulat(a.bobot) + ')' }; }))
      .concat([{ k: 'nilai', t: 'Nilai', a: 1 }]);
    var kepala = $('kepala-tabel'); kepala.innerHTML = '';
    kolom.forEach(function (c) {
      var th = el('th', c.a ? 'angka-kolom' : '', c.t);
      if (c.judul) th.title = c.judul;
      if (c.k !== 'no') {
        if (urut.kolom === c.k) th.className += ' urut' + (urut.turun ? ' turun' : '');
        th.addEventListener('click', function () {
          urut = { kolom: c.k, turun: urut.kolom === c.k ? !urut.turun : c.k !== 'nama' };
          gambar();
        });
      }
      kepala.appendChild(th);
    });
    var isi = $('isi-tabel'); isi.innerHTML = '';
    if (!rows.length) {
      var tr0 = el('tr'); var td0 = el('td', 'kosong', data.rows.length ? 'Tidak ada siswa yang cocok dengan pencarian.' : 'Belum ada siswa yang mengumpulkan.');
      td0.colSpan = kolom.length; tr0.appendChild(td0); isi.appendChild(tr0); return;
    }
    rows.forEach(function (r, i) {
      var tr = el('tr');
      tr.appendChild(el('td', '', String(i + 1)));
      var tdNama = el('td', '', r.nama);
      if (r.jumlahKirim > 1) tdNama.appendChild(el('span', 'ulang', '(' + r.jumlahKirim + '× kirim)'));
      tr.appendChild(tdNama);
      tr.appendChild(el('td', '', jam(r.waktu)));
      tr.appendChild(el('td', 'angka-kolom', r.durasi == null ? '–' : r.durasi + ' mnt'));
      data.aspek.forEach(function (a) { tr.appendChild(el('td', 'angka-kolom', String(bulat(r.aspek[a.id] || 0)))); });
      var tdN = el('td', 'angka-kolom'); tdN.appendChild(el('span', 'lencana ' + (r.nilai >= KKM ? 'tuntas' : 'belum'), String(r.nilai)));
      tr.appendChild(tdN);
      tr.addEventListener('click', function () { bukaDetail(r); });
      isi.appendChild(tr);
    });
  }

  // ---------------------------------------------------------------
  //  Galeri hasil tampilan web siswa
  //  Tiap kode siswa dirender di iframe ber-sandbox (skrip siswa tidak
  //  dijalankan, jadi kunci guru di halaman ini tetap aman).
  // ---------------------------------------------------------------
  var tandaGaleri = '';
  function gambarGaleri(rows) {
    var g = $('galeri');
    var adaContoh = $('cek-contoh-galeri').checked;
    // Jangan render ulang bila isinya sama (mis. saat perbarui otomatis), supaya tidak berkedip
    var tanda = (adaContoh ? 'c|' : '|') + rows.map(function (r) { return r.nama + '@' + r.waktu; }).join('|');
    if (tanda === tandaGaleri && g.childNodes.length) return;
    tandaGaleri = tanda;
    g.innerHTML = '';

    if (adaContoh) {
      var kc = el('div', 'kartu-galeri contoh');
      var lc = el('div', 'layar-mini');
      var img = el('img'); img.src = C.gambarContoh || 'assets/contoh-tampilan.png'; img.alt = 'Contoh tampilan';
      lc.appendChild(img); kc.appendChild(lc);
      var kk = el('div', 'ket-galeri'); kk.appendChild(el('span', 'nama', '🖼️ Contoh yang harus ditiru'));
      kc.appendChild(kk); g.appendChild(kc);
    }
    if (!rows.length) {
      g.appendChild(el('p', 'keterangan', data.rows.length ? 'Tidak ada siswa yang cocok dengan pencarian.' : 'Belum ada siswa yang mengumpulkan.'));
      return;
    }
    rows.forEach(function (r) {
      var k = el('div', 'kartu-galeri');
      k.tabIndex = 0;
      k.title = 'Klik untuk melihat tampilan ' + r.nama + ' lebih besar';
      var layar = el('div', 'layar-mini');
      if (String(r.kode || '').trim()) {
        var f = document.createElement('iframe');
        f.setAttribute('sandbox', '');
        f.setAttribute('loading', 'lazy');
        f.setAttribute('tabindex', '-1');
        f.title = 'Tampilan web ' + r.nama;
        f.srcdoc = r.kode;
        layar.appendChild(f);
      } else {
        layar.appendChild(el('div', 'kosong-mini', '(kode kosong)'));
      }
      k.appendChild(layar);
      var ket = el('div', 'ket-galeri');
      ket.appendChild(el('span', 'nama', r.nama));
      ket.appendChild(el('span', 'waktu', jam(r.waktu)));
      ket.appendChild(el('span', 'lencana ' + (r.nilai >= KKM ? 'tuntas' : 'belum'), String(r.nilai)));
      k.appendChild(ket);
      k.addEventListener('click', function () { bukaDetail(r); });
      k.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bukaDetail(r); } });
      g.appendChild(k);
    });
    aturSkalaGaleri();
  }
  $('cek-contoh-galeri').addEventListener('change', function () { if (data) gambarGaleri(baris()); });
  // Lebar "layar" siswa disamakan dengan lebar gambar contoh (gambar diambil di layar 2x, jadi dibagi 2)
  var LEBAR_VIRTUAL = Number(C.lebarLayarGaleri) || 620;
  $('galeri').style.setProperty('--lebar-virtual', LEBAR_VIRTUAL + 'px');
  function aturSkalaGaleri() {
    var m = $('galeri').querySelector('.layar-mini');
    if (m && m.clientWidth) $('galeri').style.setProperty('--skala', (m.clientWidth / LEBAR_VIRTUAL).toFixed(4));
  }
  if (window.ResizeObserver) new ResizeObserver(aturSkalaGaleri).observe($('galeri'));
  window.addEventListener('resize', aturSkalaGaleri);
  $('pilih-ukuran-galeri').addEventListener('change', function () { $('galeri').className = 'galeri ' + this.value; aturSkalaGaleri(); });

  function gambarAnalisis(rows) {
    var w = $('analisis'); w.innerHTML = '';
    if (!rows.length) { w.appendChild(el('p', 'keterangan', 'Belum ada data.')); return; }
    var hasil = data.indikator.map(function (d) {
      var tot = rows.reduce(function (s, r) { return s + (r.indikator[d.kode] || 0); }, 0);
      return { d: d, persen: Math.round(tot / (rows.length * d.maks) * 100) };
    });
    hasil.sort(function (a, b) { return a.persen - b.persen; });
    hasil.forEach(function (h) {
      var b = el('div', 'baris-analisis');
      b.appendChild(el('span', 'kd', h.d.kode));
      b.appendChild(el('span', '', h.d.deskripsi));
      var bar = el('div', 'bar-persen');
      bar.style.setProperty('--w', h.persen >= 80 ? '#86efac' : h.persen >= 60 ? '#fde68a' : '#fca5a5');
      var i = el('i'); i.style.width = h.persen + '%'; bar.appendChild(i);
      bar.appendChild(el('span', '', h.persen + '%'));
      b.appendChild(bar);
      w.appendChild(b);
    });
  }

  // ---------------------------------------------------------------
  //  Detail siswa
  // ---------------------------------------------------------------
  function bukaDetail(r) {
    $('detail-nama').textContent = r.nama;
    $('detail-info').textContent = r.kelas + ' • dikumpulkan ' + jam(r.waktu) + (r.durasi != null ? ' • durasi ' + r.durasi + ' menit' : '') +
      (r.jumlahKirim > 1 ? ' • ' + r.jumlahKirim + '× kirim' : '');
    $('detail-nilai').textContent = r.nilai;
    $('detail-nilai').style.color = r.nilai >= KKM ? 'var(--hijau)' : '#dc2626';

    var asp = $('detail-aspek'); asp.innerHTML = '';
    data.aspek.forEach(function (a) {
      var s = r.aspek[a.id] || 0, p = Math.round(s / a.bobot * 100);
      var b = el('div', 'aspek-baris');
      b.appendChild(el('span', '', a.id + '. ' + a.nama));
      var bar = el('div', 'bar-persen'); bar.style.setProperty('--w', p >= 80 ? '#86efac' : p >= 60 ? '#fde68a' : '#fca5a5');
      var i = el('i'); i.style.width = p + '%'; bar.appendChild(i); b.appendChild(bar);
      b.appendChild(el('b', '', bulat(s) + '/' + a.bobot));
      asp.appendChild(b);
    });

    var t = $('detail-indikator'); t.innerHTML = '';
    data.indikator.forEach(function (d) {
      var s = r.indikator[d.kode]; if (s == null) s = 0;
      var tr = el('tr', s >= d.maks - 0.05 ? 'penuh' : s > 0 ? 'sebagian' : 'nol');
      tr.appendChild(el('td', '', d.kode));
      tr.appendChild(el('td', '', d.deskripsi));
      tr.appendChild(el('td', '', bulat(s) + '/' + d.maks));
      t.appendChild(tr);
    });

    $('detail-frame').srcdoc = r.kode;
    $('detail-kode').textContent = r.kode || '(kosong)';
    bukaTabDetail('hasil');
    $('detail').hidden = false;
  }
  function bukaTabDetail(n) {
    document.querySelectorAll('[data-dtab]').forEach(function (b) { b.classList.toggle('aktif', b.dataset.dtab === n); });
    $('detail-frame').hidden = n !== 'hasil';
    $('detail-kode').hidden = n !== 'kode';
    $('detail-contoh').hidden = n !== 'contoh';
  }
  document.querySelectorAll('[data-dtab]').forEach(function (b) { b.addEventListener('click', function () { bukaTabDetail(b.dataset.dtab); }); });
  $('btn-layar-penuh').addEventListener('click', function () {
    var b = document.querySelector('.bingkai-detail');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (b.requestFullscreen) b.requestFullscreen();
    else if (b.webkitRequestFullscreen) b.webkitRequestFullscreen();
  });
  $('btn-tutup-detail').addEventListener('click', function () { $('detail').hidden = true; });
  $('detail').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !document.fullscreenElement) $('detail').hidden = true; });

  // ---------------------------------------------------------------
  //  Unduh CSV (bisa dibuka di Excel)
  // ---------------------------------------------------------------
  $('btn-csv').addEventListener('click', function () {
    var rows = baris();
    var kepala = ['No', 'Nama', 'Kelas', 'Waktu Kumpul', 'Durasi (menit)']
      .concat(data.aspek.map(function (a) { return a.id + '. ' + a.nama + ' (' + a.bobot + ')'; }))
      .concat(['Nilai', 'Tuntas (KKM ' + KKM + ')'])
      .concat(data.indikator.map(function (d) { return d.kode; }));
    var isi = rows.map(function (r, i) {
      return [i + 1, r.nama, r.kelas, jam(r.waktu), r.durasi == null ? '' : r.durasi]
        .concat(data.aspek.map(function (a) { return bulat(r.aspek[a.id] || 0); }))
        .concat([r.nilai, r.nilai >= KKM ? 'Tuntas' : 'Belum'])
        .concat(data.indikator.map(function (d) { return r.indikator[d.kode] == null ? 0 : r.indikator[d.kode]; }));
    });
    var sel = function (v) { if (typeof v === 'number') return String(v).replace('.', ','); v = String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    // pemisah titik koma agar langsung rapi di Excel berbahasa Indonesia
    var csv = '﻿' + [kepala].concat(isi).map(function (b) { return b.map(sel).join(';'); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'Rekap Nilai Ujian HTML ' + (C.kelas || '') + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  });

  // Masuk otomatis bila kunci masih tersimpan di sesi ini
  if (bacaSesi()) ambil(bacaSesi(), true);
})();

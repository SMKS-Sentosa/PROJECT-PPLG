/* Editor kode HTML berbasis CodeMirror 5:
 * - kode berwarna
 * - tag penutup otomatis (juga di keyboard HP/tablet)
 * - indentasi 4 spasi untuk Enter dan Tab
 * - tag penutup yang diketik sendiri sejajar dengan pembukanya
 * - fungsi rapikanSemua() untuk merapikan seluruh kode
 */
(function () {
  var IND = '    ';
  var TAG_TUNGGAL = ['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr'];

  function indenDari(teks) { return teks.match(/^\s*/)[0]; }

  function diakhiriTagPembuka(teks) {
    var m = teks.match(/<([a-zA-Z][a-zA-Z0-9]*)\b[^<>]*>\s*$/);
    if (!m || /\/>\s*$/.test(m[0])) return false;
    return TAG_TUNGGAL.indexOf(m[1].toLowerCase()) < 0;
  }

  // Semua fungsi di bawah dijalankan langsung di dalam event "change",
  // jadi tetap benar walau siswa mengetik sangat cepat.

  function rapikanBarisBaru(cm, ln, geserKursor) {
    if (ln < 1 || ln >= cm.lineCount()) return;
    var sebelum = cm.getLine(ln - 1), baris = cm.getLine(ln);
    var isi = baris.replace(/^\s*/, '');
    var dasar = indenDari(sebelum);
    var buka = diakhiriTagPembuka(sebelum);
    var dari = { line: ln, ch: 0 }, sampai = { line: ln, ch: baris.length - isi.length };
    if (!buka && /^(<\/[a-zA-Z][a-zA-Z0-9]*>)+$/.test(isi)) {
      // <li>Satu|</li> + Enter  →  tag penutup tetap di baris atas: <li>Satu</li>
      cm.replaceRange(isi + '\n' + dasar, { line: ln - 1, ch: sebelum.length }, { line: ln, ch: baris.length }, 'rapikan');
      if (geserKursor) cm.setCursor({ line: ln, ch: dasar.length });
    } else if (buka && /^<\//.test(isi)) {
      cm.replaceRange(dasar + IND + '\n' + dasar, dari, sampai, 'rapikan');
      if (geserKursor) cm.setCursor({ line: ln, ch: dasar.length + IND.length });
    } else {
      var ind = buka ? dasar + IND : dasar;
      cm.replaceRange(ind, dari, sampai, 'rapikan');
      if (geserKursor) cm.setCursor({ line: ln, ch: ind.length });
    }
  }

  // Mengembalikan posisi baru setelah indentasi disesuaikan
  function sejajarkanPenutup(cm, pos) {
    var baris = cm.getLine(pos.line);
    var m = baris.slice(0, pos.ch).match(/^\s*<\/([a-zA-Z][a-zA-Z0-9]*)>$/);
    if (!m || !CodeMirror.findMatchingTag) return pos;
    var pasangan = CodeMirror.findMatchingTag(cm, { line: pos.line, ch: pos.ch - 1 });
    if (!pasangan || !pasangan.open) return pos;
    var ind = indenDari(cm.getLine(pasangan.open.from.line));
    var lama = indenDari(baris);
    if (ind === lama) return pos;
    cm.replaceRange(ind, { line: pos.line, ch: 0 }, { line: pos.line, ch: lama.length }, 'rapikan');
    return { line: pos.line, ch: pos.ch + ind.length - lama.length };
  }

  function tutupOtomatis(cm, pos, geserKursor) {
    var sebelum = cm.getRange({ line: pos.line, ch: 0 }, pos);
    var m = sebelum.match(/<([a-zA-Z][a-zA-Z0-9]*)\b[^<>]*>$/);
    if (!m || /\/>$/.test(m[0])) return;
    if (TAG_TUNGGAL.indexOf(m[1].toLowerCase()) >= 0) return;
    var penutup = '</' + m[1] + '>';
    var sesudah = cm.getRange(pos, { line: pos.line, ch: pos.ch + penutup.length });
    if (sesudah.toLowerCase() === penutup.toLowerCase()) return;
    cm.replaceRange(penutup, pos, pos, 'autoclose');
    if (geserKursor) cm.setCursor(pos);
  }

  function rapikanSemua(cm) {
    var hasil = [], dalam = 0;
    cm.getValue().split('\n').forEach(function (b) {
      var t = b.trim();
      if (!t) { hasil.push(''); return; }
      var sisa = t, tutupAwal = 0, m;
      while ((m = sisa.match(/^<\/[a-zA-Z][^<>]*>\s*/))) { tutupAwal++; sisa = sisa.slice(m[0].length); }
      hasil.push(IND.repeat(Math.max(0, dalam - tutupAwal)) + t);
      (t.match(/<\/?[a-zA-Z][^<>]*>/g) || []).forEach(function (tag) {
        var nama = tag.match(/^<\/?([a-zA-Z][a-zA-Z0-9]*)/)[1].toLowerCase();
        if (tag.charAt(1) === '/') dalam--;
        else if (!/\/>$/.test(tag) && TAG_TUNGGAL.indexOf(nama) < 0) dalam++;
      });
      dalam = Math.max(0, dalam);
    });
    var cur = cm.getCursor();
    cm.replaceRange(hasil.join('\n'), { line: 0, ch: 0 },
      { line: cm.lastLine(), ch: cm.getLine(cm.lastLine()).length }, 'rapikan');
    cm.setCursor({ line: cur.line, ch: cm.getLine(Math.min(cur.line, cm.lastLine())).length });
    cm.focus();
  }

  window.buatEditorHTML = function (textarea) {
    var cm = CodeMirror.fromTextArea(textarea, {
      mode: 'htmlmixed',
      theme: 'dracula',
      lineNumbers: true,
      matchTags: { bothTags: true },
      indentUnit: 4,
      tabSize: 4,
      indentWithTabs: false,
      smartIndent: false,
      lineWrapping: true,
      extraKeys: {
        Enter: function (c) { c.replaceSelection('\n', 'end', '+enter'); },
        Tab: function (c) {
          if (c.somethingSelected()) c.execCommand('indentMore');
          else c.replaceSelection(IND, 'end', '+tab');
        },
        'Shift-Tab': 'indentLess'
      }
    });

    cm.on('change', function (c, ch) {
      var o = ch.origin;
      if (o === 'autoclose' || o === 'rapikan' || o === 'setValue' || o === 'paste' || o === 'undo' || o === 'redo') return;
      var teks = ch.text;
      var terakhir = teks[teks.length - 1];
      var akhir = { line: ch.from.line + teks.length - 1, ch: (teks.length === 1 ? ch.from.ch : 0) + terakhir.length };
      var barisBaru = teks.length >= 2 && terakhir === '';
      var akhirKurung = teks.join('\n').slice(-1) === '>';
      if (!barisBaru && !akhirKurung) return;
      var kur = c.getCursor();
      var diAkhir = kur.line === akhir.line && kur.ch === akhir.ch;
      if (barisBaru) rapikanBarisBaru(c, akhir.line, diAkhir);
      if (akhirKurung) {
        var pos = sejajarkanPenutup(c, akhir);
        if (diAkhir && (pos.ch !== akhir.ch)) c.setCursor(pos);
        tutupOtomatis(c, pos, diAkhir);
      }
    });

    cm.rapikanSemua = function () { rapikanSemua(cm); };
    return cm;
  };
})();

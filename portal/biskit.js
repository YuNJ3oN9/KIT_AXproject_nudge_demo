const BISKIT = (() => {
  const HEAD = ['분류', '프로그램', '운영부서', '마일리지'], MAX = 300, SIZE = 5 * 1024 * 1024;
  const OTHER = '비스킷의 비교과 활동 내역 파일이 아닌 것 같습니다. 비스킷에서 내려받은 엑셀을 골라 주세요.';
  const fail = (m) => { const e = new Error(m); e.biskit = true; throw e; };
  const clean = (v) => String(v ?? '').replace(/[\u00ad\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  const mask = (v) => v.replace(/\d{6}-\d{7}/g, '●●●●●●').replace(/(^|\D)\d{8}(?!\d)/g, '$1●●●●●●●●').slice(0, 200);
  const num = (v) => (/^\d[\d,]*(\.\d+)?$/.test(v) ? Number(v.replace(/,/g, '')) : null);

  function rows(list) {
    const out = []; let on = false, group = [];
    for (const raw of list) {
      const c = raw.map(clean).filter(Boolean);
      if (!c.length) continue;
      if (HEAD.every((h, i) => c[i] === h)) { on = true; continue; }
      if (!on) continue;
      if (/^총\s*계$/.test(c[0])) break;
      const y = /^(\d{4})\s*학년도\s*소계/.exec(c[0]);
      if (y) { group.forEach((a) => { a.year = +y[1]; }); group = []; continue; } // 소계는 그 학년도 활동 뒤에 나온다
      if (c.length < 2 || c[0].startsWith('※')) continue;
      const last = c.length > 2 ? num(c[c.length - 1]) : null, body = last == null ? c : c.slice(0, -1);
      if (body.length < 2) continue;
      const a = { year: null, type: mask(body[0]), title: mask(body[1]), dept: body[2] ? mask(body[2]) : null, mileage: last };
      group.push(a); out.push(a);
    }
    if (!on) fail(OTHER);
    if (!out.length) fail('파일은 열었지만 비교과 활동이 한 건도 없습니다.');
    if (out.length > MAX) fail(`활동이 ${MAX}건을 넘어 읽지 않았습니다. 비스킷에서 기간을 줄여 다시 내려받아 주세요.`);
    return out;
  }

  async function read(file) {
    if (typeof XLSX === 'undefined') fail('엑셀을 읽는 파일(lib/xlsx.core.min.js)이 없습니다.');
    if (file.size > SIZE) fail('파일이 5MB보다 큽니다. 비스킷에서 내려받은 엑셀을 골라 주세요.');
    const b = new Uint8Array(await file.arrayBuffer());
    if (!b.length) fail('빈 파일입니다. 비스킷에서 다시 내려받아 주세요.');
    const old = b[0] === 0xd0 && b[1] === 0xcf, zip = b[0] === 0x50 && b[1] === 0x4b;
    if (!old && !zip) fail('엑셀 파일(.xls, .xlsx)이 아닙니다. 비스킷에서 내려받은 엑셀을 골라 주세요.');
    let book;
    try { book = XLSX.read(b, { type: 'array', cellFormula: false, cellHTML: false, cellStyles: false, sheetRows: 2000 }); } catch (e) {
      fail(/password/i.test(e.message) ? '비밀번호가 걸린 파일입니다. 비밀번호를 풀고 다시 골라 주세요.' : '파일을 열 수 없습니다. 손상되었거나 엑셀이 아닌 파일입니다.');
    }
    return rows(book.SheetNames.flatMap((n) => XLSX.utils.sheet_to_json(book.Sheets[n], { header: 1, raw: false, defval: '' })));
  }
  return { read, rows };
})();

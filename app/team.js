const TEAM = (() => {
  const RULES = {
    'ksae-baja-2027': { tbd: true }, 'ksae-formula-2027': { tbd: true }, 'ksae-emobility-2027': { tbd: true },
    'hmg-autonomous-2027': { max: 5, also: '지도교수 1명이 따로 필요해요.' },
    'deepx-npu-2027': { max: 5, solo: true },
    'ask-2027-t1': { max: 6 },
    'ieee-cas-sdc-2027': { min: 3, max: 10, also: '지도 멘토와 학회 회원 조건이 따로 있어요.' },
    'ieee-aps-sdc-2027': { min: 2, max: 5, also: '학회 회원 멘토 1명이 따로 필요해요.' },
    'asme-msec-2027': { solo: true }, 'kriss-shortform-2027': { solo: true, open: true },
    'chest-idea-2027': { max: 5, solo: true, open: true }, 'jindo-aisong-2027': { solo: true, open: true }
  };
  const ROLES = {
    code: ['코딩', ['programming']], ai: ['AI 모델', ['ai-ml']], car: ['차량·제어', ['vehicle', 'robot-control']],
    board: ['회로·보드', ['embedded', 'circuit-design', 'semiconductor', 'rf-antenna']], cad: ['설계·제작', ['cad', 'cae', 'manufacturing']],
    write: ['논문·자료 조사', ['research-writing']], en: ['영어 자료', ['english']], measure: ['측정·실험', ['measurement']],
    video: ['영상 제작', ['content']], idea: ['아이디어 조사', []], doc: ['발표·문서', []]
  };
  const SHORT = { 'hmg-autonomous-2027': '자율주행', 'deepx-npu-2027': 'DEEPX', 'ask-2027-t1': 'AI 사이언스', 'ieee-cas-sdc-2027': 'IEEE CASS', 'ieee-aps-sdc-2027': 'IEEE AP-S', 'asme-msec-2027': 'ASME', 'kriss-shortform-2027': 'KRISS', 'chest-idea-2027': '사랑의열매', 'jindo-aisong-2027': 'AI 노래', 'ksae-baja-2027': 'Baja', 'ksae-formula-2027': 'Formula', 'ksae-emobility-2027': 'e-모빌리티' };
  const short = (id) => SHORT[id] || '공개방';
  const EASY = ['idea', 'doc', 'video'];
  const SEED = {
    'hmg-autonomous-2027': [['s5', 'code', { car: null, ai: null }, [2, 5]], ['s1', 'ai', { car: null, code: null }, [1, 3]], ['s3', 'code', { car: 's2' }, [2, 4]]],
    'deepx-npu-2027': [['s3', 'board', { ai: null, car: null }, [2, 6]], ['s2', 'car', { code: null }, [5, 6]]],
    'ask-2027-t1': [['s5', 'ai', { write: null, board: null }, [3, 5]], ['s3', 'board', { ai: null, write: null }, [2]]],
    'ieee-cas-sdc-2027': [['s5', 'board', { en: null, doc: null }, [2, 4]], ['s3', 'board', { en: null, doc: null }, [6]]],
    'ieee-aps-sdc-2027': [['s1', 'doc', { board: null, en: null }, [1, 4]], ['s3', 'board', { en: null, doc: null }, [2, 5]]],
    'asme-msec-2027': [['s2', 'cad', { doc: null, en: null }, [2, 6]], ['s1', 'doc', { cad: null, en: null }, [4]]],
    'kriss-shortform-2027': [['s7', 'video', { idea: null, doc: null }, [2, 4]], ['s3', 'measure', { video: null }, [6]]],
    'chest-idea-2027': [['s8', 'idea', { doc: null, video: null }, [1, 4]], ['s6', 'doc', { idea: null }, [2, 3]]],
    'jindo-aisong-2027': [['s7', 'video', { idea: null, doc: null }, [5]], ['s6', 'idea', { video: null }, [3, 6]]],
    'ksae-baja-2027': [['s2', 'cad', { car: null, doc: null }, [2, 6]], ['s1', 'car', { cad: null }, [5]]],
    'ksae-formula-2027': [['s3', 'car', { cad: null, doc: null }, [4, 6]], ['s2', 'cad', { car: null }, [2, 5]]],
    'ksae-emobility-2027': [['s5', 'board', { car: null, doc: null }, [2, 5]], ['s2', 'car', { board: null }, [6]]]
  };
  const seed = () => Object.entries(SEED).flatMap(([act, l]) => l.map(([host, role, want, days], i) => ({ id: `${act}-${i}`, act, days, slots: [{ role, who: host }, ...Object.entries(want).map(([r, who]) => ({ role: r, who }))], demo: true })));
  const people = (r) => r.slots.map((x) => x.who).filter(Boolean);
  const full = (r) => r.slots.every((x) => x.who);
  function meet(dates, days) {
    return days.map((wd) => ({ wd, dates: dates.filter((d) => day(d).getDay() === wd) })).filter((x) => x.dates.length)
      .sort((a, b) => b.dates.length - a.dates.length || (a.dates[0] < b.dates[0] ? -1 : 1));
  }
  const AXES = { research: '연구·학술', project: '실무프로젝트', tools: '전문도구', cert: '자격·인증', global: '글로벌역량' };
  const POINTS = { research: [30, { lab: 30, paper: 35 }], project: [35, { intern: 30, club: 20, contest: 25 }], cert: [30, { cert: 40, training: 30 }], global: [35, { language: 55 }] };
  const before = (s) => s.enroll_date > TODAY, label = (x) => DATA.labels['skill:' + x];
  const rule = (a) => { const r = RULES[a.id]; return r && (r.tbd || /팀|명/.test(a.eligibility || '')) ? r : null; };

  function axes(s) {
    const out = { tools: before(s) ? null : { 1: 55, 2: 70, 3: 85, 4: 95 }[s.year] };
    for (const [k, [base, plusBy]] of Object.entries(POINTS)) out[k] = Math.min(100, base + s.experiences.reduce((n, e) => n + (plusBy[e] || 0), 0));
    return out;
  }
  const known = (s) => !before(s) || s.experiences.length > 0;
  const gaps = (s) => { const x = axes(s); return known(s) ? Object.keys(AXES).filter((k) => x[k] != null).sort((a, b) => x[a] - x[b]).slice(0, 2) : []; };
  function skills(s) {
    const out = {}, years = DATA.majors.find((m) => m.id === s.major_id)?.tools_by_year || {};
    if (!before(s)) for (const [y, tools] of Object.entries(years)) if (+y <= s.year) for (const t of tools)
      for (const e of DATA.edges) if (e[0] === 'tool:' + t && e[1] === 'builds') (out[e[2].slice(6)] ||= []).push(t);
    return out;
  }

  const roles = (a) => [...Object.keys(ROLES).filter((k) => ROLES[k][1].some((x) => a.skills.includes(x))), ...(a.skills.length ? ['doc'] : EASY)];
  const roleName = (k) => ROLES[k][0];
  function why(role, me) {
    const can = skills(me), tools = [...new Set(ROLES[role][1].flatMap((x) => can[x] || []))].slice(0, 2), like = ROLES[role][1].filter((x) => me.interests.includes(x)).map(label);
    if (role === 'en' && me.experiences.includes('language')) return { n: 3, text: '공인어학 경험과 이어져요.' };
    if (role === 'write' && me.experiences.some((e) => e === 'lab' || e === 'paper')) return { n: 3, text: '학부연구생이나 논문 경험과 이어져요.' };
    if (tools.length || like.length) return { n: (tools.length ? 3 : 0) + (like.length ? 2 : 0), text: `${tools.length ? `전공 수업에서 ${tools.join(', ')} 도구를 ${like.length ? '배웠고, ' : '배웠어요.'}` : ''}${like.length ? `${like.join(', ')}에 관심이 있어요.` : ''}` };
    return EASY.includes(role) ? { n: 1, text: '처음이어도 맡을 수 있어요.' } : null;
  }
  const lack = (a, me) => (known(me) ? roles(a).filter((k) => !why(k, me)) : []);
  function best(list, me, dates) {
    return list.filter((r) => !full(r)).map((r) => {
      const slot = r.slots.map((x, i) => ({ i, role: x.role, w: x.who ? null : why(x.role, me) })).filter((x) => x.w).sort((x, y) => y.w.n - x.w.n)[0], m = dates && meet(dates, r.days);
      if (!slot || (m && !m.length)) return null;
      const text = [`구하는 역할 '${roleName(slot.role)}': ${slot.w.text}`];
      if (m) text.push(`회의 요일 가운데 ${m.map((x) => WD[x.wd]).join(', ')}요일이 내가 고른 날과 맞아요.`);
      if (gaps(me).includes('project')) text.push('육각형에서 낮은 실무프로젝트 경험을 쌓을 수 있어요.');
      return { room: r, slot: slot.i, score: slot.w.n + (m ? m.length : 0), why: text };
    }).filter(Boolean).sort((x, y) => y.score - x.score)[0] || null;
  }

  const TOGETHER = /역할|팀으로|방향|정하기|제출|신청|접수/;
  function owners(plan, ids, roles = {}) {
    const out = {}; let i = 0;
    for (const g of plan.stages) g.tasks.forEach((t, n) => { const k = `${g.no}-${n}`, auto = TOGETHER.test(t) ? 'all' : ids[i++ % ids.length]; out[k] = roles[k] === 'all' || ids.includes(roles[k]) ? roles[k] : auto; });
    return out;
  }
  return { rule, short, seed, people, full, meet, roles, roleName, lack, best, owners };
})();

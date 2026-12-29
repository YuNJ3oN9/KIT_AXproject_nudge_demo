/* 비교과 활동을 올렸을 때만 쓰는 계산. AI 엔진(nudge_engine의 activities.py, diagnosis.py, recommendation.py)과 같은 규칙이다.
   활동 내용은 이 화면 안에서만 계산하고 보내지 않는다. 앱과 함께 쓰는 것은 share.js가 맡는다. */
const RECORD = (() => {
  const E = WEB.engine, R = E.rules, L = E.labels, DAY = 864e5, today = WEB.today;
  const re = (p) => new RegExp(p, 'i');
  const SKIP = R.skip.map((r) => [re(r.pattern), r.reason]), KINDS = R.kinds.map((r) => [re(r.pattern), r]);
  const FIELDS = Object.entries(R.fields).map(([k, p]) => [k, re(p)]), ORG = new RegExp(R.organizer, 'gi'), TOOLS = re(R.tools), CONTEST = re(R.contest_type);
  const KIND = Object.fromEntries([...R.kinds, R.other].map((r) => [r.kind, r])), general = (f) => R.general.includes(f);
  const skills = Object.keys(L).filter((k) => k.startsWith('skill:')).map((k) => k.slice(6)), uniq = (l) => [...new Set(l)];
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY), num = (v) => (/^\d+$/.test(String(v || '')) ? Number(v) : 0);
  const major = (s) => WEB.majors.find((m) => m.id === s.major_id) || {}, grade = (s) => Math.trunc(Number(s.year || 1)), clamp = (y) => Math.min(4, Math.max(1, y));
  // 엔진의 파이썬(3.12 이상) sum과 같은 보정 합. 동점일 때 차례까지 같게 한다.
  function sum(l) { let t = 0, c = 0; for (const x of l) { const n = t + x; c += Math.abs(t) >= Math.abs(x) ? t - n + x : x - n + t; t = n; } return t + c; }
  const before = (s, when) => !!s.enroll_date && when < s.enroll_date;

  // 조사와 이름 줄이기 (text.py)
  const DIGIT = { 0: 'ㅇ', 1: 'ㄹ', 3: 'ㅁ', 6: 'ㄱ', 7: 'ㄹ', 8: 'ㄹ' }, LATIN = { l: 'ㄹ', r: 'ㄹ', m: 'ㅁ', n: 'ㄴ' };
  const PAIR = { 을: ['을', '를'], 이: ['이', '가'], 과: ['과', '와'], 으로: ['으로', '로'] };
  function josa(word, kind) {
    const c = word.replace(/\([^)]*\)/g, '').replace(/[^0-9A-Za-z가-힣]+$/, '').slice(-1); let f = '';
    if (c >= '가' && c <= '힣') { const n = (c.charCodeAt(0) - 0xac00) % 28; f = n === 0 ? '' : n === 8 ? 'ㄹ' : '받침'; } else f = DIGIT[c] || LATIN[c.toLowerCase()] || '';
    if (kind === '으로' && f === 'ㄹ') f = '';
    return word + PAIR[kind][f ? 0 : 1];
  }
  function short(title, limit) {
    const t = title.replace(/\s*\([^)]*\)/g, '').trim(); if (t.length <= limit) return t;
    let out = '';
    for (const w of t.split(/\s+/)) { if (out.length + w.length + 1 > limit - 1) break; out = `${out} ${w}`.trim(); }
    return (out || t.slice(0, limit - 1)).replace(/[ :,·]+$/, '') + '…';
  }

  // 활동 나누기 (activities.py)
  const normal = (t) => t.replace(/(20)?\d{2} ?(학년도|년도|년)|20\d{2}(-0?[12])?/g, '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  const rows = (acts) => (acts || []).filter((a) => a && typeof a === 'object' && !Array.isArray(a)).slice(0, 300);
  function kindOf(title, type) {
    const k = KINDS.find(([p]) => p.test(title))?.[1] || KIND.other;
    return ['other', 'training'].includes(k.kind) && CONTEST.test(type) ? KIND.contest : k;
  }
  function axesOf(kind, fields, title, type) {
    const known = fields.some((f) => f !== 'job-readiness');
    if (!known && (kind === 'training' || (kind === 'contest' && !CONTEST.test(type)))) return [];
    const out = R.axis[kind] ? [R.axis[kind]] : [];
    if (kind !== 'talk' && known && TOOLS.test(title)) out.push('tools');
    return out;
  }
  function analyze(acts) {
    const seen = new Map();
    return rows(acts).map((a, i) => {
      const full = [...String(a.title || '').replaceAll('\u00ad', '').trim()].slice(0, 200).join(''), title = full.replace(ORG, ' ');
      const item = { index: i, title: full, status: 'skipped', fields: [], axes: [], kind: null, kind_label: null, source: null, reason: '', level: 0, weight: 0, year: num(a.year) };
      let fields;
      if (Array.isArray(a.fields)) {
        fields = uniq(a.fields).filter((f) => skills.includes(f)); item.source = a.fields_by === 'model' ? 'model' : 'student';
        if (!a.fields.length) return { ...item, reason: '계산에서 빼기로 골랐습니다.' };
      } else {
        const why = SKIP.find(([p]) => p.test(full)); if (why) return { ...item, reason: why[1] };
        fields = FIELDS.filter(([, p]) => p.test(title)).map(([f]) => f); item.source = fields.length ? 'rule' : null;
      }
      const name = normal(full);
      if (name && seen.has(name)) return { ...item, reason: `${seen.get(name) + 1}번째 줄과 같은 활동이라 한 번만 셉니다.` };
      seen.set(name, i);
      const type = String(a.type || ''), k = kindOf(full, type), axes = axesOf(k.kind, fields, title, type);
      return {
        ...item, fields, axes, kind: k.kind, kind_label: k.label, level: k.level, weight: R.weight[k.kind] ?? R.weight['기본'], status: fields.length || axes.length ? 'used' : 'unknown',
        reason: fields.length ? `${fields.map((f) => L[`skill:${f}`]).join('·')} 활동으로 봤습니다.` : axes.length ? `분야는 알 수 없지만 ${k.label} 경험으로 셉니다.` : '이름만으로는 분야를 알 수 없어 분류하지 못했습니다.'
      };
    });
  }
  const classify = (acts) => ({ fields: skills.map((id) => ({ id, label: L[`skill:${id}`] })), items: analyze(acts).map(({ level, weight, year, ...x }) => x) });
  function profile(s) {
    if (!rows(s.activities).length) return [s, null];
    const all = analyze(s.activities), items = all.filter((x) => x.status === 'used'), total = {};
    for (const x of items) for (const f of x.fields) if (!general(f)) total[f] = (total[f] || 0) + x.weight;
    const often = Object.entries(total).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).filter(([, w]) => w >= R.interest.min).map(([f]) => f).slice(0, R.interest.max);
    const gained = items.filter((x) => x.axes.includes(R.axis[x.kind])).map((x) => x.kind);
    return [{ ...s, interests: uniq([...(s.interests || []), ...often]), experiences: uniq([...(s.experiences || []), ...gained]) }, { items, interests: often, titles: all.filter((x) => x.status !== 'skipped').map((x) => x.title) }];
  }
  function step(items, act, interests) {
    const level = R.activity_level[act.title.includes('현장실습') ? '현장실습' : act.category];
    const shared = act.skills.filter((f) => !general(f) && items.some((x) => x.fields.includes(f))).sort((a, b) => !interests.includes(a) - !interests.includes(b));
    if (level == null || !shared.length) return [0, null, null];
    let best = null;
    for (const f of shared) {
      const x = items.filter((y) => y.fields.includes(f)).sort((a, b) => b.level - a.level || b.year - a.year || a.index - b.index)[0], gap = level - x.level;
      const rate = gap === 1 ? R.step.next : gap > 1 ? R.step.far : gap === 0 ? R.step.same : R.step.lower;
      if (!best || rate > best[0]) best = [rate, x, f];
    }
    return best[0] ? [best[0] * Math.min(1, shared.length / Math.min(2, act.skills.length)), best[1], best[2]] : [0, null, null];
  }
  function already(titles, act) {
    const name = normal(act.title);
    return titles.map(normal).some((n) => n && (n === name || (Math.min(n.length, name.length) >= 8 && (name.includes(n) || n.includes(name)))));
  }

  // 활동을 뺀 진단 (diagnosis.py). tools는 도구를 다룬 활동 수다.
  const DX = WEB.dx;
  function basic(s, tools = 0) {
    const year = Math.min(4, Math.max(1, s.year || 1)), done = Object.keys(DX.experiences).filter((e) => (s.experiences || []).includes(e));
    const raw = { theory: s.gpa == null ? null : Math.round(55 + 40 * Math.min(1, Math.max(0, (s.gpa - 2) / 2))), tools: (s.enroll_date > today) ? null : DX.tools[year] };
    for (const [axis, [base, bonus]] of Object.entries(DX.rules)) raw[axis] = Math.min(100, base + done.reduce((n, e) => n + (bonus[e] || 0), 0));
    raw.tools = withTools(raw.tools, tools);
    const scores = Object.fromEntries(DX.axes.map((a) => [a, raw[a]]));
    const deep = done.some((e) => DX.deep.includes(e)), n = done.length;
    const no = year >= 4 && deep && n >= 2 ? 4 : (deep && n >= 3) || (year >= 4 && n >= 2) ? 3 : n >= 2 || (year >= 3 && n >= 1) || year >= 4 ? 2 : 1;
    const why = n ? `기록된 경험이 ${n}가지(${done.map((e) => DX.experiences[e]).join('·')})` : '기록된 경험이 아직 없는 상태';
    const advice = no === 1 && major(s).undecided ? DX.undecided_advice : DX.advice[no];
    const stage = { no, name: DX.stages[no], reason: `${(s.enroll_date > today) ? '입학 전이고' : `${year}학년이고`} ${why}라서, ${advice}` };
    if (scores.theory === null && !n) return { scores, strengths: [], gaps: [], stage, feedback: DX.no_record };
    const order = DX.axes.filter((a) => scores[a] !== null).sort((a, b) => scores[b] - scores[a]);
    const strengths = order.slice(0, 2), gaps = order.slice(-2).sort((a, b) => scores[a] - scores[b]), g = gaps[0];
    return {
      scores, strengths, gaps, stage,
      feedback: `${DX.with[strengths[0]]} ${DX.names[strengths[1]]} 점수가 가장 높습니다. 가장 낮은 축은 ${DX.names[g]}(${scores[g]}점)입니다. ${DX.steps[g]} 보완할 수 있습니다.`
    };
  }

  // 진단 (diagnosis.py). base는 활동이 없을 때와 같은 진단 함수다.
  function diagnose(s, base) {
    const [merged, info] = profile(s); if (!info) return base(s);
    const was = base(s).scores, n = info.items.filter((x) => x.axes.includes('tools')).length, out = base(merged, n), names = WEB.dx.names;
    out.activity_effects = WEB.dx.axes.filter((a) => out.scores[a] != null && was[a] != null && out.scores[a] > was[a])
      .map((a) => ({ axis: a, label: names[a], delta: out.scores[a] - was[a], because: info.items.filter((x) => x.axes.includes(a)).map((x) => x.title) }));
    out.activity_interests = info.interests.map((f) => ({ id: f, label: L[`skill:${f}`], because: info.items.filter((x) => x.fields.includes(f)).map((x) => x.title) }));
    return out;
  }
  const withTools = (score, n) => (n && score != null ? Math.max(score, Math.min(R.tool_bonus.cap, score + Math.min(R.tool_bonus.max, R.tool_bonus.each * n))) : score);

  // 추천 (recommendation.py)
  const graph = new Map();
  for (const [from, relation, to, weight, note] of E.edges) { const k = `${from}|${relation}`; if (!graph.has(k)) graph.set(k, []); graph.get(k).push({ from, relation, to, weight, note }); }
  const edges = (n, r) => graph.get(`${n}|${r}`) || [];
  const exams = (end) => WEB.calendar.filter((c) => c.type === 'exam' && c.end >= today && c.start <= end);
  function examDays(end) {
    const set = new Set();
    for (const c of exams(end)) for (let x = Date.parse(c.start > today ? c.start : today); x <= Date.parse(c.end < end ? c.end : end); x += DAY) set.add(x);
    return set.size;
  }
  const open = (s, a) => grade(s) === 1 && a.category === 'contest' && !!a.first_year_pick;
  function yearAt(s, when) {
    const y = clamp(grade(s)), month = +today.slice(5, 7), start = `${+today.slice(0, 4) + (month === 12 ? 1 : 0)}-03-01`;
    if (s.enroll_date && start <= s.enroll_date) return y;
    return [12, 1, 2].includes(month) && when >= start ? Math.min(4, y + 1) : y;
  }
  function allowed(s, a) {
    if (['reference', 'past_example'].includes(a.status)) return false;
    const undecided = !!major(s).undecided, who = a.eligibility || '', end = a.deadline || null, isMajor = a.category === 'major';
    if (isMajor && (!undecided || (a.events.length && a.events.every((e) => e.date < today)))) return false;
    if (!end && a.status !== 'always' && !isMajor) return false;
    if (end && end < today) return false;
    if (a.target === 'freshman') {
      if (grade(s) !== 1 || (who.includes('신입생') && !before(s, today)) || (who.includes('자율전공') && !undecided)) return false;
    } else if (E.scope.includes(s.major_id) ? !a.major_ids.includes(s.major_id) : a.major_ids.length < 3) return false;
    if (before(s, end || today) && !a.before_enroll && !isMajor && !/누구나|청년/.test(who)) return false;
    if (!end) return true;
    if ((who.includes('대졸') || who.includes('기사 응시자격')) && yearAt(s, end) < 4) return false;
    const now = clamp(grade(s)), only = who.match(/([2-4])학년 1학기 진입 예정/), over = who.match(/([2-4])학년 이상|([2-4])~4학년/);
    if (only) { if (now !== +only[1] - 1) return false; } else if (over && now < +(over[1] || over[2])) return false;
    if (who.includes('봄학기 이후까지') && now >= 4) return false;
    if (days(today, end) < a.prep_days_est * 0.5) return false;
    return days(today, a.open_date > today ? a.open_date : today) <= 120;
  }
  function paths(s, a) {
    const learned = new Set(Object.entries(major(s).tools_by_year || {}).filter(([y]) => +y <= grade(s)).flatMap(([, t]) => t));
    const routes = edges(s.major_id, 'teaches').map((e) => [e]);
    for (const use of edges(s.major_id, 'uses')) if (learned.has(L[use.to])) for (const b of edges(use.to, 'builds')) routes.push([use, b]);
    return routes.flatMap((r) => edges(r.at(-1).to, 'used_in').filter((e) => e.to === a.id).map((e) => [[...r, e].reduce((p, x) => p * (x.weight ?? 1), 1), [...r, e]]));
  }
  function career(s, a, skill) {
    const mine = edges(s.major_id, 'leads_to').map((e) => e.to), want = uniq([...(s.interests || []).map((i) => `skill:${i}`), skill]); let best = null;
    for (const e of edges(a.id, 'prepares_for')) {
      if (!mine.includes(e.to)) continue;
      const need = {}; for (const k of want) for (const x of edges(k, 'needed_for')) if (x.to === e.to) need[k] = x.weight;
      const v = e.weight + Object.values(need).reduce((p, x) => p + x, 0) + (need[skill] || 0);
      if (!best || v - best[0] > 1e-9 || (Math.abs(v - best[0]) <= 1e-9 && e.to > best[1].to)) best = [v, e];
    }
    return best && best[1];
  }
  function axesGain(a) {
    const out = [...({ contest: ['project'], job: ['project'], education: ['cert'], cert: ['cert'] }[a.category] || [])];
    if (a.category === 'program' && a.title.includes('현장실습')) out.push('project');
    if (a.skills.includes('research-writing')) out.push('research');
    return out;
  }
  function score(s, a, diag, rec) {
    const found = paths(s, a), mine = uniq(s.interests || []), both = mine.filter((i) => a.skills.includes(i)).length, first = grade(s) === 1;
    const miss = found.reduce((m, [p]) => m * (1 - Math.min(p, 0.95)), 1);
    let time = 1, tight = 1;
    if (a.deadline) { const n = days(today, a.deadline); time = tight = Math.min(1, (n - examDays(a.deadline)) / Math.max(1, a.prep_days_est || 1)); if (n > 75) time *= 0.6; }
    const hit = diag.gaps.filter((x) => axesGain(a).includes(x));
    let gap = !hit.length ? 0 : hit.includes(diag.gaps[0]) || hit.length > 1 ? 1 : 0.7;
    if (mine.length && !both && !a.skills.every(general)) gap *= 0.4;
    const firstFit = open(s, a) ? E.fit.open : a.category === 'explore' && !a.deadline ? E.fit.always : E.fit.first[a.category] ?? 0.5;
    const parts = { graph: 1 - miss, interest: Math.min(1, both / Math.max(1, Math.min(2, mine.length))), gap, stage: first ? firstFit : E.fit.stage[diag.stage.no][a.category] ?? 0.5, time };
    const w = first ? E.weights.first : E.weights.all, pts = R.step.points, points = {};
    for (const k of Object.keys(w)) points[k] = (w[k] * (100 - pts) / 100) * parts[k];
    points.record = pts * rec;
    let total = sum(Object.values(points)); if (tight < 1) total *= 0.5 + 0.5 * tight;
    const rank = ([p, es]) => p * (mine.includes(es.at(-1).from.slice(6)) ? 2 : 1) * (es.length === 3 ? 1.3 : 1);
    let top = null; for (const x of found) if (!top || rank(x) > rank(top) || (rank(x) === rank(top) && x[1].length > top[1].length)) top = x;
    let chain = top ? top[1] : [...mine].sort().flatMap((i) => edges(`skill:${i}`, 'used_in').filter((e) => e.to === a.id)).slice(0, 1);
    const job = chain.length ? career(s, a, chain.at(-1).from) : null; if (job) chain = [...chain, job];
    return { act: a, total, points, chain, hit };
  }
  function reasons(s, a, chain, hit) {
    const m = major(s), md = (x) => `${+x.slice(5, 7)}월 ${+x.slice(8)}일`;
    if (a.category === 'major') {
      const rule = m.assignment || {}, apply = a.events.find((e) => e.label.includes('신청'));
      const text = (rule.text || '배정 기준은 학교 공지에서 확인') + (rule.type === 'capacity' ? '(넘을 때의 선발 기준은 아직 공개 전)' : '');
      return [`고를 수 있는 전공 ${(m.selectable_major_ids || []).length}개를 비교하고 준비합니다.`, `배정: ${text}`,
        apply ? `전공배정 신청은 ${+apply.date.slice(0, 4)}년 ${+apply.date.slice(5, 7)}월${apply.estimated ? ' 예상입니다(날짜 공개 전).' : ` ${+apply.date.slice(8)}일입니다.`}` : '전공배정 신청 날짜는 아직 공개 전입니다.'];
    }
    const none = m.undecided || edges(s.major_id, 'uses').length ? '' : ' 이 전공의 도구 정보는 아직 지식 그래프에 없습니다.';
    const skill = chain.find((e) => e.relation === 'used_in')?.from, use = chain.find((e) => e.relation === 'uses'), entering = before(s, today);
    const plain = { explore: m.undecided ? '전공을 정하기 전에 관심 분야를 살펴보는 활동입니다.' : '진로를 좁히기 전에 관심 분야를 살펴보는 활동입니다.', entrance: '입학 전에 챙길 일입니다.', basic: entering ? '입학 전에도 들을 수 있는 기초 교육입니다.' : '기초를 다지는 교육입니다.' }[a.category];
    let first;
    if (open(s, a)) first = `${E.fit.label}입니다. 참가 자격: ${a.eligibility}`;
    else if (use) {
      const note = use.note || '', cut = note.includes(' ') ? note.slice(note.indexOf(' ') + 1) : note, at = cut.lastIndexOf(' ('), course = at < 0 ? cut : cut.slice(0, at);
      first = `${course ? `${course} 과목의` : '전공에서 다룬'} ${josa(L[use.to], '이')} 이 활동에 쓰이는 ${josa(L[skill], '으로')} 이어집니다.`;
    } else if (chain[0]?.relation === 'teaches') first = `전공에서 배우는 ${josa(L[skill], '을')} 쓰는 활동입니다.`;
    else if (skill) first = `관심 역량인 ${josa(L[skill], '을')} 쓰는 활동입니다.${none}`;
    else if (m.undecided && !plain) first = '전공을 정하기 전에도 참여할 수 있는 활동입니다.';
    else first = plain || `전공을 가리지 않는 활동입니다.${none}`;
    const match = [...(s.interests || [])].sort().filter((i) => a.skills.includes(i)).map((i) => L[`skill:${i}`]).join(', '), job = chain.find((e) => e.relation === 'prepares_for');
    const low = hit.length && `상대적으로 낮은 ${WEB.dx.names[hit[0]]} 축을 채울 수 있습니다.`;
    const second = match && low ? `관심 분야(${match})와 맞고, ${low}` : low || (match ? `관심 분야(${match})와 맞습니다.` : job ? `전공 진로 가운데 ${josa(L[job.to], '과')} 이어집니다.` : a.benefits.length ? `공고에 적힌 혜택: ${a.benefits[0]}` : `주최: ${a.host}`);
    if (!a.deadline) return [first, second, '마감이 없어 언제든 할 수 있습니다.'];
    const n = days(today, a.deadline), when = `마감 ${md(a.deadline)}(D-${n || 'DAY'})`, ex = exams(a.deadline);
    const third = a.open_date > today ? `${md(a.open_date)}부터 접수하고 ${when}입니다.` :
      ex.length ? `${when}이고, 그사이 ${ex.map((c) => c.label + (c.estimated ? '(예상)' : '')).join('·')}이 있어 일찍 시작하는 편이 좋습니다.` :
        n < a.prep_days_est ? `${when}입니다. 준비에 약 ${a.prep_days_est}일이 걸려(팀 추정) 바로 시작해야 합니다.` : `${when}이고, 준비에는 약 ${a.prep_days_est}일이 걸립니다(팀 추정).`;
    return [first, second, third];
  }
  function stepReason(a, x, f) {
    const label = L[`skill:${f}`], title = `'${short(x.title.replace(ORG, '').trim() || x.title, 36)}'`, topic = josa(label, '을');
    if (a.category === 'job' || a.title.includes('현장실습')) return `${title}에서 접한 ${topic} 현장에서 써 볼 차례입니다.`;
    if (a.category === 'contest') return x.kind === 'contest' ? `${title}에 이어 ${topic} 겨루는 대회에 다시 도전할 수 있습니다.` : `${title}에서 접한 ${topic} 대회에서 직접 써 볼 차례입니다.`;
    return x.level === 0 && a.category === 'education' ? `${title}에서 접한 ${topic} 실습으로 익힐 차례입니다.` : `${josa(title, '과')} 같은 분야(${label})로 이어지는 활동입니다.`;
  }
  function recommend(student, base, k = 3) {
    const diag = diagnose(student, base), [s, info] = profile(student);
    const pool = Object.values(WEB.activities).filter((a) => allowed(s, a)).map((a) => { const [v, item, field] = step(info.items, a, s.interests); return { ...score(s, a, diag, v), item, field, done: already(info.titles, a) }; });
    const skip = pool.filter((x) => x.done).length, chosen = [], host = (a) => a.host.trim().split(/\s+/)[0];
    const soon = (a) => { if (grade(s) !== 1 || !a.deadline) return [0, 0]; const n = days(today, a.deadline); return [n >= 7 ? 1 : 0, -n]; };
    const adjusted = (x) => chosen.reduce((v, c) => v * (host(c.act) === host(x.act) ? E.fit.host : c.act.category === x.act.category ? E.fit.category : 1), x.total);
    const above = (a, b) => { const p = [adjusted(a), ...soon(a.act), a.act.id], q = [adjusted(b), ...soon(b.act), b.act.id], i = p.findIndex((v, j) => v !== q[j]); return i >= 0 && p[i] > q[i]; };
    while (pool.length && chosen.length < k + skip) { const best = pool.reduce((a, b) => (above(b, a) ? b : a)); best.score = adjusted(best); pool.splice(pool.indexOf(best), 1); chosen.push(best); }
    return chosen.filter((c) => !c.done).slice(0, k).map(({ act, score: v, points, chain, hit, item, field }) => {
      const r = reasons(s, act, chain, hit);
      return {
        activity_id: act.id, score: v, breakdown: points, path: [chain.length ? L[chain[0].from] : act.title, ...chain.map((e) => L[e.to])], reasons: item ? [stepReason(act, item, field), r[0], r[2]] : r,
        ...(item ? { because: [{ title: item.title, field, label: L[`skill:${field}`] }] } : {})
      };
    });
  }
  const has = (s) => rows(s.activities).length > 0;
  return { classify, diagnose, recommend, basic, has };
})();

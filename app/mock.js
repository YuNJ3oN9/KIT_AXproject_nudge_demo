/* 임시 추천. 백엔드가 연결되면 쓰이지 않는다.
   활동, 학사일정, 전공, 지식 그래프는 app/data의 실제 자료이고, 고르는 규칙과 학생 점수만 임시다. */
let TODAY = DATA.today; // 서버가 있으면 GET /config의 today로 바뀐다
const day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const gap = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const md = (s) => `${+s.slice(5, 7)}월 ${+s.slice(8)}일`;
const nick = (s) => s.name.replace('가상학생 ', '');
// 받침에 맞춰 조사를 고른다. 한글로 끝나는 말에만 쓴다.
const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);

// 계획의 목표일. 신청 기간이 아직 공지되지 않은 대회는 대회 시작일을, 언제나 할 수 있는 활동은 준비일수만큼 뒤를 쓴다.
const aim = (a) => (a.deadline ? { date: a.deadline, label: '마감' } : a.status === 'always' ? { date: plus(TODAY, Math.max(a.prep_days_est, 4)), label: '스스로 정한 목표일' } : (({ date, label, estimated } = {}) => ({ date, label, estimated }))((a.events || []).find((e) => e.date >= TODAY)));

const MOCK = (() => {
  const L = DATA.labels;
  const next = (from, rel) => DATA.edges.filter((e) => e[0] === from && e[1] === rel).map((e) => e[2]);
  const major = (s) => DATA.majors.find((m) => m.id === s.major_id);

  // 공고의 신청 자격 가운데 학년으로 가를 수 있는 것. [최소 학년, 최대 학년]
  const YEARS = {
    'kit-kec-winter-2026': [3, 4], 'kit-intops-winter-2026': [3, 4], 'kit-pes-winter-2027': [3, 4],
    'kit-airobot-2027': [2, 2], 'nims-intern-2027': [4, 4], 'eng-cert-2027-1': [4, 4], 'eng-cert-2027-2': [4, 4]
  };
  // 학회 회원이나 멘토가 필요해 바로 시작하기 어려운 것
  const HARD = ['ieee-cas-sdc-2027', 'ieee-aps-sdc-2027'];
  const FIT = { 1: ['program', 'contest'], 2: ['contest', 'education'], 3: ['contest', 'cert'], 4: ['job', 'cert', 'program'] };
  const STAGE = { 1: '관심 분야를 찾는', 2: '경험을 쌓는', 3: '목표 직무를 준비하는', 4: '지원을 앞둔' };

  // 지금 학년까지 배운 도구 가운데 이 역량으로 이어지는 것
  const toolFor = (s, skill) => Object.entries(major(s).tools_by_year).filter(([y]) => +y <= s.year)
    .flatMap(([, t]) => t).find((t) => next('tool:' + t, 'builds').includes('skill:' + skill));

  // 자율전공학부 신입생: 전공이 없고 입학 전이라, 신입생용 자료 가운데 지금 할 수 있는 것만 권한다.
  const FRESH = {
    entrance: '입학 전에 챙겨야 하는 일입니다.', major: '전공을 고르는 데 필요한 일을 순서대로 준비할 수 있습니다.',
    explore: '전공을 고르기 전에 내 관심 분야를 알아볼 수 있습니다.', basic: '입학 전에 기초를 다질 수 있습니다.'
  };
  function fresh(s, k) {
    // 서버의 추천 순서와 같게 둔다. 목록에 없는 활동은 뒤에 붙는다.
    const order = ['fy-major-choice', 'chest-idea-2027', 'fy-scholar-2027', 'fy-work24-test', 'kriss-shortform-2027', 'jindo-aisong-2027', 'fy-kmooc', 'mpm-slogan-2026'], at = (a) => (order.indexOf(a.id) + 1 || 99);
    return DATA.activities.filter((a) => (a.target === 'freshman' || a.first_year_pick) && a.status !== 'past_example' && a.major_ids.includes(s.major_id) && aim(a).date > TODAY)
      .sort((a, b) => at(a) - at(b)).slice(0, k)
      .map((a) => ({ activity_id: a.id, activity: a, score: 0, path: [], reasons: [
        a.first_year_pick ? '1학년도 도전할 수 있는 공모전입니다.' : FRESH[a.category], a.benefits.length ? `혜택: ${a.benefits.join(', ')}` : `대상: ${a.eligibility}`,
        a.deadline ? `마감까지 ${gap(TODAY, a.deadline)}일 남았습니다.` : a.status === 'always' ? '마감이 없어 언제나 할 수 있습니다.' : `신청 시기는 ${a.when}입니다.`
      ] }));
  }

  function recommend(s, k) {
    if (major(s).undecided) return fresh(s, k);
    return DATA.activities.filter((a) => {
      const y = YEARS[a.id];
      return a.deadline && gap(TODAY, a.deadline) >= Math.max(1, a.prep_days_est) && a.target !== 'freshman' && a.major_ids.includes(s.major_id) && (!y || (s.year >= y[0] && s.year <= y[1]));
    }).map((a) => {
      const hit = a.skills.filter((x) => s.interests.includes(x)), left = gap(TODAY, a.deadline);
      const skill = hit.find((x) => toolFor(s, x)) || hit[0] || a.skills.find((x) => toolFor(s, x)) || a.skills[0];
      const tool = toolFor(s, skill), fit = FIT[s.stage].includes(a.category);
      const score = Math.min(2, hit.length) * 25 + (tool ? 12 : 0) + (fit ? 20 : 0) + (left >= a.prep_days_est * 1.5 ? 10 : 0)
        - (HARD.includes(a.id) ? 30 : 0) - (a.field === '마일리지' ? 40 : 0);
      const career = next(a.id, 'prepares_for').find((c) => next(s.major_id, 'leads_to').includes(c));
      const free = busy(a.deadline).filter((c) => c.type === 'exam').length === 0;
      return {
        activity_id: a.id, activity: a, score,
        path: [major(s).name, tool, L['skill:' + skill], a.title, career && L[career]].filter(Boolean),
        reasons: [
          hit.length ? `관심 분야인 ${josa(L['skill:' + hit[0]], '과', '와')} 이어집니다.` : `${L['skill:' + skill]} 경험을 더할 수 있습니다.`,
          tool ? `전공 수업에서 다루는 도구(${tool})를 쓸 수 있습니다.` : fit ? `${STAGE[s.stage]} 지금 단계에 맞는 활동입니다.` : `신청 자격: ${a.eligibility}`,
          free ? `마감까지 ${left}일이고 그사이 시험이 없습니다.` : `마감까지 ${left}일이라 시험 기간을 비우고 준비할 수 있습니다.`
        ]
      };
    }).sort((a, b) => b.score - a.score || (a.activity.deadline < b.activity.deadline ? -1 : 1)).slice(0, k);
  }

  function push(s) {
    // 신입생에게는 입학 전에 마감되는 일을 먼저 알린다.
    const r = major(s).undecided ? recommend(s, 12).find((x) => x.activity.category === 'entrance') : recommend(s, 1)[0];
    if (!r) return null;
    if (!r.activity.deadline) return { ...r, send: false, activity: null, timing_reason: '지금 마감이 가까운 활동이 없습니다.' };
    const left = gap(TODAY, r.activity.deadline);
    const exam = !major(s).undecided && DATA.calendar.find((c) => c.type === 'exam' && c.end < TODAY && gap(c.end, TODAY) <= 14);
    return {
      ...r, send: true, impression_id: null, style: 'deadline',
      headline: `${nick(s)} 님, 준비할 시간이 ${left}일 있어요`,
      body: `${r.activity.title}, 지금 시작하면 여유 있게 끝낼 수 있습니다.`,
      timing_reason: `${exam ? '기말시험이 끝났고 ' : ''}마감까지 ${left}일 남아 지금 알려드려요`
    };
  }

  // 학생 자료의 마일리지는 비교과 활동만 담고 있어, 교과까지 합산하는 인재인증 점수는 시연용으로 정했다.
  const POINTS = { s1: 3150, s2: 4680, s3: 6900, s4: 5920, s5: 11300 };
  function mileage(s) {
    const total = POINTS[s.id] ?? 0, levels = [5500, 7500, 12000].map((threshold, i) => ({ no: i + 1, threshold }));
    const n = levels.find((l) => l.threshold > total);
    return { total, levels, next: n ? { ...n, remaining: n.threshold - total } : null, simulated: true, source_url: 'https://www.imaeil.com/page/view/2026090914570015653' };
  }

  const busy = (deadline) => DATA.calendar.filter((c) => c.type !== 'academic' && c.end >= TODAY && c.start <= deadline);
  const TASKS = {
    contest: [['요강 확인', ['공고문과 평가 기준 읽기', '팀으로 나갈지 정하기', '지난 수상작 찾아보기']], ['기획과 자료 준비', ['주제와 목표 정하기', '필요한 도구와 자료 모으기']], ['제작과 점검', ['첫 결과물 완성하기', '평가 기준에 맞춰 고치기']], ['제출', ['제출 서류 확인하기', '마감 하루 전에 제출하기']]],
    job: [['공고 분석', ['자격 요건 확인하기', '내 경험과 맞는 항목 표시하기']], ['서류 준비', ['경험을 직무 중심으로 정리하기', '자기소개서 초안 쓰기']], ['첨삭과 보완', ['취업 상담에서 첨삭받기', '증빙 서류 챙기기']], ['지원', ['지원서 마지막 확인하기', '마감 전에 제출하기']]],
    entrance: [['신청 내용 확인', ['신청 자격과 조건 읽기', '필요한 서류 적어 두기']], ['자료 준비', ['필요한 서류 모으기']], ['신청서 작성', ['신청서 쓰기', '빠진 항목 점검하기']], ['신청', ['마감 전에 신청하기', '접수 여부 확인하기']]],
    program: [['모집 내용 확인', ['신청 자격 확인하기', '시간표와 겹치는지 보기']], ['신청 준비', ['지원 동기 정리하기', '필요한 서류 확인하기']], ['서류 작성', ['신청서 작성하기', '빠진 항목 점검하기']], ['신청', ['마감 전에 신청하기', '접수 여부 확인하기']]],
    education: [['과정 확인', ['교육 내용과 일정 보기', '수강 대상과 비용 확인하기']], ['기초 복습', ['관련 전공 수업 자료 다시 보기']], ['수강 준비', ['배우고 싶은 점 적기', '실습 환경 확인하기']], ['신청', ['마감 전에 신청하기', '접수 여부 확인하기']]],
    cert: [['응시 자격 확인', ['큐넷에서 응시 자격 확인하기', '종목 정하기']], ['공부 계획', ['시험 범위 나누기', '교재 정하기']], ['핵심 과목 공부', ['과목별 요점 정리하기', '기출문제 한 회 풀기']], ['원서 접수', ['접수 기간에 신청하기', '수험표와 시험장 확인하기']]]
  };
  const ALWAYS = [['고르기', ['내용을 훑어보고 하나 고르기', '언제 할지 시간 정하기']], ['시작하기', ['첫 부분 해 보기']], ['끝까지 하기', ['남은 부분 마치기']], ['정리', ['결과와 느낀 점 적어 두기', '다음에 할 일 정하기']]];
  // 전공 선택의 할 일과 순서는 백엔드 scheduler.py의 MAJOR_CHOICE와 같다. 학부 안내에 있는 절차만 쓴다.
  const CHOICE = [['관심 전공 좁히기', ['고를 수 있는 전공 훑어보기', '직업심리검사 해 보기', '관심 전공을 3지망까지 적기(사전조사)']], ['전공 탐색', ['KITopia에서 전공 소개 듣기', '연구실 탐방과 선배와의 대화 참여하기', '5월경 두 번째 사전조사에 답하기']], ['비교와 상담', ['후보 전공의 과목과 진로 비교하기', '2학기 AB학입문 듣기', '지도교수 상담 1회 이상 받기', '두 학기 합쳐 20학점 이상 채울 수 있는지 보기']], ['전공 결정과 신청', ['신청 날짜 공지 확인하기', '전공 하나 정하기', '신청 기간에 전공배정 신청하기']]];
  function choice(a, s) {
    const { date } = aim(a), last = a.events[a.events.length - 1].date;
    const mark = (w) => DATA.calendar.filter((c) => c.label.includes(w) && c.start > TODAY && c.start < date).map((c) => c.start).sort().pop() || TODAY;
    const cuts = [TODAY, mark('1학기 개강'), mark('하계방학 시작'), plus(date, -14)].sort();
    const rule = major(s)?.assignment || {};
    // 단계의 처음과 끝이 쉬는 날이면 안쪽으로 당긴다(백엔드와 같음).
    const avoided = busy(last), off = (d) => avoided.some((c) => d >= c.start && d <= c.end);
    const trim = (d, by) => { while (off(d)) d = plus(d, by); return d; };
    return {
      goal: { date: last, label: '전공배정 신청 마감' }, avoided,
      stages: CHOICE.map(([title, tasks], i) => ({ no: i + 1, title, tasks, start: trim(cuts[i], 1), end: trim(i < 3 ? plus(cuts[i + 1], -1) : last, -1) })),
      notices: [`전공배정 신청 날짜는 아직 공개 전입니다. ${md(date)}은 2026학번 일정을 보고 잡은 예상입니다.`,
        rule.type === 'capacity' ? `전공마다 입학정원의 ${rule.limit_pct}%까지 배정합니다. 넘을 때의 선발 기준은 아직 공개 전입니다.` : '희망 전공을 100% 보장합니다.',
        "'예상'으로 표시된 시험 기간은 학교 공지가 아니라 팀이 추정한 날짜입니다."]
    };
  }
  function plan(a, s) {
    if (a.category === 'major') return choice(a, s);
    const goal = aim(a), notices = [], days = [];
    // 목표가 멀면 준비일수에 여유 30%를 더한 날부터 시작한다.
    const from0 = plus(goal.date, -Math.ceil(a.prep_days_est * 1.3)), begin = !a.deadline && from0 > TODAY ? from0 : TODAY;
    const avoided = busy(goal.date).filter((c) => c.end >= begin);
    for (let d = begin; d <= goal.date; d = plus(d, 1)) if (!avoided.some((c) => d >= c.start && d <= c.end)) days.push(d);
    const cut = [0, .2, .5, .85, 1].map((r) => Math.round(r * days.length)), last = days.length - 1;
    const stages = (a.status === 'always' ? ALWAYS : TASKS[a.category]).map(([title, tasks], i) => {
      const from = Math.min(cut[i], last);
      return { no: i + 1, title, tasks, start: days[from], end: days[Math.max(from, Math.min(last, cut[i + 1] - 1))] };
    });
    // 접수가 아직 열리지 않은 활동은 마지막 단계를 접수 시작일 이후로 맞추고, 그 앞은 준비 기간으로 둔다.
    if (a.open_date > stages[3].start) {
      const before = days.filter((d) => d < a.open_date);
      stages[3].start = days.find((d) => d >= a.open_date);
      if (!stages[3].start) { // 접수 기간이 모두 시험과 겹치면 접수만 첫날에 한다
        stages[3].start = stages[3].end = a.open_date;
        notices.push('접수 기간이 시험과 겹쳐, 접수만 첫날에 하도록 넣었습니다.');
      }
      stages[2].end = before[before.length - 1];
    }
    if (a.status === 'always') notices.push('마감이 없는 활동이라 오늘부터 하는 계획으로 만들었습니다.');
    else if (!a.deadline) notices.push(`신청 기간이 아직 공지되지 않아 ${goal.label} 날짜를 기준으로 짰습니다.`);
    if (avoided.some((c) => c.estimated)) notices.push("'예상'으로 표시된 시험 기간은 학교 공지가 아니라 팀이 추정한 날짜입니다.");
    return { goal, avoided, stages, notices };
  }

  // 한 단계를 시험과 공휴일에서 끊은 실제 작업 구간으로 나눈다.
  function parts(g, avoided) {
    const out = [];
    for (let d = g.start; d <= g.end; d = plus(d, 1)) {
      if (avoided.some((c) => d >= c.start && d <= c.end)) continue;
      const l = out[out.length - 1];
      if (l && plus(l[1], 1) === d) l[1] = d; else out.push([d, d]);
    }
    return out.length ? out : [[g.start, g.end]];
  }

  function diagnose(s) {
    // 엔진 diagnosis.py와 같은 산정 기준. 성적이나 입학 전 기록이 없는 축은 null이다.
    const plusBy = { research: [30, { lab: 30, paper: 35 }], project: [35, { intern: 30, club: 20, contest: 25 }], cert: [30, { cert: 40, training: 30 }], global: [35, { language: 55 }] };
    const of = ([base, by]) => Math.min(100, base + s.experiences.reduce((n, e) => n + (by[e] || 0), 0));
    const scores = { theory: s.gpa == null ? null : Math.round(55 + 40 * Math.min(1, Math.max(0, (s.gpa - 2) / 2))), research: of(plusBy.research), project: of(plusBy.project), tools: s.enroll_date > TODAY ? null : { 1: 55, 2: 70, 3: 85, 4: 95 }[s.year], cert: of(plusBy.cert), global: of(plusBy.global) };
    if (scores.theory == null && !s.experiences.length) return { scores, strengths: [], gaps: [] };
    const order = Object.keys(scores).filter((k) => scores[k] != null).sort((a, b) => scores[b] - scores[a]);
    return { scores, strengths: order.slice(0, 2), gaps: order.slice(-2).sort((a, b) => scores[a] - scores[b]) };
  }
  // 구글 캘린더에 하나씩 넣을 일정: 날짜를 고른 계획은 할 일마다 이어진 날끼리 묶고(고르지 않은 날은 넣지 않는다), 아니면 단계 기간대로.
  function events(a, p) {
    const out = [];
    for (const g of p.stages) {
      if (!p.when) { for (const [from, to] of parts(g, p.avoided)) out.push({ from, to, title: `${g.no}단계 ${g.title}`, text: g.tasks.join('\n') }); continue; }
      g.tasks.forEach((t, i) => { let run; for (const d of [...(p.when[`${g.no}-${i}`] || [])].sort()) { if (run && plus(run.to, 1) === d) run.to = d; else out.push(run = { from: d, to: d, title: t, text: `${g.no}단계 ${g.title}` }); } });
    }
    out.push({ from: p.goal.date, to: p.goal.date, title: p.goal.label, text: a.source_url || '' });
    return out.sort((x, y) => (x.from < y.from ? -1 : x.from > y.from ? 1 : 0)).map((e) => ({ ...e, url: 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `${e.title} · ${a.title}`, dates: `${e.from.replace(/-/g, '')}/${plus(e.to, 1).replace(/-/g, '')}`, details: e.text }) }));
  }
  function ics(a, s, p = plan(a, s)) {
    const n = (x) => x.replace(/-/g, ''), t = (x) => x.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'), enc = new TextEncoder();
    // RFC 5545: 한 줄은 75바이트까지, 넘으면 다음 줄을 공백으로 시작한다.
    const fold = (line) => { let out = '', size = 0; for (const c of line) { const b = enc.encode(c).length; if (size + b > 75) { out += '\r\n '; size = 1; } out += c; size += b; } return out; };
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const ev = (uid, start, end, sum, desc) => ['BEGIN:VEVENT', `UID:${uid}@nudge-ai.example`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${n(start)}`, `DTEND;VALUE=DATE:${n(plus(end, 1))}`, `SUMMARY:${t(sum)}`, `DESCRIPTION:${t(desc)}`, 'END:VEVENT'];
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nudge AI//KO', 'CALSCALE:GREGORIAN',
      ...(p.when ? p.stages.flatMap((g) => [...new Set(g.tasks.flatMap((_, i) => p.when[`${g.no}-${i}`] || []))].sort().map((d) => { const l = g.tasks.filter((_, i) => p.when[`${g.no}-${i}`]?.includes(d)); return ev(`${a.id}-${g.no}-${n(d)}`, d, d, `${l[0]}${l.length > 1 ? ` 외 ${l.length - 1}개` : ''} · ${a.title}`, l.join('\n')); })).flat() : p.stages.flatMap((g) => parts(g, p.avoided).flatMap(([from, to]) => ev(`${a.id}-${g.no}-${n(from)}`, from, to, `${g.no}단계 ${g.title} · ${a.title}`, g.tasks.join('\n'))))),
      ...ev(`${a.id}-end`, p.goal.date, p.goal.date, `${p.goal.label} · ${a.title}`, a.source_url), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }
  return { recommend, push, mileage, plan, diagnose, events, ics };
})();

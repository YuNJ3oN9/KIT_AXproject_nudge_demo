/* 서버 대신 data.js에 담긴 엔진 결과를 돌려준다. 진단만 여기서 다시 계산하고(nudge_engine/diagnosis.py와 같은 식),
   추천은 엔진이 모든 경우를 미리 계산한 표에서 찾는다. */
const API = (() => {
  const X = WEB.dx, turn = {};
  const card = (r) => ({ ...r, activity: WEB.activities[r.activity_id] });
  const major = (s) => WEB.majors.find((m) => m.id === s.major_id), entering = (s) => s.enroll_date > WEB.today;
  function basic(s, tools = 0) {
    const year = Math.min(4, Math.max(1, s.year || 1)), done = Object.keys(X.experiences).filter((e) => (s.experiences || []).includes(e));
    const raw = { theory: s.gpa == null ? null : Math.round(55 + 40 * Math.min(1, Math.max(0, (s.gpa - 2) / 2))), tools: entering(s) ? null : X.tools[year] };
    for (const [axis, [base, bonus]] of Object.entries(X.rules)) raw[axis] = Math.min(100, base + done.reduce((n, e) => n + (bonus[e] || 0), 0));
    raw.tools = RECORD.withTools(raw.tools, tools);
    const scores = Object.fromEntries(X.axes.map((a) => [a, raw[a]]));
    const deep = done.some((e) => X.deep.includes(e)), n = done.length;
    const no = year >= 4 && deep && n >= 2 ? 4 : (deep && n >= 3) || (year >= 4 && n >= 2) ? 3 : n >= 2 || (year >= 3 && n >= 1) || year >= 4 ? 2 : 1;
    const why = n ? `기록된 경험이 ${n}가지(${done.map((e) => X.experiences[e]).join('·')})` : '기록된 경험이 아직 없는 상태';
    const advice = no === 1 && major(s)?.undecided ? X.undecided_advice : X.advice[no];
    const stage = { no, name: X.stages[no], reason: `${entering(s) ? '입학 전이고' : `${year}학년이고`} ${why}라서, ${advice}` };
    if (scores.theory === null && !n) return { scores, strengths: [], gaps: [], stage, feedback: X.no_record };
    const order = X.axes.filter((a) => scores[a] !== null).sort((a, b) => scores[b] - scores[a]);
    const strengths = order.slice(0, 2), gaps = order.slice(-2).sort((a, b) => scores[a] - scores[b]), g = gaps[0];
    return {
      scores, strengths, gaps, stage,
      feedback: `${X.with[strengths[0]]} ${X.names[strengths[1]]} 점수가 가장 높습니다. 가장 낮은 축은 ${X.names[g]}(${scores[g]}점)입니다. ${X.steps[g]} 보완할 수 있습니다.`
    };
  }
  const diagnose = (s) => RECORD.diagnose(s, basic);
  function recommend(s) {
    if (RECORD.has(s)) return { items: RECORD.recommend(s, basic).map(card) }; // 비교과 활동을 올렸을 때만 여기서 계산한다
    const d = diagnose(s), R = WEB.recs, gaps = d.gaps.map((a) => (R.fillable.includes(a) ? a : '-'));
    const ids = R.table[[s.id, R.own.includes(s.major_id) ? s.major_id : '-', s.year, d.stage.no, ...gaps].join('|')];
    if (!ids) throw new Error('추천 결과를 찾지 못했습니다');
    return { items: ids.map((i) => card(R.pool[i])) };
  }
  // 전공 선택 계획만 모집단위마다 다르다.
  const key = (s, id) => (WEB.plans[id] ? id : `${id}|${s.major_id}`);
  // 부를 때마다 네 가지 문구 유형을 차례로 보여준다. 링크 판에서는 클릭으로 학습하지 않는다.
  function banner(s) {
    const b = WEB.banners[s.id]; if (!b) return null;
    const i = turn[s.id] ??= WEB.students.findIndex((x) => x.id === s.id); turn[s.id]++;
    const { copies, ...rest } = b;
    return { ...card(rest), ...copies[i % copies.length], impression_id: null };
  }
  return {
    start: async () => true, isLive: () => true, today: async () => WEB.today,
    students: async () => WEB.students, majors: async () => WEB.majors, majorChoice: async () => WEB.choice, mileage: async (s) => WEB.certs[s.id], calendar: async () => WEB.calendar,
    banner: async (s) => banner(s), diagnose: async (s) => diagnose(s), classify: async (activities) => RECORD.classify(activities), recommend: async (s) => recommend(s),
    plan: async (s, id) => WEB.plans[key(s, id)], ics: async (s, id) => ({ url: 'ics/' + key(s, id).replace('|', '_') + '.ics' }),
    event() {}
  };
})();

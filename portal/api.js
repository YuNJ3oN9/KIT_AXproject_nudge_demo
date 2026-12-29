/* 서버 대신 data.js에 담긴 엔진 결과를 돌려준다. 진단만 화면에서 다시 계산하고(record.js의 basic),
   추천은 엔진이 모든 경우를 미리 계산한 표에서 찾는다. */
const API = (() => {
  const turn = {}, basic = RECORD.basic;
  const card = (r) => ({ ...r, activity: WEB.activities[r.activity_id] });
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
    share: {
      note: '앱에도 반영되도록 이 브라우저에 잠시 둡니다. 다른 곳으로 보내지 않습니다. 올린 내용을 지우면 바로 사라지고, 3시간이 지나면 더 쓰지 않고 다음에 열 때 지웁니다.',
      get: async (id) => SHARE.get(id), put: async (id, list) => SHARE.put(id, list), drop: async (id) => SHARE.drop(id)
    },
    event() {}
  };
})();

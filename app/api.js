/* 서버 대신 data.js에 담긴 엔진 결과를 돌려준다. 고른 활동과 체크 표시는 이 폰의 브라우저에만 남는다.
   같은 브라우저의 포털에서 비교과 활동을 올렸을 때만 record.js로 추천과 진단을 다시 계산한다. */
const API = (() => {
  const card = (r) => ({ ...r, activity: DATA.activities.find((a) => a.id === r.activity_id) });
  // 전공 선택 계획만 모집단위마다 다르다.
  const key = (s, a) => (DATA.plans[a.id] ? a.id : `${a.id}|${s.major_id}`);
  return {
    start: async () => true, isLive: () => true, source: () => 'live', students: async () => DATA.students,
    picked: async () => null, pick: async () => {}, reset: async () => { SHARE.drop(); return { ok: true }; },
    mileage: async (s) => MOCK.mileage(s), diagnose: async (s) => (RECORD.has(s) ? RECORD.diagnose(s, RECORD.basic) : DATA.diag[s.id]),
    async push(s) {
      const { copies, ...p } = DATA.push[s.id];
      return copies ? { ...card(p), ...copies[DATA.students.indexOf(s) % copies.length], impression_id: null } : { ...p, activity: null };
    },
    recommend: async (s) => ({ items: (RECORD.has(s) ? RECORD.recommend(s, RECORD.basic, 12) : DATA.recs[s.id]).map(card) }),
    shared: async (s) => SHARE.get(s.id), unshare: async (s) => SHARE.drop(s.id), classify: async (list) => RECORD.classify(list), onShare: (fn) => SHARE.watch(fn),
    plan: async (s, a) => DATA.plans[key(s, a)], ics: async (s, a) => ({ url: 'ics/' + key(s, a).replace('|', '_') + '.ics' }),
    event() {}
  };
})();
// 홈 메뉴 그림은 직접 그린 것이다. 학교 앱의 그림과 로고는 링크 판에 쓰지 않는다.
const HOME_ICONS = ['M4 5h16v11H4zM9 20h6M12 16v4', 'M5 12l5 5 9-10', 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', 'M6 3h9l4 4v14H6zM9 12h7M9 16h5', 'M4 5h7v7H4zM13 5h7v4h-7zM13 12h7v7h-7zM4 15h7v4H4z', 'M3 6h18v13H3zM3 7l9 7 9-7', 'M5 5h14v12H5zM5 12h14M8 17v2M16 17v2', 'M4 12l5-6 6 6-6 6zM15 6l5 6-5 6', 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-3 2-3 8 0 9v9', 'M4 21V9l8-5 8 5v12zM10 21v-6h4v6', 'M7 3h10v18H7zM10 8h4M10 12h4', 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14']
  .map((d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`);

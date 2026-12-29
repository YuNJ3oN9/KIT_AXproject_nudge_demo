const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WD = '일월화수목금토';
const KINDS = { program: '교내', contest: '공모전', job: '채용·일경험', education: '교육', cert: '자격시험', entrance: '입학 준비', major: '전공 선택', explore: '전공 탐색', basic: '기초 교육' };
const wd = (d) => WD[day(d).getDay()];
const dd = (d) => { const n = gap(TODAY, d); return n > 0 ? `D-${n}` : n === 0 ? '오늘 마감' : '마감'; };
const span = (a, b) => (a === b ? `${md(a)}(${wd(a)})` : `${md(a)}(${wd(a)}) ~ ${md(b)}(${wd(b)})`);
const store = { m: {}, get(k) { try { return JSON.parse(localStorage.getItem('biskit-' + k)) ?? this.m[k]; } catch { return this.m[k]; } }, set(k, v) { this.m[k] = v; try { localStorage.setItem('biskit-' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 동작은 계속 */ } } };

const st = { students: [], me: null, recs: [], push: null, mile: null, plans: {}, chat: [], talk: [], room: 'ai', bot: '기본 챗봇', filter: 'all', draw: 0 };

const svg = (body, attr = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${attr}>${body}</svg>`;
const line = (body) => svg(body, 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"');
const I = {
  back: line('<path d="M15 4l-8 8 8 8" stroke-width="2.4"/>'), next: line('<path d="M9 5l7 7-7 7"/>'),
  bell: line('<path d="M5 18.5h14l-1.6-3V10a5.4 5.4 0 0 0-10.8 0v5.5z M10 21h4"/>'), menu: line('<path d="M3 5h18M3 12h18M3 19h18"/>'),
  gear: line('<circle cx="12" cy="12" r="3"/><path d="M10 2.8h4l.6 2.6 2 1.1 2.5-.8 2 3.4-1.9 1.8v2.2l1.9 1.8-2 3.4-2.5-.8-2 1.1-.6 2.6h-4l-.6-2.6-2-1.1-2.5.8-2-3.4 1.9-1.8v-2.2L2.9 9.100l2-3.4 2.500.8 2-1.100z"/>'),
  find: line('<circle cx="11" cy="11" r="7"/><path d="M16.500 16.500L21 21"/>'),
  face: svg('<circle cx="12" cy="12" r="12" fill="#9cc6ec"/><circle cx="12" cy="8.700" r="3.100" fill="#fff"/><ellipse cx="12" cy="16" rx="6" ry="3" fill="#fff"/>', 'class="face"'),
  send: line('<path d="M12 20V5M5.500 11L12 4.500 18.500 11" stroke-width="2.200"/>'),
  tv: svg('<circle cx="12" cy="12" r="12" fill="#6fd8e8"/><rect x="7" y="8" width="10" height="8" rx="2.500" fill="none" stroke="#fff" stroke-width="1.200"/><path d="M10.500 6.500L12 8l1.500-1.500" fill="none" stroke="#fff" stroke-width="1.200"/><g fill="#fff"><circle cx="9.800" cy="12" r=".7"/><circle cx="12" cy="12" r=".7"/><circle cx="14.200" cy="12" r=".7"/></g>'),
  team: svg('<circle cx="12" cy="12" r="12" fill="#7fb8f5"/><g fill="#fff"><circle cx="9" cy="9.8" r="2.2"/><circle cx="15.4" cy="10.300" r="1.800"/><path d="M4.900 16.600a4.100 3.600 0 0 1 8.200 0z M14 16.600a5 5 0 0 0-1-3.200 3.600 3.200 0 0 1 6 3.200z"/></g>'),
  ai: svg('<circle cx="12" cy="12" r="12" fill="#e4f0ff"/><path d="M12 5.500l1.700 4.800 4.800 1.700-4.800 1.700L12 18.500l-1.700-4.800L5.500 12l4.800-1.700z" fill="#0f7bec"/>'),
  biskit: (g, b, r = 2.6) => svg(`<path d="M3.500 12L9 6M3.500 12L9 18M9 6l6 6M9 18l6-6M9 12l6-6M9 12l6 6M15 6l5.500 6M15 18l5.500-6" stroke="${b}" stroke-width="1.100" fill="none"/>` +
    [[3.5, 12, g], [9, 6, g], [9, 18, g], [15, 12, g], [9, 12, b], [15, 6, b], [15, 18, b], [20.5, 12, b]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(''))
};
const TABS = [
  ['home', '홈', svg('<path d="M12 1.500L2 9.500V21a2 2 0 0 0 2 2h5.500v-6a1.500 1.500 0 0 1 1.500-1.500h2a1.500 1.500 0 0 1 1.500 1.500v6H20a2 2 0 0 0 2-2V9.500z"/>')],
  ['class', '수업관리', svg('<path d="M12 2L.5 8 12 14.200 23.500 8z M4 11.800V18a4.500 4.500 0 0 0 4.500 4.500h7A4.500 4.500 0 0 0 20 18v-6.200l-8 4.200z"/>')],
  ['chat', '채팅', svg('<path d="M12 .8A11.200 11.200 0 0 0 2 17L1 22.200c-.1.600.300 1 .9.900L7 22a11.200 11.200 0 1 0 5-21.200z"/><g fill="#fff"><circle cx="7.500" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="16.500" cy="12" r="1.300"/></g>')],
  ['biskit', '비스킷', I.biskit('currentColor', 'currentColor', 2)],
  ['my', '마이페이지', svg('<circle cx="12" cy="6.500" r="5"/><path d="M7.500 13h9a6 6 0 0 1 6 5c.2 2.500-1.800 4-3.500 4H5c-1.700 0-3.700-1.500-3.500-4a6 6 0 0 1 6-5z"/>')]
];

const head = (title, o = {}) => `<header class="top">${o.back ? `<button class="side l" data-back aria-label="뒤로">${I.back}</button>` : '<span class="side l"></span>'}<h1>${title}</h1>${o.right || '<span class="side r"></span>'}</header>`;
const inert = (icon, name) => `<button class="side r" data-no aria-label="${name}">${icon}</button>`;
const bell = `<button class="side r" data-go="lock" aria-label="푸시 알림 다시 보기">${I.bell}</button>`;
const dateBox = (d, on) => !d ? '<div class="date any"><b>언제나</b></div>' : `<div class="date${on ? ' on' : ''}"><small>${d.slice(2, 4)}.${d.slice(5, 7)}</small><b>${+d.slice(8)}</b></div>`;
const rec = (id) => st.recs.find((r) => r.activity.id === id) || (st.push?.activity?.id === id ? st.push : null)
  || [st.extra, ...DATA.activities].filter((a) => a?.id === id && (aim(a).date || a.status === 'past_example')).map((activity) => ({ activity, reasons: like(activity).map((x) => `관심 분야인 ${josa(DATA.labels['skill:' + x], '과', '와')} 이어집니다.`), path: [] }))[0];
const like = (a) => a.skills.filter((x) => (st.me.interests || []).includes(x));
const past = (a) => a.status === 'past_example';
const yearOf = (a) => a.school_year || +(String(a.when).match(/20\d\d/) || [0])[0];
const byYear = (list) => [...new Set(list.map(yearOf))].sort((a, b) => b - a).map((y) => [y, list.filter((a) => yearOf(a) === y)]);
const left = (a) => (past(a) ? `${yearOf(a)}년 사례` : a.deadline ? dd(a.deadline) : a.status === 'always' ? '언제나 가능' : `${a.category === 'major' ? '신청' : '대회'}${aim(a).estimated ? '(예상)' : ''} ${dd(aim(a).date)}`);
const when = (a) => (a.status === 'always' ? null : aim(a).date);
const ahead = (s) => DATA.activities.filter((a) => a.category === 'contest' && a.target !== 'freshman' && !a.deadline && aim(a).date && a.major_ids.includes(s.major_id)).sort((a, b) => like(b).length - like(a).length || (aim(a).date < aim(b).date ? -1 : 1));
const unit = () => DATA.majors.find((m) => m.id === st.me.major_id);
const major = () => unit()?.name ?? '';
const grade = (s) => (s.enroll_date > TODAY ? `${s.admission_year}학번 입학 예정` : `${s.year}학년`);
const planKey = () => 'plan-' + st.me.id;
const doneKey = (id) => `done-${st.me.id}-${id}`;
const againKey = (id) => `again-${st.me.id}-${id}`;
const clock = (id) => { const c = store.get('clock-' + st.me.id); return st.mine === id && c?.id === id && c.date > TODAY ? c.date : TODAY; };
const daysKey = (id) => `days-${st.me.id}-${id}`;
const picksOf = (id) => { const v = store.get(daysKey(id)); return v?.length ? v : null; };
const dw = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}(${wd(d)})`;
const planOf = (id) => COACH.apply(st.plans[id], store.get(againKey(id)));
const rooms = () => store.get('rooms') || TEAM.seed();
const roomsOf = (id) => rooms().filter((r) => r.act === id && !(r.demo && TEAM.people(r).includes(st.me.id)));
const roomOf = (id) => roomsOf(id).find((r) => TEAM.people(r).includes(st.me.id));
const leave = (list, act, sid) => list.map((r) => {
  if (r.act !== act || !TEAM.people(r).includes(sid)) return r;
  const slots = r.slots.map((x) => (x.who === sid ? { ...x, who: null } : x)), i = slots.findIndex((x) => x.who);
  return { ...r, slots: i > 0 && !slots[0].who ? [slots[i], ...slots.filter((_, n) => n !== i)] : slots };
}).filter((r) => TEAM.people(r).length);
const teamKey = (id) => `team-${st.me.id}-${id}`;
const teamOf = (id) => ({ roles: {}, ...store.get(teamKey(id)) });
const mates = (id) => { const r = roomOf(id); return r ? TEAM.people(r).filter((x) => x !== st.me.id).map((x) => st.students.find((s) => s.id === x)).filter(Boolean) : []; };
const setTeam = (id, v) => store.set(teamKey(id), { ...teamOf(id), ...v });
const source = () => ({ mock: '지금은 임시 규칙으로 고른 추천입니다. 활동과 일정은 확인된 실제 자료입니다.', part: '추천 서버에 연결했고, 일부는 임시 값입니다.', live: 'AI 엔진이 미리 계산해 둔 추천입니다. 활동과 일정은 확인된 실제 자료입니다.' }[API.source()]);

const V = {
  lock() {
    const p = st.push;
    return `<section id="lock"><p class="d">${md(TODAY)} ${wd(TODAY)}요일</p><p class="c">12:30</p>
      ${p?.activity ? `<button class="noti" data-push><span class="ic">${I.biskit('#fff', '#cfe6ff')}</span><div>${p.source === 'llm' && !p.by ? '<small class="by">Powered by Kanana</small>' : ''}<span class="m"><span>비스킷 탭 시연</span><span>지금</span></span><b>${esc(p.headline)}</b>${esc(p.body)}</div></button>` : `<p class="noti" style="display:block">지금은 알림을 보내지 않습니다.${p?.timing_reason ? ` ${esc(p.timing_reason)}` : ''}</p>`}
      <button class="skip" data-skip>알림을 누르지 않고 앱 열기</button></section>`;
  },
  home() {
    const s = st.me, ev = DATA.calendar.filter((c) => c.type === 'academic' && c.end >= TODAY && c.start >= '2026-12-15').slice(0, 3);
    const names = ['LMS', '전자출결', '휴보강조회', '공결신청', '학생 포털', '웹메일', '통학버스', '비스킷', '식단', '생활관', '클리커', '도서관'];
    return `<header class="top"><div class="logo">비스킷 탭 시연</div><button class="side" data-go="lock" aria-label="푸시 알림 다시 보기">${I.bell}</button>${inert(I.menu, '전체 메뉴')}</header>
      <section class="me"><button class="who" data-sheet>${I.face}${esc(s.name)} 님${I.next}</button>
        <div class="chips"><span class="chip">${esc(grade(s))}</span><span class="chip">${esc(major())}</span></div>
        <div class="two"><button data-no>모바일 학생증</button><button data-go="class">수업관리</button></div></section>
      <section class="grid">${names.map((n, i) => `<button ${n === '비스킷' ? 'data-go="biskit"' : 'data-no'}><i>${HOME_ICONS[i]}</i>${n}</button>`).join('')}</section>
      <section class="sec"><header><h2>학사일정</h2><button class="more" data-no>더보기 ${I.next}</button></header>
        <div class="card">${ev.map((c) => `<div class="row">${dateBox(c.start, c.start <= TODAY)}<div><strong>${esc(c.label)}</strong><small>${span(c.start, c.end)}</small></div></div>`).join('')}</div></section>
      <section class="sec"><small>우리학교의 새로운 소식</small><header><h2>최근 게시물</h2><button class="more" data-no>더보기 ${I.next}</button></header><div class="card empty">구독 중인 채널이 없습니다.</div></section>`;
  },
  class() {
    const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'];
    return head('수업관리') + `<div class="time-h"><h2>강의시간표</h2><span>2026년</span><span>겨울학기</span><span>12.28</span></div>
      <table class="time"><thead><tr><th></th>${days.map((d) => `<th>${wd(d)}<br>${d.slice(5).replace('-', '.')}</th>`).join('')}</tr></thead><tbody>
      ${[9, 10, 11, 12, 13, 14, 15].map((h) => `<tr><td>${String(h).padStart(2, '0')}:00</td>${days.map((d, i) => {
        if (i < 4 && h < 11) return h === 9 ? '<td rowspan="2" class="cls">예시 과목</td>' : '';
        return `<td${d === TODAY ? ' class="today"' : ''}></td>`;
      }).join('')}</tr>`).join('')}</tbody></table>`;
  },
  chat() {
    const crews = rooms().filter((r) => roomOf(r.act)?.id === r.id), crew = crews.find((r) => 't:' + r.act === st.room), ai = !crew && !COURSES[st.room], c = COURSES[st.room];
    const tile = (k, icon, name) => `<button class="room" data-room="${k}" aria-pressed="${k === 'ai' ? ai : String(st.room) === String(k)}">${icon}<span>${name}</span></button>`;
    return head('2026년 겨울학기', { right: inert(I.find, '검색') }) + `<div class="rooms">${tile('ai', I.ai, '금오 AI')}${crews.map((r) => tile('t:' + r.act, I.team, esc(TEAM.short(r.act) + ' 팀'))).join('')}${courses().map((n, i) => tile(i, I.tv, n)).join('')}</div>`
      + (ai ? `<div class="bots">${inert(I.menu, '금오 AI 메뉴').replace('side r', 'side')}<button data-bots>${esc(st.bot)} ${line('<path d="M6 9l6 6 6-6"/>')}</button><button class="side" data-newtalk aria-label="새 채팅">${line('<path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M18.500 3.500l2 2L12 14l-3 1 1-3z"/>')}</button></div>
      <div id="talk" role="log">${talks()}</div>
      <form id="talker"><input name="q" type="text" maxlength="100" autocomplete="off" enterkeyhint="send" placeholder="메시지를 입력하세요." aria-label="금오 AI에게 보낼 메시지"><button type="submit" aria-label="보내기">${I.send}</button></form>`
        : crew ? `<button class="line" data-go="crew-${esc(crew.act)}">${I.face}<span>팀 채팅방 (${TEAM.people(crew).length})</span><small>${TODAY}</small></button><p class="info">공개방에 참여해서 생긴 채팅방이에요. 시연용이라 이 기기 안에서만 이어져요.</p>`
        : `<button class="line" data-go="room-${st.room}">${I.face}<span>단체수강생방</span><small>${TODAY}</small></button><p class="info">${esc(c)}은 시연용으로 만든 가상 과목이고, 채팅 내용은 없습니다.</p>`);
  },
  crew(id) {
    const r = roomOf(id), a = rec(id)?.activity; if (!r || !a) return head('팀 채팅방', { back: 1 }) + '<p class="empty">참여한 방이 없습니다.</p>';
    const hello = (x, i) => (x.who === st.me.id ? '' : says(x.who, i ? `안녕하세요, ${esc(ownerName(x.who))}입니다. ${esc(TEAM.roleName(x.role))} 역할을 맡을게요.` : `안녕하세요, 방장 ${esc(ownerName(x.who))}입니다. 저는 ${esc(TEAM.roleName(x.role))} 역할이에요. 회의는 ${wdays(r.days)}에 해요.`, true));
    const says = (who, text, demo) => (who === st.me.id ? `<div class="mine">${text}</div>` : `<div class="says">${I.face}<div><b>${esc(ownerName(who))}${demo ? '<em>예시</em>' : ''}</b><p>${text}</p></div></div>`);
    return `<header class="top in"><button class="side l" data-back aria-label="뒤로">${I.back}</button>${I.face}<div><b>팀 채팅방 (${TEAM.people(r).length})</b><small>${esc(a.title)}</small></div></header>
      <div class="crew" role="log"><p class="sys">시연용 채팅방이에요. 인사말은 예시이고, 실제로 보내지지 않아요.</p>${r.slots.map((x, i) => (x.who ? `<p class="sys">${esc(ownerName(x.who))} 님이 ${i ? '들어왔어요' : '방을 만들었어요'} · ${esc(TEAM.roleName(x.role))}</p>${hello(x, i)}` : '')).join('')}${TEAM.people(r).length < 2 ? '<p class="sys">다른 학생이 참여하면 여기에서 이야기할 수 있어요.</p>' : ''}${(r.talk || []).map((m) => says(m.who, esc(m.text))).join('')}</div>
      <form id="crewer"><input name="q" type="text" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="메시지를 입력하세요." aria-label="팀 채팅방에 보낼 메시지"><button type="submit" aria-label="보내기">${I.send}</button></form>`;
  },
  room(k) {
    return `<header class="top in"><button class="side l" data-back aria-label="뒤로">${I.back}</button>${I.face}<div><b>단체수강생방</b><small>${esc(COURSES[k] || COURSES[0])}</small></div></header><p class="hush">시연용 화면이라 메시지가 없습니다.</p>`;
  },
  my() {
    const ic = (c, b) => svg(b, `fill="${c}"`);
    const items = [['댓글', ic('#14bfe8', '<circle cx="12" cy="12" r="11"/><g fill="#fff"><circle cx="7.500" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="16.500" cy="12" r="1.300"/></g>')], ['스크랩', ic('#ff6b61', '<path d="M12 1h9a2 2 0 0 1 2 2v9L12.500 22.500a2.500 2.500 0 0 1-3.500 0L1.500 15a2.500 2.500 0 0 1 0-3.500z"/><circle cx="17" cy="7" r="2.300" fill="#ffd0cc"/>')], ['구독중인 채널', ic('#06c488', '<rect x="1" y="3" width="20" height="20" rx="5"/><path d="M11 8.500v9M6.500 13h9" stroke="#fff" stroke-width="2.400"/>')], ['키워드 설정', ic('#14bfe8', '<path d="M2 20l2-3V10a8 8 0 0 1 16 0v7l2 3z"/>')], ['전화번호 안내', ic('#7456e8', '<rect x="2" y="1" width="20" height="22" rx="5"/><g fill="#fff"><circle cx="12" cy="8" r="3"/><rect x="6.500" y="12" width="11" height="4" rx="2"/><rect x="6.500" y="18" width="11" height="1.800" rx=".9"/></g>')], ['Q&A', ic('#6ab800', '<path d="M3 12a9 9 0 0 1 18 0" fill="none" stroke="#a6f08a" stroke-width="2.200"/><rect x="1" y="11" width="5" height="9" rx="2.500"/><rect x="18" y="11" width="5" height="9" rx="2.500"/>')]];
    return head('마이페이지', { right: inert(I.gear, '설정') }) + `<button class="prof" data-sheet>${I.face}<span>${esc(st.me.name)} <small>${esc(major())} ${esc(grade(st.me))}</small></span></button>
      <div style="padding:0 16px"><button class="btn" data-sheet>시연할 가상 학생 바꾸기</button></div>
      <div class="menu">${items.map(([n, i]) => `<button data-no>${i}${esc(n)}</button>`).join('')}</div>
      <div class="menu2"><button data-no>공지사항</button><button data-no>언어설정 <span>한국어</span></button>${st.me.activities ? `<button data-unshare>포털에서 올린 활동 지우기 <span>${st.me.activities.length}건</span></button>` : ''}<button data-reset>시연 기록 지우기 <span>알림, 계획, 체크 표시, 올린 활동</span></button></div>`;
  },
  biskit() {
    const s = st.me, u = unit()?.undecided ? unit() : null, r = !st.used && st.push?.activity && rec(st.push.activity.id) || st.recs[0], m = st.mile, mine = st.mine;
    const saved = mine && rec(mine), max = m.levels[m.levels.length - 1].threshold, pos = (v) => Math.min(100, v / max * 100);
    const kinds = Object.keys(KINDS).filter((k) => st.recs.some((x) => x.activity.category === k));
    if (st.filter !== 'all' && !kinds.includes(st.filter)) st.filter = 'all';
    const first = u ? DATA.activities.filter((a) => ASK.anyone(a) && a.id !== r?.activity.id).sort((a, b) => (a.deadline < b.deadline ? -1 : 1)) : [];
    const list = st.recs.filter((x) => (st.filter === 'all' ? x.activity.id !== r?.activity.id && !first.some((a) => a.id === x.activity.id) : x.activity.category === st.filter));
    const entry = !u && DATA.activities.map((a) => ({ activity: a })).find((x) => x.activity.field === '마일리지' && x.activity.deadline >= TODAY);
    let html = head('비스킷', { right: bell });
    html += `<section class="askbox"><button data-go="ask">${I.biskit('#fff', '#cfe6ff')}<span><b>진로 AI 비서</b>공모전, 마감, 전공을 물어보세요</span>${I.next}</button></section>`;
    if (saved) {
      const done = (store.get(doneKey(mine)) || []).length, all = st.plans[mine]?.stages.reduce((n, g) => n + g.tasks.length, 0);
      const now = clock(mine), c = planOf(mine)?.stages && COACH.check(planOf(mine), store.get(doneKey(mine)) || [], now);
      html += `<section class="sec" style="padding-top:22px"><header><h2>준비 중인 활동</h2></header><button class="card row" style="padding:16px 20px" data-go="plan-${esc(mine)}">${dateBox(when(saved.activity), true)}<div><strong>${esc(saved.activity.title)}</strong><small>${all ? `할 일 ${all}개 가운데 ${done}개 완료` : '계획 이어서 보기'}</small></div>${svg('<path d="M9 5l7 7-7 7" fill="none" stroke="#999" stroke-width="2"/>', 'width="18"')}</button>${c?.late.length ? `<button class="nudge" data-go="plan-${esc(mine)}"><b>실행 코치</b><span>${c.days}일 밀렸어요. 남은 일정을 다시 짜 볼까요?<small>시연용 날짜 ${md(now)} 기준</small></span>${I.next}</button>` : ''}</section>`;
    }
    html += growth();
    html += r ? `<section class="sec lead"><small>${esc(st.used ? `포털에 올린 비교과 활동 ${st.used}건을 반영했어요` : (st.push?.send !== false && st.push?.timing_reason) || `${s.name} 님에게 맞춘 활동`)}</small><header><h2>${esc(nick(s))} 님을 위한 AI 추천</h2></header>
      <div class="card"><div class="tags"><span class="chip">${esc(KINDS[r.activity.category] || r.activity.category)}</span><span class="dday">${left(r.activity)}</span></div>
      <h3>${esc(r.activity.title)}</h3><p class="host">${esc(r.activity.host)}</p>
      <ul class="why">${r.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="btns"><button class="btn sub" data-go="act-${esc(r.activity.id)}">자세히</button><button class="btn" data-go="plan-${esc(r.activity.id)}">4단계 계획 보기</button></div></div></section>`
      : '<section class="sec lead"><div class="card empty">지금 마감 전인 맞춤 활동이 없습니다.</div></section>';
    if (u) {
      const job = DATA.activities.find((a) => a.category === 'major' && a.status !== 'past_example' && aim(a).date), rule = u.assignment || {};
      html += `<section class="sec"><small>${esc(u.name)}</small><header><h2>고를 수 있는 전공 ${u.selectable_major_ids.length}개</h2></header><div class="card">
        <div class="picks">${u.selectable_major_ids.map((x) => `<span>${esc(DATA.majors.find((m) => m.id === x)?.name)}</span>`).join('')}</div>
        <ul class="why">${[rule.text, rule.type === 'capacity' && `${rule.limit_pct}%를 넘을 때의 선발 기준은 ${rule.over_limit_text}`, job && `전공배정 신청은 ${job.when}`].filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${job ? `<button class="btn" data-go="plan-${esc(job.id)}">전공 선택 4단계 계획 보기</button>` : ''}</div></section>`;
    }
    html += `<section class="sec"><small>인재인증</small><header><h2>내 마일리지</h2></header><div class="card">
      <div class="point"><b>${m.total.toLocaleString()}<small>점</small></b><span>${m.next ? `${m.next.no}단계까지 ${m.next.remaining.toLocaleString()}점` : '3단계 달성'}</span></div>
      <div class="bar"><i style="width:${pos(m.total)}%"></i>${m.levels.slice(0, -1).map((l) => `<em style="left:${pos(l.threshold)}%"></em>`).join('')}</div>
      <div class="ticks">${m.levels.map((l) => `<span style="left:${pos(l.threshold)}%">${l.no}단계<br>${l.threshold.toLocaleString()}</span>`).join('')}</div>
      ${entry ? `<button class="tip" data-go="act-${esc(entry.activity.id)}"><span>2학기 자기주도활동 실적을 ${md(entry.activity.deadline)}까지 입력하면 마일리지로 인정됩니다.</span>${I.next}</button>` : ''}
      <p class="fine">${s.enroll_date > TODAY ? '입학한 뒤 활동하면 쌓입니다. 단계 기준은 실제 기준입니다.' : '점수는 시연용 가상 값이고, 단계 기준은 실제 기준입니다.'}</p></div></section>`;
    const early = ahead(s).slice(0, 2);
    if (early.length) html += `<section class="sec"><small>신청 공지 전이라도 준비는 시작할 수 있어요</small><header><h2>미리 준비할 대회</h2></header><div class="card" style="padding:11px 20px">${early.map((a) => `<button class="row" data-go="plan-${esc(a.id)}">${dateBox(aim(a).date)}<div><strong>${esc(a.title)}</strong><small>${left(a)} · 시험 기간을 비운 계획 보기</small></div></button>`).join('')}</div></section>`;
    if (first.length) html += `<section class="sec"><small>전공을 정하기 전, 입학 전에도 신청할 수 있어요</small><header><h2>1학년도 도전할 수 있는 공모전</h2></header><div class="card" style="padding:11px 20px">${first.map((a) => `<button class="row" data-go="act-${esc(a.id)}">${dateBox(a.deadline, gap(TODAY, a.deadline) <= 7)}<div><strong>${esc(a.title)}</strong><small>${left(a)} · 누구나</small></div></button>`).join('')}</div></section>`;
    html += `<section class="sec"><small>${u ? '입학 전에도 할 수 있는 것부터 모았어요' : '마감이 남은 활동만 모았어요'}</small><header><h2>추천 목록</h2></header>
      <div class="filter">${['all', ...kinds].map((k) => `<button data-filter="${k}" aria-pressed="${st.filter === k}">${k === 'all' ? '전체' : KINDS[k]}</button>`).join('')}</div>
      <div class="card" style="padding:11px 20px">${list.map((x) => `<button class="row" data-go="act-${esc(x.activity.id)}">${dateBox(when(x.activity), x.activity.deadline && gap(TODAY, x.activity.deadline) <= 7)}<div><strong>${esc(x.activity.title)}</strong><small>${esc(KINDS[x.activity.category] || x.activity.category)} · ${left(x.activity)}</small></div></button>`).join('') || '<p class="empty">해당하는 활동이 없습니다.</p>'}</div>
      <p class="fine">${source()}</p></section>`;
    const old = u ? DATA.activities.filter((a) => past(a) && a.major_ids.includes(s.major_id)) : [];
    if (old.length) html += `<section class="sec"><small>2027년 일정은 아직 공지되지 않았어요</small><header><h2>지난 신입생 활동</h2></header>${byYear(old).map(([y, l]) => `<details class="card" style="padding:14px 20px;margin-bottom:10px"><summary>${y}학년도 활동 ${l.length}건 보기</summary>${l.map((a) => `<button class="row" data-go="act-${esc(a.id)}"><div><strong>${esc(a.title)}</strong><small>${left(a)} · ${esc(a.when)}</small></div></button>`).join('')}</details>`).join('')}</section>`;
    return html;
  },
  ask() {
    return head('진로 AI 비서', { back: 1 }) + `<div id="log" role="log">${bubbles()}</div>
      <form id="asker"><input name="q" type="text" maxlength="100" autocomplete="off" enterkeyhint="send" placeholder="진로와 활동을 물어보세요" aria-label="질문"><button type="submit" aria-label="보내기">${I.send}</button></form>`;
  },
  act(id) {
    const r = rec(id), a = r?.activity;
    if (!a) return head('활동', { back: 1 }) + '<p class="empty">추천 목록에 없는 활동입니다.</p>';
    const safe = /^https?:\/\//.test(a.source_url || '');
    const rows = [['주최', a.host], past(a) ? [`${yearOf(a)}년 시기`, a.when] : a.status === 'always' ? ['시기', '언제나 가능'] : ['마감', a.deadline ? `${span(a.deadline, a.deadline)}${a.deadline_time ? ' ' + a.deadline_time : ''}` : '신청 기간 미공지'], !a.deadline && !past(a) && a.status !== 'always' && [aim(a).label + (aim(a).estimated ? '(예상)' : ''), span(aim(a).date, aim(a).date)], a.open_date > TODAY && ['접수 시작', span(a.open_date, a.open_date)], ['자격', a.eligibility], a.benefits?.length && ['혜택', a.benefits.join(', ')], a.note && ['참고', a.note]].filter(Boolean);
    return head('활동 정보', { back: 1 }) + `<div class="pad"><div class="tags"><span class="chip">${esc(KINDS[a.category] || a.category)}</span><span class="dday">${left(a)}</span></div><h2>${esc(a.title)}</h2>
      ${r.reasons?.length ? `<h3>추천하는 이유</h3><ul class="why" style="margin:0">${r.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${r.path?.length > 1 ? `<h3>내 전공에서 이어지는 길</h3><ol class="path">${r.path.map((x) => `<li${x === a.title ? ' class="here"' : ''}>${esc(x)}</li>`).join('')}</ol>` : ''}
      <h3>${past(a) ? `${yearOf(a)}년 정보` : '모집 정보'}</h3><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${safe ? `<p style="margin-top:14px;font-size:14px"><a href="${esc(a.source_url)}" target="_blank" rel="noopener">공고 원문 열기</a></p>` : ''}
      ${ASK.closed(a) ? '<p class="note" style="margin-top:16px">대학생 대상이고 이번 접수는 입학 전에 끝납니다. 입학한 뒤 다음 공고를 확인해 주세요.</p>' : ''}
      ${a.verified_at ? `<p class="fine">${md(a.verified_at)}에 확인한 내용입니다.</p>` : ''}</div>
      ${past(a) || ASK.closed(a) ? '' : `<div class="foot${TEAM.rule(a) ? ' btns' : ''}">${TEAM.rule(a) ? `<button class="btn sub" style="flex-basis:120px" data-go="team-${esc(a.id)}">${roomOf(a.id) ? '우리 방 보기' : '팀원 찾기'}</button>` : ''}<button class="btn" data-go="plan-${esc(a.id)}">4단계 계획 보기</button></div>`}`;
  },
  plan(id) {
    const a = rec(id)?.activity, p = planOf(id);
    if (!a || a.id !== id || !p) return head('4단계 계획', { back: 1 }) + '<p class="empty">계획을 만들 수 없는 활동입니다.</p>';
    const mate = mates(id), who = mate.length ? TEAM.owners(p, [st.me.id, ...mate.map((s) => s.id)], teamOf(id).roles) : null, done = store.get(doneKey(id)) || [], now = clock(id), again = store.get(againKey(id)), start0 = st.plans[id].stages[0].start, begin = gap(TODAY, start0) > 6 ? start0 : TODAY, first = plus(begin, -day(begin).getDay()), goal = p.goal || aim(a), lastDay = [a.deadline, p.goal?.date, ...p.stages.map((g) => g.end)].filter(Boolean).sort().pop(), weeks = Math.ceil((gap(first, lastDay) + 1) / 7);
    const inside = (g, c) => g && g.start >= c.start && g.end <= c.end;
    const dayDo = {}; // 날짜를 골라 짠 계획: 날짜마다 할 일
    if (p.when) for (const g of p.stages) g.tasks.forEach((t, i) => (p.when[`${g.no}-${i}`] || []).forEach((d, n, l) => { (dayDo[d] ||= []).push({ no: g.no, key: `${g.no}-${i}`, t, n: n + 1, of: l.length }); }));
    const mine = Object.keys(dayDo).sort(), shown = dayDo[st.day] ? st.day : mine.find((d) => d >= now && dayDo[d].some((x) => !done.includes(x.key))) || mine[mine.length - 1];
    const wdMeet = teamOf(id).meet, meet = mate.length && p.when && wdMeet != null ? mine.filter((d) => d >= now && day(d).getDay() === wdMeet) : [];
    let cells = '';
    for (let i = 0; i < weeks * 7; i++) {
      const d = plus(first, i), g = p.stages.find((x) => d >= x.start && d <= x.end && !(again && d >= again.at && !COACH.todo(x, again.done))), rest_ = p.avoided.find((c) => d >= c.start && d <= c.end), off = rest_ && !inside(g, rest_) ? rest_ : null, in_ = d >= begin && d <= lastDay;
      const edge = (n) => { const e = plus(d, n); return i % 7 === (n < 0 ? 0 : 6) || e < g.start || e > g.end || p.avoided.some((c) => e >= c.start && e <= c.end && !inside(g, c)); };
      const cls = !in_ ? '' : off ? (off.type === 'exam' ? 'off exam' : 'off') : g ? `s${g.no}${edge(-1) ? ' a' : ''}${edge(1) ? ' z' : ''}` : '';
      if (p.when) {
        const x = dayDo[d], mark = `${d === goal.date ? ' end' : ''}${now > TODAY && d === now ? ' now' : ''}${meet.includes(d) ? ' meet' : ''}`, text = d.slice(8) === '01' || i === 0 ? `${+d.slice(5, 7)}/${+d.slice(8)}` : +d.slice(8);
        cells += x ? `<button data-day="${d}" class="s${x[0].no} a z${mark}" aria-pressed="${d === shown}" aria-label="${dw(d)} 할 일">${text}</button>` : `<span class="${in_ && off ? (off.type === 'exam' ? 'off exam' : 'off') : ''}${mark}">${text}</span>`;
        continue;
      }
      cells += `<span class="${cls}${d === goal.date ? ' end' : ''}${now > TODAY && d === now ? ' now' : ''}"${off && in_ ? ` title="${esc(off.label)}"` : ''}>${d.slice(8) === '01' || i === 0 ? `${+d.slice(5, 7)}/${+d.slice(8)}` : +d.slice(8)}</span>`;
    }
    const exam = p.avoided.filter((c) => c.type === 'exam'), rest = [...new Set(p.avoided.filter((c) => c.type !== 'exam').map((c) => c.label))];
    const clear = exam.filter((c) => !p.stages.some((g) => inside(g, c)));
    const lead = clear.length ? `${clear.map((c) => `${c.label} ${md(c.start)}~${md(c.end)}`).join(', ')}은 비워 두었습니다.` : exam.length ? '' : `${goal.label} 전에는 시험 기간이 없습니다.`;
    const more = [rest.length > 3 ? '공휴일도 비워 두었습니다.' : rest.length ? `쉬는 날(${rest.join(', ')})도 비워 두었습니다.` : '', ...(p.notices || []).map((x) => x.replace(/\d{4}-\d\d-\d\d/g, md))].filter(Boolean);
    return head('4단계 계획', { back: 1 }) + `<div class="pad"><div class="tags"><span class="chip">${esc(KINDS[a.category] || a.category)}</span><span class="dday">${now > TODAY && a.deadline ? (now > a.deadline ? '마감' : now === a.deadline ? '오늘 마감' : `D-${gap(now, a.deadline)}`) : left(a)}</span></div><h2>${esc(a.title)}</h2><p class="host" style="margin-bottom:18px">${span(goal.date, goal.date)}${goal.date === a.deadline && a.deadline_time ? ' ' + esc(a.deadline_time) : ''} ${esc(goal.label)}${aim(a).estimated && !goal.label.includes('예상') ? '(예상)' : ''}에서 거꾸로 짠 일정</p>
      ${st.mine === id || mate.length ? teamCard(id, a) : TEAM.rule(a)?.tbd ? `<p style="margin:-6px 0 14px"><button class="link" data-go="team-${esc(id)}">팀원 찾기</button></p>` : ''}${st.mine === id ? coach(id, a, p, done, now, who) : ''}
      ${lead ? `<p class="note${clear.length ? ' ex' : ''}">${esc(lead)}</p>` : ''}
      ${weeks > 32 ? `<details class="calbox"><summary>달력으로 보기(${weeks}주)</summary>` : ''}
      <div class="cal${weeks > 8 ? ' long' : ''}${p.when ? ' byday' : ''}"${p.when ? '' : ' role="img" aria-label="단계별 일정 달력"'}>${[...WD].map((w) => `<b>${w}</b>`).join('')}${cells}</div>
      <p class="legend">${exam.length ? `<span><i style="background:#f3c46b"></i>시험 기간${exam.some((c) => c.estimated) ? '(예상)' : ''}</span>` : ''}${rest.length ? '<span><i style="background:#fbd5d3"></i>쉬는 날</span>' : ''}<span><i style="box-shadow:inset 0 0 0 2px #111"></i>${esc(goal.label)}</span>${now > TODAY ? '<span><i style="background:#d6336c"></i>옮겨 본 오늘</span>' : ''}${meet.length ? '<span><i style="background:#12a150"></i>팀 회의</span>' : ''}</p>
      ${p.when && shown ? `<div class="today"><b>${dw(shown)}</b><div>${dayDo[shown].map((x) => `<p>${esc(x.t)}${x.of > 1 ? ` <small>${x.of}일 중 ${x.n}일째</small>` : ''}${who ? ` <small>${esc(ownerName(who[x.key]))}</small>` : ''}</p>`).join('')}${meet.includes(shown) ? '<p>팀 회의 <small>함께</small></p>' : ''}</div></div>` : ''}
      ${weeks > 32 ? '</details>' : ''}
      ${more.length ? `<ul class="more-notes">${more.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${p.stages.map((g) => `<section class="stage"><header><i class="s${g.no}bg">${g.no}</i><strong>${esc(g.title)}</strong>${st.mine === id && g.end < now && COACH.todo(g, done) ? `<em class="late">${gap(g.end, now)}일 밀림</em>` : ''}<small>${g.start === g.end ? md(g.start) : `${md(g.start)} ~ ${md(g.end)}`}</small></header>${clear.filter((c) => c.start <= g.end && c.end >= g.start).map((c) => `<p class="pause">${esc(c.label)} 기간(${md(c.start)} ~ ${md(c.end)})은 쉽니다</p>`).join('')}${g.tasks.map((t, i) => `<label><input type="checkbox" data-task="${g.no}-${i}"${done.includes(`${g.no}-${i}`) ? ' checked' : ''}><span>${p.when?.[`${g.no}-${i}`] ? `<small class="on">${dates(p.when[`${g.no}-${i}`])}</small>` : ''}${esc(t)}</span>${who ? `<button class="who1" data-role="${g.no}-${i}" aria-label="담당 바꾸기">${esc(ownerName(who[`${g.no}-${i}`]))}</button>` : ''}</label>`).join('')}</section>`).join('')}</div>
      <div class="foot btns"><button class="btn sub" style="flex-basis:120px" data-ics>캘린더 저장</button>${st.mine === id ? `<button class="btn" data-days>${picksOf(id) ? '날짜 다시 고르기' : '활동할 날짜 고르기'}</button>` : '<button class="btn" data-start>이 계획으로 시작하기</button>'}</div>`;
  },
  days(id) {
    const a = rec(id)?.activity, base = st.plans[id];
    if (!a || !base?.stages) return head('활동할 날짜 고르기', { back: 1 }) + '<p class="empty">계획을 만들 수 없는 활동입니다.</p>';
    const now = clock(id), end = COACH.limit(a, base, now), free = COACH.free(now, end), can = new Set(free), goal = base.goal || aim(a), always = a.status === 'always' && !a.deadline;
    if (st.sel?.id !== id) st.sel = { id, set: new Set((picksOf(id) || []).filter((d) => can.has(d))) };
    const sel = st.sel.set, n = sel.size, r = n ? COACH.replan(a, base, store.get(doneKey(id)) || [], now, [...sel]) : null, few = r?.why === 'few';
    const rests = DATA.calendar.filter((c) => c.type !== 'academic' && c.end >= now && c.start <= end), exam = rests.filter((c) => c.type === 'exam'), next = (m) => plus(m, 32).slice(0, 8) + '01';
    const box = (d) => {
      if (d < now || d > end) return `<span class="none${d === goal.date ? ' end' : ''}">${+d.slice(8)}</span>`;
      if (!can.has(d)) { const on = (c) => d >= c.start && d <= c.end, e = exam.find(on); return `<span class="off${e ? ' exam' : ''}" title="${esc((e || rests.find(on)).label)}">${+d.slice(8)}</span>`; }
      return `<button data-pick="${d}" aria-pressed="${sel.has(d)}" aria-label="${dw(d)}"${d === goal.date ? ' class="end"' : ''}>${+d.slice(8)}</button>`;
    };
    const week0 = plus(now, -day(now).getDay()), cut = (m) => (week0 > m ? week0 : m); // 지난 주는 그리지 않는다
    let grid = '';
    for (let m = now.slice(0, 8) + '01'; m <= (always || goal.date < end ? end : goal.date); m = next(m)) grid += `<h3>${+m.slice(0, 4)}년 ${+m.slice(5, 7)}월</h3><div class="cal pick">${cut(m) > m ? '' : '<span></span>'.repeat(day(m).getDay())}${Array.from({ length: gap(cut(m), next(m)) }, (_, i) => box(plus(cut(m), i))).join('')}</div>`;
    const say = !n ? '아직 고른 날이 없어요.' : !r ? '할 일을 모두 마쳐서 더 짤 계획이 없어요.' : r.ok ? `${n}일 골랐어요. 이 날짜로 짤 수 있어요.` : lack(r, n >= free.length);
    return head('활동할 날짜 고르기', { back: 1 }) + `<div class="pad"><h2>언제 활동할 수 있어요?</h2><p class="host" style="margin-bottom:4px">${esc(a.title)}</p>
      <p style="font-size:14px;margin-bottom:12px">${always ? '앞으로 4주 가운데' : `${span(goal.date, goal.date)} ${esc(goal.label)}까지`} 되는 날을 눌러 주세요. 요일을 누르면 그 요일이 한꺼번에 골라져요.</p>
      <div class="cal pick week">${[...WD].map((w, i) => { const l = free.filter((d) => day(d).getDay() === i); return `<button data-week="${i}" aria-label="${w}요일 모두" aria-pressed="${l.length > 0 && l.every((d) => sel.has(d))}"${l.length ? '' : ' disabled'}>${w}</button>`; }).join('')}</div>${grid}
      <p class="legend" style="margin-top:14px">${exam.length ? `<span><i style="background:#f3c46b"></i>시험 기간${exam.some((c) => c.estimated) ? '(예상)' : ''}</span>` : ''}${rests.length > exam.length ? '<span><i style="background:#fbd5d3"></i>쉬는 날</span>' : ''}${always ? '' : `<span><i style="box-shadow:inset 0 0 0 2px #111"></i>${esc(goal.label)}</span>`}</p></div>
      <div class="foot pickbar"><p role="status"${n && r && !r.ok ? ' class="few"' : ''}>${say}</p><div class="btns">${n ? '<button class="btn sub" data-clearpick>모두 지우기</button>' : ''}<button class="btn" data-make="${few ? 'force' : ''}"${r?.ok || few ? '' : ' disabled'}>${few ? '빠듯해도 이대로 짜기' : '이 날짜로 계획 짜기'}</button></div></div>`;
  },
  team(id) {
    const a = rec(id)?.activity, r = a && !past(a) && !ASK.closed(a) && TEAM.rule(a);
    if (!r) return head('공개방', { back: 1 }) + `<p class="empty">${a && ASK.closed(a) ? '대학생 대상이고 이번 접수는 입학 전에 끝나서 참여할 수 없습니다.' : a && past(a) ? '이미 끝난 활동입니다.' : '팀으로 나갈 수 있다고 확인된 활동에서만 방을 열 수 있습니다.'}</p>`;
    const elig = r.tbd ? '인원과 자격: 공지 전' : `공고의 자격: ${esc(a.eligibility)}`;
    const list = roomsOf(id), mine = roomOf(id), dates = picksOf(id)?.filter((d) => d >= clock(id)), size = (x) => `${TEAM.people(x).length}/${x.slots.length}명`;
    const top = head('공개방', { back: 1 }) + `<div class="pad"><h2>${esc(a.title)}</h2><p class="host" style="margin-bottom:16px">${elig}</p>${r.tbd ? '<p class="note">2026년 대회는 팀으로 열렸어요. 올해 인원과 자격은 아직 공지 전이라, 공지가 나오면 꼭 확인해 주세요.</p>' : ''}`, end = r.also ? `<p class="fine" style="margin-top:14px">${esc(r.also)}</p>` : '';
    const seats = (x, join) => x.slots.map((y, i) => `<p>${y.who ? I.face : '<i class="seat"></i>'}<b>${esc(y.who ? ownerName(y.who) : '빈자리')}</b>${esc(TEAM.roleName(y.role))}${i ? '' : ' · 방장'}${join && !y.who ? `<button class="join" data-join="${esc(x.id)}" data-slot="${i}" aria-label="${esc(TEAM.roleName(y.role))} 역할로 참여하기">참여하기</button>` : ''}</p>`).join('');
    if (mine) return top + `<section class="mates party"><h3>${mine.slots[0].who === st.me.id ? '내가 만든 방' : `${esc(ownerName(mine.slots[0].who))} 님의 방`}<em>${size(mine)}</em></h3><small>회의 ${wdays(mine.days)}</small>${seats(mine)}<small style="margin-top:10px">${TEAM.full(mine) ? '정원이 차서 방이 마감됐어요.' : '빈자리의 역할을 보고 다른 학생이 참여할 수 있어요.'}${r.min > TEAM.people(mine).length ? ` 공고 기준으로 ${r.min}명 이상이어야 해요.` : ''}</small><div class="btns" style="margin-top:12px"><button class="btn" style="flex:1" data-go="plan-${esc(id)}">${mates(id).length ? '팀 계획 보기' : '계획 보기'}</button><button class="btn sub" style="flex:1;background:#fff" data-go="crew-${esc(id)}">팀 채팅방 가기</button></div></section>
      ${TEAM.full(mine) || !guest(id) ? '' : '<p class="fine"><button class="link" data-guest>시연: 다른 학생이 참여한 상황 보기</button></p>'}${end}<p class="fine" style="margin-top:8px"><button class="link" data-out>방에서 나가기</button></p></div>`;
    const best = TEAM.best(list, st.me, dates), open = list.filter((x) => !TEAM.full(x) && x !== best?.room), done = list.filter(TEAM.full);
    const card = (x, extra = '') => `<section class="mates party${TEAM.full(x) ? ' shut' : ''}">${extra}<h3>${esc(ownerName(x.slots[0].who))} 님의 방<em>${TEAM.full(x) ? '마감 ' : ''}${size(x)}</em></h3><small>회의 ${wdays(x.days)}</small>${seats(x, !TEAM.full(x))}</section>`;
    return top + `${best ? card(best.room, `<div class="forme"><strong>${I.biskit('#0f7bec', '#7fb8f5')}이 방이 잘 맞아요</strong><small>내 화면에만 보여요</small><ul>${best.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`) : `<p class="note">${open.length ? `지금은 ${esc(nick(st.me))} 님에게 딱 맞는 방이 없어요.` : '지금은 참여할 수 있는 방이 없어요.'} 방을 직접 만들어 보세요.</p>`}
      ${open.length ? `<h3 class="h3" style="margin:6px 0 10px">${best ? '다른 방' : '열린 방'}</h3>${open.map((x) => card(x)).join('')}` : ''}${done.length ? `<h3 class="h3" style="margin:6px 0 10px">마감된 방</h3>${done.map((x) => card(x)).join('')}` : ''}
      <p class="fine">참여하면 바로 한 팀이 되고, 다른 학생에게는 내 이름과 고른 역할만 보여요. 방과 학생은 모두 시연용이에요.${dates?.length ? '' : ' 활동할 날짜를 먼저 고르면 요일이 맞는 방을 찾아 드려요.'}</p>${end}</div>
      <div class="foot btns"><button class="btn" data-go="make-${esc(id)}">방 만들기</button></div>`;
  },
  make(id) {
    const a = rec(id)?.activity, r = a && !past(a) && !ASK.closed(a) && TEAM.rule(a);
    if (!r || roomOf(id)) return head('방 만들기', { back: 1 }) + `<p class="empty">${r ? '이 대회에서는 이미 방에 들어가 있습니다.' : '팀 참가를 공고에서 확인한 대회에서만 방을 열 수 있습니다.'}</p>`;
    if (st.form?.id !== id || st.form.me !== st.me.id) st.form = { id, me: st.me.id, role: null, want: [], days: [] };
    const f = st.form, all = TEAM.roles(a), tip = TEAM.lack(a, st.me).filter((k) => k !== f.role), n = f.want.length + 1, ok = f.role && f.want.length && f.days.length, too = r.max && n >= r.max;
    const chip = (k, v, on, text, off) => `<button data-${k}="${v}" aria-pressed="${on}"${off ? ' disabled' : ''}>${text}</button>`, picked = picksOf(id), can = picked && [...new Set(picked.map((d) => day(d).getDay()))].sort();
    return head('방 만들기', { back: 1 }) + `<div class="pad form"><h2>어떤 팀을 만들까요?</h2><p class="host">${esc(a.title)}</p>
      <h3>내가 맡을 역할</h3><p class="opts">${all.map((k) => chip('role1', k, f.role === k, esc(TEAM.roleName(k)))).join('')}</p>
      <h3>구하는 역할</h3><p class="opts">${all.filter((k) => k !== f.role).map((k) => chip('want', k, f.want.includes(k), esc(TEAM.roleName(k)), too && !f.want.includes(k))).join('')}</p>
      ${tip.length ? `<p class="hint"><b>${esc(tip.map(TEAM.roleName).join(', '))}</b> 역할을 구하면 좋아요. ${esc(nick(st.me))} 님이 아직 배우지 않은 쪽이에요. <small>이 안내는 내 화면에만 보여요.</small></p>` : ''}
      <h3>회의 요일</h3><p class="opts wk">${[...WD].map((w, i) => chip('wd', i, f.days.includes(i), w)).join('')}</p>${can ? `<p class="fine">내가 활동하기로 고른 요일은 ${wdays(can)}이에요.</p>` : ''}
      <p class="fine" style="margin-top:16px">다른 학생에게는 내 이름, 역할, 회의 요일만 보여요.${r.also ? ' ' + esc(r.also) : ''}${r.tbd ? ' 올해 인원과 자격은 아직 공지 전이에요.' : ''}</p></div>
      <div class="foot pickbar"><p role="status">${ok ? `정원 ${n}명 · 회의 ${wdays([...f.days].sort())}` : '맡을 역할, 구하는 역할, 회의 요일을 골라 주세요.'}${r.min > n ? ` · 공고 기준 ${r.min}명 이상` : ''}</p><button class="btn" data-open${ok ? '' : ' disabled'}>방 열기</button></div>`;
  }
};

const dates = (l) => (l.length <= 3 ? l.map(dw).join(', ') : `${dw(l[0])} ~ ${dw(l[l.length - 1])} · ${l.length}일`);
const lack = (r, all) => (r.why === 'few' ? `준비에 약 ${r.need}일이 필요한데 ${r.to ? `${md(r.to)}까지 ` : ''}${r.have}일 골랐어요. ${all ? '남은 날을 모두 골라도 ' : ''}${r.more}일이 부족해요.`
  : r.why === 'window' ? `${r.no ? `${r.no}단계 기간인 ` : ''}${r.to ? `${md(r.from)}~${md(r.to)}` : `${md(r.from)} 뒤`} 사이에 하루는 골라 주세요. 그때 해야 할 일이 있어요.`
    : r.why === 'closed' ? `${esc(r.label)}이 지나서 계획을 짤 수 없어요.` : '남은 날이 모두 시험 기간이나 쉬는 날이에요.');
function makePick(id, list, now, force) {
  const done = store.get(doneKey(id)) || [], r = COACH.replan(rec(id).activity, st.plans[id], done, now, list, force);
  if (!r?.ok) return r;
  store.set(daysKey(id), list);
  store.set(againKey(id), { pick: true, at: now, done, goal: r.goal, tight: r.tight, fixed: r.fixed, stages: r.stages, when: r.when, count: list.length, from: [], prev: null });
  return r;
}
const wdays = (l) => `${l.map((x) => WD[x]).join(', ')}요일`;
function meetLine(id) {
  const l = picksOf(id), days = roomOf(id).days; if (!l) return `<small>방의 회의 요일은 ${wdays(days)}이에요. 활동할 날짜를 고르면 첫 회의 날을 찾아 드려요.</small>`;
  const all = TEAM.meet(l.filter((d) => d >= clock(id)), days), one = all.find((x) => x.wd === teamOf(id).meet);
  if (one) return `<small class="meetok">팀 회의: ${WD[one.wd]}요일 · 다음 회의 ${dw(one.dates[0])}<button class="link" data-meet="">바꾸기</button></small>`;
  if (!all.length) return `<small>방의 회의 요일은 ${wdays(days)}인데, 내가 고른 날에 없어요. 날짜를 더 골라 보세요.</small>`;
  return `<div class="meet1"><p>방의 회의 요일 가운데 ${wdays(all.map((x) => x.wd))}이 내가 고른 날과 맞아요. ${dw(all[0].dates[0])}에 첫 회의를 하면 어때요?</p>${all.slice(0, 3).map((x) => `<button data-meet="${x.wd}">${WD[x.wd]}요일로 정하기</button>`).join('')}</div>`;
}
const guest = (id) => { const a = rec(id).activity, busy = rooms().filter((r) => r.act === id && !r.demo).flatMap(TEAM.people); return st.students.find((s) => s.id !== st.me.id && !busy.includes(s.id) && (TEAM.rule(a).open ? a.major_ids.includes(s.major_id) || s.enroll_date > TODAY : a.major_ids.includes(s.major_id))); };
function sit(act, roomId, slot, sid) {
  const list = leave(rooms().filter((r) => r.id !== roomId), act, sid), r = rooms().find((x) => x.id === roomId);
  if (!r || !r.slots[slot] || r.slots[slot].who || TEAM.people(r).includes(sid)) return false;
  store.set('rooms', [...list, { ...r, demo: false, slots: r.slots.map((x, i) => (i === slot ? { ...x, who: sid } : x)) }]);
  return true;
}

const ownerName = (k) => (k === 'all' ? '함께' : nick(st.students.find((s) => s.id === k)));
function teamCard(id, a) {
  const r = TEAM.rule(a), t = teamOf(id), team = mates(id), room = roomOf(id); if (!r) return '';
  if (team.length) return `<section class="mates"><h3>우리 팀 ${team.length + 1}명</h3><p class="names">${[st.me, ...team].map((s) => `<span>${I.face}${esc(nick(s))}</span>`).join('')}</p><small>할 일의 담당을 먼저 나눠 봤어요. 이름을 누르면 바꿀 수 있어요.${r.min > team.length + 1 ? ` 공고 기준으로 ${r.min}명 이상이어야 해요.` : ''}</small>${st.mine === id ? meetLine(id) : ''}<button class="link" data-go="team-${esc(id)}">우리 방 보기</button></section>`;
  if ((t.skip || t.told) && !room) return `<p class="fine" style="margin-bottom:14px"><button class="link" data-go="team-${esc(id)}">함께할 방 찾기</button></p>`;
  return `<section class="coach"><h3>${I.biskit('#fff', '#cfe6ff')}공개방</h3><p class="say">${room ? '방을 열고 함께할 사람을 기다리고 있어요.' : `${r.solo ? '이 대회는 혼자서도, 팀으로도 나갈 수 있어요.' : r.tbd ? '지난 대회는 팀으로 나갔어요.' : '이 대회는 팀으로 나가요.'} 함께할 방을 찾아볼까요?`}</p><p>${room ? '누가 참여하면 팀 계획으로 이어져요.' : '역할과 요일이 맞는 방을 골라 드려요. 직접 만들 수도 있어요.'}</p><div class="btns"><button class="btn" data-go="team-${esc(id)}">${room ? '내 방 보기' : '열린 방 보기'}</button>${room ? '' : `<button class="btn sub" data-alone>${r.solo ? '혼자 할게요' : '나중에'}</button>`}</div></section>`;
}

const AXIS = { theory: ['전공이론'], research: ['연구·학술'], project: ['실무', '프로젝트'], tools: ['전문도구'], cert: ['자격·인증'], global: ['글로벌', '역량'] };
const topPct = (n) => Math.max(1, Math.round(100 / (1 + Math.exp((n - 60) / 9))));
const mean = (o) => { const l = Object.values(o).filter((x) => x != null); return l.reduce((a, b) => a + b, 0) / l.length; };
const STEPS = { research: [['lab', '학부연구생을 하면', 30], ['paper', '논문을 내면', 35]], project: [['contest', '공모전에 나가면', 25], ['intern', '현장실습을 하면', 30], ['club', '전공 동아리를 하면', 20]], cert: [['cert', '기사 자격증을 따면', 40], ['training', '전공 교육을 마치면', 30]], global: [['language', '공인어학 성적을 내면', 55]] };
function nextStep(g) {
  for (const k of Object.keys(STEPS).filter((x) => g.scores[x] < 100).sort((a, b) => g.scores[a] - g.scores[b])) {
    const x = STEPS[k].find(([e]) => !st.me.experiences.includes(e) && !st.gained.includes(e)); if (x) return { k, say: x[1], to: Math.min(100, g.scores[k] + x[2]) };
  }
  return null;
}
function drops(g) {
  const W = 330, l = Object.keys(AXIS).filter((k) => g.scores[k] != null).map((k) => ({ k, n: g.scores[k], r: 6.1 * Math.sqrt(g.scores[k]) })).sort((a, b) => b.r - a.r);
  l.forEach((c, i) => { c.x = W / 2 + Math.cos(i * 2.4) * (i ? 70 : 0) * 1.5; c.y = Math.sin(i * 2.4) * (i ? 60 : 0); });
  for (let t = 0; t < 400; t++) {
    if (t < 300) for (const c of l) { c.x += (W / 2 - c.x) * 0.012; c.y -= c.y * 0.05; }
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = (a.r + b.r + 4 - d) / 2; if (o > 0) { a.x -= dx / d * o; a.y -= dy / d * o; b.x += dx / d * o; b.y += dy / d * o; } }
    for (const c of l) c.x = Math.min(W - c.r - 2, Math.max(c.r + 2, c.x));
  }
  const y0 = Math.min(...l.map((c) => c.y - c.r)) - 3, h = Math.max(...l.map((c) => c.y + c.r)) + 3 - y0;
  return `<svg class="drops" viewBox="0 0 ${W} ${Math.ceil(h)}" role="img" aria-label="${l.map((c) => `${AXIS[c.k].join('')} ${c.n}점`).join(', ')}">${l.map((c) => { const name = AXIS[c.k], y = c.y - y0; return `<g class="${g.strengths.includes(c.k) ? 'hi1' : c.k === g.gaps[0] ? 'lo1' : ''}"><circle cx="${c.x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c.r.toFixed(1)}"/>${name.map((t, i) => `<text x="${c.x.toFixed(1)}" y="${(y - 5 - (name.length - 1) * 8 + i * 13).toFixed(1)}">${t}</text>`).join('')}<text class="n" x="${c.x.toFixed(1)}" y="${(y + 15 + (name.length - 1) * 5).toFixed(1)}">${c.n}</text></g>`; }).join('')}</svg>`;
}
function growth() {
  const g = st.diag, who = esc(nick(st.me)), wrap = (x) => `<section class="sec grow"><small>나만 볼 수 있어요</small><header><h2>내 성취도</h2></header><div class="card">${x}</div></section>`;
  if (!g?.strengths?.length || st.me.enroll_date > TODAY) return wrap(`<p class="big">첫 기록을 기다리고 있어요</p><p>${st.me.enroll_date > TODAY ? '입학 전이라 아직 점수와 순위가 없어요. 입학한 뒤 수업을 듣고 활동하면 여기에 채워져요.' : '아직 성적과 활동 기록이 없어요. 기록이 쌓이면 여기에 채워져요.'}</p>`);
  const avg = mean(g.scores), all = topPct(avg), best = g.strengths[0], up = nextStep(g), name = (k) => AXIS[k].join(''), after = up && topPct(mean({ ...g.scores, [up.k]: up.to }));
  const front = all <= 50;
  return wrap(`<p class="big">${front ? `${who} 님은 지금 <b>상위 ${all}%</b>예요` : `${who} 님은 ${josa(name(best), '이', '가')} <b>상위 ${topPct(g.scores[best])}%</b>예요`}<em>예시 순위</em></p><p>${front ? `가장 강한 역량은 ${name(best)}, 상위 ${topPct(g.scores[best])}%예요.` : `여섯 역량 평균은 ${Math.round(avg)}점이고, 더 키울 수 있어요.`}</p>
    ${g.activity_effects?.length ? `<p class="added">포털에 올린 활동으로 ${g.activity_effects.map((x) => `${name(x.axis)} <b>+${x.delta}</b>`).join(', ')}</p>` : ''}
    ${drops(g)}
    ${up ? `<p class="up"><b>${up.say}</b> ${josa(name(up.k), '이', '가')} ${g.scores[up.k]}점에서 ${up.to}점으로 올라요.${front && after < all ? ` 순위도 상위 ${after}%가 돼요.` : ''}</p>` : ''}
    <p class="fine">물방울이 클수록 점수가 높아요. 진한 색은 강점, 점선은 먼저 키울 역량이에요. 순위는 실제 학생들과 비교한 것이 아니라 시연용 기준으로 계산한 예시예요.</p>`);
}

function popSheet(id) {
  const r = TEAM.rule(rec(id).activity), now = clock(id), dates = (picksOf(id) || []).filter((d) => d >= now), open = roomsOf(id).filter((x) => !TEAM.full(x));
  const fit = TEAM.best(open, st.me, dates)?.room || open.find((x) => TEAM.meet(dates, x.days).length);
  setTeam(id, { told: true });
  $('#sheet').innerHTML = `<div class="pop" role="dialog" aria-label="팀으로 나가기">${I.team}<h2>${r.solo ? '혼자서도, 팀으로도<br>나갈 수 있어요' : r.tbd ? '지난 대회는<br>팀으로 나갔어요' : '이 대회는<br>팀으로 나가요'}</h2>
    <p>${fit ? `고른 날짜와 회의 요일이 맞는 방이 있어요.<small>${esc(ownerName(fit.slots[0].who))} 님의 방 · 회의 ${wdays(fit.days)}</small>` : '고른 날짜와 맞는 방은 아직 없어요. 직접 방을 만들어 보세요.'}${r.tbd ? '<small>올해 인원과 자격은 아직 공지 전이에요.</small>' : ''}</p>
    <button class="btn" data-go="${fit ? 'team' : 'make'}-${esc(id)}">${fit ? '팀원 찾아보기' : '방 만들기'}</button><button class="btn sub" data-alone>${r.solo ? '혼자 할게요' : '나중에'}</button></div>`;
  $('#sheet').hidden = false;
}

function coach(id, a, p, done, now, owner) {
  const c = COACH.check(p, done, now), who = `${esc(nick(st.me))} 님`, again = store.get(againKey(id)), next = c.open.find((g) => g.end >= now), goal = p.goal || aim(a), names = c.late.map((g) => g.no).join(', ');
  const btn = (k, t, sub) => `<button class="btn${sub ? ' sub' : ''}" data-coach="${k}">${t}</button>`;
  const picked = !!p.when && !!picksOf(id); let say, more = '', acts = '';
  if (!c.open.length) say = `${who}, 할 일을 모두 마쳤어요.`;
  else if (st.fail?.id === id && c.late.length && ['few', 'window'].includes(st.fail.why)) {
    say = '남은 날짜만으로는 부족해요.'; more = `${lack(st.fail).replace('골랐어요', '남았어요')} 일정은 바꾸지 않았어요.`; acts = btn('days', '날짜 더 고르기') + btn('did', '이미 했어요', 1);
  } else if (st.fail && st.fail.id === id && c.late.length) {
    const f = st.fail;
    say = f.why === 'closed' ? `${esc(f.label)}이 지나서 이 계획은 다시 짤 수 없어요.` : '마감 안에 다시 짜기는 어려워요.';
    more = f.why === 'short' ? `남은 준비에 약 ${f.need}일이 필요한데, 쓸 수 있는 날은 ${f.left}일이에요. 일정은 바꾸지 않았어요. 범위를 줄이거나 다른 활동을 찾아보세요.`
      : f.why === 'rest' ? '마감 전에 남은 날이 모두 시험 기간이나 쉬는 날이에요. 일정은 바꾸지 않았어요.' : '일정은 바꾸지 않았어요. 지금 할 수 있는 다른 활동을 찾아보세요.';
    acts = btn('other', '다른 활동 보기') + btn('did', '이미 했어요', 1);
  } else if (c.late.length) {
    say = `${who}, ${picked ? '할 일이' : `${names}단계가`} ${c.days}일 밀렸어요. 남은 일정을 다시 짜 드릴까요?`;
    const each = {}; if (owner) c.keys.forEach((k) => { each[owner[k]] = (each[owner[k]] || 0) + 1; });
    more = `아직 체크하지 않은 할 일이 ${c.tasks}개 있어요.${owner ? ` 담당별로 ${Object.entries(each).map(([k, n]) => `${esc(ownerName(k))} ${n}개`).join(', ')}예요.` : ''}`;
    acts = btn('again', '다시 짜기') + btn('did', '이미 했어요', 1);
  } else if (again?.pick && again.at === now) {
    say = `고른 ${again.count}일에 맞춰 할 일을 나눴어요.`;
    more = `${again.tight ? '준비할 날이 넉넉하지 않아 빠듯해요. ' : ''}밀리면 고른 날짜 안에서만 다시 짜 드려요.`;
  } else if (again?.at === now) {
    say = `${md(now)}부터 다시 짰어요.${goal.date === (st.plans[id].goal || aim(a)).date ? ` ${esc(goal.label)} 날짜는 그대로예요.` : ` 목표일은 ${md(goal.date)}로 옮겼어요.`}`;
    more = again.tight ? '준비할 날이 넉넉하지 않아 빠듯해요. 범위를 줄이는 것도 생각해 보세요.' : again.fixed ? '뒤 단계는 학사일정에 맞춰 그대로 두었어요.' : picked ? '고른 날짜에만 넣었어요.' : '시험 기간과 쉬는 날은 비워 두었어요.';
    acts = btn('undo', '되돌리기', 1);
  } else if (now > TODAY) { say = `${md(now)}까지 밀린 할 일이 없어요.`; more = next ? `${picked ? '지금은' : '다음 할 일은'} ${next.no}단계 '${esc(next.title)}', ${md(next.end)}까지예요.` : ''; }
  else say = '할 일이 밀리면 여기서 알려 드리고, 남은 일정을 다시 짜 드려요.';
  const old = again?.at === now && !again.pick && !c.late.length ? again.stages.map((g) => [again.from.find((x) => x.no === g.no), g]).filter(([x, g]) => x.start !== g.start || x.end !== g.end) : [], part = (g) => (g.start === g.end ? md(g.start) : `${md(g.start)}~${md(g.end)}`);
  const end = plus(goal.date, 1), lasts = c.open.flatMap((g) => g.tasks.map((_, i) => `${g.no}-${i}`)).filter((k) => p.when?.[k] && !done.includes(k)).map((k) => ({ end: p.when[k].slice(-1)[0] })), jump = (picked ? lasts : c.open).find((g) => plus(g.end, 2) > now && plus(g.end, 2) <= end);
  const move = (d, t) => (d > now && d <= end ? `<button data-clock="${d}">${t}</button>` : '');
  return `<section class="coach${c.late.length ? ' late' : ''}" aria-live="polite"><h3>${I.biskit('#fff', '#cfe6ff')}실행 코치</h3><p class="say">${say}</p>${more ? `<p>${more}</p>` : ''}
    ${old.length ? `<ul>${old.map(([x, g]) => `<li><b>${g.no}단계</b><s>${part(x)}</s><span>${part(g)}</span></li>`).join('')}</ul>` : ''}${acts ? `<div class="btns">${acts}</div>` : ''}
    <div class="demo"><small>시연용 날짜 옮기기 · 지금 ${md(now)}</small><div>${move(plus(now, 1), '하루 뒤')}${move(plus(now, 7), '일주일 뒤')}${jump ? move(plus(jump.end, 2), picked ? '할 일이 이틀 밀린 날' : `${jump.no}단계가 이틀 밀린 날`) : ''}${now > TODAY || again ? '<button data-clock="">처음으로</button>' : ''}</div></div></section>`;
}
function coachDo(k, id) {
  const a = rec(id).activity, base = st.plans[id], p = planOf(id), now = clock(id), done = store.get(doneKey(id)) || [], c = COACH.check(p, done, now), again = store.get(againKey(id));
  st.fail = null;
  if (k === 'other') { go('biskit'); return; }
  if (k === 'days') { st.sel = null; st.from = id; go('days-' + encodeURIComponent(id)); return; }
  if (k === 'did') store.set(doneKey(id), [...new Set([...done, ...c.keys])]);
  if (k === 'undo') store.set(againKey(id), again?.prev || null);
  if (k === 'again') {
    const r = COACH.replan(a, base, done, now, p.when && picksOf(id));
    if (r?.ok) {
      const kept = (again?.stages || []).filter((g) => !r.stages.some((x) => x.no === g.no));
      store.set(againKey(id), { at: now, done, goal: r.goal, tight: r.tight, fixed: r.fixed, when: r.when && { ...again?.when, ...r.when }, stages: [...kept, ...r.stages].sort((x, y) => x.no - y.no), from: p.stages.map(({ no, start, end }) => ({ no, start, end })), prev: again || null });
    } else if (r) st.fail = { id, ...r };
  }
  draw();
}

function bubbles() {
  const log = st.chat;
  return `<p class="basis">학교 자료와 추천 결과에서 찾아 답합니다.</p>` + log.map((m, i) => (m.me ? `<p class="mine">${esc(m.text)}</p>` : `<div class="bot">${m.ai ? '<small class="by">Powered by Kanana</small>' : ''}<p${m.wait ? ' class="wait"' : ''}>${esc(m.text)}</p>${m.lines?.length ? `<ul>${m.lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${(m.more || []).map((x) => `<p class="fine">${esc(x)}</p>`).join('')}
      ${(m.cards || []).map((c) => { const a = rec(c.id)?.activity; return a ? `<button class="row" data-go="${c.team ? `team-${esc(a.id)}` : c.plan ? `plan-${esc(a.id)}` : `act-${esc(a.id)}`}">${past(a) ? `<div class="date any"><b>${yearOf(a)}</b></div>` : dateBox(when(a))}<div><strong>${esc(a.title)}</strong><small>${esc(c.sub)}${c.team ? ' · 열린 방 보기' : c.plan ? ' · 계획 보기' : ''}</small></div></button>` : ''; }).join('')}</div>
      ${i === log.length - 1 && m.chips?.length ? `<div class="chipsq">${m.chips.map((c) => `<button data-ask="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}`)).join('');
}
async function ask(q) {
  q = q.trim(); if (!q || st.busy) return;
  const me = st.me, log = st.chat, show = () => { const el = $('#log'); if (!el || st.chat !== log) return; el.innerHTML = bubbles(); const mine = el.querySelectorAll('.mine'); $('#view').scrollTop = mine[mine.length - 1].offsetTop - 80; };
  st.busy = true; log.push({ me: 1, text: q }); show();
  if (typeof THINK !== 'undefined' && API.isLive()) { await THINK.reply(q, log, show, () => me === st.me && st.chat === log); if (me === st.me) st.busy = false; return; }
  let r; try { r = await ASK.answer(q, log); } catch (e) { console.error(e); r = { text: '답을 만들지 못했어요. 다른 말로 물어봐 주세요.' }; }
  st.busy = false; if (me !== st.me) return;
  log.push(r); show();
}

const COURSES = ['예시 과목 1', '예시 과목 2', '예시 과목 3'];
const courses = () => (st.me.enroll_date > TODAY ? [] : COURSES); // 입학 전인 학생은 듣는 과목이 없다
const BOTS = [['추천', ['기본 챗봇', '가벼운 챗봇']], ['다른 챗봇', ['챗봇 A', '챗봇 B', '챗봇 C', '챗봇 D']]];
const SAMPLES = ['수강신청은 언제야?', '발표 자료 목차 짜는 법 알려줘', '나한테 맞는 공모전 있어?'];
function sample(q) {
  if (/공모전|대회|진로|취업|인턴|현장실습|활동|자격증|전공|마감|장학|스펙|비스킷/.test(q)) return { text: '진로와 활동은 비스킷 탭의 진로 AI 비서가 내 전공과 일정에 맞춰 알려 드려요.', hand: q };
  if (/수강\s*신청/.test(q)) return { text: '학사일정에 나온 수강신청 날짜예요.', lines: DATA.calendar.filter((c) => /^수강신청 \(/.test(c.label) && c.start >= TODAY).slice(0, 4).map((c) => `${c.label}: ${span(c.start, c.end)}`) };
  if (/발표|목차/.test(q)) return { text: '이런 순서로 짜 보세요.', lines: ['1. 주제를 고른 이유', '2. 풀고 싶은 문제', '3. 해결 방법', '4. 결과', '5. 느낀 점과 다음 계획'] };
  if (/^(안녕|하이|반가)/.test(q)) return { text: '안녕하세요. 무엇을 도와드릴까요?' };
  return { text: '시연용 화면이라 준비해 둔 예시 질문에만 답할 수 있어요. 아래 질문을 눌러 보세요.' };
}
function talks() {
  const log = st.talk, end = log[log.length - 1];
  return '<p class="basis">예시 대화입니다. 실제 금오 AI와 연결되어 있지 않습니다.</p>' + (log.length ? '' : `<p class="hi">${I.ai}${esc(nick(st.me))} 님, 무엇을 도와드릴까요?</p>`)
    + log.map((m) => (m.me ? `<p class="mine">${esc(m.text)}</p>` : m.wait ? `<p class="wait">${I.ai}답변을 준비하고 있어요…</p>` : `<div class="said"><small>예시 답변</small><p>${esc(m.text)}</p>${m.lines ? `<ul>${m.lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${m.hand ? `<button class="hand" data-hand="${esc(m.hand)}">${I.biskit('#fff', '#cfe6ff')}<span>진로 AI 비서에게 이어서 묻기</span>${I.next}</button>` : ''}</div>`)).join('')
    + (end?.me || end?.wait ? '' : `<div class="chipsq">${SAMPLES.filter((x) => !log.some((m) => m.text === x)).map((x) => `<button data-talk="${esc(x)}">${esc(x)}</button>`).join('')}</div>`);
}
function talk(q) {
  q = q.trim(); const log = st.talk; if (!q || log.some((m) => m.wait)) return;
  const show = () => { const el = $('#talk'); if (!el || st.talk !== log) return; el.innerHTML = talks(); const mine = el.querySelectorAll('.mine'); $('#view').scrollTop = mine[mine.length - 1].offsetTop - 130; };
  log.push({ me: 1, text: q }, { wait: 1 }); show();
  setTimeout(() => { log[log.length - 1] = sample(q); show(); }, 700);
}
function botSheet() {
  $('#sheet').innerHTML = `<div role="dialog" aria-label="챗봇 선택"><header class="bothead"><h2>챗봇 선택</h2><button data-close aria-label="닫기">${line('<path d="M6 6l12 12M18 6L6 18"/>')}</button></header><p class="fine" style="margin:2px 0 6px">시연용 목록입니다. 무엇을 골라도 예시 답변은 같습니다.</p>${BOTS.map(([g, l]) => `<h3>${g}</h3>${l.map((n) => `<button class="bot1" data-bot="${esc(n)}" aria-pressed="${n === st.bot}"><i>${esc(n[0])}</i>${esc(n)}</button>`).join('')}`).join('')}</div>`;
  $('#sheet').hidden = false;
}

function calPlan(id) {
  const p = { goal: aim(rec(id).activity), ...planOf(id) }, team = mates(id), own = team.length && TEAM.owners(p, [st.me.id, ...team.map((s) => s.id)], teamOf(id).roles);
  return own ? { ...p, stages: p.stages.map((g) => ({ ...g, tasks: g.tasks.map((t, i) => `${t} (${ownerName(own[`${g.no}-${i}`])})`) })) } : p;
}
function calSheet(id) {
  const l = MOCK.events(rec(id).activity, calPlan(id));
  $('#sheet').innerHTML = `<div role="dialog" aria-label="구글 캘린더에 추가"><header class="bothead"><h2>구글 캘린더에 추가</h2><button data-close aria-label="닫기">${line('<path d="M6 6l12 12M18 6L6 18"/>')}</button></header>
    <p class="fine" style="margin:2px 0 8px">누르면 날짜가 채워진 구글 캘린더가 열려요. 거기에서 저장을 누르면 돼요. 인터넷과 구글 로그인이 필요해요.</p>
    <div class="gcal">${l.map((e) => `<a href="${esc(e.url)}" target="_blank" rel="noopener"><span><small>${span(e.from, e.to)}</small>${esc(e.title)}</span><b>추가</b></a>`).join('')}</div>
    <p class="fine" style="margin-top:12px">한꺼번에 넣고 싶거나 아이폰 캘린더를 쓰면 <button class="link" data-file>파일로 저장</button></p></div>`;
  $('#sheet').hidden = false;
}
document.addEventListener('click', (e) => { const a = e.target.closest('.gcal a'); if (a) { a.classList.add('seen'); a.querySelector('b').textContent = '열어 봄'; } });

let hold;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(hold); hold = setTimeout(() => el.classList.remove('on'), 2200); }
const route = () => { const [n, id] = location.hash.slice(1).match(/^([^-/]*)[-/]?(.*)$/).slice(1); return [V[n] ? n : 'lock', id && decodeURIComponent(id)]; };
const go = (h) => { if (location.hash === '#' + h) draw(); else location.hash = h; };

let last = '';
async function draw() {
  const turn = ++st.draw, [n, id] = route(), view = $('#view');
  let need = ['plan', 'days'].includes(n) ? id : n === 'biskit' ? st.mine : null;
  if (n === 'ask' && !st.chat.length) st.chat.push(ASK.hello());
  if (n === 'biskit') {
    const p = await API.picked(st.me);
    if (p?.activity && aim(p.activity).date) { st.extra = p.activity; need = st.mine = p.activity.id; }
  }
  const a = need && rec(need)?.activity;
  if (a && !past(a) && !st.plans[need]) { const me = st.me, p = await API.plan(me, a); if (me === st.me) st.plans[need] = p; }
  if (turn !== st.draw) return;
  const same = last === location.hash, y = view.scrollTop;
  view.innerHTML = V[n](id);
  view.className = (['home', 'biskit'].includes(n) ? 'gray' : '') + (!same && ['ask', 'act', 'plan', 'days', 'team', 'make', 'crew', 'room'].includes(n) ? ' enter' : '');
  view.scrollTop = same ? y : 0;
  if (n === 'plan' && st.jump) { view.scrollTop = view.querySelector('.cal').offsetTop - 80; st.jump = false; } // 날짜를 고른 직후에는 채워진 달력부터 보여준다
  if (n === 'plan' && st.pop === id) { st.pop = null; popSheet(id); }
  if (n === 'crew') view.scrollTop = view.scrollHeight;
  if (n === 'ask' && st.chat.length > 1 && !same) view.scrollTop = view.scrollHeight;
  last = location.hash;
  $('#tabs').hidden = ['lock', 'ask', 'act', 'plan', 'days', 'team', 'make', 'crew', 'room'].includes(n);
  $('#tabs').innerHTML = TABS.map(([k, t, i]) => `<button data-go="${k}"${k === n ? ' aria-current="page"' : ''}>${i}<span>${t}</span></button>`).join('');
}

async function choose(s) {
  st.me = { ...s }; st.ready = false; st.stamp = null; st.used = 0; st.gained = []; st.plans = {}; st.chat = []; st.busy = false; st.talk = []; st.room = 'ai'; st.bot = '기본 챗봇'; st.filter = 'all'; st.fail = st.sel = st.day = null; store.set('student', s.id);
  const me = st.me, [, p, m] = await Promise.all([API.shared(s).then((got) => load(me, got)), API.push(s), API.mileage(s)]); if (me !== st.me) return;
  st.push = p; st.mile = m; st.mine = store.get(planKey()) || null; st.extra = null; st.ready = true;
}
async function load(me, got) {
  const list = got?.activities?.length ? got.activities : null, { activities, ...base } = me, s = list ? { ...base, activities: list } : base;
  const [r, g, c] = await Promise.all([API.recommend(s), API.diagnose(s), list && API.classify(list)]); if (me !== st.me) return;
  if (list) me.activities = list; else delete me.activities;
  const used = (c?.items || []).filter((x) => x.status === 'used');
  st.stamp = got?.stamp || null; st.used = used.length; st.diag = g;
  st.gained = used.filter((x) => x.axes.some((k) => k !== 'tools')).map((x) => x.kind); // 이미 점수에 들어간 경험은 다음 할 일로 다시 권하지 않는다
  st.recs = (r.items || []).filter((x) => x.activity && !past(x.activity) && (x.activity.deadline ? x.activity.deadline >= TODAY : x.activity.target === 'freshman' && aim(x.activity).date));
}
let syncing = false;
async function sync() {
  if (syncing || !st.ready || st.busy) return; syncing = true;
  try {
    const me = st.me, got = await API.shared(me); if (!got || me !== st.me || got.stamp === st.stamp) return;
    await load(me, got); if (me !== st.me) return;
    if (st.chat.length < 2 && route()[0] !== 'ask') st.chat = [];
    if (['biskit', 'my'].includes(route()[0])) draw();
    if (route()[0] !== 'lock') toast(!got.activities ? '올린 활동을 지워 원래 추천으로 돌아왔어요.' : st.used ? `포털에 올린 활동 ${st.used}건을 추천에 반영했어요.` : '포털에 올린 활동을 받았지만 추천에 쓸 분야를 찾지 못했어요.');
  } catch (e) { console.error(e); } finally { syncing = false; }
}
function sheet() {
  $('#sheet').innerHTML = `<div role="dialog" aria-label="가상 학생 고르기"><h2>시연할 가상 학생</h2><p class="fine" style="margin:2px 0 8px">모두 만들어 낸 인물입니다. 고르면 알림부터 다시 시작합니다.</p>${st.students.map((s) => `<button class="row" data-student="${esc(s.id)}" aria-pressed="${s.id === st.me.id}">${I.face}<div><strong>${esc(s.name)} · ${esc(DATA.majors.find((m) => m.id === s.major_id)?.name)} ${esc(grade(s))}</strong><small>${esc(s.persona)}</small></div></button>`).join('')}</div>`;
  $('#sheet').hidden = false;
}

document.addEventListener('click', async (e) => {
  if (e.target.id === 'sheet') { e.target.hidden = true; return; }
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, [n, id] = route();
  if ('go' in d) go(d.go);
  else if ('back' in d) { if (history.length > 1 && st.moved) history.back(); else go('biskit'); }
  else if ('push' in d) { API.event(st.push.impression_id, 'click'); go('biskit'); }
  else if ('skip' in d) { if (st.push?.activity) API.event(st.push.impression_id, 'dismiss'); go('home'); }
  else if ('ask' in d) ask(d.ask);
  else if ('talk' in d) talk(d.talk);
  else if ('hand' in d) { if (!st.chat.length) st.chat.push(ASK.hello()); await ask(d.hand); go('ask'); }
  else if ('room' in d) { st.room = /^\d+$/.test(d.room) ? +d.room : d.room; draw(); }
  else if ('newtalk' in d) { st.talk = []; draw(); }
  else if ('bots' in d) botSheet();
  else if ('bot' in d) { st.bot = d.bot; $('#sheet').hidden = true; draw(); }
  else if ('close' in d) $('#sheet').hidden = true;
  else if ('filter' in d) { st.filter = d.filter; draw(); }
  else if ('sheet' in d) sheet();
  else if ('student' in d) { await choose(st.students.find((s) => s.id === d.student)); $('#sheet').hidden = true; go('lock'); }
  else if ('alone' in d) { setTeam(id, { skip: true }); $('#sheet').hidden = true; draw(); }
  else if ('join' in d) { if (!sit(id, d.join, +d.slot, st.me.id)) return; await joined(id); toast(`${ownerName(roomOf(id).slots[0].who)} 님의 방에 참여했어요. 채팅방도 생겼어요.`); draw(); scrollTop(); }
  else if ('guest' in d) { const s = guest(id), r = roomOf(id); sit(id, r.id, r.slots.findIndex((x) => !x.who), s.id); toast(`${nick(s)} 님이 참여했어요.`); draw(); }
  else if ('out' in d) { store.set('rooms', leave(rooms(), id, st.me.id)); setTeam(id, { roles: {}, meet: null }); toast('방에서 나왔어요.'); draw(); scrollTop(); }
  else if ('role1' in d) { st.form.role = d.role1; st.form.want = st.form.want.filter((x) => x !== d.role1); draw(); }
  else if ('want' in d || 'wd' in d) { const k = 'want' in d ? 'want' : 'days', v = 'want' in d ? d.want : +d.wd, l = st.form[k]; st.form[k] = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; draw(); }
  else if ('open' in d) {
    const f = st.form; store.set('rooms', [...leave(rooms(), id, st.me.id), { id: `my-${st.me.id}-${id}`, act: id, days: [...f.days].sort(), slots: [{ role: f.role, who: st.me.id }, ...f.want.map((role) => ({ role, who: null }))] }]);
    st.form = null; await joined(id); toast('방을 열었어요. 채팅방도 생겼어요.'); if (st.moved) history.back(); else go('team-' + encodeURIComponent(id));
  }
  else if ('role' in d) { e.preventDefault(); const ids = ['all', st.me.id, ...mates(id).map((s) => s.id)], cur = TEAM.owners(planOf(id), ids.slice(1), teamOf(id).roles)[d.role]; setTeam(id, { roles: { ...teamOf(id).roles, [d.role]: ids[(ids.indexOf(cur) + 1) % ids.length] } }); draw(); }
  else if ('coach' in d) coachDo(d.coach, id);
  else if ('clock' in d) { st.fail = null; store.set('clock-' + st.me.id, d.clock ? { id, date: d.clock } : null); if (!d.clock) { // 기준일로 돌아가면 고른 날짜로 처음 짠 계획을 다시 보여준다
      const l = store.get(againKey(id))?.when && picksOf(id); store.set(againKey(id), null);
      if (l) makePick(id, l, TODAY, true);
    } draw(); }
  else if ('days' in d) { st.sel = null; st.from = id; go('days-' + encodeURIComponent(id)); }
  else if ('pick' in d) { const x = st.sel.set; if (x.has(d.pick)) x.delete(d.pick); else x.add(d.pick); draw().then(() => $(`[data-pick="${d.pick}"]`)?.focus({ preventScroll: true })); }
  else if ('week' in d) {
    const now = clock(id), l = COACH.free(now, COACH.limit(rec(id).activity, st.plans[id], now)).filter((x) => day(x).getDay() === +d.week), x = st.sel.set, all = l.every((y) => x.has(y));
    l.forEach((y) => (all ? x.delete(y) : x.add(y))); draw().then(() => $(`[data-week="${d.week}"]`)?.focus({ preventScroll: true }));
  }
  else if ('clearpick' in d) { st.sel.set.clear(); draw(); }
  else if ('make' in d) {
    const r = makePick(id, [...st.sel.set].sort(), clock(id), d.make === 'force'); if (!r?.ok) return;
    const back = st.from === id && st.moved; st.day = st.fail = st.sel = st.from = null; st.jump = true; const pop = TEAM.rule(rec(id).activity) && !roomOf(id) && !teamOf(id).skip && !teamOf(id).told; if (pop) st.pop = id; else toast('고른 날짜로 계획을 짰어요.');
    if (back) history.back(); else go('plan-' + encodeURIComponent(id));
  }
  else if ('day' in d) { st.day = d.day; draw(); }
  else if ('meet' in d) { setTeam(id, { meet: d.meet === '' ? null : +d.meet }); draw(); }
  else if ('start' in d) { st.mine = id; store.set(planKey(), id); await API.pick(st.me, rec(id).activity); toast('비스킷 탭 맨 위에 담았어요.'); st.sel = null; st.from = id; go('days-' + encodeURIComponent(id)); }
  else if ('reset' in d) { st.students.forEach((s) => { store.set('plan-' + s.id, null); store.set('clock-' + s.id, null); DATA.activities.forEach((a) => { store.set(`done-${s.id}-${a.id}`, []); store.set(`again-${s.id}-${a.id}`, null); store.set(`team-${s.id}-${a.id}`, null); store.set(`days-${s.id}-${a.id}`, null); }); }); store.set('rooms', null); st.fail = null; const r = await API.reset(); st.mine = st.extra = null; st.chat = []; st.talk = []; await sync(); toast(!API.isLive() || r ? '시연 기록을 지웠습니다.' : '체크 표시를 지웠습니다. 고른 활동은 서버를 켠 컴퓨터에서 지울 수 있습니다.'); }
  else if ('unshare' in d) { try { await API.unshare(st.me); await sync(); } catch { toast('지우지 못했어요. 연결을 확인하고 다시 눌러 주세요.'); } }
  else if ('ics' in d) calSheet(id);
  else if ('file' in d) {
    try {
      const blob = mates(id).length || store.get(againKey(id)) ? new Blob([MOCK.ics(rec(id).activity, st.me, calPlan(id))], { type: 'text/calendar;charset=utf-8' }) : await API.ics(st.me, rec(id).activity);
      await saveFile('nudge-plan.ics', blob); toast('받은 파일을 열면 캘린더에 들어가요.');
    } catch { toast('일정 파일을 만들지 못했습니다.'); }
  } else if ('no' in d) toast('시연용 화면이라 이 메뉴는 열리지 않습니다.');
});
document.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target.elements.q, q = f.value; f.value = ''; if (e.target.id === 'crewer') crewSay(q.trim()); else if (e.target.id === 'talker') talk(q); else ask(q); });
document.addEventListener('change', (e) => {
  const t = e.target.dataset?.task; if (!t) return;
  const k = doneKey(route()[1]), v = new Set(store.get(k) || []);
  if (e.target.checked) v.add(t); else v.delete(t);
  store.set(k, [...v]);
  if (st.mine === route()[1]) draw().then(() => $(`[data-task="${t}"]`)?.focus({ preventScroll: true }));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#sheet').hidden = true; });
window.addEventListener('hashchange', () => { st.moved = true; $('#sheet').hidden = true; draw(); });

function crewSay(text) {
  const r = roomOf(route()[1]); if (!text || !r) return;
  store.set('rooms', rooms().map((x) => (x.id === r.id ? { ...x, talk: [...(x.talk || []), { who: st.me.id, text }] } : x)));
  draw().then(() => $('#crewer input')?.focus({ preventScroll: true }));
}
async function joined(id) { setTeam(id, { roles: {}, meet: null, skip: false }); if (!st.mine) { st.mine = id; store.set(planKey(), id); await API.pick(st.me, rec(id).activity); } }
const scrollTop = () => { $('#view').scrollTop = 0; window.scrollTo(0, 0); };

(async () => {
  try { for (const k of Object.keys(localStorage)) if (/^biskit-agree-/.test(k) || (/^biskit-team-/.test(k) && localStorage[k].includes('"asked"'))) localStorage.removeItem(k); } catch { /* 저장이 막힌 브라우저 */ }
  await API.start();
  $('#demo b').textContent = TODAY;
  st.students = await API.students();
  await choose(st.students.find((s) => s.id === store.get('student')) || st.students[0]);
  draw();
  API.onShare(sync);
})().catch((e) => { console.error(e); $('#view').innerHTML = '<p class="empty">화면을 불러오지 못했습니다. 다시 열어 주세요.</p>'; });

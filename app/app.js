const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WD = '일월화수목금토';
const KINDS = { program: '교내', contest: '공모전', job: '채용·일경험', education: '교육', cert: '자격시험', entrance: '입학 준비', major: '전공 선택', explore: '전공 탐색', basic: '기초 교육' };
const wd = (d) => WD[day(d).getDay()];
const dd = (d) => { const n = gap(TODAY, d); return n > 0 ? `D-${n}` : n === 0 ? '오늘 마감' : '마감'; };
const span = (a, b) => (a === b ? `${md(a)}(${wd(a)})` : `${md(a)}(${wd(a)}) ~ ${md(b)}(${wd(b)})`);
// 개인정보 보호 모드에서는 저장이 막힐 수 있어, 그때는 이번 화면에서만 기억한다.
const store = { m: {}, get(k) { try { return JSON.parse(localStorage.getItem('biskit-' + k)) ?? this.m[k]; } catch { return this.m[k]; } }, set(k, v) { this.m[k] = v; try { localStorage.setItem('biskit-' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 동작은 계속 */ } } };

const st = { students: [], me: null, recs: [], push: null, mile: null, plans: {}, filter: 'all', draw: 0 };

const svg = (body, attr = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${attr}>${body}</svg>`;
const line = (body) => svg(body, 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"');
const I = {
  back: line('<path d="M15 4l-8 8 8 8" stroke-width="2.4"/>'), next: line('<path d="M9 5l7 7-7 7"/>'),
  bell: line('<path d="M5 18.5h14l-1.6-3V10a5.4 5.4 0 0 0-10.8 0v5.5z M10 21h4"/>'), menu: line('<path d="M3 5h18M3 12h18M3 19h18"/>'),
  gear: line('<circle cx="12" cy="12" r="3"/><path d="M10 2.8h4l.6 2.6 2 1.1 2.5-.8 2 3.4-1.9 1.8v2.2l1.9 1.8-2 3.4-2.5-.8-2 1.1-.6 2.6h-4l-.6-2.6-2-1.1-2.5.8-2-3.4 1.9-1.8v-2.2L2.9 9.100l2-3.4 2.500.8 2-1.100z"/>'),
  find: line('<circle cx="11" cy="11" r="7"/><path d="M16.500 16.500L21 21"/>'),
  face: svg('<circle cx="12" cy="12" r="12" fill="#9cc6ec"/><circle cx="12" cy="8.700" r="3.100" fill="#fff"/><ellipse cx="12" cy="16" rx="6" ry="3" fill="#fff"/>', 'class="face"'),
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
// 추천 목록에 없어도 자료에 있는 활동이면 열 수 있다(포털에서 고른 활동, 마일리지 입력 안내).
const rec = (id) => st.recs.find((r) => r.activity.id === id) || (st.push?.activity?.id === id ? st.push : null)
  || [st.extra, ...DATA.activities].filter((a) => a?.id === id && (aim(a).date || a.status === 'past_example')).map((activity) => ({ activity, reasons: like(activity).map((x) => `관심 분야인 ${josa(DATA.labels['skill:' + x], '과', '와')} 이어집니다.`), path: [] }))[0];
const like = (a) => a.skills.filter((x) => (st.me.interests || []).includes(x));
const past = (a) => a.status === 'past_example';
const left = (a) => (a.deadline ? dd(a.deadline) : past(a) ? '작년 사례' : a.status === 'always' ? '언제나 가능' : `${a.category === 'major' ? '신청' : '대회'}${aim(a).estimated ? '(예상)' : ''} ${dd(aim(a).date)}`);
const when = (a) => (a.status === 'always' ? null : aim(a).date);
const unit = () => DATA.majors.find((m) => m.id === st.me.major_id);
const major = () => unit()?.name ?? '';
// 입학 전인 학생은 학년 대신 학번과 입학 예정으로 적는다.
const grade = (s) => (s.enroll_date > TODAY ? `${s.admission_year}학번 입학 예정` : `${s.year}학년`);
const planKey = () => 'plan-' + st.me.id;
const doneKey = (id) => `done-${st.me.id}-${id}`;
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
    const tv = svg('<circle cx="12" cy="12" r="12" fill="#6fd8e8"/><rect x="7" y="8" width="10" height="8" rx="2.500" fill="none" stroke="#fff" stroke-width="1.200"/><path d="M10.500 6.500L12 8l1.500-1.500" fill="none" stroke="#fff" stroke-width="1.200"/><g fill="#fff"><circle cx="9.800" cy="12" r=".7"/><circle cx="12" cy="12" r=".7"/><circle cx="14.200" cy="12" r=".7"/></g>');
    return head('2026년 겨울학기', { right: inert(I.find, '검색') }) + `<div class="room">${tv}예시 과목</div><div class="line">${I.face}<span>단체수강생방</span><small>${TODAY}</small></div><p class="info">시연용 화면이라 채팅 내용은 없습니다.</p>`;
  },
  my() {
    const ic = (c, b) => svg(b, `fill="${c}"`);
    const items = [['댓글', ic('#14bfe8', '<circle cx="12" cy="12" r="11"/><g fill="#fff"><circle cx="7.500" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="16.500" cy="12" r="1.300"/></g>')], ['스크랩', ic('#ff6b61', '<path d="M12 1h9a2 2 0 0 1 2 2v9L12.500 22.500a2.500 2.500 0 0 1-3.500 0L1.500 15a2.500 2.500 0 0 1 0-3.500z"/><circle cx="17" cy="7" r="2.300" fill="#ffd0cc"/>')], ['구독중인 채널', ic('#06c488', '<rect x="1" y="3" width="20" height="20" rx="5"/><path d="M11 8.500v9M6.500 13h9" stroke="#fff" stroke-width="2.400"/>')], ['키워드 설정', ic('#14bfe8', '<path d="M2 20l2-3V10a8 8 0 0 1 16 0v7l2 3z"/>')], ['전화번호 안내', ic('#7456e8', '<rect x="2" y="1" width="20" height="22" rx="5"/><g fill="#fff"><circle cx="12" cy="8" r="3"/><rect x="6.500" y="12" width="11" height="4" rx="2"/><rect x="6.500" y="18" width="11" height="1.800" rx=".9"/></g>')], ['Q&A', ic('#6ab800', '<path d="M3 12a9 9 0 0 1 18 0" fill="none" stroke="#a6f08a" stroke-width="2.200"/><rect x="1" y="11" width="5" height="9" rx="2.500"/><rect x="18" y="11" width="5" height="9" rx="2.500"/>')]];
    return head('마이페이지', { right: inert(I.gear, '설정') }) + `<button class="prof" data-sheet>${I.face}<span>${esc(st.me.name)} <small>${esc(major())} ${esc(grade(st.me))}</small></span></button>
      <div style="padding:0 16px"><button class="btn" data-sheet>시연할 가상 학생 바꾸기</button></div>
      <div class="menu">${items.map(([n, i]) => `<button data-no>${i}${esc(n)}</button>`).join('')}</div>
      <div class="menu2"><button data-no>공지사항</button><button data-no>언어설정 <span>한국어</span></button><button data-reset>시연 기록 지우기 <span>알림, 계획, 체크 표시</span></button></div>`;
  },
  biskit() {
    const s = st.me, u = unit()?.undecided ? unit() : null, r = st.push?.activity && rec(st.push.activity.id) || st.recs[0], m = st.mile, mine = st.mine;
    const saved = mine && rec(mine), max = m.levels[m.levels.length - 1].threshold, pos = (v) => Math.min(100, v / max * 100);
    const kinds = Object.keys(KINDS).filter((k) => st.recs.some((x) => x.activity.category === k));
    if (st.filter !== 'all' && !kinds.includes(st.filter)) st.filter = 'all';
    const list = st.recs.filter((x) => (st.filter === 'all' ? x.activity.id !== r?.activity.id : x.activity.category === st.filter));
    const entry = !u && DATA.activities.map((a) => ({ activity: a })).find((x) => x.activity.field === '마일리지' && x.activity.deadline >= TODAY);
    let html = head('비스킷', { right: bell });
    if (saved) {
      const done = (store.get(doneKey(mine)) || []).length, all = st.plans[mine]?.stages.reduce((n, g) => n + g.tasks.length, 0);
      html += `<section class="sec" style="padding-top:22px"><header><h2>준비 중인 활동</h2></header><button class="card row" style="padding:16px 20px" data-go="plan-${esc(mine)}">${dateBox(when(saved.activity), true)}<div><strong>${esc(saved.activity.title)}</strong><small>${all ? `할 일 ${all}개 가운데 ${done}개 완료` : '계획 이어서 보기'}</small></div>${svg('<path d="M9 5l7 7-7 7" fill="none" stroke="#999" stroke-width="2"/>', 'width="18"')}</button></section>`;
    }
    html += r ? `<section class="sec lead"><small>${esc((st.push?.send !== false && st.push?.timing_reason) || `${s.name} 님에게 맞춘 활동`)}</small><header><h2>${esc(nick(s))} 님을 위한 AI 추천</h2></header>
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
    const ahead = DATA.activities.filter((a) => a.category === 'contest' && a.target !== 'freshman' && !a.deadline && aim(a).date && a.major_ids.includes(s.major_id)).sort((a, b) => like(b).length - like(a).length || (aim(a).date < aim(b).date ? -1 : 1)).slice(0, 2);
    if (ahead.length) html += `<section class="sec"><small>신청 공지 전이라도 준비는 시작할 수 있어요</small><header><h2>미리 준비할 대회</h2></header><div class="card" style="padding:11px 20px">${ahead.map((a) => `<button class="row" data-go="plan-${esc(a.id)}">${dateBox(aim(a).date)}<div><strong>${esc(a.title)}</strong><small>${left(a)} · 시험 기간을 비운 계획 보기</small></div></button>`).join('')}</div></section>`;
    html += `<section class="sec"><small>${u ? '입학 전에도 할 수 있는 것부터 모았어요' : '마감이 남은 활동만 모았어요'}</small><header><h2>추천 목록</h2></header>
      <div class="filter">${['all', ...kinds].map((k) => `<button data-filter="${k}" aria-pressed="${st.filter === k}">${k === 'all' ? '전체' : KINDS[k]}</button>`).join('')}</div>
      <div class="card" style="padding:11px 20px">${list.map((x) => `<button class="row" data-go="act-${esc(x.activity.id)}">${dateBox(when(x.activity), x.activity.deadline && gap(TODAY, x.activity.deadline) <= 7)}<div><strong>${esc(x.activity.title)}</strong><small>${esc(KINDS[x.activity.category] || x.activity.category)} · ${left(x.activity)}</small></div></button>`).join('') || '<p class="empty">해당하는 활동이 없습니다.</p>'}</div>
      <p class="fine">${source()}</p></section>`;
    const old = u ? DATA.activities.filter((a) => past(a) && a.major_ids.includes(s.major_id)) : [];
    if (old.length) html += `<section class="sec"><small>2027년 일정은 아직 공지되지 않았어요</small><header><h2>작년 신입생 활동</h2></header><details class="card" style="padding:14px 20px"><summary>작년 사례 ${old.length}건 보기</summary>${old.map((a) => `<button class="row" data-go="act-${esc(a.id)}"><div><strong>${esc(a.title)}</strong><small>작년 사례 · ${esc(a.when)}</small></div></button>`).join('')}</details></section>`;
    return html;
  },
  act(id) {
    const r = rec(id), a = r?.activity;
    if (!a) return head('활동', { back: 1 }) + '<p class="empty">추천 목록에 없는 활동입니다.</p>';
    const safe = /^https?:\/\//.test(a.source_url || '');
    const rows = [['주최', a.host], past(a) ? ['작년 시기', a.when] : a.status === 'always' ? ['시기', '언제나 가능'] : ['마감', a.deadline ? `${span(a.deadline, a.deadline)}${a.deadline_time ? ' ' + a.deadline_time : ''}` : '신청 기간 미공지'], !a.deadline && !past(a) && a.status !== 'always' && [aim(a).label + (aim(a).estimated ? '(예상)' : ''), span(aim(a).date, aim(a).date)], a.open_date > TODAY && ['접수 시작', span(a.open_date, a.open_date)], ['자격', a.eligibility], a.benefits?.length && ['혜택', a.benefits.join(', ')], a.note && ['참고', a.note]].filter(Boolean);
    return head('활동 정보', { back: 1 }) + `<div class="pad"><div class="tags"><span class="chip">${esc(KINDS[a.category] || a.category)}</span><span class="dday">${left(a)}</span></div><h2>${esc(a.title)}</h2>
      ${r.reasons?.length ? `<h3>추천하는 이유</h3><ul class="why" style="margin:0">${r.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${r.path?.length > 1 ? `<h3>내 전공에서 이어지는 길</h3><ol class="path">${r.path.map((x) => `<li${x === a.title ? ' class="here"' : ''}>${esc(x)}</li>`).join('')}</ol>` : ''}
      <h3>${past(a) ? '작년 정보' : '모집 정보'}</h3><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${safe ? `<p style="margin-top:14px;font-size:14px"><a href="${esc(a.source_url)}" target="_blank" rel="noopener">공고 원문 열기</a></p>` : ''}
      ${a.verified_at ? `<p class="fine">${md(a.verified_at)}에 확인한 내용입니다.</p>` : ''}</div>
      ${past(a) ? '' : `<div class="foot"><button class="btn" data-go="plan-${esc(a.id)}">4단계 계획 보기</button></div>`}`;
  },
  plan(id) {
    const a = rec(id)?.activity, p = st.plans[id];
    if (!a || a.id !== id || !p) return head('4단계 계획', { back: 1 }) + '<p class="empty">계획을 만들 수 없는 활동입니다.</p>';
    const done = store.get(doneKey(id)) || [], begin = gap(TODAY, p.stages[0].start) > 6 ? p.stages[0].start : TODAY, first = plus(begin, -day(begin).getDay()), goal = p.goal || aim(a), lastDay = [a.deadline, p.goal?.date, ...p.stages.map((g) => g.end)].filter(Boolean).sort().pop(), weeks = Math.ceil((gap(first, lastDay) + 1) / 7);
    // 접수처럼 시험 기간에 할 수밖에 없는 단계는 비운 날로 칠하지 않는다.
    const inside = (g, c) => g && g.start >= c.start && g.end <= c.end;
    let cells = '';
    for (let i = 0; i < weeks * 7; i++) {
      const d = plus(first, i), g = p.stages.find((x) => d >= x.start && d <= x.end), rest_ = p.avoided.find((c) => d >= c.start && d <= c.end), off = rest_ && !inside(g, rest_) ? rest_ : null, in_ = d >= begin && d <= lastDay;
      const edge = (n) => { const e = plus(d, n); return i % 7 === (n < 0 ? 0 : 6) || e < g.start || e > g.end || p.avoided.some((c) => e >= c.start && e <= c.end && !inside(g, c)); };
      const cls = !in_ ? '' : off ? (off.type === 'exam' ? 'off exam' : 'off') : g ? `s${g.no}${edge(-1) ? ' a' : ''}${edge(1) ? ' z' : ''}` : '';
      cells += `<span class="${cls}${d === goal.date ? ' end' : ''}"${off && in_ ? ` title="${esc(off.label)}"` : ''}>${d.slice(8) === '01' || i === 0 ? `${+d.slice(5, 7)}/${+d.slice(8)}` : +d.slice(8)}</span>`;
    }
    const exam = p.avoided.filter((c) => c.type === 'exam'), rest = [...new Set(p.avoided.filter((c) => c.type !== 'exam').map((c) => c.label))];
    const clear = exam.filter((c) => !p.stages.some((g) => inside(g, c)));
    const lead = clear.length ? `${clear.map((c) => `${c.label} ${md(c.start)}~${md(c.end)}`).join(', ')}은 비워 두었습니다.` : exam.length ? '' : `${goal.label} 전에는 시험 기간이 없습니다.`;
    const more = [rest.length > 3 ? '공휴일도 비워 두었습니다.' : rest.length ? `쉬는 날(${rest.join(', ')})도 비워 두었습니다.` : '', ...(p.notices || []).map((x) => x.replace(/\d{4}-\d\d-\d\d/g, md))].filter(Boolean);
    return head('4단계 계획', { back: 1 }) + `<div class="pad"><div class="tags"><span class="chip">${esc(KINDS[a.category] || a.category)}</span><span class="dday">${left(a)}</span></div><h2>${esc(a.title)}</h2><p class="host" style="margin-bottom:18px">${span(goal.date, goal.date)}${goal.date === a.deadline && a.deadline_time ? ' ' + esc(a.deadline_time) : ''} ${esc(goal.label)}${aim(a).estimated && !goal.label.includes('예상') ? '(예상)' : ''}에서 거꾸로 짠 일정</p>
      ${lead ? `<p class="note${clear.length ? ' ex' : ''}">${esc(lead)}</p>` : ''}
      ${weeks > 32 ? `<details class="calbox"><summary>달력으로 보기(${weeks}주)</summary>` : ''}
      <div class="cal${weeks > 8 ? ' long' : ''}" role="img" aria-label="단계별 일정 달력">${[...WD].map((w) => `<b>${w}</b>`).join('')}${cells}</div>
      <p class="legend">${exam.length ? `<span><i style="background:#f3c46b"></i>시험 기간${exam.some((c) => c.estimated) ? '(예상)' : ''}</span>` : ''}${rest.length ? '<span><i style="background:#fbd5d3"></i>쉬는 날</span>' : ''}<span><i style="box-shadow:inset 0 0 0 2px #111"></i>${esc(goal.label)}</span></p>
      ${weeks > 32 ? '</details>' : ''}
      ${more.length ? `<ul class="more-notes">${more.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${p.stages.map((g) => `<section class="stage"><header><i class="s${g.no}bg">${g.no}</i><strong>${esc(g.title)}</strong><small>${g.start === g.end ? md(g.start) : `${md(g.start)} ~ ${md(g.end)}`}</small></header>${clear.filter((c) => c.start <= g.end && c.end >= g.start).map((c) => `<p class="pause">${esc(c.label)} 기간(${md(c.start)} ~ ${md(c.end)})은 쉽니다</p>`).join('')}${g.tasks.map((t, i) => `<label><input type="checkbox" data-task="${g.no}-${i}"${done.includes(`${g.no}-${i}`) ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</section>`).join('')}</div>
      <div class="foot btns"><button class="btn sub" style="flex-basis:120px" data-ics>캘린더 저장</button><button class="btn" data-start>${st.mine === id ? '준비 중인 활동입니다' : '이 계획으로 시작하기'}</button></div>`;
  }
};

let hold;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(hold); hold = setTimeout(() => el.classList.remove('on'), 2200); }
const route = () => { const [n, id] = location.hash.slice(1).match(/^([^-]*)-?(.*)$/).slice(1); return [V[n] ? n : 'lock', id && decodeURIComponent(id)]; };
const go = (h) => { if (location.hash === '#' + h) draw(); else location.hash = h; };

let last = '';
async function draw() {
  const turn = ++st.draw, [n, id] = route(), view = $('#view');
  let need = n === 'plan' ? id : n === 'biskit' ? st.mine : null;
  if (n === 'biskit') {
    const p = await API.picked(st.me);
    if (p?.activity && aim(p.activity).date) { st.extra = p.activity; need = st.mine = p.activity.id; }
  }
  const a = need && rec(need)?.activity;
  if (a && !past(a) && !st.plans[need]) { const me = st.me, p = await API.plan(me, a); if (me === st.me) st.plans[need] = p; }
  if (turn !== st.draw) return;
  const same = last === location.hash, y = view.scrollTop;
  view.innerHTML = V[n](id);
  view.className = (['home', 'biskit'].includes(n) ? 'gray' : '') + (!same && ['act', 'plan'].includes(n) ? ' enter' : '');
  view.scrollTop = same ? y : 0;
  last = location.hash;
  $('#tabs').hidden = ['lock', 'act', 'plan'].includes(n);
  $('#tabs').innerHTML = TABS.map(([k, t, i]) => `<button data-go="${k}"${k === n ? ' aria-current="page"' : ''}>${i}<span>${t}</span></button>`).join('');
}

async function choose(s) {
  st.me = s; st.plans = {}; st.filter = 'all'; store.set('student', s.id);
  const [r, p, m] = await Promise.all([API.recommend(s), API.push(s), API.mileage(s)]);
  // 마감일이 없는 활동은 날짜 칸과 계획을 만들 수 없어 뺀다.
  st.recs = (r.items || []).filter((x) => x.activity && !past(x.activity) && (x.activity.deadline ? x.activity.deadline >= TODAY : x.activity.target === 'freshman' && aim(x.activity).date)); st.push = p; st.mile = m; st.mine = store.get(planKey()) || null; st.extra = null;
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
  else if ('filter' in d) { st.filter = d.filter; draw(); }
  else if ('sheet' in d) sheet();
  else if ('student' in d) { await choose(st.students.find((s) => s.id === d.student)); $('#sheet').hidden = true; go('lock'); }
  else if ('start' in d) { st.mine = id; store.set(planKey(), id); await API.pick(st.me, rec(id).activity); toast('비스킷 탭 맨 위에 담았습니다.'); draw(); }
  else if ('reset' in d) { st.students.forEach((s) => { store.set('plan-' + s.id, null); DATA.activities.forEach((a) => store.set(`done-${s.id}-${a.id}`, [])); }); const r = await API.reset(); st.mine = st.extra = null; toast(!API.isLive() || r ? '시연 기록을 지웠습니다.' : '체크 표시를 지웠습니다. 고른 활동은 서버를 켠 컴퓨터에서 지울 수 있습니다.'); }
  else if ('ics' in d) {
    try {
      await saveFile('nudge-plan.ics', await API.ics(st.me, rec(id).activity));
    } catch { toast('일정 파일을 만들지 못했습니다.'); }
  } else if ('no' in d) toast('시연용 화면이라 이 메뉴는 열리지 않습니다.');
});
document.addEventListener('change', (e) => {
  const t = e.target.dataset?.task; if (!t) return;
  const k = doneKey(route()[1]), v = new Set(store.get(k) || []);
  if (e.target.checked) v.add(t); else v.delete(t);
  store.set(k, [...v]);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#sheet').hidden = true; });
window.addEventListener('hashchange', () => { st.moved = true; $('#sheet').hidden = true; draw(); });

(async () => {
  await API.start();
  $('#demo b').textContent = TODAY;
  st.students = await API.students();
  await choose(st.students.find((s) => s.id === store.get('student')) || st.students[0]);
  draw();
})().catch((e) => { console.error(e); $('#view').innerHTML = '<p class="empty">화면을 불러오지 못했습니다. 다시 열어 주세요.</p>'; });

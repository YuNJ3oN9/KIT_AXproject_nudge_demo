{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const view = $('#view');

const AXES = [['theory', '전공이론'], ['research', '연구·학술'], ['project', '실무프로젝트'], ['tools', '전문도구'], ['cert', '자격·인증'], ['global', '글로벌역량']];
const AXIS = Object.fromEntries(AXES);
const RULES = { theory: '평점을 55~95점으로 환산', research: '학부연구생 +30, 논문 +35', project: '인턴 +30, 공모전 +25, 동아리 +20', tools: '학년별 필수 도구 55~95점', cert: '기사 자격 +40, 전공 교육 +30', global: '공인어학 성적 +55' };
const EXPS = [['club', '학술·설계 동아리', '자작차, 드론, 로봇'], ['lab', '학부연구생', '연구실 인턴십'], ['intern', '인턴', '기업·기관 현장실습'], ['contest', '공모전·해커톤', '교내외 참가'], ['cert', '기사 자격증', '도구 공인 인증 포함'], ['paper', '논문 게재', '학술대회, 저널'], ['language', '공인어학성적', 'TOEIC, OPIc 등'], ['training', '전공 관련 교육', '부트캠프, 세미나']];
const KIND = { contest: '공모전', job: '채용·인턴', program: '교내 비교과', education: '교육', cert: '자격시험', explore: '전공 탐색', entrance: '입학 준비', basic: '기초 교육', major: '전공 선택 준비' };
const STAGES = ['탐색', '경험', '준비', '지원'];
const STEPS = [['info', '학적 정보', '전공, 학년'], ['record', '성적·비교과', '평점, 경험'], ['analysis', '역량 분석', '진단, 추천'], ['plan', '맞춤 캘린더', '일정, 내보내기']];
const DAYS = '일월화수목금토';

const day = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
let today = WEB.today; // 시작할 때 API.today()로 바뀐다
const left = (s) => Math.round((day(s) - day(today)) / 864e5);
const md = (s) => { const d = day(s); return `${d.getMonth() + 1}월 ${d.getDate()}일(${DAYS[d.getDay()]})`; };
const span = (a, b) => (a === b ? md(a) : `${md(a)}부터 ${md(b)}까지`);
const dday = (s) => { if (!s) return '마감 미정'; const n = left(s); return n > 0 ? `D-${n}` : n === 0 ? '오늘 마감' : '마감'; };
const past = (a) => a.status === 'past_example'; // 작년 사례. 신청할 수 있는 활동처럼 보이면 안 된다.
const guess = (a) => (a.events || []).find((e) => e.estimated)?.date; // 공개 전이라 팀이 예상한 날짜
const due = (a) => (past(a) ? '작년 사례' : a.status === 'always' ? '언제나 가능' : !a.deadline && guess(a) ? `${+guess(a).slice(5, 7)}월 예상` : !a.deadline && a.status_label ? a.status_label : dday(a.deadline));
const web = (u) => (/^https?:\/\//.test(u || '') ? u : '');

const S = { students: [], majors: [], student: null, draft: null, choice: null, cert: null, banner: null, answered: false, closed: false, diag: null, recs: null, pick: null, plan: null, month: null, key: '', act: null, actMsg: '', stamp: null, unshared: false };
const major = (id) => S.majors.find((m) => m.id === id) || S.majors[0];
// 입학 전 학생은 학년 대신 "2027학번 입학 예정"으로 보여 준다.
const entering = (s) => s.enroll_date > today && s.year === 1;
const grade = (s) => (entering(s) ? `${s.admission_year}학번 입학 예정` : `${s.year}학년`);
const draftKey = () => JSON.stringify(S.draft);
// 비스킷에서 읽은 활동은 여기에 저장하지 않는다. 앱과 함께 쓰는 것은 API.share만 맡는다.
const remember = () => { try { sessionStorage.setItem('nudge', JSON.stringify({ id: S.student.id, draft: { ...S.draft, activities: undefined }, pick: S.pick })); } catch { /* 저장이 막혀도 시연은 계속된다 */ } };

/* ---------- 포털 ---------- */
const flight = `<svg class="flight" viewBox="0 0 220 150" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2558"/><stop offset="1" stop-color="#1f6fc4"/></linearGradient></defs>
  <rect width="220" height="150" fill="url(#sky)"/>
  <path d="M0 122 Q40 104 82 118 T160 112 T220 118 V150 H0Z" fill="#0d3a7a"/>
  <path d="M0 150 L0 138 L220 126 V150Z" fill="#081c42"/>
  <path d="M6 146 L30 144 M42 143 L66 141 M78 140 L102 138 M114 137 L138 135" stroke="#fff" stroke-width="2.5" opacity=".75"/>
  <path d="M58 137 C96 130 122 98 142 54" fill="none" stroke="#ffb27a" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/>
  <g fill="#ff8a3c"><circle cx="58" cy="137" r="4"/><circle cx="94" cy="118" r="4"/><circle cx="121" cy="92" r="4"/></g>
  <g class="plane" transform="translate(146 46) rotate(-38)"><path d="M-24 0 Q-22 -5 -10 -5 L18 -5 Q28 -3 30 1 Q24 5 12 5 L-18 5Z" fill="#fff"/><path d="M-18 5 L12 5 Q24 5 30 1 L-23 1Z" fill="#c3d8f2"/><path d="M-23 -2 L-31 -16 L-24 -16 L-12 -4Z" fill="#ff8a3c"/><path d="M4 1 L-14 18 L-6 18 L16 2Z" fill="#dce9f8"/><path d="M6 -5 L-5 -15 L1 -15 L15 -5Z" fill="#9dbbe0"/></g>
</svg>`;

function bannerHtml(b) {
  if (!b) return '<button class="nudge-tab" type="button" data-do="enter">내 역량 분석 보기</button>';
  if (S.closed) return '<button class="nudge-tab" type="button" data-do="reopen">맞춤 활동 다시 보기</button>';
  const a = b.activity || {};
  return `<aside class="nudge" data-style="${esc(b.style)}" aria-label="맞춤 활동 알림">
    ${flight}
    <button class="x" type="button" data-do="dismiss" aria-label="알림 닫기">×</button>
    <div class="nudge-body">
      <h2>${esc(b.headline)}</h2>
      <p>${esc(b.body)}</p>
      ${b.source === 'llm' && !b.by ? '<small class="by">Powered by Kanana</small>' : ''}
      <div class="ticket"><span>${esc(KIND[a.category] || a.category)}</span><b>${esc(a.title)}</b><strong${due(a) === dday(a.deadline) ? '' : ' class="word"'}>${esc(due(a))}</strong></div>
      <ul>${(b.reasons || []).slice(0, 3).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      <button class="go" type="button" data-do="enter">내 역량 분석 보기</button>
    </div></aside>`;
}

const ic = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const PLUS = `<i class="more" aria-hidden="true">${ic('M12 7v10M7 12h10')}</i>`, CLOSE = `<i class="more" aria-hidden="true">${ic('M8.500 8.500l7 7M15.500 8.500l-7 7')}</i>`;
// 원킷 첫 화면의 바로가기, 빠른 메뉴, 카드. 모양만 재현하고 눌러도 움직이지 않는다.
const MENU = [['강의시간표', 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4'], ['공결신청', 'M5 4h14v16H5zM9 9h6M9 13h4'], ['성적조회', 'M5 20V12M12 20V5M19 20v-9'], ['전자출결', 'M5 12l5 5 9-10'], ['클리커', 'M12 20V6q-4-2.500-9-1.500V18q5-1 9 2zM12 6q4-2.500 9-1.500V11M18 13a4 4 0 1 0 .1 0M18 15v2.200l1.500 1'], ['학생역량관리 시스템', 'M19.500 9A9 9 0 1 1 14 4.200M15.500 11A5 5 0 1 1 12.500 8.200M11 13l6-6M17 7V4l3-2v3h3l-3 3h-3'], ['기초학력 증진', 'M12 21V10q-4-2-8-1.500V19q4-.5 8 2zM12 10q4-2 8-1.500V19q-4-.5-8 2M5 3h12l2.500 1.500L17 6H5z', 1], ['금오 AI', 'M20 11v9H4V4h10M7.500 16l3-8 3 8M8.500 13.500h4M16.500 9.500V16M19 2v5M16.500 4.500h5', 1], ['규정집', 'M13 4H4v13h12v-5M4 17v3h12v-3M7 8h5M7 12h3M12 13l1-3 7-7 2 2-7 7z']];
const QUICK = [['개설강좌안내', '<rect x="3" y="4" width="18" height="12" rx="1.500" class="md"/><path d="M3 4h18v3H3zM10 13l.6-2.200L15 6.500l1.600 1.600-4.400 4.300zM8 16h2l-2.500 4H5.500zM11.200 16h1.600v4h-1.600zM14 16h2l2.500 4h-2z"/>'], ['생활관안내', '<path class="md" d="M4 20V9l5-5 5 5v11z"/><path d="M13 11h8v9h-8z"/><path class="lt" d="M7 10h4v1.500H7zM7 13.500h4V15H7z"/>'], ['전산장애<br>처리요청', '<rect class="md" x="5" y="5" width="16" height="13" rx="1.500"/><path d="M3 11a9 9 0 0 1 9 9h-2.200A6.800 6.800 0 0 0 3 13.200zM3 15a5 5 0 0 1 5 5H5.800A2.800 2.800 0 0 0 3 17.200z"/><circle cx="4" cy="19" r="1.300"/>'], ['전화번호안내', '<path class="md" d="M5 7l3-2 3 4-1.800 2q1.300 3 4.300 4.600l2-1.600 4 3-2 3q-3 1-7.500-2.500T4 10q0-2 1-3z"/><path d="M17 3h1.600v2.400H21V7h-2.400v2.400H17V7h-2.400V5.400H17z"/>'], ['인터넷<br>증명발급', '<path class="md" d="M3 9h18v8H3z"/><path d="M7 3h10v6H7zM7 14h10v7H7z"/>'], ['통학버스안내', '<rect class="md" x="4" y="3" width="16" height="17" rx="2"/><path d="M6 6h5.300v6H6zM12.700 6H18v6h-5.300zM6 20h3v2H6zM15 20h3v2h-3z"/><circle cx="7.500" cy="16" r="1.200"/><circle cx="16.500" cy="16" r="1.200"/>']];
const PIE = 'M11 5a8 8 0 1 0 8 8h-8zM14.500 3v6.500H21A6.500 6.500 0 0 0 14.500 3z', PINK = '#e96a9d';
const NOTE = 'M19 9V6q0-2-2-2H7Q5 4 5 6v12q0 2 2 2h5M8.500 8.500h7M8.500 12h4M13.500 20l.6-2.800 5-5 2.200 2.200-5 5z';
const grid = (heads, rows) => `<div class="tb"><table><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows?.length ? rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${heads.length}">조회된 내용이 없습니다.</td></tr>`}</tbody></table></div>`;
const pill = (label, n) => `<p class="pill"><span>${label}</span><b>${n}</b></p>`;
const sel = (label) => `<p class="sel">${label}${ic('M8 10.500l4 4 4-4')}</p>`;
function timetable(on) {
  // 과목은 모두 지어낸 예시다. [요일, 시작 교시, 길이, 이름, 색]
  const c = on ? [['수', 2, 1, '예시 과목 1', '#f07b8d'], ['목', 2, 2, '예시 과목 1', '#f07b8d'], ['화', 3, 2, '예시 과목 2', '#6d9be3'], ['수', 3, 1, '예시 과목 2', '#6d9be3'], ['수', 5, 2, '예시 과목 3', '#48b7d3'], ['금', 6, 2, '예시 과목 4', '#8575d8']] : [];
  const cell = (w, n) => { if (c.some((x) => x[0] === w && n > x[1] && n < x[1] + x[2])) return ''; const x = c.find((y) => y[0] === w && y[1] === n); return x ? `<td rowspan="${x[2]}" style="background:${x[4]}">${x[3]}</td>` : '<td></td>'; };
  return `<div class="tb time"><table><thead><tr><th scope="col">교시</th>${[...'월화수목금'].map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead><tbody>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<tr><th scope="row">${n}</th>${[...'월화수목금'].map((w) => cell(w, n)).join('')}</tr>`).join('')}</tbody></table></div>`;
}

const num = (n) => Number(n).toLocaleString('ko-KR');
// 누적 점수(앱과 같은 값)를 유형별로 나눈 시연용 예시. 두 카드의 표와 합계가 늘 맞도록 나머지를 비교과로 둔다.
function points(cert) {
  const total = cert?.total || 0, part = (r) => Math.round(total * r / 10) * 10, course = part(.3), self = part(.08);
  return { total, course, self, extra: total - course - self, next: (cert?.levels || []).find((x) => x.threshold > total) };
}

function portal() {
  const s = S.student, m = major(s.major_id), d = day(today), dots = (x) => x.replace(/-/g, '.'), before = entering(s), brand = !!$('#brand'), p = points(S.cert);
  const ym = today.slice(0, 7), term = `${d.getFullYear()}년도 ${d.getMonth() > 1 && d.getMonth() < 8 ? 1 : 2}학기`;
  const news = ['예시 공지: 연말 이벤트 안내', '예시 공지: 비교과 프로그램 참여자 모집', '예시 공지: 도서관 행사 안내', '예시 공지: 취업 행사 참여 안내', '예시 공지: 새해맞이 이벤트 안내'];
  const month = S.calendar.filter((c) => c.start.slice(0, 7) <= ym && c.end.slice(0, 7) >= ym), sched = month.length ? month : S.calendar.filter((c) => c.end >= today).slice(0, 8);
  const box = (color, icon, title, body, more = true) => `<section class="card stat"><h2><i style="background:${color}">${ic(icon)}</i><span>${title}</span>${more ? PLUS : ''}${CLOSE}</h2>${body}</section>`;
  const right = `<p class="term">${term}</p>`;
  view.className = 'portal';
  view.innerHTML = `
  <header class="p-head"><div class="p-util"><p>${['도움말', '학교게시판', '공지사항', '포틀릿설정', '로그아웃'].map((x) => `<span>${x}</span>`).join('')}<span class="ext">연장</span><span>한국어 ${ic('M8 10.500l4 4 4-4')}</span></p></div>
    <div class="p-in"><div class="p-brand">${$('#brand')?.innerHTML || ''}<h1>학생 포털 <small>시연용 구상 화면</small></h1><span class="p-search">${ic('M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13M15.500 15.500 20 20')}궁금한 사항을 검색해보세요</span></div>
    <div class="p-nav">${['홈페이지', '통합정보시스템', '웹메일', '학습관리시스템', '학생역량관리', '통합연구비관리', '도서관'].map((x) => `<span>${x}</span>`).join('')}</div></div></header>
  <div class="p-grid">
    <div class="p-side">${bannerHtml(S.banner)}</div>
    <div class="p-main">
      <section class="me"><div class="me-card"><span class="my" aria-hidden="true">MY PAGE ${ic('M10 7l5 5-5 5')}</span>${brand ? '<span class="mark" aria-hidden="true">kit</span>' : ''}<div class="me-top">${brand ? '<span class="face" aria-hidden="true">kit</span>' : '<svg class="face" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="24" r="10" fill="#9fb4d3"/><path d="M11 53q3-17 19-17t19 17q-8 7-19 7t-19-7z" fill="#9fb4d3"/></svg>'}
        <p>${esc(m.name)} ${esc(grade(s))}<b>${esc(s.name)}<em>님</em></b><span>가상 학생 · 시연용 자료</span></p></div>
        <dl><div><dt>누적 평점</dt><dd>${s.gpa == null ? '입학 전' : `<u>${esc(s.gpa)}</u>/4.5`}</dd></div><div><dt>비교과 졸업자격인증</dt><dd><u>${num(p.extra + p.self)}</u></dd></div><div><dt>통합신청현황<small>(신청/진행)</small></dt><dd><u>0</u>/0</dd></div><div><dt>도서대출현황<small>(대출/연체)</small></dt><dd><u>0</u>/0</dd></div></dl></div>
        <div class="me-menu" tabindex="0" role="group" aria-label="바로가기">${MENU.map(([k, p, on]) => `<span${on ? ' class="on"' : ''}>${ic(p)}<em>${k}</em></span>`).join('')}</div></section>
      <section class="card news"><h2 class="drop" style="--c:#c57ad8"><i>${ic('M4 10v4h3l5 4V6L7 10zM15.500 9q2 3 0 6M18 7q3.500 5 0 10')}</i>공지사항</h2><div><p class="cats"><span>포털공지</span><span>학사</span><b>행사</b><span>일반</span></p><ul>${news.map((t, i) => `<li><i class="n" aria-label="새 글">N</i><span>${t}</span><time>${dots(plus(today, -(i >> 1) - 1))}</time></li>`).join('')}</ul></div>${PLUS}</section>
      <section class="card sched"><h2 class="drop" style="--c:#43b0c5"><i>${ic('M4 5h16v15H4zM4 9.500h16M8 13h.1M12 13h.1M16 13h.1M8 16.500h.1M12 16.500h.1M16 16.500h.1')}</i>일정</h2><p class="big">${String(d.getMonth() + 1).padStart(2, '0')}<small>${ic('M14 7l-5 5 5 5')}${d.getFullYear()}${ic('M10 7l5 5-5 5')}</small></p><ul tabindex="0" aria-label="이달의 일정">${sched.map((c) => `<li><time>${dots(c.start)}~${dots(c.end)}</time><span>${esc(c.label)}</span></li>`).join('') || '<li>예정된 일정이 없습니다.</li>'}</ul>${PLUS}</section>
      <div class="stats">
      ${box('#7b9eee', NOTE, '비교과 졸업자격인증', pill('비교과 마일리지', num(p.extra + p.self) + '점') + grid(['유형구분', '누적 마일리지'], [['비교과', num(p.extra)], ['자기주도 활동', num(p.self)]]) + '<p class="why">비교과와 자기주도 활동만 더한 점수입니다. (시연용 예시)</p>')}
      ${box('#7b9eee', NOTE, '인재인증 마일리지', pill('누적 마일리지', num(p.total) + '점') + grid(['유형구분', '누적 마일리지'], [['교과', num(p.course)], ['비교과', num(p.extra)], ['자기주도 활동', num(p.self)]]) + `<p class="why">비교과 졸업자격인증 점수에 교과를 더한 점수입니다. (시연용 예시)${p.next ? `<br>${p.next.no}단계(${num(p.next.threshold)}점)까지 ${num(p.next.threshold - p.total)}점 남았습니다.` : ''}</p>`)}
      ${box(PINK, PIE, '공결신청현황', right + grid(['교과목명', '담당교수', '수업일', '교시', '공결구분', '상태']))}
      ${box('#4bbcd8', 'M12 4a8 8 0 1 1-.1 0M12 8v4.500l3 1.500', '시간표', `<p class="mid">${term}</p>` + timetable(!before))}
      ${box('#6cc29a', 'M6 8h12v12H6zM6 8V6q0-2 2-2h10M9.500 17l2.500-6 2.500 6M10.300 15h3.400', '성적조회', sel(term) + grid(['교과목명', '이수구분', '학점', '평가']))}
      ${box(PINK, PIE, '통학버스예약내역', grid(['출발일', '출발시간', '출발지', '도착지']), false)}
      ${box('#43b0cb', 'M19 11V6H5v13h7M5 10h14M9 4v4M15 4v4M14 19.500l.6-2.600 4.500-4.500 2 2-4.500 4.500z', '상담신청현황', grid(['상담일', '상담자명', '상담구분', '상담유형', '상태']))}
      ${box(PINK, PIE, '휴/보강현황', right + grid(['교과목명', '휴강일', '보강일', '보강강의실']), false)}
      ${box('#82abea', 'M12 19V6.500Q8.500 4.500 4 5v12.500q4.500-.5 8 1.500zM12 6.500Q15.500 4.500 20 5v5M14 19.500l.6-2.600 4.500-4.500 2 2-4.500 4.500z', '비교과신청현황', grid(['신청일', '운영조직', '프로그램명', '상태']))}
      ${box(PINK, PIE, '장학신청현황', grid(['연도/학기', '신청일자', '장학명', '상태']), false)}
      ${box('#7d6dd3', 'M6 5l12 13M18 5l-4 4.500M10.500 13L6 18M16 4q4 1 3.500 4.500L15 11', '식단안내', `<p class="menu-day">${ic('M14 7l-5 5 5 5')}<b>${dots(today).replace(/\./g, '. ')} (${DAYS[d.getDay()]})</b>${ic('M10 7l5 5-5 5')}</p>${sel('예시 식당')}<div class="meal"><b>분식</b><p>예시 메뉴 1<br>예시 메뉴 2</p></div><svg class="dish" viewBox="0 0 80 56" aria-hidden="true"><path d="M8 48h64M14 44q2-24 26-24t26 24zM40 20v-4M37 14a3 3 0 1 1 6 0M24 38q2-9 9-11M62 12q-4-6-8-2 0 4 8 8 8-4 8-8-4-4-8 2z"/></svg>`)}
      ${box(PINK, PIE, '장학수혜현황', grid(['연도/학기', '장학명', '금액', '지급일자']), false)}</div>
    </div>
    <div class="q-col"><div class="quick" aria-hidden="true"><b>QUICK<br>MENU</b><i>${ic('M7 14l5-5 5 5')}</i>${QUICK.map(([t, p]) => `<span><svg viewBox="0 0 24 24">${p}</svg>${t}</span>`).join('')}<i>${ic('M7 10l5 5 5-5')}</i></div>
      <div class="q-top"><button class="top" type="button" data-do="top" aria-label="맨 위로">↑<span>TOP</span></button></div></div></div>
  ${$('#brandFoot') ? `<footer class="p-foot">${$('#brandFoot').innerHTML}</footer>` : ''}`;
}

/* ---------- 대시보드 공통 ---------- */
function shell(i, body) {
  view.className = 'dash';
  view.innerHTML = `
  <header class="d-head"><div class="d-in">
    <div><h1>KIT Eng-Nudge</h1><p>지능형 진로 탐색 플랫폼</p></div>
    <div class="d-me"><span><b>${esc(S.student.name)}</b> 님 · ${esc(major(S.draft.major_id).name)} ${esc(grade(S.draft))}</span><a href="#portal">포털로 돌아가기</a></div>
  </div></header>
  <nav class="steps" aria-label="진행 단계"><ol>${STEPS.map(([k, t, sub], n) => {
    const can = n <= 2 || S.pick;
    return `<li class="${n < i ? 'done' : n === i ? 'now' : ''}"><a ${can ? `href="#${k}"` : 'aria-disabled="true"'} ${n === i ? 'aria-current="step"' : ''}><i>${n < i ? '✓' : n + 1}</i><span>${t}<small>${sub}</small></span></a></li>`;
  }).join('')}</ol></nav>
  <div class="d-body">${body}</div>`;
}
const foot = (prev, next) => `<div class="foot">${prev ? `<a class="btn ghost" href="#${prev[0]}">${prev[1]}</a>` : '<span></span>'}${next ? `<a class="btn" href="#${next[0]}">${next[1]}</a>` : ''}</div>`;

/* ---------- 1단계 ---------- */
// 전공을 아직 정하지 않은 모집단위(자율전공학부)는 도구와 진로 대신 고를 수 있는 전공과 배정 절차를 보여 준다.
const NONE = '학교 자료에서 확인 안 됨';
const join = (list) => (list || []).map(esc).join(', ');
function majorCard(m) {
  const stale = m.curriculum_status !== 'confirmed' && m.curriculum_label, u = web(m.source_url), tools = [...new Set(Object.values(m.tools_by_year || {}).flat())];
  return `<details class="mj"><summary><span>${esc(m.name)}<small>${m.college === m.name ? '' : esc(m.college)}</small></span></summary>
    <dl><div><dt>주요 과목${stale ? `<small>${esc(stale)}</small>` : ''}</dt><dd>${[1, 2, 3, 4].map((y) => [y, (m.key_courses || {})[y]]).filter(([, c]) => c?.length).map(([y, c]) => `<p><b>${y}학년</b> ${join(c)}</p>`).join('') || NONE}</dd></div>
    <div><dt>다루는 도구</dt><dd>${join(tools) || NONE}</dd></div>
    <div><dt>이어지는 진로</dt><dd>${join(m.careers) || NONE}</dd></div>
    <div><dt>관련 자격증</dt><dd>${join(m.certificates) || NONE}${m.certificates_note ? `<small>${esc(String(m.certificates_note).replace(/\s*\(https?:[^)]*\)/g, ''))}</small>` : ''}</dd></div></dl>
    ${u ? `<p class="src"><a href="${esc(u)}" target="_blank" rel="noopener">학교 자료 보기</a></p>` : ''}</details>`;
}
function choice(m) {
  const list = (m.selectable_major_ids || []).map((id) => S.majors.find((x) => x.id === id)).filter(Boolean), r = m.assignment || {}, c = S.choice, old = c?.schedule_2026_2;
  const when = (x) => (x.start ? `${x.start.slice(0, 4)}년 ` + span(x.start, x.end || x.start) : esc(x.note || '아직 공개 전'));
  return `<section class="pickable"><h3>고를 수 있는 전공 ${list.length}개</h3>
    <p class="rule"><b>${esc(r.text)}</b>${r.over_limit_text ? `<span>${r.limit_pct ? esc(r.limit_pct) + '% ' : '인원 '}초과 시 선발 기준은 ${esc(r.over_limit_text)}입니다.</span>` : ''}</p>
    <div class="mjs">${list.map(majorCard).join('')}</div>
    ${web(m.source_url) ? `<p class="src"><a href="${esc(m.source_url)}" target="_blank" rel="noopener">선택 가능 전공 공지 보기</a>${m.verified_at ? ` · ${esc(m.verified_at)} 확인` : ''}</p>` : ''}</section>
  ${c ? `<section class="procedure"><h3>전공을 정하기까지</h3>
    <ol>${[...(c.steps || [])].sort((a, b) => a.order - b.order).map((x) => `<li><h4>${esc(x.title)}</h4><p class="when">${esc(x.when)}</p><p>${esc(x.text)}</p>${web(x.source_url) ? `<a href="${esc(x.source_url)}" target="_blank" rel="noopener">근거 자료<span class="sr"> ${esc(x.title)}</span></a>` : ''}</li>`).join('')}</ol>
    <dl class="dates">${(c.schedule_2027 || []).map((x) => `<div><dt>${esc(x.label)}</dt><dd>${when(x)}</dd></div>`).join('')}${old ? `<div><dt>${esc(old.label)}</dt><dd>${esc(old.apply.replace(/(\d\d:\d\d):\d\d/, '$1'))}</dd></div>` : ''}</dl></section>` : ''}`;
}
function info() {
  const d = S.draft, m = major(d.major_id), colleges = [...new Set(S.majors.map((x) => x.college))];
  const changed = d.major_id !== S.student.major_id || d.year !== S.student.year;
  const opt = (v, t, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(t)}</option>`;
  shell(0, `<h2 tabindex="-1">학적 정보를 확인해 주세요</h2>
  <p class="lead">가상 학생의 정보를 채워 두었습니다. 다른 진로가 궁금하면 전공이나 학년을 바꿔서 살펴볼 수 있습니다.</p>
  <div class="fields">
    <label for="college">학부<select id="college">${colleges.map((c) => opt(c, c, c === m.college)).join('')}</select></label>
    <label for="major">전공<select id="major">${S.majors.filter((x) => x.college === m.college).map((x) => opt(x.id, x.name, x.id === m.id)).join('')}</select></label>
    <label for="year">학년<select id="year">${[1, 2, 3, 4].map((y) => opt(y, y === 1 ? grade({ ...S.student, year: 1 }) : y + '학년', y === d.year)).join('')}</select></label>
  </div>
  ${changed ? `<p class="note">원래 학적은 ${esc(major(S.student.major_id).name)} ${esc(grade(S.student))}입니다. 바꾼 내용은 이 분석에만 쓰입니다. <button type="button" data-do="revert">원래대로</button></p>` : ''}
  ${m.undecided ? choice(m) : `<div class="two">
    <section class="path"><h3>학년별로 다루는 도구</h3><ol>${[1, 2, 3, 4].map((y) => `<li class="${y === d.year ? 'on' : y < d.year ? 'past' : ''}"><b>${y}학년</b><span>${((m.tools_by_year || {})[y] || []).map(esc).join(', ') || '정보 없음'}</span></li>`).join('')}</ol></section>
    <section class="jobs"><h3>이 전공과 이어지는 진로</h3><ul>${(m.careers || []).map((c) => `<li>${esc(c)}</li>`).join('')}</ul></section>
  </div>`}
  ${foot(null, ['record', '다음: 성적·비교과 확인'])}`);
}

/* ---------- 2단계 ---------- */
function record() {
  const d = S.draft, total = d.mileage;
  shell(1, `<h2 tabindex="-1">성적과 비교과 경험을 확인해 주세요</h2>
  <p class="lead">여기 입력한 내용으로 여섯 가지 역량을 계산합니다. 빠진 경험이 있으면 표시해 주세요.</p>
  <div class="two rec">
    <section><h3><label for="gpa">누적 평점</label></h3>
      <div class="gpa"><output id="gpaOut" for="gpa">${d.gpa == null ? '입학 전' : Number(d.gpa).toFixed(1)}</output><span ${d.gpa == null ? 'hidden' : ''}>/ 4.5</span></div>
      <input id="gpa" type="range" min="0" max="4.5" step="0.1" value="${esc(d.gpa ?? 0)}"${d.gpa == null ? ' aria-valuetext="입학 전"' : ''}>${S.student.gpa == null ? `
      <p class="fine">아직 성적이 없어 전공이론은 '진단 전'으로 둡니다. 막대를 움직이면 예상 평점으로 살펴볼 수 있습니다. <button class="undo" type="button" data-do="nogpa" ${d.gpa == null ? 'hidden' : ''}>입학 전으로 되돌리기</button></p>` : ''}
      <h3 class="gap">비교과 활동 기록</h3>
      <p class="sum">${entering(d) ? '' : '이번 학기 '}<b>${esc(total)}</b> 마일리지, 프로그램 ${(d.programs || []).length}건</p>
      <ul class="prog">${(d.programs || []).map((p) => `<li><span>${esc(p.title)}</span><i style="width:${Math.max(4, Math.min(100, (p.mileage / Math.max(1, ...d.programs.map((x) => x.mileage))) * 100))}%"></i><b>${esc(p.mileage)}</b></li>`).join('') || '<li>기록이 없습니다.</li>'}</ul>
      <p class="fine">가상 학생의 기록이며 실제 BISKIT과 연결되어 있지 않습니다.</p></section>
    <section><fieldset><legend>해 본 경험을 모두 골라 주세요</legend><div class="exps">${EXPS.map(([k, t, s]) => `<label for="x-${k}"><input type="checkbox" id="x-${k}" value="${k}" ${d.experiences.includes(k) ? 'checked' : ''}><span>${t}<small>${s}</small></span></label>`).join('')}</div></fieldset></section>
  </div>
  ${canRead() ? `<section class="bk" id="bk">${biskit()}</section>` : ''}
  <details><summary>점수를 계산하는 기준</summary><table><tbody>${AXES.map(([k, t]) => `<tr><th scope="row">${t}</th><td>${RULES[k]}</td></tr>`).join('')}</tbody></table></details>
  ${foot(['info', '이전'], ['analysis', '역량 분석 보기'])}`);
}

/* 비스킷 엑셀 올리기. 파일은 biskit.js가 브라우저 안에서 읽는다. */
const canRead = () => !!API.classify && !!API.share && typeof BISKIT !== 'undefined';
const NEED = 'unknown';
function biskit() {
  const list = S.draft.activities, r = S.act;
  const file = (t) => `<label class="btn bk-file"><input type="file" id="bkFile" accept=".xls,.xlsx">${t}</label>`;
  const msg = S.actMsg ? `<p class="bk-err" role="alert">${esc(S.actMsg)}</p>` : '';
  if (!list || !r) return `<h3>비스킷 비교과 내역 올리기</h3>
    <p>비스킷에서 내려받은 비교과 활동 내역 엑셀을 올리면 그동안 한 활동을 진단과 추천에 반영합니다. 올리지 않아도 다음 단계로 갈 수 있습니다.</p>
    <div class="bk-drop">${file('엑셀 파일 고르기')}<span>또는 파일을 여기에 끌어다 놓으세요 (.xls, .xlsx)</span></div>${msg}
    <p class="fine">활동 목록만 꺼내 계산에 씁니다. 이름, 학번, 생년월일은 꺼내지 않습니다. ${API.share.note}</p>`;
  const row = (x, i) => {
    const a = list[i], v = !a.fields ? '' : a.fields.length ? a.fields[0] : '-';
    const tags = [...(x.fields || []).map((k) => r.fields.find((f) => f.id === (k.id || k))?.label || k.label || k), ...(x.axes || []).map((k) => AXIS[k] || k)];
    return `<li><div><b>${esc(a.title)}</b><small>${[a.year && `${a.year}학년도`, a.type, a.dept, a.mileage != null && `${num(a.mileage)} 마일리지`].filter(Boolean).map(esc).join(', ')}</small>
      ${tags.length ? `<p class="bk-tags">${tags.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}${x.reason && x.status !== 'used' ? `<small>${esc(x.reason)}</small>` : ''}</div>
      <select id="bk-${i}" data-act="${i}" aria-label="${esc(a.title)} 분야"><option value="">${x.status === NEED ? '분야 고르기' : '자동 분류'}</option>${r.fields.map((f) => `<option value="${esc(f.id)}" ${v === f.id ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}<option value="-" ${v === '-' ? 'selected' : ''}>계산에서 빼기</option></select></li>`;
  };
  const of = (s) => r.items.map((x, i) => (x.status === s ? row(x, i) : '')).filter(Boolean), used = of('used'), need = of(NEED), skip = of('skipped');
  return `<h3>비스킷 비교과 내역</h3>
    <p class="bk-sum">활동 ${list.length}건을 읽어 <b>${used.length}건</b>을 진단과 추천에 반영합니다.${S.unshared ? '' : ' 앱의 추천과 내 성취도에도 반영했습니다.'}</p>${S.unshared ? '<p class="bk-err" role="alert">앱에는 반영하지 못했습니다. 파일을 다시 올려 주세요.</p>' : ''}
    <div class="bk-btns">${file('다른 파일 올리기')}<button class="undo" type="button" data-do="bkclear">올린 내용 지우기</button></div>${msg}
    ${need.length ? `<h4>분야를 알 수 없는 활동 ${need.length}건</h4><p class="fine">분야를 고르면 바로 반영됩니다. 그대로 두면 계산에 쓰지 않습니다.</p><ul class="bk-list">${need.join('')}</ul>` : ''}
    ${used.length ? `<h4>반영하는 활동 ${used.length}건</h4><p class="fine">분류가 맞지 않으면 바꿔 주세요.</p><ul class="bk-list">${used.join('')}</ul>` : ''}
    ${skip.length ? `<details><summary>계산에서 뺀 활동 ${skip.length}건</summary><ul class="bk-list">${skip.join('')}</ul></details>` : ''}
    <p class="fine">이름, 학번, 생년월일은 꺼내지 않았습니다. 활동 목록은 ${API.share.note}</p>`;
}
// 여러 번 이어서 고쳐도 마지막 결과만 쓰고, 그 사이 학생이 바뀌면 버린다.
let turn = 0;
// 앱으로 보내거나 지우는 일은 누른 차례대로 한다.
let sending = Promise.resolve();
const send = (job) => (sending = sending.catch(() => {}).then(job));
// 앱과 함께 쓰는 활동에 맞춘다. 새로고침한 뒤에도 이어지고, 앱에서 지웠거나 시간이 지났으면 여기서도 뺀다.
async function sync() {
  if (!canRead() || S.unshared) return;
  const me = turn, d = S.draft, stale = () => me !== turn || d !== S.draft;
  try {
    const got = await API.share.get(S.student.id); if (stale() || got.stamp === S.stamp) return;
    const r = got.activities && await API.classify(got.activities); if (stale()) return;
    if (r) { d.activities = got.activities; S.act = r; } else { delete d.activities; S.act = null; }
    S.stamp = got.stamp;
  } catch { /* 확인하지 못하면 지금 화면의 내용을 그대로 쓴다 */ }
}
async function clearShared() {
  const me = ++turn, d = S.draft, id = S.student.id, box = $('#bk'); box.setAttribute('aria-busy', 'true');
  let ok = true; try { await send(() => API.share.drop(id)); } catch { ok = false; }
  if (me !== turn || d !== S.draft) return;
  if (ok) { delete d.activities; S.act = null; S.stamp = null; S.unshared = false; }
  S.actMsg = ok ? '' : '올린 내용을 지우지 못했습니다. 다시 눌러 주세요.';
  if (!$('#bk')) return;
  $('#bk').innerHTML = biskit(); $('#bk').removeAttribute('aria-busy');
  $('#live').textContent = ok ? '올린 내용을 지웠습니다. 앱에서도 빠집니다.' : ''; $(ok ? '#bkFile' : '[data-do="bkclear"]')?.focus();
}
async function classify(get, focus) {
  const me = ++turn, d = S.draft, id = S.student.id, box = $('#bk'); box.setAttribute('aria-busy', 'true'); S.actMsg = '';
  const stale = () => me !== turn || d !== S.draft;
  try {
    const list = await get(); if (stale()) return;
    let r;
    try { r = await API.classify(list); } catch { throw Object.assign(new Error('활동을 분류하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'), { biskit: true }); }
    if (stale()) return;
    d.activities = list; S.act = r;
    const stamp = await send(() => API.share.put(id, list)).catch(() => null); if (stale()) return;
    S.stamp = stamp; S.unshared = !stamp;
  } catch (e) { if (stale()) return; S.actMsg = e.biskit ? e.message : '파일을 읽지 못했습니다. 비스킷에서 내려받은 엑셀인지 확인해 주세요.'; }
  const now = $('#bk'); if (!now) return;
  const open = $('details', now)?.open; now.innerHTML = biskit(); now.removeAttribute('aria-busy');
  const off = $('details', now); if (off) off.open = !!open || off.contains($(focus)); // 방금 뺀 활동은 접힌 목록 안에 있어도 보이게 한다
  $('#live').textContent = S.actMsg ? '' : $('.bk-sum', now)?.textContent || '';
  $(focus)?.focus({ preventScroll: true });
}

/* ---------- 3단계 ---------- */
function radar(sc) {
  const cx = 230, cy = 180, R = 118, pt = (i, v) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [cx + Math.cos(a) * R * v / 100, cy + Math.sin(a) * R * v / 100]; };
  const poly = (f) => AXES.map((_, i) => pt(i, f(i)).map((n) => n.toFixed(1)).join(',')).join(' '), val = (i) => Math.max(0, Math.min(100, +sc[AXES[i][0]] || 0)), none = (i) => sc[AXES[i][0]] == null;
  const score = (i) => (none(i) ? '진단 전' : `${val(i)}점`), known = AXES.map((_, i) => i).filter((i) => !none(i));
  const anchor = ['middle', 'start', 'start', 'middle', 'end', 'end'], off = [[0, -26], [12, -10], [12, 6], [0, 20], [-12, 6], [-12, -10]];
  return `<div class="radar"><svg viewBox="0 0 460 366" role="img" aria-label="여섯 역량 점수. ${AXES.map(([, t], i) => `${t} ${score(i)}`).join(', ')}">
    ${[25, 50, 75, 100].map((r) => `<polygon class="ring" points="${poly(() => r)}"/>`).join('')}
    ${AXES.map((_, i) => { const [x, y] = pt(i, 100); return `<line class="ring" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`; }).join('')}
    <polygon class="area" points="${known.map((i) => pt(i, val(i)).map((n) => n.toFixed(1)).join(',')).join(' ')}"/>
    ${AXES.map(([k, t], i) => { const [x, y] = pt(i, val(i)), [lx, ly] = pt(i, 100), [ox, oy] = off[i];
    return `<text class="ax" x="${lx + ox}" y="${ly + oy}" text-anchor="${anchor[i]}">${t}<tspan class="n" x="${lx + ox}" dy="18">${none(i) ? '진단 전' : val(i)}</tspan></text>${none(i) ? '' : `<g class="pt" data-tip="${t} ${val(i)}점 · ${RULES[k]}"><circle class="dot" cx="${x}" cy="${y}" r="5"/><circle class="hit" cx="${x}" cy="${y}" r="18"/></g>`}`; }).join('')}
  </svg><div class="tip" hidden></div></div>`;
}
const names = (list) => (list || []).map((x) => AXIS[x] || x);

function analysis() {
  const g = S.diag, st = g.stage, items = S.recs, empty = AXES.some(([k]) => g.scores[k] == null) ? '진단 전' : '없음';
  shell(2, `<h2 tabindex="-1">${esc(S.student.name)} 님의 역량 분석</h2>
  <div class="two diag">
    <section>${radar(g.scores)}
      <details><summary>표로 보기</summary><table><tbody>${AXES.map(([k, t]) => `<tr><th scope="row">${t}</th><td>${g.scores[k] == null ? '진단 전' : `<b>${esc(g.scores[k])}</b>점`}</td><td>${RULES[k]}</td></tr>`).join('')}</tbody></table></details></section>
    <section>
      ${st ? `<h3>지금은 ${STAGES[st.no - 1]} 단계입니다</h3><ol class="stage">${STAGES.map((t, i) => `<li class="${i + 1 === st.no ? 'on' : i + 1 < st.no ? 'past' : ''}" ${i + 1 === st.no ? 'aria-current="step"' : ''}>${t}</li>`).join('')}</ol><p>${esc(st.reason)}</p>` : ''}
      <h3>종합 의견</h3><p>${esc(g.feedback)}</p>
      ${empty === '없음' || g.strengths?.length || g.gaps?.length ? `<dl class="sg"><div><dt>강점</dt><dd>${names(g.strengths).map(esc).join(', ') || empty}</dd></div><div><dt>먼저 보완할 점</dt><dd>${names(g.gaps).map(esc).join(', ') || empty}</dd></div></dl>` : ''}
    </section>
  </div>
  ${g.activity_effects?.length || g.activity_interests?.length ? `<section class="bk-eff"><h3>올린 비교과 활동이 반영된 곳</h3><ul>${(g.activity_effects || []).map((x) => `<li><b>${esc(x.label)}${x.delta > 0 ? ` +${esc(x.delta)}` : ''}</b><span>${x.because.map(esc).join(', ')}</span></li>`).join('')}${(g.activity_interests || []).map((x) => `<li><b>관심 분야: ${esc(x.label)}</b><span>${x.because.map(esc).join(', ')}</span></li>`).join('')}</ul></section>` : ''}
  <h2 class="sub">지금 추천하는 활동</h2>
  <p class="lead">하나를 고르면 학사일정에 맞춘 준비 계획을 세워 드립니다.</p>
  ${items.length ? `<div class="recs" role="radiogroup" aria-label="추천 활동">${items.map((r, i) => { const a = r.activity || {}, on = r.activity_id === S.pick, u = web(a.source_url);
    return `<article class="${on ? 'on' : ''}">
      <label for="r-${i}"><input type="radio" name="pick" id="r-${i}" value="${esc(r.activity_id)}" ${on ? 'checked' : ''}${past(a) ? ' disabled' : ''}>
        <span class="rk">${i + 1}순위 · ${esc(KIND[a.category] || a.category)}</span><b>${esc(a.title)}</b><span class="host">${esc(a.host)}</span></label>
      <div class="due"><strong>${esc(due(a))}</strong><span>${a.deadline ? md(a.deadline) + ' 마감' : esc(a.when)}${a.open_date > today ? `<br>${md(a.open_date)} 신청 시작` : ''}</span></div>
      ${a.target === 'freshman' && (r.path || []).length < 2 ? '' : `<ol class="chain" aria-label="추천 경로">${(r.path || []).map((p) => `<li>${esc(p)}</li>`).join('')}</ol>`}
      <ul>${(r.reasons || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="src">${past(a) ? '작년에 있었던 일이라 지금은 신청할 수 없습니다.' : u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${a.target === 'freshman' ? '공식 안내 보기' : '공식 공고 보기'}</a>${a.verified_at ? ` · ${esc(a.verified_at)} 확인` : ' · 미확인'}` : '예시 활동이라 공고 링크가 없습니다.'}</p>
    </article>`; }).join('')}</div>` : '<p class="note">지금 지원할 수 있는 활동을 찾지 못했습니다. 전공이나 경험을 바꿔 다시 확인해 보세요.</p>'}
  ${foot(['record', '이전'], items.length ? ['plan', '이 활동으로 일정 만들기'] : null)}`);
}

/* ---------- 4단계 ---------- */
const chosen = () => (S.recs.find((r) => r.activity_id === S.pick) || S.recs[0]).activity;
const gcal = (g, a) => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `${g.no}단계 ${g.title} · ${a.title}`, dates: `${g.start.replace(/-/g, '')}/${plus(g.end, 1).replace(/-/g, '')}`, details: g.tasks.join('\n') });

// 시험이나 공휴일로 끊긴 단계는 구간마다 따로 추가한다.
const links = (g, a) => (g.segments?.length ? g.segments : [g]).map((x, i, all) => `<a href="${esc(web(x.google_url) || gcal({ ...g, start: x.start, end: x.end }, a))}" target="_blank" rel="noopener">Google 캘린더에 추가${all.length > 1 ? ` (${x.start === x.end ? '' : +x.start.slice(5, 7) + '/' + +x.start.slice(8) + '~'}${+x.end.slice(5, 7)}/${+x.end.slice(8)})` : ''}</a>`).join('');

function months() {
  const all = S.plan.stages.flatMap((g) => [g.start, g.end]).concat(chosen().deadline || [], S.plan.goal?.date || []).sort(), out = [];
  for (let d = day(all[0].slice(0, 7) + '-01'), end = all.at(-1).slice(0, 7); iso(d).slice(0, 7) <= end; d.setMonth(d.getMonth() + 1)) out.push(iso(d).slice(0, 7));
  return out;
}
function monthHtml(ym) {
  const a = chosen(), first = day(ym + '-01'), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), pad = first.getDay(), cells = [];
  const off = (d) => S.plan.avoided.find((c) => d >= c.start && d <= c.end), at = (d) => (off(d) ? null : S.plan.stages.find((g) => d >= g.start && d <= g.end));
  for (let i = 0; i < pad; i++) cells.push('<td></td>');
  for (let i = 1; i <= n; i++) {
    const d = `${ym}-${String(i).padStart(2, '0')}`, w = day(d).getDay(), o = off(d), g = at(d), prev = plus(d, -1), b = [];
    const lead = i === 1 || w === 0;
    if (o) b.push(`<span class="ev off" title="${esc(o.label)}">${lead || !off(prev) ? esc(o.label) : '&nbsp;'}</span>`);
    if (g) b.push(`<span class="ev s${g.no}" title="${g.no}단계 ${esc(g.title)}">${lead || at(prev) !== g ? `${g.no}단계<em> ${esc(g.title)}</em>` : '&nbsp;'}</span>`);
    (S.calendar || []).filter((c) => c.type === 'academic' && c.start === d).forEach((c) => b.push(`<span class="ev aca">${esc(c.label)}</span>`));
    (S.plan.milestones || a.events || []).filter((e) => e.date === d && d !== a.deadline).forEach((e) => b.push(`<span class="ev key">${esc(e.label)}${e.estimated && !/예상/.test(e.label) ? '(예상)' : ''}</span>`));
    if (d === a.deadline) b.push('<span class="ev end">마감</span>');
    cells.push(`<td class="${d === today ? 'today' : ''} ${w === 0 ? 'sun' : ''}"><time datetime="${d}">${i}</time>${b.join('')}</td>`);
  }
  while (cells.length % 7) cells.push('<td></td>');
  const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push(`<tr>${cells.slice(i, i + 7).join('')}</tr>`);
  return `<table class="cal"><caption class="sr">${ym} 일정</caption><thead><tr>${[...DAYS].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}
function plan() {
  const a = chosen(), p = S.plan, ms = months(); if (!ms.includes(S.month)) S.month = ms[0];
  shell(3, `<div class="goal"><div><h2 tabindex="-1">${esc(a.title)} ${/준비$/.test(a.title) ? '' : '준비 '}계획</h2><p>${p.avoided.length ? `${p.avoided.length > 8 ? `시험과 공휴일 ${p.avoided.length}건은` : `${p.avoided.map((c) => esc(c.label)).join(', ')} 기간은`} 비워 두고 4단계로 나눴습니다.` : '준비 기간에 겹치는 시험이나 연휴가 없습니다.'}</p>${(p.notices || []).map((x) => `<p class="note">${esc(x)}</p>`).join('')}</div><strong>${esc(due(a))}<small>${a.deadline ? md(a.deadline) : esc(a.when)}</small></strong></div>
  <div class="cal-wrap"><div class="cal-top"><h3 id="calTitle">${S.month.slice(0, 4)}년 ${+S.month.slice(5)}월</h3><div class="tabs">${ms.map((m) => `<button type="button" data-month="${m}" aria-pressed="${m === S.month}">${+m.slice(5)}월</button>`).join('')}</div></div>${monthHtml(S.month)}</div>
  <h3 class="sub">단계별로 할 일</h3>
  <ol class="road">${p.stages.map((g) => `<li><span class="no s${g.no}">${esc(g.no)}</span><h4>${esc(g.title)}</h4><p>${span(g.start, g.end)}</p><ul>${(g.tasks || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${g.segments?.length > 5 ? `<details><summary>나눠서 추가하기(${g.segments.length}번)</summary>${links(g, a)}</details>` : links(g, a)}</li>`).join('')}</ol>
  <div class="export"><div><h3>전체 일정을 한 번에 옮기기</h3><p>일정 파일을 받은 뒤 Google 캘린더 설정의 '가져오기'에서 선택하면 네 단계${a.status === 'always' ? '가' : '와 마감일이'} 모두 들어갑니다.</p></div><button class="btn" type="button" data-do="ics">일정 파일 받기</button></div>
  ${foot(['analysis', '다른 활동 고르기'], null)}`);
}

/* ---------- 이동과 상태 ---------- */
async function compute(needPlan) {
  const key = draftKey();
  if (S.key !== key) {
    const [g, r] = await Promise.all([API.diagnose(S.draft), API.recommend(S.draft, today)]);
    S.diag = g; S.recs = r.items || []; S.key = key; S.plan = null;
    if (!S.recs.some((x) => x.activity_id === S.pick)) S.pick = S.recs.find((x) => !past(x.activity || {}))?.activity_id || null;
  }
  if (needPlan && S.pick && !S.plan) { S.plan = await API.plan(S.draft, S.pick, today); S.month = null; }
  remember();
}
let run = 0;
async function route(focus = true) {
  const id = ++run, h = location.hash.slice(1) || 'portal';
  document.body.classList.toggle('at-portal', h === 'portal');
  try {
    if (h === 'portal' && !S.banner) { [S.banner, S.cert] = await Promise.all([API.banner(S.student, today), API.mileage?.(S.student).catch(() => null)]); S.answered = false; }
    if (['record', 'analysis', 'plan'].includes(h)) await sync();
    if (h === 'analysis' || h === 'plan') await compute(h === 'plan');
    if (id !== run) return;
    if (h === 'plan' && !S.plan) { location.hash = 'analysis'; return; }
    const draw = () => { ({ portal, info, record, analysis, plan }[h] || portal)(); scrollTo(0, 0); };
    if (S.expand && document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) await document.startViewTransition(draw).updateCallbackDone; else draw();
    S.expand = false;
    if (focus && h !== 'portal') $('h2[tabindex]')?.focus({ preventScroll: true });
  } catch (e) {
    if (id !== run) return;
    view.className = 'dash';
    view.innerHTML = `<div class="d-body"><h2>화면을 불러오지 못했습니다</h2><p class="lead">${esc(e.message)}. 새로 고침해 주세요.</p><div class="foot"><button class="btn" type="button" data-do="retry">다시 시도</button></div></div>`;
  }
}
const answer = (type) => { if (S.banner && !S.answered) { S.answered = true; API.event(S.banner.impression_id, type); } };
function setStudent(id) {
  S.student = S.students.find((s) => String(s.id) === String(id)) || S.students[0];
  S.draft = structuredClone(S.student); S.draft.experiences ||= [];
  S.banner = null; S.closed = false; S.pick = null; S.key = ''; S.plan = null; S.act = null; S.actMsg = ''; S.stamp = null; S.unshared = false; remember();
}
const redraw = (id) => { remember(); info(); $('#' + id)?.focus(); };

document.addEventListener('click', async (e) => {
  const mBtn = e.target.closest('[data-month]');
  if (mBtn) { S.month = mBtn.dataset.month; const y = scrollY; plan(); scrollTo(0, y); $(`[data-month="${S.month}"]`).focus({ preventScroll: true }); return; }
  const act = e.target.closest('[data-do]')?.dataset.do;
  if (act === 'enter') { answer('click'); S.expand = true; location.hash = 'info'; }
  if (act === 'dismiss') { answer('dismiss'); S.closed = true; portal(); $('.nudge-tab').focus(); }
  if (act === 'reopen') { S.closed = false; portal(); $('.go').focus(); }
  if (act === 'top') scrollTo({ top: 0, behavior: 'smooth' });
  if (act === 'retry') route();
  if (act === 'revert') { S.draft.major_id = S.student.major_id; S.draft.year = S.student.year; redraw('major'); }
  if (act === 'nogpa') { S.draft.gpa = null; remember(); record(); $('#gpa').focus(); }
  if (act === 'bkclear') clearShared();
  if (act === 'ics') {
    const b = e.target.closest('button'); b.disabled = true;
    try {
      await saveFile('nudge-plan.ics', await API.ics(S.draft, S.pick, today)); $('#live').textContent = '일정 파일을 저장했습니다.';
    } catch { b.textContent = '받지 못했습니다. 다시 시도'; } finally { b.disabled = false; }
  }
});
document.addEventListener('input', (e) => { if (e.target.id === 'gpa') { S.draft.gpa = +e.target.value; $('#gpaOut').textContent = S.draft.gpa.toFixed(1); $('.gpa span').hidden = false; $('.undo')?.removeAttribute('hidden'); e.target.removeAttribute('aria-valuetext'); remember(); } });
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'bkFile' && t.files[0]) { const f = t.files[0]; classify(() => BISKIT.read(f), '#bkFile'); }
  if (t.dataset.act) classify(() => S.draft.activities.map((a, i) => { if (i !== +t.dataset.act) return a; const { fields, ...b } = a; return t.value ? { ...b, fields: t.value === '-' ? [] : [t.value] } : b; }), '#' + t.id);
  if (t.id === 'who') { answer('dismiss'); setStudent(t.value); if (location.hash && location.hash !== '#portal') location.hash = 'portal'; else route(false); }
  if (t.id === 'college') { S.draft.major_id = S.majors.find((m) => m.college === t.value).id; redraw('college'); }
  if (t.id === 'major') { S.draft.major_id = t.value; redraw('major'); }
  if (t.id === 'year') { S.draft.year = +t.value; redraw('year'); }
  if (t.id.startsWith('x-')) { S.draft.experiences = EXPS.map(([k]) => k).filter((k) => $('#x-' + k).checked); remember(); }
  if (t.name === 'pick') { S.pick = t.value; S.plan = null; remember(); $$('.recs article').forEach((a) => a.classList.toggle('on', $('input', a).checked)); }
});
// 칸 밖에 놓쳐도 브라우저가 파일을 열며 화면을 떠나지 않게 한다.
for (const n of ['dragover', 'drop']) document.addEventListener(n, (e) => {
  if (!$('#bk') || ![...e.dataTransfer.types].includes('Files')) return;
  e.preventDefault(); $('.bk-drop')?.classList.toggle('on', n === 'dragover' && !!e.target.closest('#bk'));
  const f = e.dataTransfer.files[0]; if (n === 'drop' && f && e.target.closest('#bk')) classify(() => BISKIT.read(f), '#bkFile');
});
const tip = (e) => {
  const p = e.target.closest?.('.pt'), box = $('.tip'); if (!box) return;
  box.hidden = !p; if (!p) return;
  const r = $('.radar').getBoundingClientRect(), c = $('.dot', p).getBoundingClientRect();
  box.textContent = p.dataset.tip; box.style.left = Math.max(90, Math.min(r.width - 90, c.left - r.left)) + 'px'; box.style.top = c.bottom - r.top + 8 + 'px';
};
document.addEventListener('pointerover', tip); document.addEventListener('pointerdown', tip);
$('#reroll').addEventListener('click', () => { answer('dismiss'); S.banner = null; S.closed = false; route(false); });
addEventListener('hashchange', () => route());
// 배너를 보고도 누르지 않고 떠나면 규격대로 '무시'(보상 0)로 남긴다.
addEventListener('pagehide', () => { if (document.body.classList.contains('at-portal')) answer('dismiss'); });

(async () => {
  try {
    const live = await API.start();
    [S.students, S.majors, S.calendar, today] = await Promise.all([API.students(), API.majors(), API.calendar(), API.today()]);
    S.choice = (await API.majorChoice?.().catch(() => null)) || null; // 없으면 전공 배정 절차만 빠진다
    $('#asof').textContent = `${today.slice(0, 4)}년 ${+today.slice(5, 7)}월 ${+today.slice(8)}일 기준`;
    $('#demoText').textContent = live ? '실제 학교 포털이 아니며 학생은 모두 가상 인물입니다.' : '시연용 재현 화면입니다. 학생은 가상 인물이고 활동과 학사일정은 임시 예시입니다.';
    let old = null; try { old = JSON.parse(sessionStorage.getItem('nudge')); } catch { /* 이전 상태 없이 시작 */ }
    setStudent(old?.id);
    if (old?.draft && old.id === S.student.id) { S.draft = old.draft; S.pick = old.pick; }
    $('#who').innerHTML = S.students.map((s) => `<option value="${esc(s.id)}" ${s === S.student ? 'selected' : ''}>${esc(s.name)} · ${esc(major(s.major_id).name)} ${esc(grade(s))}</option>`).join('');
    await route(false);
  } catch (e) {
    view.innerHTML = `<div class="d-body"><h2>화면을 시작하지 못했습니다</h2><p class="lead">${esc(e.message)}</p></div>`;
  }
})();
}

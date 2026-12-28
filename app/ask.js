const ASK = (() => {
  const KIND = [
    ['contest', /공모전|대회|경진|챌린지/, '공모전'], ['job', /인턴|채용|일경험|일자리|알바/, '채용·일경험'],
    ['program', /교내|비교과|프로그램(?!밍|머)/, '교내 활동'], ['cert', /자격증|자격시험|기사 ?시험|원서/, '자격시험'],
    ['education', /특강|강좌|강의|교육(?!과정)/, '교육'], ['entrance', /장학/, '장학금'], ['explore', /심리검사|적성/, '전공 탐색 활동']
  ];
  const TOPIC = [
    [/현장실습/, [], '현장실습'], [/반도체/, ['semiconductor'], '반도체'], [/인공지능|머신러닝|딥러닝|(^|[^a-z])ai(?![a-z])/i, ['ai-ml'], '인공지능'], [/로봇/, ['robot-control'], '로봇'],
    [/자동차|자율주행|모빌리티/, ['vehicle'], '자동차'], [/임베디드/, ['embedded'], '임베디드'], [/회로/, ['circuit-design'], '회로 설계'],
    [/캐드|cad|설계/i, ['cad'], '설계'], [/에너지|전력/, ['energy'], '에너지'], [/영상|숏폼|콘텐츠/, ['content'], '콘텐츠'],
    [/논문|연구/, ['research-writing'], '연구'], [/창업|사업/, ['business'], '사업 기획']
  ];
  const EVENTS = ['수강신청', '수강꾸러미', '개강', '등록금', '방학', '계절수업', '성적', '휴학', '복학', '전과', '복수', '부전공', '이수포기', '입학식', '학위수여식', '졸업', '대동제', '강의평가'];
  const OUT = '저는 진로와 활동만 도와드릴 수 있어요. 공모전, 마감, 학사일정, 전공이 궁금하면 물어봐 주세요.';

  const range = (a, b) => (a === b ? `${md(a)}(${wd(a)})` : `${md(a)}(${wd(a)})~${md(b)}(${wd(b)})`);
  const items = () => st.recs.map((r) => r.activity);
  const known = () => {
    const list = [...items(), ...ahead(st.me)], has = new Set(list.map((a) => a.id)), u = unit()?.undecided;
    return [...list, ...DATA.activities.filter((a) => !has.has(a.id) && !past(a) && (a.status === 'always' || (a.target === 'freshman') === !!u && a.major_ids.includes(st.me.major_id)) && aim(a).date && aim(a).date >= TODAY)];
  };
  const words = (t) => t.toLowerCase().split(/[^0-9a-z가-힣]+/).filter((w) => w.length > 2 && !/^\d+$/.test(w));
  const COMMON = new Set(['2027년', '2026년', '대학생', '공모전', '경진대회', '프로그램', 'design', 'student', 'korea', 'challenge', 'contest', 'competition', '국가장학금', 'idec', 'ieee', '실시간', '온라인', '시스템', '설계의', '디지털', '반도체', '임베디드', '취업전략', '인공지능', '학부생', '현장실습', '겨울계절', '일경험', '미래내일', '자율주행', '원서접수', '전공배정']);
  const ALIAS = [[/바하/g, 'baja'], [/포뮬러/g, 'formula']];
  function named(q, list) {
    const low = ALIAS.reduce((t, [a, b]) => t.replace(a, b), q.toLowerCase()), mine = words(q);
    const score = (a) => words(a.title).filter((w) => !COMMON.has(w) && (low.includes(w) || mine.some((m) => m.length > 3 && w.includes(m) && !COMMON.has(m)))).length;
    return list.map((a) => [score(a), a]).filter(([n]) => n).sort((a, b) => b[0] - a[0])[0]?.[1];
  }
  function majorsIn(q) {
    let flat = q.replace(/\s/g, '');
    const names = DATA.majors.filter((m) => !m.undecided).flatMap((m) => { const n = m.name.replace(/\(.*/, ''); return [[n, m], [n.replace(/(전공|과)$/, ''), m], [n.replace(/(공학)?(전공|과)$/, ''), m]]; })
      .filter(([n]) => n.length > 1).sort((a, b) => b[0].length - a[0].length);
    const out = [];
    for (const [n, m] of names) {
      const at = flat.indexOf(n);
      if (at < 0 || out.includes(m) || (n.length === 2 && !/^(공학|학)?(과|전공)/.test(flat.slice(at + 2)))) continue;
      out.push(m); flat = flat.replace(n, '|');
    }
    return out;
  }
  function period(q) {
    const sun = plus(TODAY, (7 - day(TODAY).getDay()) % 7), month = q.match(/(\d{1,2})\s*월/);
    if (/오늘/.test(q)) return ['오늘', TODAY, TODAY];
    if (/내일/.test(q) && !/미래내일/.test(q)) return ['내일', plus(TODAY, 1), plus(TODAY, 1)];
    if (/다음\s*주/.test(q)) return ['다음 주', plus(sun, 1), plus(sun, 7)];
    if (/이번\s*주/.test(q)) return ['이번 주', TODAY, sun];
    if (/이번\s*달/.test(q)) return ['이번 달', TODAY, TODAY.slice(0, 8) + '31'];
    if (month && +month[1] >= 1 && +month[1] <= 12) {
      const y = +TODAY.slice(0, 4) + (+month[1] < +TODAY.slice(5, 7) ? 1 : 0), m = `${y}-${month[1].padStart(2, '0')}`;
      return [`${+month[1]}월`, m + '-01' < TODAY ? TODAY : m + '-01', m + '-31'];
    }
    return null;
  }
  const card = (a) => ({ id: a.id, sub: `${KINDS[a.category] || a.category} · ${left(a)}` });
  const exams = (to) => DATA.calendar.filter((c) => c.type === 'exam' && c.end >= TODAY && (!to || c.start <= to));

  function aboutMajor(m, q) {
    const courses = Object.entries(m.key_courses || {}).filter(([, c]) => c.length);
    const lines = [], say = [], careers = (m.careers || []).slice(0, 5);
    const work = /진로|취업|직업(?!심리)|졸업하|나가/.test(q), cert = /자격/.test(q);
    if (cert) {
      if (m.certificates?.length) { say.push(`${m.name}의 학과 소개에 나온 자격증이에요.`); lines.push(m.certificates.join(', ')); say.push('예전 소개 자료도 섞여 있어, 지금 시행하는 자격인지는 따로 확인해 주세요.'); }
      else say.push(`${m.name}의 자격증 정보는 아직 확인한 자료가 없어요.`);
    } else {
      if (courses.length && !work) { say.push(`${m.name}에서 배우는 주요 과목이에요.`); courses.forEach(([y, c]) => lines.push(`${y}학년: ${c.join(', ')}`)); }
      if (careers.length) { if (work) { say.push(`${m.name}에서 이어지는 진로예요.`); lines.push(careers.join(', ')); } else lines.push(`진로: ${careers.join(', ')}`); }
      if (!lines.length) say.push(`${m.name}의 ${work ? '진로' : '과목'} 정보는 아직 확인한 자료가 없어요. 학과 홈페이지를 봐 주세요.`);
      else if (m.curriculum_label && courses.length && !work) say.push(`기준: 학과 교육과정(${m.curriculum_label})`);
    }
    return { text: say.shift(), lines, more: say, chips: [!work && careers.length && `${m.name} 진로는 뭐야?`, work && courses.length && `${josa(m.name, '은', '는')} 뭐 배워?`].filter(Boolean) };
  }

  const compare = (list) => ({
    text: `${list.map((m) => m.name).join(', ')}을 나란히 볼게요.`,
    lines: list.flatMap((m) => { const c = [2, 3].flatMap((y) => m.key_courses?.[y] || []).slice(0, 6); return [`${m.name} 과목: ${c.join(', ') || '아직 확인한 자료 없음'}`, `${m.name} 진로: ${(m.careers || []).slice(0, 4).join(', ') || '아직 확인한 자료 없음'}`]; }),
    more: ['과목은 학과 교육과정의 2, 3학년에서 골랐어요.'], chips: list.map((m) => `${josa(m.name, '은', '는')} 뭐 배워?`)
  });

  async function planFor(a) {
    const p = st.plans[a.id] || (st.plans[a.id] = await API.plan(st.me, a));
    if (!p?.stages) return { text: `'${a.title}' 활동은 아직 계획을 만들 수 없어요.` };
    const goal = p.goal || aim(a), ex = p.avoided.filter((c) => c.type === 'exam' && !p.stages.some((g) => g.start >= c.start && g.end <= c.end));
    const est = aim(a).estimated && !goal.label.includes('예상') ? '(예상)' : '';
    return {
      text: `'${a.title}' 계획이에요. ${range(goal.date, goal.date)} ${goal.label}${est}에서 거꾸로 짰어요.`,
      lines: p.stages.map((g) => `${g.no}. ${g.title}: ${g.start === g.end ? md(g.start) : `${md(g.start)}~${md(g.end)}`}`).concat(ex.length ? `${ex.map((c) => `${c.label} ${md(c.start)}~${md(c.end)}`).join(', ')}은 비워 뒀어요.` : '이 일정 안에는 시험 기간이 없어요.'),
      cards: [{ ...card(a), plan: true }]
    };
  }

  function find(q, when, kind, topic, due) {
    const u = unit()?.undecided, soon = kind?.[0] === 'contest' || topic ? ahead(st.me).filter((a) => !items().includes(a)) : [];
    const fits = (a) => (!kind || a.category === kind[0]) && (!topic || a.skills.some((x) => topic[1].includes(x.replace('skill:', ''))) || topic[0].test(a.title));
    let list = items().filter(fits);
    const what = [topic?.[2], kind?.[2] || '활동'].filter(Boolean).join(' '), end = josa(what, '이', '가');
    if (when) {
      const hit = list.filter((a) => a.deadline >= when[1] && a.deadline <= when[2]);
      if (hit.length) return { text: `${when[0]}에 마감되는 ${what} ${hit.length}개예요. 추천 목록에서 찾았어요.`, cards: hit.sort((a, b) => (a.deadline < b.deadline ? -1 : 1)).slice(0, 4).map(card), more: hit.length > 4 ? ['나머지는 비스킷 탭의 추천 목록에 있어요.'] : [] };
      const near = list.filter((a) => a.deadline > when[2]).sort((a, b) => (a.deadline < b.deadline ? -1 : 1)).slice(0, 2);
      return { text: `추천 목록에는 ${when[0]}에 마감되는 ${end} 없어요.${near.length ? ' 그다음으로 가까운 건 이거예요.' : ''}`, cards: near.map(card) };
    }
    if (due) list = list.filter((a) => a.deadline).sort((a, b) => (a.deadline < b.deadline ? -1 : 1));
    const more = soon.filter(fits);
    if (!list.length && !more.length) return { text: `지금 추천 목록에는 ${end} 없어요.${u ? ' 입학 전에 할 수 있는 활동부터 볼까요?' : ''}`, chips: ['지금 할 수 있는 거 추천해줘'] };
    if (!list.length) return { text: `지금 신청할 수 있는 ${end} 추천 목록에 없어요. 대신 미리 준비할 대회가 있어요.`, cards: more.slice(0, 2).map((a) => ({ ...card(a), plan: true })) };
    const top = list.slice(0, 3), why = !due && st.recs.find((r) => r.activity.id === top[0].id)?.reasons?.[0];
    return {
      text: due ? `마감이 가까운 ${what}부터 보여 드릴게요.` : `${nick(st.me)} 님에게 맞는 ${what}${top.length > 1 ? ` ${top.length}개를 골랐어요` : '을 찾았어요'}.`,
      lines: why ? [`첫 번째를 고른 이유: ${why}`] : [], cards: top.map(card),
      chips: ['첫 번째로 계획 짜줘']
    };
  }

  const before = (log) => [...log].reverse().find((m) => m.cards?.length)?.cards.map((c) => rec(c.id)?.activity).filter(Boolean) || [];

  async function answer(q, log) {
    const u = unit()?.undecided ? unit() : null, choose = u && DATA.activities.find((a) => a.category === 'major' && !past(a) && aim(a).date);
    const kind = KIND.find(([, r]) => r.test(q)), topic = TOPIC.find(([r]) => r.test(q)), when = period(q), a = named(q, known());
    const due = /마감|언제까지|급한|얼마 안 남/.test(q), advise = /추천|맞는|어울리|할 수 있는|할 만한|뭐 ?하|뭘 ?하|뭐부터|알려|있어|있나|있을까|찾아|보여|싶|관심/.test(q);
    const learn = /배우|배워|과목|커리큘럼|교육과정|진로|취업|직업(?!심리)|자격증|어떤 ?(전공|과)|어때|무슨 ?(전공|과)/.test(q);

    if (/^(안녕|하이|반가|hi|hello)/i.test(q)) return hello();
    if (/고마|감사|땡큐/.test(q)) return { text: '도움이 됐다면 다행이에요. 더 궁금한 게 있으면 물어봐 주세요.' };
    if (/(뭘|뭐|무엇|무슨).*(할 수 있|물어|도와)|도움말|사용법|누구(야|세요|니)/.test(q) && !kind) return { text: '학교 자료와 추천 결과에서 찾아 답하는 진로 AI 비서예요. 공모전과 활동 추천, 마감, 학사일정, 전공 정보, 준비 계획을 물어볼 수 있어요.', chips: starters() };

    const other = !a && named(q, DATA.activities.filter((x) => !past(x)));
    if (other) return { text: `'${other.title}' 활동은 ${other.target === 'freshman' ? '신입생 대상이라' : u ? '재학생 대상이라' : '전공이 맞지 않아'} ${nick(st.me)} 님에게는 권하지 않아요.`, chips: ['지금 할 수 있는 거 추천해줘'] };

    if (/계획|일정.*(짜|만들)|준비.*(어떻게|방법|도와)|피해서|어떻게 준비/.test(q)) {
      const seen = before(log), nth = /두 ?번째/.test(q) ? 1 : /세 ?번째/.test(q) ? 2 : 0;
      const pick = a || (/그거|이거|그 |이 (대회|활동|공모전)|번째/.test(q) && (seen[nth] || seen[0])) || (/배정|전공 ?선택/.test(q) && choose);
      if (pick) return planFor(pick);
      if (/시험|피해/.test(q)) {
        const far = [choose, ...ahead(st.me), ...items()].find((x) => x && exams(aim(x).date).length);
        if (far) return planFor(far);
        const r = await planFor(items()[0] || choose);
        return { ...r, more: ['지금 추천하는 활동은 모두 다음 시험 전에 마감돼서 겹치는 시험이 없어요.'] };
      }
      const cut = kind || topic ? items().find((x) => (!kind || x.category === kind[0]) && (!topic || x.skills.some((y) => topic[1].includes(y.replace('skill:', ''))))) : null;
      const first = cut || seen[0] || st.recs[0]?.activity;
      return first ? planFor(first) : { text: '지금은 계획을 만들 활동이 없어요.' };
    }
    if (u && /배정|전공.*(언제|신청|선택|고르|정하)|(언제|어떻게).*전공/.test(q)) {
      const r = u.assignment || {};
      return {
        text: `전공배정 신청은 ${choose?.when || '아직 공지 전'}이에요. ${range(aim(choose).date, aim(choose).date)}은 2026학번 일정을 보고 잡은 예상이라, 공지가 나오면 다시 확인해 주세요.`,
        lines: [`고를 수 있는 전공: ${u.selectable_major_ids.length}개`, `배정 방식: ${r.text}`, r.type === 'capacity' && `${r.limit_pct}%를 넘을 때의 선발 기준: ${r.over_limit_text}`].filter(Boolean),
        cards: [{ ...card(choose), plan: true }], chips: ['고를 수 있는 전공 보여줘']
      };
    }
    if (!u && /전공 ?배정/.test(q)) return { text: `${nick(st.me)} 님은 이미 ${unit().name}이라 전공배정을 신청하지 않아도 돼요.`, chips: ['우리 전공은 뭐 배워?'] };
    if (/모르겠|막막|고민|뭐 ?해야|뭐부터/.test(q) && !learn) {
      const r = st.recs[0];
      if (u) return { text: '아직 정하지 않아도 괜찮아요. 먼저 고를 수 있는 전공을 둘러보고, 전공배정 신청까지 할 일을 순서대로 준비하면 돼요.', cards: [{ ...card(choose), plan: true }], chips: ['고를 수 있는 전공 보여줘', '지금 할 수 있는 거 추천해줘'] };
      if (r) return { text: `그럴 때는 하나만 골라 시작해 보세요. 지금은 '${r.activity.title}' 활동을 가장 추천해요.`, lines: r.reasons.slice(0, 3), cards: [card(r.activity)], chips: ['그거 계획 짜줘', '우리 전공 진로는 뭐야?'] };
    }
    const all = majorsIn(q), m = all[0];
    if (all.length > 1 && !when && !due && !/추천/.test(q)) return compare(all.slice(0, 3));
    if (m && !kind?.[1].test(q.replace(/자격증/g, '')) && (learn || !advise || !topic) && !when && !due) return aboutMajor(m, q);
    if (learn && !m && !/추천/.test(q) && (/전공|우리 ?과|학과|내 ?과/.test(q) || /진로|취업|직업(?!심리)|자격증/.test(q)) || u && /고를 수 있는|어떤 전공|무슨 전공|전공.*(추천|보여|알려)/.test(q)) {
      if (!u) return aboutMajor(unit(), q);
      const list = u.selectable_major_ids.map((x) => DATA.majors.find((y) => y.id === x)).filter(Boolean);
      const ask = /자격/.test(q) ? (x) => `${x.name} 자격증은 뭐가 있어?` : /진로|취업|직업(?!심리)/.test(q) ? (x) => `${x.name} 진로는 뭐야?` : (x) => `${josa(x.name, '은', '는')} 뭐 배워?`;
      return { text: `아직 전공을 정하기 전이라 고를 수 있는 전공이 ${list.length}개예요. 어느 전공이 궁금한지 골라 주세요.`, chips: list.map(ask) };
    }
    if (/마일리지|인재인증/.test(q)) {
      const k = st.mile;
      return { text: `지금 ${k.total.toLocaleString()}점이에요. ${k.next ? `인재인증 ${k.next.no}단계까지 ${k.next.remaining.toLocaleString()}점 남았어요.` : '인재인증 3단계를 채웠어요.'}`, lines: [k.levels.map((l) => `${l.no}단계 ${l.threshold.toLocaleString()}점`).join(', ')], more: [u ? '입학한 뒤 활동하면 쌓여요.' : '점수는 시연용 가상 값이고, 단계 기준은 실제 기준이에요.'] };
    }
    if (/시험|중간고사|기말/.test(q) && !kind) {
      const next = exams().filter((c) => (/중간/.test(q) ? /중간/.test(c.label) : /기말/.test(q) ? /기말/.test(c.label) : true));
      return next.length ? { text: '앞으로 있는 시험 기간이에요.', lines: next.slice(0, 3).map((c) => `${c.label}: ${range(c.start, c.end)}`), more: next.some((c) => c.estimated) ? ["'예상'은 학교 공지가 아니라 팀이 추정한 날짜예요."] : [], chips: ['시험 기간 피해서 계획 짜줘'] } : { text: '앞으로의 시험 기간은 아직 확인한 자료가 없어요.' };
    }
    if (a && !when) {
      const r = rec(a.id), g = aim(a);
      return { text: `'${a.title}' 정보예요.`, lines: [a.deadline ? `마감: ${range(a.deadline, a.deadline)}${a.deadline_time ? ` ${a.deadline_time}` : ''}, ${left(a)}` : a.status === 'always' ? '시기: 언제나 가능' : `신청 기간은 아직 공지 전이고, ${g.label}은 ${range(g.date, g.date)}${g.estimated ? '(예상)' : ''}이에요.`, a.eligibility && `자격: ${a.eligibility}`, a.benefits?.length && `혜택: ${a.benefits.join(', ')}`, r?.reasons?.[0] && `추천 이유: ${r.reasons[0]}`].filter(Boolean), cards: [card(a)], chips: ['그거 계획 짜줘'] };
    }
    const ev = EVENTS.filter((w) => q.replace(/\s/g, '').includes(w));
    if (ev.length && !kind && !due) {
      const hit = DATA.calendar.filter((c) => c.type === 'academic' && c.end >= TODAY && ev.some((w) => c.label.includes(w)));
      return hit.length ? { text: '학사일정에서 찾았어요.', lines: hit.slice(0, 5).map((c) => `${c.label}: ${range(c.start, c.end)}`) } : { text: '앞으로의 학사일정에서는 찾지 못했어요. 학교 홈페이지의 학사일정을 봐 주세요.' };
    }
    const what = q.match(/([가-힣a-z0-9]+)\s*추천/i)?.[1];
    if (what && !kind && !topic && !/(활동|거|것|걸|게|하나|좀|한테|에게|만한|맞는|나|저|스펙|경험|뭐|뭘|지금|더|또|다시|관련)$/.test(what)) return { text: OUT, chips: starters() };
    if (kind || due || topic && advise || /활동|추천|스펙|경험/.test(q) || when && /신청|접수/.test(q)) return find(q, when, kind, topic, due);
    return { text: OUT, chips: starters() };
  }

  function starters() {
    const u = unit()?.undecided ? unit() : null;
    if (!u) return ['나한테 맞는 공모전 있어?', '이번 주에 마감되는 거 알려줘', '시험 기간 피해서 계획 짜줘', '우리 전공은 뭐 배워?'];
    const m = u.selectable_major_ids.map((x) => DATA.majors.find((y) => y.id === x)).find((x) => Object.keys(x?.key_courses || {}).length);
    return ['전공배정 신청은 언제야?', m ? `${josa(m.name, '은', '는')} 뭐 배워?` : '고를 수 있는 전공 보여줘', '지금 할 수 있는 거 추천해줘', '시험 기간 피해서 계획 짜줘'];
  }
  function hello() {
    const n = nick(st.me), u = unit()?.undecided ? unit() : null, big = ahead(st.me).find((a) => exams(aim(a).date).length), r = st.recs[0]?.activity;
    if (u) return { text: `안녕하세요, ${n} 님. 입학하면 전공 ${u.selectable_major_ids.length}개 가운데 하나를 고르게 돼요. 어떤 전공이 있는지 같이 볼까요?`, chips: starters() };
    if (big) return { text: `안녕하세요, ${n} 님. ${exams(aim(big).date)[0].label} 기간을 피해서 '${big.title.replace(/ \(.*/, '')}' 준비를 시작해 볼까요?`, cards: [{ ...card(big), plan: true }], chips: starters() };
    return { text: `안녕하세요, ${n} 님. ${r ? `지금 가장 추천하는 활동은 '${r.title}'예요.` : '무엇이 궁금하세요?'}`, cards: r ? [card(r)] : [], chips: starters() };
  }
  return { answer, hello, starters };
})();

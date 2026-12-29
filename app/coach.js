const COACH = (() => {
  const LIGHT = 7; // 시험 직전 7일은 하루 몫을 절반으로 본다(백엔드 scheduler.py와 같음)
  const later = (a, b) => (a > b ? a : b), sooner = (a, b) => (a < b ? a : b);
  const rests = DATA.calendar.filter((c) => c.type !== 'academic');
  const off = (d) => rests.some((c) => d >= c.start && d <= c.end);
  const load = (d) => (rests.some((c) => c.type === 'exam' && d < c.start && gap(d, c.start) <= LIGHT) ? 0.5 : 1);
  const free = (from, to) => { const out = []; for (let d = from; d <= to; d = plus(d, 1)) if (!off(d)) out.push(d); return out; };
  const weigh = (list) => list.reduce((n, d) => n + load(d), 0);
  const todo = (g, done) => g.tasks.filter((_, i) => !done.includes(`${g.no}-${i}`)).length;

  function apply(plan, saved) {
    if (!plan?.stages || !saved) return plan;
    const stages = plan.stages.map((g) => ({ ...g, ...saved.stages.find((x) => x.no === g.no) }));
    const goal = saved.goal ? { ...plan.goal, date: saved.goal } : plan.goal;
    const last = later(goal.date, stages[stages.length - 1].end);
    return { ...plan, stages, goal, when: saved.when, avoided: rests.filter((c) => c.end >= sooner(stages[0].start, plan.stages[0].start) && c.start <= last) };
  }

  function check(plan, done, now) {
    const open = plan.stages.filter((g) => todo(g, done)), end = (g, i) => plan.when?.[`${g.no}-${i}`]?.slice(-1)[0] || g.end;
    const keys = open.flatMap((g) => g.tasks.map((_, i) => ({ key: `${g.no}-${i}`, end: end(g, i) }))).filter((x) => !done.includes(x.key) && x.end < now), first = keys.map((x) => x.end).sort()[0];
    return { open, late: open.filter((g) => keys.some((x) => +x.key.split('-')[0] === g.no)), keys: keys.map((x) => x.key), days: first ? gap(first, now) : 0, tasks: keys.length };
  }

  function assign(base, done, list) {
    const when = {};
    for (const { no, dates } of list) {
      const keys = base.stages.find((g) => g.no === no).tasks.map((_, i) => `${no}-${i}`).filter((k) => !done.includes(k)), n = keys.length, m = dates.length;
      keys.forEach((k, i) => { when[k] = m >= n ? dates.slice(Math.floor(i * m / n), Math.floor((i + 1) * m / n)) : [dates[Math.floor(i * m / n)]]; });
    }
    return when;
  }
  const limit = (a, base, now) => (a.status === 'always' && !a.deadline ? plus(now, 27) : base.goal.date === a.deadline ? (free(now, plus(a.deadline, -1)).length ? plus(a.deadline, -1) : a.deadline) : base.stages[base.stages.length - 1].end);

  function split(list, need) {
    const k = need.length;
    if (list.length < k) return need.map((_, i) => { const d = list[Math.floor(i * list.length / k)]; return [d, d]; });
    const total = need.reduce((a, b) => a + b, 0), all = weigh(list), out = [];
    let i = 0, used = 0, goal = 0;
    need.forEach((n, s) => {
      const from = i; goal += n / total * all;
      const max = list.length - (k - 1 - s); // 뒤 단계에 하루씩은 남긴다
      while (i < max && (i === from || s === k - 1 || used + load(list[i]) <= goal + 1e-9)) used += load(list[i++]);
      out.push([list[from], list[i - 1]]);
    });
    return out;
  }

  /* 결과: { ok: true, stages, goal?, tight } 또는 { ok: false, why, need, left }
     why: closed(끝낼 날이 지남), rest(남은 날이 모두 시험이나 쉬는 날), short(남은 날이 필요한 날의 절반도 안 됨)
     pick: 학생이 고른 날짜. 있으면 그 날짜만 쓰고 결과에 할 일별 날짜(when)를 더한다. 이때 why에 few(고른 날이 모자람), window(그 기간에 고른 날이 없음)가 있다.
     force: 모자라도 학생이 그대로 짜 달라고 한 경우 */
  function replan(a, base, done, now, pick, force) {
    const picked = pick && new Set(pick), days = (from, to) => free(from, to).filter((d) => !picked || picked.has(d)), sum = (list) => (picked ? list.length : weigh(list));
    const finish = (r) => {
      if (!picked) return r;
      const dates = r.stages.map((g) => ({ no: g.no, dates: days(g.start, g.end) })).map((g, i) => (g.dates.length ? g : { ...g, dates: [r.stages[i].start] }));
      return { ...r, when: assign(base, done, dates) };
    };
    const left = base.stages.filter((g) => todo(g, done)); if (!left.length) return null;
    const size = (g) => Math.max(weigh(free(g.start, g.end)), 0.5), whole = base.stages.reduce((n, g) => n + size(g), 0);
    const need = (g) => a.prep_days_est * size(g) / whole * todo(g, done) / g.tasks.length;
    const end = base.stages[base.stages.length - 1].end;

    if (a.status === 'always' && !a.deadline) {
      const list = days(now, picked ? limit(a, base, now) : plus(now, gap(TODAY, base.goal.date))), goal = picked ? list[list.length - 1] : plus(now, gap(TODAY, base.goal.date)), want = left.reduce((n, g) => n + need(g), 0);
      if (!list.length) return { ok: false, why: 'window', from: now };
      if (picked && list.length < want && !force) return { ok: false, why: 'few', need: Math.ceil(want), have: list.length, more: Math.ceil(want - list.length) };
      return finish({ ok: true, goal, tight: list.length < want, stages: split(list, left.map(need)).map(([start, to], i) => ({ no: left[i].no, start, end: to })) });
    }

    if (a.category === 'major') {
      if (now > end) return { ok: false, why: 'closed', label: base.goal.label };
      const late = left.filter((g) => g.end < now), cur = base.stages.find((g) => g.end >= now), list = days(now, cur.end);
      if (!list.length && (late.length || left.includes(cur))) return picked ? { ok: false, why: 'window', from: now, to: cur.end, no: cur.no } : { ok: false, why: 'rest' };
      if (picked) {
        for (const g of left) if (g.start > cur.end && !days(g.start, g.end).length) return { ok: false, why: 'window', from: g.start, to: g.end, no: g.no };
        const own = split(list, [...late, ...(left.includes(cur) ? [cur] : [])].map(need));
        const stages = left.map((g, i) => { const l = days(g.start, g.end); return i < own.length ? { no: g.no, start: own[i][0], end: own[i][1] } : { no: g.no, start: l[0], end: l[l.length - 1] }; });
        const have = days(now, end).length, want = left.reduce((n, g) => n + need(g), 0);
        if (have < want && !force) return { ok: false, why: 'few', need: Math.ceil(want), have, more: Math.ceil(want - have) };
        return finish({ ok: true, stages, tight: have < want, fixed: true });
      }
      const room = left.includes(cur) ? list.slice(0, Math.max(1, Math.min(14, list.length >> 1))) : list.slice(0, 14);
      const stages = split(room, late.map(need)).map(([start, to], i) => ({ no: late[i].no, start, end: to }));
      if (left.includes(cur)) { const start = later(cur.start, list[Math.min(room.length, list.length - 1)]); stages.push({ no: cur.no, start, end: cur.end }); }
      return { ok: true, stages, tight: false, fixed: true };
    }

    const two = a.deadline && base.goal.date > a.deadline, groups = [];
    for (const g of left) {
      const before = two && g.start <= a.deadline, wait = a.open_date > now && g.start >= a.open_date && (before || !two), key = `${before}${wait}`;
      if (groups[groups.length - 1]?.key !== key) groups.push({ key, before, wait, list: [] });
      groups[groups.length - 1].list.push(g);
    }
    const stages = []; let tight = false;
    for (const [i, x] of groups.entries()) {
      const next = groups[i + 1], edge = x.before ? a.deadline : base.goal.date;
      const own = x.before ? base.stages.filter((g) => g.start <= a.deadline).pop().end : end;
      const from = x.wait ? a.open_date : !x.before && two ? later(now, plus(a.deadline, 1)) : now;
      if (from > edge) return { ok: false, why: 'closed', label: x.before ? '신청 마감' : base.goal.label };
      let to = next?.wait ? plus(a.open_date, -1) : from <= own && !(picked && edge === a.deadline) ? own : edge, list = days(from, to);
      if (!list.length && to < edge && !next?.wait) list = days(from, edge);
      if (!list.length && picked && free(from, to).length) return { ok: false, why: 'window', from, to };
      if (!list.length && x.wait) list = [a.open_date];
      if (!list.length) return { ok: false, why: 'rest' };
      const want = x.list.reduce((n, g) => n + need(g), 0), have = sum(list);
      if (picked && have < want && !force) return { ok: false, why: 'few', need: Math.ceil(want), have, more: Math.ceil(want - have), to: groups.length > 1 ? to : null };
      if (!picked && have * 2 < want) return { ok: false, why: 'short', need: Math.ceil(want), left: list.length };
      if (have < want || list.length < x.list.length) tight = true;
      split(list, x.list.map(need)).forEach(([start, stop], j) => stages.push({ no: x.list[j].no, start, end: stop }));
    }
    return finish({ ok: true, stages, tight });
  }
  return { apply, check, replan, todo, free, limit };
})();

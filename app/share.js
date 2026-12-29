/* 포털에서 올린 비교과 활동을 같은 브라우저의 앱에서도 쓰도록 잠시 둔다. 서버로 보내지 않는다.
   이름, 학번, 생년월일은 담지 않는다. 3시간이 지난 것은 쓰지 않고, 포털이나 앱을 열 때 지운다. */
const SHARE = (() => {
  const KEY = 'nudge-activities', HOLD = 3 * 60 * 60 * 1000, KEEP = ['year', 'type', 'title', 'dept', 'mileage', 'fields'];
  const none = { stamp: null, activities: null };
  function all() {
    let raw = null; try { raw = localStorage.getItem(KEY); } catch { return {}; }
    if (!raw) return {};
    let v = {}; try { v = JSON.parse(raw) || {}; } catch { /* 읽을 수 없으면 비운다 */ }
    const now = Date.now(), live = Object.fromEntries(Object.entries(v).filter(([, x]) => Array.isArray(x?.activities) && x.activities.length && now - x.at >= 0 && now - x.at < HOLD));
    if (Object.keys(live).length !== Object.keys(v).length || raw === 'null') try { save(live); } catch { /* 저장이 막힌 브라우저 */ }
    return live;
  }
  const save = (v) => (Object.keys(v).length ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY));
  all(); // 열 때마다 오래된 것을 지운다
  return {
    get(id) { const x = all()[id]; return x ? { stamp: x.stamp, activities: x.activities } : none; },
    put(id, list) {
      const at = Date.now(), stamp = `${at}-${Math.random().toString(36).slice(2, 8)}`;
      save({ ...all(), [id]: { at, stamp, activities: list.map((a) => Object.fromEntries(KEEP.filter((k) => a[k] !== undefined).map((k) => [k, a[k]]))) } });
      return stamp;
    },
    drop(id) { const { [id]: _, ...rest } = all(); save(id ? rest : {}); },
    // 다른 탭에서 바뀌면 바로, 뒤에 있던 화면으로 돌아오면 그때 알린다.
    watch(fn) {
      addEventListener('storage', (e) => { if (!e.key || e.key === KEY) fn(); });
      addEventListener('pageshow', fn); document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); });
    }
  };
})();

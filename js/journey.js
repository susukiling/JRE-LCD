/* ============================================================
 * 運行(journey)モデル
 *   路線・方向・種別・始発/行先 から「停車駅つき駅列」を作り、
 *   現在位置(ステップ)を扱う。
 * ============================================================ */
window.JRE = window.JRE || {};

JRE.buildJourney = function (o) {
  const route = JRE.routes[o.route];
  const base = route.stations;
  const R0 = o.dir === 'down' ? base : base.slice().reverse();
  let oi = R0.findIndex(s => s.id === o.origin);
  let di = R0.findIndex(s => s.id === o.dest);
  if (oi < 0) oi = 0;
  if (di <= oi) di = R0.length - 1;
  const T = JRE.types[o.type] || JRE.types.local;
  const custom = o.customStops || new Set();
  const R = R0.map((s, i) => {
    const inside = i > oi && i < di;
    let stop = i === oi || i === di;
    if (inside) stop = o.type === 'custom' ? custom.has(s.id) : !!T.stops(s);
    return Object.assign({}, s, { idx: i, stop, inTrip: i >= oi && i <= di });
  });
  const stops = R.filter(s => s.stop);
  const line = JRE.lines[route.line];

  /* ステップ列: now(0) next(0) soon(0) now(1) ... now(n-1) */
  const steps = [];
  stops.forEach((s, k) => {
    steps.push({ j: k, phase: 'now' });
    if (k < stops.length - 1) {
      steps.push({ j: k, phase: 'next' });
      steps.push({ j: k, phase: 'soon' });
    }
  });
  return { R, oi, di, T, stops, steps, line, dir: o.dir, routeKey: o.route, dest: R[di], origin: R[oi] };
};

/* ステップ -> 表示用ビュー */
JRE.stepView = function (J, stepIdx) {
  const st = J.steps[Math.max(0, Math.min(J.steps.length - 1, stepIdx))];
  const cur = J.stops[st.j];                       // 直前に発車(または停車中)の駅
  const target = st.phase === 'now' ? cur : J.stops[st.j + 1];
  const after = st.phase === 'now' ? J.stops[st.j + 1] : J.stops[st.j + 2];
  return { phase: st.phase, j: st.j, cur, target, after };
};

/* 所要分: 直前駅 cur から s までの分 */
JRE.minutes = function (J, cur, s) {
  const T = x => x.t + (J.T.adj ? J.T.adj(x) : 0);
  return Math.max(0, Math.round(Math.abs(T(s) - T(cur)) * J.T.tf));
};

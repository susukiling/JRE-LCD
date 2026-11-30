/* ============================================================
 * JRE-LCD アプリ本体(操作パネル・自動切替・拡縮)
 * ============================================================ */
(function () {
  const $ = id => document.getElementById(id);
  const S = {
    route: 'sotobo', dir: 'down', type: 'rapid', origin: 'tokyo', dest: 'kazusaichinomiya',
    step: 0, screen: 'auto', lang: 'auto', interval: 4, play: true,
    clock: 'real', time: '20:37', car: 1, withInfo: false,
    custom: new Set(['hatchobori', 'shinkiba', 'maihama', 'shinurayasu', 'minamifunabashi', 'kaihimmakuhari', 'soga', 'kazusaichinomiya']),
    info: {
      title: '【京葉線　遅延】',
      body: '京葉線は、踏切安全確認の影響で、蘇我〜東京駅間の上り線の一部列車に遅れが出ています。',
      line: 'Keiyō Line', direction: 'Inbound line', status: 'Delay', cause: 'Safety check at crossing'
    }
  };
  let J, frames = [], fi = 0, timer = null;

  const lcd = $('lcd'), viewer = $('viewer');

  /* ---------- 状態の保存(URLハッシュ) ---------- */
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    ['route', 'dir', 'type', 'origin', 'dest', 'screen', 'lang', 'clock', 'time'].forEach(k => { if (p.get(k)) S[k] = p.get(k); });
    if (p.get('step')) S.step = parseInt(p.get('step'), 10) || 0;
    if (p.get('car')) S.car = parseInt(p.get('car'), 10) || 1;
    if (p.get('play') === '0') S.play = false;
    if (p.get('stops')) S.custom = new Set(p.get('stops').split(',').filter(Boolean));
  }
  function writeHash() {
    const p = new URLSearchParams();
    ['route', 'dir', 'type', 'origin', 'dest', 'step', 'screen', 'lang', 'clock', 'time', 'car'].forEach(k => p.set(k, S[k]));
    if (!S.play) p.set('play', '0');
    if (S.type === 'custom') p.set('stops', [...S.custom].join(','));
    try { history.replaceState(null, '', '#' + p.toString()); } catch (e) { /* file:// など */ }
  }

  /* ---------- 選択肢の構築 ---------- */
  function stationsInDir() {
    const base = JRE.routes[S.route].stations;
    return S.dir === 'down' ? base : base.slice().reverse();
  }
  function fillSelect(el, items, value) {
    el.innerHTML = items.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    el.value = value;
  }
  function buildSelects() {
    fillSelect($('route'), Object.entries(JRE.routes).map(([k, r]) => [k, r.name]), S.route);
    if (JRE.routes[S.route].noUp) S.dir = 'down';
    fillSelect($('dir'), JRE.routes[S.route].noUp ? [['down', JRE.routes[S.route].dirs.down]] : [['down', JRE.routes[S.route].dirs.down], ['up', JRE.routes[S.route].dirs.up]], S.dir);
    fillSelect($('type'), Object.entries(JRE.types).map(([k, t]) => [k, t.ja.replace('　', '') + ' / ' + t.en]), S.type);
    const st = stationsInDir();
    if (!st.some(s => s.id === S.origin)) S.origin = st[0].id;
    let oi = st.findIndex(s => s.id === S.origin);
    if (oi >= st.length - 1) { S.origin = st[0].id; oi = 0; }
    fillSelect($('origin'), st.slice(0, -1).map(s => [s.id, s.ja]), S.origin);
    const dests = st.slice(oi + 1);
    if (!dests.some(s => s.id === S.dest)) S.dest = dests[dests.length - 1].id;
    fillSelect($('dest'), dests.map(s => [s.id, s.ja]), S.dest);
    $('customBox').hidden = S.type !== 'custom';
    $('stops').innerHTML = st.map(s => `<label><input type="checkbox" data-id="${s.id}" ${S.custom.has(s.id) ? 'checked' : ''}>${s.ja}</label>`).join('');
  }

  /* ---------- 時計 ---------- */
  function timeText() {
    if (S.clock === 'fixed') return S.time;
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  /* ---------- フレーム列(画面×言語) ---------- */
  function buildFrames() {
    const v = JRE.stepView(J, S.step);
    let screens = S.screen === 'auto' ? JRE.defaultScreens(v, S.withInfo) : [S.screen];
    screens = screens.filter(s => JRE.screenAvailable(J, v, s) || S.screen !== 'auto');
    frames = [];
    screens.forEach(sc => {
      let langs = JRE.langsFor(v, sc);
      if (S.lang !== 'auto') {
        const l = S.lang;
        if (l === 'kana' && !(v.phase === 'next')) langs = [['ja', 1]];
        else langs = [[l, sc === 'info' ? (l === 'en' ? 2 : 1) : 1]];
      }
      langs.forEach(([lang, page]) => frames.push({ screen: sc, lang, page }));
    });
    if (!frames.length) frames = [{ screen: 'map', lang: 'ja', page: 1 }];
    if (fi >= frames.length) fi = 0;
  }

  /* ---------- 描画 ---------- */
  function ui() { return { time: timeText(), car: String(S.car), info: S.info }; }
  function draw() {
    lcd.innerHTML = JRE.renderFrame(J, S.step, frames[fi], ui());
    JRE.fit(lcd);
    updateLabels();
  }
  function stepLabel() {
    const v = JRE.stepView(J, S.step);
    const w = { now: 'ただいま', next: '次は', soon: 'まもなく' }[v.phase];
    return `${w} ${v.target.ja}`;
  }
  function updateLabels() {
    $('stepLabel').textContent = stepLabel() + `  (${S.step + 1}/${J.steps.length})`;
    $('frameLabel').textContent = `${fi + 1}/${frames.length}`;
  }

  function rebuild(keepFrame) {
    J = JRE.buildJourney({ route: S.route, dir: S.dir, origin: S.origin, dest: S.dest, type: S.type, customStops: S.custom });
    S.step = Math.max(0, Math.min(J.steps.length - 1, S.step));
    $('step').max = J.steps.length - 1;
    $('step').value = S.step;
    if (!keepFrame) fi = 0;
    buildFrames();
    draw();
    restartTimer();
    writeHash();
  }

  function restartTimer() {
    clearInterval(timer);
    if (S.play && frames.length > 1) timer = setInterval(() => { fi = (fi + 1) % frames.length; draw(); }, S.interval * 1000);
  }

  /* ---------- 拡縮 ---------- */
  function fitStage() {
    const w = viewer.clientWidth, h = viewer.clientHeight;
    const k = Math.min(w / 1280, h / 720);
    lcd.style.transform = `translate(${(w - 1280 * k) / 2}px, ${(h - 720 * k) / 2}px) scale(${k})`;
  }

  /* ---------- イベント ---------- */
  function bind() {
    $('route').onchange = e => { S.route = e.target.value; S.step = 0; buildSelects(); rebuild(); };
    $('dir').onchange = e => { S.dir = e.target.value; S.step = 0; S.origin = ''; S.dest = ''; buildSelects(); rebuild(); };
    $('type').onchange = e => { S.type = e.target.value; S.step = 0; buildSelects(); rebuild(); };
    $('origin').onchange = e => { S.origin = e.target.value; S.step = 0; buildSelects(); rebuild(); };
    $('dest').onchange = e => { S.dest = e.target.value; S.step = 0; rebuild(); };
    $('stops').onchange = e => {
      const id = e.target.dataset.id;
      e.target.checked ? S.custom.add(id) : S.custom.delete(id);
      S.step = 0; rebuild();
    };
    $('step').oninput = e => { S.step = +e.target.value; rebuild(); };
    $('prev').onclick = () => { S.step = Math.max(0, S.step - 1); rebuild(); };
    $('next').onclick = () => { S.step = Math.min(J.steps.length - 1, S.step + 1); rebuild(); };
    $('screen').onchange = e => { S.screen = e.target.value; rebuild(); };
    $('lang').onchange = e => { S.lang = e.target.value; rebuild(); };
    $('interval').oninput = e => { S.interval = +e.target.value; $('intervalVal').textContent = S.interval + '秒'; restartTimer(); };
    $('play').onchange = e => { S.play = e.target.checked; restartTimer(); writeHash(); };
    $('fprev').onclick = () => { fi = (fi - 1 + frames.length) % frames.length; draw(); restartTimer(); };
    $('fnext').onclick = () => { fi = (fi + 1) % frames.length; draw(); restartTimer(); };
    $('clock').onchange = e => { S.clock = e.target.value; $('time').disabled = S.clock !== 'fixed'; draw(); writeHash(); };
    $('time').oninput = e => { S.time = e.target.value || S.time; draw(); writeHash(); };
    $('car').onchange = e => { S.car = +e.target.value; draw(); writeHash(); };
    $('withInfo').onchange = e => { S.withInfo = e.target.checked; rebuild(true); };
    ['title', 'body', 'line', 'direction', 'status', 'cause'].forEach(k => { $('i_' + k).oninput = e => { S.info[k] = e.target.value; draw(); }; });
    $('full').onclick = () => { const el = viewer; (el.requestFullscreen || el.webkitRequestFullscreen).call(el); };
    $('panelToggle').onclick = () => document.body.classList.toggle('nopanel');
    window.addEventListener('resize', fitStage);
    document.addEventListener('fullscreenchange', () => setTimeout(fitStage, 50));
    window.addEventListener('keydown', e => {
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'range') return;
      if (e.key === 'ArrowRight') $('next').click();
      else if (e.key === 'ArrowLeft') $('prev').click();
      else if (e.key === ' ') { e.preventDefault(); $('play').click(); }
      else if (e.key.toLowerCase() === 'f') $('full').click();
    });
    setInterval(() => { if (S.clock === 'real') draw(); }, 15000);
  }

  function init() {
    readHash();
    fillSelect($('screen'), [['auto', '自動(巡回)'], ['start', '始発案内(この電車は)'], ['map', '停車駅案内(簡易)'], ['full', '停車駅案内(全線)'], ['transfer', '乗換案内'], ['exit', '出口案内'], ['door', 'ドア案内'], ['info', '運行情報']], S.screen);
    fillSelect($('lang'), [['auto', '自動(日→かな→英)'], ['ja', '日本語(漢字)'], ['kana', 'ひらがな'], ['en', 'English']], S.lang);
    fillSelect($('car'), Array.from({ length: 10 }, (_, i) => [i + 1, (i + 1) + '号車']), S.car);
    fillSelect($('clock'), [['real', '現在時刻'], ['fixed', '固定']], S.clock);
    $('time').value = S.time; $('time').disabled = S.clock !== 'fixed';
    $('play').checked = S.play; $('interval').value = S.interval; $('intervalVal').textContent = S.interval + '秒';
    Object.keys(S.info).forEach(k => { $('i_' + k).value = S.info[k]; });
    buildSelects();
    bind();
    fitStage();
    rebuild();
  }
  document.addEventListener('DOMContentLoaded', init);
  window.JREApp = { S, rebuild, draw, setFrame: i => { fi = i; draw(); }, frames: () => frames };
})();

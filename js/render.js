/* ============================================================
 * JRE-LCD 描画エンジン
 *   画面は 1280x720 の固定座標系で組み立て、app.js が
 *   ウィンドウに合わせて拡縮する。
 * ============================================================ */
(function () {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const br = s => esc(s).replace(/\|/g, '<br>');
  const flat = s => s.replace(/\|/g, '');
  const GREY = '#808091', GREY_DOT = '#d8d8e3';

  /* ----------------------------------------------------------
   * ヘッダー(種別・行先・次駅・時刻・号車)
   * -------------------------------------------------------- */
  const PRE_JA = { now: 'ただいま', next: '次は', soon: 'まもなく' };
  const PRE_EN = { now: 'Now stopping at', next: 'Next', soon: 'Arriving at' };

  function nameHtml(s, lang) {
    if (lang === 'ja') {
      const ch = [...s.ja], n = ch.length;
      if (n <= 3) {
        const w = n === 1 ? 160 : n === 2 ? 450 : 606;
        return `<div class="nm ja sp" style="width:${w}px">${ch.map(c => `<i>${c}</i>`).join('')}</div>`;
      }
      return `<div class="nm ja"><span class="fit" data-max="660">${esc(s.ja)}</span></div>`;
    }
    if (lang === 'kana') return `<div class="nm kana"><span class="fit" data-max="680">${esc(s.kana)}</span></div>`;
    return `<div class="nm en"><span class="fit" data-max="690">${esc(flat(s.en))}</span></div>`;
  }

  function header(J, v, lang, ui) {
    const T = J.T, dest = J.dest, tg = v.target;
    const en = lang === 'en';
    const typeHtml = en
      ? `<div class="type en" style="color:${T.color}"><span class="fit" data-max="262">${esc(T.en)}</span></div>`
      : `<div class="type ja" style="color:${T.color}"><span class="fit" data-max="262">${esc(T.ja)}</span></div>`;
    const destHtml = en
      ? `<div class="dest en"><small>for</small><span class="fit" data-max="284">${esc(flat(dest.en))}</span></div>`
      : `<div class="dest ja"><span class="fit" data-max="296">${esc(dest.ja)}</span><small>ゆき</small></div>`;
    const pre = en ? PRE_EN[v.phase] : (lang === 'kana' && v.phase === 'next' ? 'つぎは' : PRE_JA[v.phase]);
    let badge = '';
    if (tg.code) {
      badge = `<div class="badge ${tg.abbr ? 'abbr' : ''}">` +
        (tg.abbr ? `<em>${tg.abbr}</em>` : '') +
        `<img src="assets/num/${tg.code}-${tg.num}.png" alt="${tg.code}${tg.num}"></div>`;
    }
    const car = en
      ? `<div class="car en"><small>Car No.</small><b>${esc(ui.car)}</b></div>`
      : `<div class="car"><b>${esc(ui.car)}</b><small>号車</small></div>`;
    return `<div class="hd" style="--lc:${J.line.color}">` +
      typeHtml + destHtml +
      `<div class="lbar"></div>` +
      `<div class="pre ${en ? 'en' : 'ja'}">${pre}</div>` +
      badge +
      `<div class="stn ${tg.code ? '' : 'nobadge'}">${nameHtml(tg, lang)}</div>` +
      `<div class="clk">${esc(ui.time)}</div>` + car + `</div>`;
  }

  /* ----------------------------------------------------------
   * 乗換記号
   * -------------------------------------------------------- */
  function sym(t, big) {
    if (t.img) return `<img class="sy img${big ? ' big' : ''}" src="${t.img}" alt="${esc(t.sym)}">`;
    const cls = ['sy', t.shape];
    let st = '';
    if (t.shape === 'circle') st = `background:${t.c};color:#fff;`;
    else if (t.big || t.sym === 'DR') st = `background:${t.c};color:#fff;border-color:${t.c};`;
    else st = `border-color:${t.c};color:#222;`;
    if (big) cls.push('big');
    return `<span class="${cls.join(' ')}" style="${st}">${esc(t.sym)}</span>`;
  }

  /* ----------------------------------------------------------
   * 停車駅案内(帯)
   * -------------------------------------------------------- */
  function cellStates(J, v, start, count) {
    const cur = v.cur.idx, out = [];
    for (let i = start; i < start + count && i < J.R.length; i++) {
      const s = J.R[i];
      let kind;
      if (i < cur) kind = 'grey';
      else if (i === cur) kind = v.phase === 'now' ? 'now' : 'grey';
      else if (i > J.di) kind = 'tail';
      else kind = s.stop ? 'stop' : 'skip';
      out.push({
        s, kind, idx: i,
        target: v.phase !== 'now' && i === v.target.idx,
        min: kind === 'stop' ? JRE.minutes(J, v.cur, s) : null
      });
    }
    return out;
  }

  function chevPath(x, mid, k) {
    return `M${x - 9 * k},${mid - 15 * k} L${x + 9 * k},${mid} L${x - 9 * k},${mid + 15 * k}`;
  }

  function barSvg(cells, o) {
    const { left0, colW, h, xs, lc, phase, unit, r, tip } = o;
    const mid = h / 2, k = h / 70;
    const cx = i => left0 + colW * (i + .5), L = i => left0 + colW * i, Rr = i => left0 + colW * (i + 1);
    const n = cells.length;
    let bi = -1;
    cells.forEach((c, i) => { if (c.kind === 'grey' || c.kind === 'now') bi = i; });
    const ft = cells.findIndex(c => c.kind === 'tail');
    const redEnd = ft < 0 ? n : ft;
    const b = bi >= 0 ? Rr(bi) : xs;
    const xr = ft < 0 ? Rr(n - 1) : L(ft) + colW * .24;
    const g = [];
    /* 赤い帯 */
    const sx = o.headCont ? xs : Math.max(xs, b - 28 * k);
    if (ft < 0) g.push(`<polygon points="${sx},0 ${xr},0 ${xr + tip},${mid} ${xr},${h} ${sx},${h}" fill="${lc}"/>`);
    else g.push(`<rect x="${sx}" y="0" width="${xr - sx}" height="${h}" fill="${lc}"/>`);
    /* 続き(>>) */
    const dbl = (x, dir) => [0, 14 * k].map(d =>
      `<path d="M${x + dir * (-8 * k + d)},${mid - 15 * k} L${x + dir * (8 * k + d)},${mid} L${x + dir * (-8 * k + d)},${mid + 15 * k}" fill="none" stroke="#fff" stroke-width="${3 * k}" stroke-linejoin="miter" opacity=".95"/>`).join('');
    if (o.headCont) g.push(dbl(xs + 14 * k, 1));
    if (o.tailCont) g.push(dbl(xr + tip - 26 * k, 1));
    /* グレーの帯(通過済み) + 現在位置 */
    if (bi >= 0) {
      if (cells[bi].kind === 'now') {
        if (bi > 0) g.push(`<rect x="${xs}" y="0" width="${L(bi) - xs + 2}" height="${h}" fill="${GREY}"/>`);
        const gx = bi > 0 ? L(bi) : xs;
        g.push(`<polygon points="${gx},0 ${b - 12 * k},0 ${b + 6 * k},${mid} ${b - 12 * k},${h} ${gx},${h}" fill="#168b3a"/>`);
        g.push(`<circle cx="${cx(bi)}" cy="${mid}" r="${r * .42}" fill="#fff"/>`);
      } else {
        g.push(`<polygon points="${xs},0 ${b - 14 * k},0 ${b + 2 * k},${mid} ${b - 14 * k},${h} ${xs},${h}" fill="${GREY}"/>`);
        g.push(`<polygon points="${b - 14 * k},0 ${b + 16 * k},0 ${b + 32 * k},${mid} ${b + 16 * k},${h} ${b - 14 * k},${h} ${b + 2 * k},${mid}" fill="#168b3a"/>`);
        cells.forEach((c, i) => { if (c.kind === 'grey') g.push(`<circle cx="${cx(i)}" cy="${mid}" r="${r * .38}" fill="${GREY_DOT}"/>`); });
      }
    }
    /* 終点より先(グレー) */
    if (ft >= 0) {
      const xe = Rr(n - 1) + 8 * k;
      g.push(`<rect x="${xr}" y="0" width="${xe - xr}" height="${h}" fill="${GREY}"/>`);
      cells.forEach((c, i) => { if (c.kind === 'tail') g.push(`<circle cx="${cx(i)}" cy="${mid}" r="${r * .3}" fill="#fff"/>`); });
    }
    /* 停車駅の分数・通過駅のシェブロン */
    let lastX = null, lastKind = null;
    cells.forEach((c, i) => {
      if (c.kind === 'stop') {
        const fill = c.target ? '#f2d21a' : '#fff';
        const stroke = c.target ? '#d9ae00' : 'rgba(0,0,0,.12)';
        const fs = (String(c.min).length >= 3 ? r * .95 : String(c.min).length === 2 ? r * 1.28 : r * 1.42);
        g.push(`<circle cx="${cx(i)}" cy="${mid}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${2 * k}"/>`);
        g.push(`<text x="${cx(i)}" y="${mid + fs * .04}" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="800" fill="#101018" class="bn">${c.min}</text>`);
        lastX = cx(i); lastKind = 'stop';
      } else if (c.kind === 'skip') {
        g.push(`<path d="${chevPath(cx(i), mid, k)}" fill="none" stroke="#fff" stroke-width="${5 * k}" stroke-linecap="square" stroke-linejoin="miter"/>`);
        lastX = cx(i); lastKind = 'skip';
      }
    });
    if (lastX != null && unit) {
      const ux = lastX + (lastKind === 'stop' ? r + 4 * k : 18 * k);
      g.push(`<text x="${ux}" y="${mid + 2 * k}" font-size="${r * .72}" font-weight="700" fill="#fff" dominant-baseline="central" class="bn">${unit}</text>`);
    }
    return `<svg class="bar" style="top:${o.top}px;height:${h}px" width="1280" height="${h}" viewBox="0 0 1280 ${h}">${g.join('')}</svg>`;
  }

  function vname(c, left, w, top, hgt, fsMax) {
    const ch = [...c.s.ja], n = ch.length;
    const fs = Math.min(fsMax, hgt / n);
    const cls = (c.kind === 'stop' || c.kind === 'now') ? 'on' : 'off';
    return `<div class="vn ${cls}" style="left:${left}px;width:${w}px;top:${top}px;height:${hgt}px;font-size:${fs}px">` +
      ch.map(x => `<i>${x}</i>`).join('') + `</div>`;
  }
  function rname(c, x, bottom, fs) {
    const cls = (c.kind === 'stop' || c.kind === 'now') ? 'on' : 'off';
    return `<div class="rn ${cls}" style="left:${x}px;top:${bottom}px;font-size:${fs}px">${br(c.s.en)}</div>`;
  }

  function transfersHtml(c, x, top, center) {
    const list = JRE.transfers[c.s.id];
    if (!list) return '';
    const comp = list.length > 4;
    return `<div class="trs ${comp ? 'comp' : ''} ${center ? 'cen' : ''}" style="left:${x}px;top:${top}px">` +
      list.filter(t => this_lang !== 'en' || t.en).map(t => `<div class="tr ${(t.big || (this_lang === 'en' && (t.en || '').length > 22)) ? 'wide' : ''}">${sym(t)}<span>${br(this_lang === 'en' ? (t.en || '') : t.ja)}</span></div>`).join('') + `</div>`;
  }
  let this_lang = 'ja';

  function shortMap(J, v, lang) {
    this_lang = lang;
    const cells = cellStates(J, v, v.cur.idx, 8);
    const colW = 141, left0 = 78.5;
    const cx = i => left0 + colW * (i + .5);
    let h = '';
    cells.forEach((c, i) => {
      if (lang === 'en') h += rname(c, cx(i) - 14, 238, 34);
      else h += vname(c, left0 + colW * i, colW, 22, 212, 58);
    });
    h += barSvg(cells, { left0, colW, h: 70, top: 250, xs: 96, lc: J.line.color, unit: lang === 'en' ? 'min' : '分', r: 30, tip: 24 });
    cells.forEach((c, i) => {
      if (c.s.code) h += `<img class="nb" style="left:${cx(i) - 20}px;top:330px" src="assets/num/${c.s.code}-${c.s.num}.png" alt="${c.s.code}${c.s.num}">`;
      h += (i === 0 && JRE.transfers[c.s.id] && JRE.transfers[c.s.id].length > 4) ? transfersHtml(c, 14, 362, false) : transfersHtml(c, cx(i), 376, true);
    });
    if (lang !== 'en') h += `<div class="ft r">のりかえ、待合せ時間は含まれません。電車により多少時間が異なります。</div>`;
    return `<div class="ct map">${h}</div>`;
  }

  function overlayHtml(J, cells, o, lang, row) {
    const ov = JRE.overlay;
    if (J.routeKey !== 'sotobo' && J.routeKey !== 'uchibo') return '';
    const pos = {}; cells.forEach((c, i) => (pos[c.s.id] = i));
    const cx = i => o.left0 + o.colW * (i + .5);
    const y = o.top + o.h + 22, rev = J.dir === 'up';
    let svg = '', label = '', any = false;
    ov.runs.forEach(run => {
      const ids = [];
      let on = false;
      JRE.routes[J.routeKey].stations.forEach(s => { if (s.id === run.from) on = true; if (on) ids.push(s.id); if (s.id === run.to) on = false; });
      const idxs = ids.filter(id => id in pos).map(id => pos[id]).sort((a, b) => a - b);
      if (!idxs.length) return;
      any = true;
      const a = idxs[0], z = idxs[idxs.length - 1];
      const startCurve = rev ? run.end === 'curve' : run.start === 'curve';
      const endCurve = rev ? run.start === 'curve' : run.end === 'curve';
      let x1 = cx(a) - (a === 0 && !startCurve ? 36 : 14), x2 = cx(z) + (endCurve ? 30 : 14);
      if (startCurve) x1 = cx(a) - 16;
      svg += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${ov.color}" stroke-width="12"/>`;
      if (endCurve) svg += `<path d="M${x2 - 6},${y} Q${x2 + 14},${y} ${x2 + 14},${y + 14}" fill="none" stroke="${ov.color}" stroke-width="12"/>`;
      if (startCurve) svg += `<path d="M${x1 + 6},${y} Q${x1 - 16},${y} ${x1 - 16},${y + 14}" fill="none" stroke="${ov.color}" stroke-width="12"/>`;
      idxs.forEach(i => {
        const id = cells[i].s.id;
        if (run.marks && run.marks.includes(id)) svg += `<text x="${cx(i)}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="16" font-weight="800" fill="#111">※</text>`;
        else svg += `<circle cx="${cx(i)}" cy="${y}" r="5" fill="#fff"/>`;
      });
      if (run.marks) label = rev
        ? `<div class="ovl" style="left:${cx(a) - 34}px;top:${y - 17}px;transform:translateX(-100%)">${lang === 'en' ? ov.en : ov.ja}</div>`
        : `<div class="ovl" style="left:${cx(z) + 34}px;top:${y - 17}px">${lang === 'en' ? ov.en : ov.ja}</div>`;
    });
    return any ? `<svg class="ovs" width="1280" height="${y + 30}" viewBox="0 0 1280 ${y + 30}">${svg}</svg>${label}` : '';
  }

  function fullMap(J, v, lang) {
    this_lang = lang;
    const per = 18, rows = Math.ceil(J.R.length / per);
    const colW = 59.2, left0 = 118.4, r = 18;
    let h = '';
    const geo = [{ nt: 33, bt: 163 }, { nt: 264, bt: 394 }, { nt: 495, bt: 625 }];
    for (let row = 0; row < Math.min(rows, 2); row++) {
      const cells = cellStates(J, v, row * per, per);
      const g = geo[row], cx = i => left0 + colW * (i + .5);
      cells.forEach((c, i) => {
        if (lang === 'en') h += rname(c, cx(i) - 8, g.nt + 120, 24);
        else h += vname(c, left0 + colW * i, colW, g.nt, 120, 33);
      });
      const o = { left0, colW, h: 38, top: g.bt, xs: row ? left0 - 44 : left0 + 8, lc: J.line.color, unit: lang === 'en' ? 'min' : '分', r, tip: row < rows - 1 ? 38 : 26, headCont: row > 0, tailCont: row < rows - 1 };
      h += barSvg(cells, o);
      h += overlayHtml(J, cells, o, lang, row);
    }
    const ov = JRE.overlay, showOv = h.includes('class="ovs"');
    if (lang === 'en') { if (showOv) h += `<div class="ft l en">${esc(ov.noteEn)}</div>`; }
    else {
      if (showOv) h += `<div class="ft l">${ov.noteJa}</div>`;
      h += `<div class="ft r">のりかえ、待合せ時間は含まれません。電車により多少時間が異なります。</div>`;
    }
    return `<div class="ct map full">${h}</div>`;
  }

  /* ----------------------------------------------------------
   * 乗換案内 / 出口案内 / ドア案内 / 始発 / 運行情報
   * -------------------------------------------------------- */
  function hint(v) {
    if (!v.after) return `<div class="hint"></div>`;
    return `<div class="hint">${esc(v.target.ja)}の次は<em>${esc(v.after.ja)}</em>にとまります</div>`;
  }

  function transferScreen(J, v, lang) {
    const list = JRE.transfers[v.target.id] || [];
    const items = list.length > 3 ? list.filter(t => !t.big).slice(0, 3) : list;
    const k = items.length > 1 ? 1 : 1.25;
    return `<div class="ct tfr">${hint(v)}<div class="band">のりかえ案内　Transfer</div><div class="tf-list">` +
      items.map(t => `<div class="tf" style="transform:scale(${k})">${sym(t, true)}<div class="tx"><b>${br(t.ja)}</b><span>${esc(flat(t.en || ''))}</span></div></div>`).join('') +
      `</div></div>`;
  }

  function iconSvg(kind) {
    const st = 'fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
    const man = '<circle cx="24" cy="9" r="3.4" fill="#111"/>';
    const g = {
      'stairs-up': `${man}<path d="M8,40 H16 V33 H24 V26 H32 V19 H40" ${st}/>`,
      'stairs-down': `${man}<path d="M8,19 H16 V26 H24 V33 H32 V40 H40" ${st}/>`,
      'esc-up': `${man}<path d="M8,38 H16 L30,24 H40" ${st}/><path d="M32,38 L40,30" ${st}/>`,
      'esc-down': `${man}<path d="M8,24 H16 L30,38 H40" ${st}/><path d="M32,24 L40,32" ${st}/>`,
      'elevator': `<rect x="9" y="14" width="30" height="27" ${st}/><path d="M18,9 V5 M15,7 L18,4 L21,7 M30,5 V9 M27,7 L30,10 L33,7" ${st}/><circle cx="18" cy="27" r="2.6" fill="#111"/><circle cx="24" cy="27" r="2.6" fill="#111"/><circle cx="30" cy="27" r="2.6" fill="#111"/><path d="M15,38 V32 M24,38 V32 M33,38 V32" ${st}/>`
    };
    return `<svg viewBox="0 0 48 48" width="48" height="48">${g[kind] || ''}</svg>`;
  }

  function exitScreen(J, v, lang, ui) {
    const ex = JRE.exits[v.target.id];
    const car = parseInt(ui.car, 10) || 1, cw = 106.4, x0 = 109;
    let strip = '';
    for (let i = 1; i <= 10; i++) strip += `<div class="cc ${i === car ? 'me' : ''}" style="left:${x0 + (i - 1) * cw}px;width:${cw}px">${i}</div>`;
    const rowTop = { 0: 14, 0.5: 44, 1: 72 };
    const icons = (ex.icons || []).map(ic => `<div class="ic" style="left:${x0 + ic.pos * cw - 26}px;top:${rowTop[ic.row] ?? 44}px">${iconSvg(ic.kind)}</div>`).join('');
    const gates = (ex.gates || []).map(gt => `<div class="gate" style="left:${x0 + gt.from * cw}px;width:${(gt.to - gt.from) * cw}px">${esc(gt.ja)}</div>`).join('');
    const tr = JRE.transfers[v.target.id] || [];
    const trh = tr.length ? `<div class="ex-tr">` + tr.map(t => `<div class="e">${sym(t, true)}<div><b>${esc(flat(lang === 'en' ? (t.en || t.ja) : t.ja))}</b>${lang === 'en' ? '' : `<span>${esc(flat(t.en || ''))}</span>`}</div></div>`).join('') + `</div>` : '';
    return `<div class="ct ext">${hint(v)}<div class="strip">${strip}<i class="arw"></i></div>` +
      `<div class="iband">${icons}</div>${gates}${trh}</div>`;
  }

  function doorScreen(J, v, lang) {
    const door = `<div class="dr"><i class="w"></i><i class="hd2"></i></div>`;
    return `<div class="ct door"><div class="t1">こちら側のドアが開きます</div>` +
      `<div class="stage2"><div class="side l"><i class="ar"></i>${door}</div><div class="side r">${door}<i class="ar"></i></div></div>` +
      `<div class="t2">Doors on this side will open.</div></div>`;
  }

  function startScreen(J, v, lang) {
    const T = J.T, dest = J.dest;
    if (lang === 'en') {
      return `<div class="ct start"><div class="band">Please wait until departure.</div><div class="a">This train is</div>` +
        `<div class="box"><b class="fit" data-max="380">${esc(T.en)}</b></div>` +
        `<div class="d en">for<br><span class="fit" data-max="640">${esc(flat(dest.en))}</span></div></div>`;
    }
    return `<div class="ct start"><div class="band">発車までしばらくお待ちください</div><div class="a">この電車は</div>` +
      `<div class="box"><b class="fit" data-max="380">${esc(T.ja)}</b><span class="fit" data-max="400">${esc(T.en)}</span></div>` +
      `<div class="d"><span class="fit" data-max="380">${esc(dest.ja)}</span><small>ゆき</small>` +
      `<div class="e"><small>for</small> ${esc(flat(dest.en))}</div></div></div>`;
  }

  function infoScreen(J, v, lang, ui, page) {
    const f = ui.info;
    let body;
    if (page === 1) {
      body = `<div class="jp"><b>${esc(f.title)}</b><p>${esc(f.body)}</p></div>`;
    } else {
      body = `<table class="tb">` + [['Line', f.line], ['Direction', f.direction], ['Status', f.status], ['Cause', f.cause]]
        .map(r => `<tr><th>${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('') + `</table>`;
    }
    return `<div class="ct info"><div class="band">運行情報　Train information</div>${body}<div class="pg">${page}/2</div></div>`;
  }

  /* ----------------------------------------------------------
   * 画面の組み立て
   * -------------------------------------------------------- */
  JRE.screenAvailable = function (J, v, screen) {
    switch (screen) {
      case 'start': return v.phase === 'now' && v.j === 0;
      case 'map': case 'full': return true;
      case 'transfer': return !!JRE.transfers[v.target.id] && v.phase !== 'soon';
      case 'exit': return !!JRE.exits[v.target.id] && v.phase !== 'now';
      case 'door': return v.phase === 'soon';
      case 'info': return true;
    }
    return false;
  };

  JRE.defaultScreens = function (v, withInfo) {
    let a;
    if (v.phase === 'now') a = v.j === 0 ? ['start', 'map'] : ['map'];
    else if (v.phase === 'next') a = ['map', 'full', 'exit', 'transfer'];
    else a = ['door', 'exit'];
    if (withInfo) a.push('info');
    return a;
  };

  JRE.langsFor = function (v, screen) {
    if (screen === 'info') return [['ja', 1], ['en', 2]];
    if (screen === 'start') return [['ja', 1]];
    if (v.phase === 'next' && screen !== 'door') return [['ja', 1], ['kana', 1], ['en', 1]];
    return [['ja', 1], ['en', 1]];
  };

  JRE.renderFrame = function (J, stepIdx, frame, ui) {
    const v = JRE.stepView(J, stepIdx);
    const lang = frame.lang, cl = lang === 'en' ? 'en' : 'ja';
    let screen = frame.screen;
    if (!JRE.screenAvailable(J, v, screen)) screen = 'map';
    let body;
    switch (screen) {
      case 'full': body = fullMap(J, v, cl); break;
      case 'transfer': body = transferScreen(J, v, cl); break;
      case 'exit': body = exitScreen(J, v, cl, ui); break;
      case 'door': body = doorScreen(J, v, cl); break;
      case 'start': body = startScreen(J, v, cl); break;
      case 'info': body = infoScreen(J, v, cl, ui, frame.page || (cl === 'en' ? 2 : 1)); break;
      default: body = shortMap(J, v, cl);
    }
    return header(J, v, lang, ui) + body;
  };

  /* 文字幅フィット(.fit を data-max に収める) */
  JRE.fit = function (root) {
    root.querySelectorAll('.fit').forEach(el => {
      el.style.transform = ''; el.style.display = 'inline-block'; el.style.transformOrigin = 'left center';
      const max = parseFloat(el.dataset.max), w = el.offsetWidth;
      const k = w > max ? max / w : 1;
      if (k < 1) el.style.transform = `scaleX(${k})`;
      el.parentElement.style.setProperty('--fitw', (w * k) + 'px');
      el.style.setProperty('--fw', (w * k) + 'px');
      el.style.marginRight = el.matches('.start .d > .fit') ? (-(w - w * k)) + 'px' : '';
    });
  };
})();

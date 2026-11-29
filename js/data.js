/* ============================================================
 * JRE-LCD データ定義
 *  - 駅 / 路線 / 種別 / 乗換 / 出口案内
 *  ※ 所要分・一部の停車駅・外房線/内房線の駅ナンバリングは
 *    仮データです(⚠ マーク)。実際のダイヤと異なる場合は
 *    このファイルを編集してください。
 * ============================================================ */
window.JRE = window.JRE || {};

/* ---- 路線(帯の色・駅ナンバリング記号) ---- */
JRE.lines = {
  keiyo: { ja: '京葉線', en: 'Keiyō Line', color: '#c41a35', code: 'JE' },
  sobu:  { ja: '総武快速線', en: 'Sōbu Line (Rapid Service)', color: '#1530c0', code: 'JO' }
};

/* ---- 駅 ----------------------------------------------------
 * [id, 漢字, かな, English(| は改行位置), 駅番号, 東京からの所要分(快速基準), 快速停車(1/0)]
 * 駅番号 null = バッジ非表示(⚠ 未確認のため)
 * ---------------------------------------------------------- */
const K = (a) => a.map(([id, ja, kana, en, num, t, rapid]) =>
  ({ id, ja, kana, en, code: num ? 'JE' : null, num, t, rapid: !!rapid }));
const X = (seg, a) => a.map(([id, ja, kana, en, t, rapid]) =>
  ({ id, ja, kana, en, code: null, num: null, t, rapid: !!rapid, seg }));

JRE.keiyo = K([
  ['tokyo',      '東京',         'とうきょう',         'Tōkyō',              '01', 0, 1],
  ['hatchobori', '八丁堀',       'はっちょうぼり',     'Hatchōbori',         '02', 2, 1],
  ['etchujima',  '越中島',       'えっちゅうじま',     'Etchūjima',          '03', 4, 0],
  ['shiomi',     '潮見',         'しおみ',             'Shiomi',             '04', 7, 0],
  ['shinkiba',   '新木場',       'しんきば',           'Shin-Kiba',          '05', 9, 1],
  ['kasai',      '葛西臨海公園', 'かさいりんかいこうえん', 'Kasai-|Rinkai Park', '06', 12, 0],
  ['maihama',    '舞浜',         'まいはま',           'Maihama',            '07', 14, 1],
  ['shinurayasu','新浦安',       'しんうらやす',       'Shin-Urayasu',       '08', 19, 1],
  ['ichikawashiohama', '市川塩浜','いちかわしおはま',  'Ichikawa-|shiohama', '09', 22, 0],
  ['futamata',   '二俣新町',     'ふたまたしんまち',   'Futamata-|shimmachi','10', 24, 0],
  ['minamifunabashi','南船橋',   'みなみふなばし',     'Minami-|Funabashi',  '11', 27, 1],
  ['shinnarashino','新習志野',   'しんならしの',       'Shin-Narashino',     '12', 29, 0],
  ['makuharitoyosuna','幕張豊砂','まくはりとよすな',   'Makuharitoyosuna',   '13', 30, 0],
  ['kaihimmakuhari','海浜幕張',  'かいひんまくはり',   'Kaihimmakuhari',     '14', 32, 1],
  ['kemigawahama','検見川浜',    'けみがわはま',       'Kemigawahama',       '15', 35, 1],
  ['inagekaigan','稲毛海岸',     'いなげかいがん',     'Inagekaigan',        '16', 37, 1],
  ['chibaminato','千葉みなと',   'ちばみなと',         'Chibaminato',        '17', 41, 1],
  ['soga',       '蘇我',         'そが',               'Soga',               '18', 45, 1]
]);
JRE.keiyo[0].abbr = 'TYO';
JRE.keiyo.forEach(s => (s.seg = 'keiyo'));

JRE.sotobo = X('sotobo', [
  ['kamatori',  '鎌取',     'かまとり',     'Kamatori',     51, 1],
  ['honda',     '誉田',     'ほんだ',       'Honda',        55, 1],
  ['toke',      '土気',     'とけ',         'Toke',         60, 1],
  ['oami',      '大網',     'おおあみ',     'Ōami',         64, 1],
  ['nagata',    '永田',     'ながた',       'Nagata',       66, 0],
  ['honno',     '本納',     'ほんのう',     'Honnō',        69, 0],
  ['shimmobara','新茂原',   'しんもばら',   'Shim-|Mobara', 71, 0],
  ['mobara',    '茂原',     'もばら',       'Mobara',       73, 1],
  ['yatsumi',   '八積',     'やつみ',       'Yatsumi',      77, 0],
  ['kazusaichinomiya','上総一ノ宮','かずさいちのみや','Kazusa-|Ichinomiya', 80, 1],
  ['torami',    '東浪見',   'とらみ',       'Torami',       84, 1],
  ['taito',     '太東',     'たいとう',     'Taitō',        88, 1],
  ['chojamachi','長者町',   'ちょうじゃまち','Chōjamachi',   92, 1],
  ['mikado',    '三門',     'みかど',       'Mikado',       95, 1],
  ['ohara',     '大原',     'おおはら',     'Ōhara',        99, 1],
  ['namihana',  '浪花',     'なみはな',     'Namihana',     103, 1],
  ['onjuku',    '御宿',     'おんじゅく',   'Onjuku',       107, 1],
  ['katsuura',  '勝浦',     'かつうら',     'Katsuura',     111, 1]
]);

/* ⚠ 内房線の所要分・快速停車駅は仮データ */
JRE.uchibo = X('uchibo', [
  ['hamano',     '浜野',   'はまの',     'Hamano',     49, 0],
  ['yawatajuku', '八幡宿', 'やわたじゅく','Yawatajuku', 52, 0],
  ['goi',        '五井',   'ごい',       'Goi',        56, 1],
  ['anegasaki',  '姉ケ崎', 'あねがさき', 'Anegasaki',  60, 0],
  ['nagaura',    '長浦',   'ながうら',   'Nagaura',    63, 0],
  ['sodegaura',  '袖ケ浦', 'そでがうら', 'Sodegaura',  66, 1],
  ['iwane',      '巌根',   'いわね',     'Iwane',      69, 0],
  ['kisarazu',   '木更津', 'きさらづ',   'Kisarazu',   73, 1],
  ['kimitsu',    '君津',   'きみつ',     'Kimitsu',    77, 1]
]);

/* ---- 路線(直通先)----------------------------------------- */
JRE.routes = {
  sotobo: { name: '京葉線 → 外房線', ja: '外房線方面', stations: JRE.keiyo.concat(JRE.sotobo), line: 'keiyo' },
  uchibo: { name: '京葉線 → 内房線', ja: '内房線方面', stations: JRE.keiyo.concat(JRE.uchibo), line: 'keiyo' }
};

/* ---- 種別 --------------------------------------------------
 * stops: 停車判定 / tf: 所要分の係数 / color: 種別文字色
 * ⚠ 通勤快速の停車駅は快速と同じ仮設定
 * ---------------------------------------------------------- */
JRE.types = {
  local:    { ja: '各駅停車', en: 'Local',            color: '#1b1b24', tf: 1.15, stops: () => true },
  rapid:    { ja: '快　速',   en: 'Rapid',            color: '#2bc12b', tf: 1,    stops: s => s.rapid },
  commuter: { ja: '通勤快速', en: 'Commuter Rapid',   color: '#e8780f', tf: 1,    stops: s => s.rapid },
  custom:   { ja: '臨　時',   en: 'Special',          color: '#7a29c9', tf: 1.05, stops: null }
};

/* ---- 乗換(駅ごと)------------------------------------------
 * sym: 記号の文字 / c: 色 / shape: circle | square
 * ---------------------------------------------------------- */
const JR = (sym, c, ja, en, img) => ({ sym, c, shape: 'square', ja, en, img: img || ('assets/sym/' + sym + '.png') });
const TRANSFERS_TOKYO_JR = [
  JR('JY', '#9acd32', '山手線', 'Yamanote Line'),
  JR('JK', '#00b2e5', '京浜東北線', 'Keihin-Tōhoku Line'),
  JR('JC', '#f15a22', '中央線', 'Chūō Line'),
  JR('JT', '#f68b1e', '東海道線', 'Tōkaidō Line'),
  JR('JU', '#f68b1e', '上野東京ライン', 'Ueno-Tōkyō Line'),
  JR('JO', '#1069b4', '横須賀線', 'Yokosuka Line'),
  JR('JO', '#0074be', '総武線快速', 'Sōbu Line (Rapid Service)'),
  { sym: 'M', c: '#f62e36', shape: 'circle', ja: '丸ノ内線', en: 'Marunouchi Line' }
];
JRE.transfers = {
  tokyo: [
    { sym: '新', c: '#1d7a3d', shape: 'square', ja: '東北･山形･秋田･北海道･上越･北陸新幹線', en: 'Shinkansen', big: true },
    { sym: '新', c: '#1b4fa8', shape: 'square', ja: '東海道・山陽新幹線', en: '', big: true }
  ].concat(TRANSFERS_TOKYO_JR),
  hatchobori: [{ sym: 'H', c: '#a0a0a8', shape: 'circle', ja: '日比谷線', en: 'Hibiya Line' }],
  shinkiba: [
    { sym: 'R', c: '#22318c', shape: 'circle', ja: '東京臨海高速鉄道|りんかい線', en: 'Rinkai Line', img: 'assets/sym/R.png' },
    { sym: 'Y', c: '#b9975b', shape: 'circle', ja: '有楽町線', en: 'Yūrakuchō Line', img: 'assets/sym/Y.png' }
  ],
  maihama: [{ sym: 'DR', c: '#111', shape: 'square', ja: 'ディズニー|リゾートライン', en: 'Disney|Resort Line' }],
  ichikawashiohama: [JR('JM', '#e87a2a', '武蔵野線', 'Musashino Line')],
  minamifunabashi: [JR('JM', '#e87a2a', '武蔵野線', 'Musashino Line')]
};
/* 全線図に重ねる武蔵野線(オレンジの線) */
JRE.overlay = {
  ja: '武蔵野線', en: 'Musashino Line', color: '#e98a1c',
  runs: [
    { from: 'tokyo', to: 'ichikawashiohama', end: 'curve' },
    { from: 'minamifunabashi', to: 'kaihimmakuhari', start: 'curve', marks: ['shinnarashino', 'makuharitoyosuna', 'kaihimmakuhari'] }
  ],
  noteJa: '※南船橋〜海浜幕張間は、一部の列車のみが運転しています。',
  noteEn: '※Passengers changing to Musashino Line from the Soga(east) direction, please change trains at Minami-Funabashi'
};

/* ---- 出口案内(号車位置は「車両の中心を 0.5 とした 0〜10」)----
 * gate: 改札口の範囲 / icons: 階段・エスカレーター・エレベーター
 * kind: stairs-up | stairs-down | esc-up | esc-down | elevator
 * ---------------------------------------------------------- */
JRE.exits = {
  hatchobori: {
    gates: [{ from: 1.0, to: 8.5, ja: '改札口' }],
    icons: [
      { pos: 1.5, kind: 'stairs-up', row: 0 }, { pos: 1.5, kind: 'esc-up', row: 1 },
      { pos: 3.25, kind: 'esc-up', row: 0.5 },
      { pos: 5.5, kind: 'elevator', row: 0.5 },
      { pos: 8.25, kind: 'stairs-up', row: 0 }, { pos: 8.25, kind: 'esc-down', row: 1 }
    ]
  }
};

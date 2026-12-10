// 趣味試験 ／ 社会 ／ 地理
// 国旗: 国連加盟 193 か国の国旗を見て国名を答える問題と、国名から国旗を選ぶ問題。
// 首都: 国名→首都の入力・首都→国名の入力・国名→首都の 4 択（イスラエルを除く 192 か国）。
// 国の位置: 地図でぬった国の名前を答える問題と、国名から地図の a〜d を選ぶ問題。
// 国旗の画像は flag-icons（MIT ライセンス）を jsDelivr から読み込む（4:3 の比率にそろえた画像）。
// 地域の分け方はこのサイトでの区分（中東はアジア、コーカサス 3 か国とキプロスはヨーロッパ）。
(function () {
  "use strict";

  const FLAG = function (code) { return "https://cdn.jsdelivr.net/npm/flag-icons@7.2.3/flags/4x3/" + code + ".svg"; };

  // [ISO コード, 国名, 別名（| 区切り）]
  const REGIONS = {
    "アジア": [
      ["af", "アフガニスタン"], ["ae", "アラブ首長国連邦", "UAE"], ["ye", "イエメン"], ["il", "イスラエル"], ["iq", "イラク"],
      ["ir", "イラン"], ["in", "インド"], ["id", "インドネシア"], ["uz", "ウズベキスタン"], ["om", "オマーン"],
      ["kz", "カザフスタン"], ["qa", "カタール"], ["kh", "カンボジア"], ["kw", "クウェート"], ["kg", "キルギス", "キルギスタン"],
      ["sa", "サウジアラビア"], ["sy", "シリア"], ["sg", "シンガポール"], ["lk", "スリランカ"], ["th", "タイ"],
      ["kr", "韓国", "大韓民国"], ["tj", "タジキスタン"], ["cn", "中国", "中華人民共和国"], ["kp", "北朝鮮", "朝鮮民主主義人民共和国"], ["tr", "トルコ"],
      ["tm", "トルクメニスタン"], ["jp", "日本", "にほん|にっぽん"], ["np", "ネパール"], ["bh", "バーレーン"], ["pk", "パキスタン"],
      ["bd", "バングラデシュ"], ["tl", "東ティモール"], ["ph", "フィリピン"], ["bt", "ブータン"], ["bn", "ブルネイ"],
      ["vn", "ベトナム"], ["my", "マレーシア"], ["mm", "ミャンマー"], ["mv", "モルディブ"], ["mn", "モンゴル"],
      ["jo", "ヨルダン"], ["la", "ラオス"], ["lb", "レバノン"]
    ],
    "ヨーロッパ": [
      ["is", "アイスランド"], ["ie", "アイルランド"], ["az", "アゼルバイジャン"], ["al", "アルバニア"], ["am", "アルメニア"],
      ["ad", "アンドラ"], ["it", "イタリア"], ["ua", "ウクライナ"], ["gb", "イギリス", "英国|グレートブリテン及び北アイルランド連合王国"], ["ee", "エストニア"],
      ["at", "オーストリア"], ["nl", "オランダ"], ["cy", "キプロス"], ["gr", "ギリシャ", "ギリシア"], ["hr", "クロアチア"],
      ["ge", "ジョージア", "グルジア"], ["sm", "サンマリノ"], ["ch", "スイス"], ["se", "スウェーデン"], ["es", "スペイン"],
      ["sk", "スロバキア"], ["si", "スロベニア"], ["rs", "セルビア"], ["cz", "チェコ"], ["dk", "デンマーク"],
      ["de", "ドイツ"], ["no", "ノルウェー"], ["hu", "ハンガリー"], ["fi", "フィンランド"], ["fr", "フランス"],
      ["bg", "ブルガリア"], ["by", "ベラルーシ"], ["be", "ベルギー"], ["pl", "ポーランド"], ["ba", "ボスニア・ヘルツェゴビナ"],
      ["pt", "ポルトガル"], ["mt", "マルタ"], ["mc", "モナコ"], ["md", "モルドバ"], ["me", "モンテネグロ"],
      ["lv", "ラトビア"], ["lt", "リトアニア"], ["li", "リヒテンシュタイン"], ["lu", "ルクセンブルク"], ["ro", "ルーマニア"],
      ["ru", "ロシア"], ["mk", "北マケドニア"]
    ],
    "アフリカ": [
      ["dz", "アルジェリア"], ["ao", "アンゴラ"], ["ug", "ウガンダ"], ["eg", "エジプト"], ["et", "エチオピア"],
      ["er", "エリトリア"], ["gh", "ガーナ"], ["cv", "カーボベルデ"], ["ga", "ガボン"], ["cm", "カメルーン"],
      ["gm", "ガンビア"], ["gn", "ギニア"], ["gw", "ギニアビサウ"], ["ke", "ケニア"], ["ci", "コートジボワール"],
      ["km", "コモロ"], ["cg", "コンゴ共和国"], ["cd", "コンゴ民主共和国"], ["st", "サントメ・プリンシペ"], ["zm", "ザンビア"],
      ["sl", "シエラレオネ"], ["dj", "ジブチ"], ["zw", "ジンバブエ"], ["sd", "スーダン"], ["sz", "エスワティニ", "スワジランド"],
      ["sc", "セーシェル"], ["gq", "赤道ギニア"], ["sn", "セネガル"], ["so", "ソマリア"], ["tz", "タンザニア"],
      ["td", "チャド"], ["cf", "中央アフリカ", "中央アフリカ共和国"], ["tn", "チュニジア"], ["tg", "トーゴ"], ["ng", "ナイジェリア"],
      ["na", "ナミビア"], ["ne", "ニジェール"], ["bf", "ブルキナファソ"], ["bi", "ブルンジ"], ["bj", "ベナン"],
      ["bw", "ボツワナ"], ["mg", "マダガスカル"], ["mw", "マラウイ"], ["ml", "マリ"], ["za", "南アフリカ", "南アフリカ共和国"],
      ["ss", "南スーダン"], ["mz", "モザンビーク"], ["mu", "モーリシャス"], ["mr", "モーリタニア"], ["ma", "モロッコ"],
      ["ly", "リビア"], ["lr", "リベリア"], ["rw", "ルワンダ"], ["ls", "レソト"]
    ],
    "北・中央アメリカ": [
      ["us", "アメリカ合衆国", "アメリカ|米国"], ["ag", "アンティグア・バーブーダ"], ["sv", "エルサルバドル"], ["ca", "カナダ"], ["cu", "キューバ"],
      ["gt", "グアテマラ"], ["gd", "グレナダ"], ["cr", "コスタリカ"], ["jm", "ジャマイカ"], ["kn", "セントクリストファー・ネービス"],
      ["vc", "セントビンセント及びグレナディーン諸島", "セントビンセント・グレナディーン|セントビンセントおよびグレナディーン諸島"], ["lc", "セントルシア"],
      ["do", "ドミニカ共和国"], ["dm", "ドミニカ国"], ["tt", "トリニダード・トバゴ"], ["ni", "ニカラグア"], ["ht", "ハイチ"],
      ["pa", "パナマ"], ["bs", "バハマ"], ["bb", "バルバドス"], ["bz", "ベリーズ"], ["hn", "ホンジュラス"], ["mx", "メキシコ"]
    ],
    "南アメリカ": [
      ["ar", "アルゼンチン"], ["uy", "ウルグアイ"], ["ec", "エクアドル"], ["gy", "ガイアナ"], ["co", "コロンビア"],
      ["sr", "スリナム"], ["cl", "チリ"], ["py", "パラグアイ"], ["br", "ブラジル"], ["ve", "ベネズエラ"],
      ["pe", "ペルー"], ["bo", "ボリビア"]
    ],
    "オセアニア": [
      ["au", "オーストラリア"], ["ki", "キリバス"], ["ws", "サモア"], ["sb", "ソロモン諸島"], ["tv", "ツバル"],
      ["to", "トンガ"], ["nr", "ナウル"], ["nz", "ニュージーランド"], ["vu", "バヌアツ"], ["pg", "パプアニューギニア"],
      ["pw", "パラオ"], ["fj", "フィジー"], ["mh", "マーシャル諸島"], ["fm", "ミクロネシア連邦", "ミクロネシア"]
    ]
  };
  const ALL = [];
  Object.keys(REGIONS).forEach(function (reg) {
    REGIONS[reg].forEach(function (c) {
      ALL.push({ code: c[0], name: c[1], alias: c[2] ? c[2].split("|") : [], region: reg });
    });
  });
  // 画像（4:3）ではほとんど見分けられない組。国名を答える問題では地域のヒントを出し、選ぶ問題では同じ選択肢に入れない
  const LOOKALIKE = [["id", "mc"], ["td", "ro"], ["nl", "lu"]];
  function partnerOf(code) {
    for (let k = 0; k < LOOKALIKE.length; k++) {
      const p = LOOKALIKE[k];
      if (p[0] === code) return p[1];
      if (p[1] === code) return p[0];
    }
    return null;
  }
  function pool(region) { return region ? ALL.filter(function (c) { return c.region === region; }) : ALL; }

  // 国旗を見て国名を答える
  function nameQ(region) {
    return function (r) {
      const c = r.pick(pool(region));
      const hint = partnerOf(c.code) ? "\n（ヒント: " + c.region + "の国。" + ALL.filter(function (x) { return x.code === partnerOf(c.code); })[0].name + "の国旗とよく似ている）" : "";
      return {
        text: "次の国旗はどの国の国旗か。国名を答えよ（カタカナ・ひらがな・漢字のどれでもよい）。" + hint,
        image: FLAG(c.code), imageClass: "flag-img",
        answer: [c.name].concat(c.alias), answerDisplay: c.name, match: "exact",
        placeholder: "国名を入力",
        explanation: c.name + "（" + c.region + "）の国旗。" + (c.alias.length ? "「" + c.alias.join("」「") + "」でも正解。" : "")
      };
    };
  }
  // 国名を見て国旗を選ぶ（4 択。誤答は同じ地域から選ぶので似た国旗が並びやすい）
  function flagQ(region) {
    return function (r) {
      const c = r.pick(pool(region));
      const ban = partnerOf(c.code);
      let cand = pool(region || c.region).filter(function (x) { return x.code !== c.code && x.code !== ban; });
      const picks = [];
      while (picks.length < 3 && cand.length) {
        const x = r.pick(cand);
        picks.push(x);
        const bx = partnerOf(x.code);
        cand = cand.filter(function (y) { return y !== x && y.code !== bx; });
      }
      const opts = [c].concat(picks);
      const order = opts.map(function (_, i) { return i; });
      for (let i = order.length - 1; i > 0; i--) { const j = r.int(0, i); const t = order[i]; order[i] = order[j]; order[j] = t; }
      const labels = ["a", "b", "c", "d"], k = order.indexOf(0);
      return {
        text: "「" + c.name + "」の国旗はどれか。",
        choices: order.map(function (i) { return opts[i].name; }),
        choiceImages: order.map(function (i) { return FLAG(opts[i].code); }),
        match: "set", answer: labels[k], answerDisplay: labels[k] + "（" + c.name + "）",
        explanation: c.name + "（" + c.region + "）の国旗は " + labels[k] + "。ほかの選択肢は " +
          order.filter(function (i) { return i !== 0; }).map(function (i) { return labels[order.indexOf(i)] + " が" + opts[i].name; }).join("、") + "。"
      };
    };
  }

  // ===================== 首都 =====================
  // ISO コード → "首都|別の書き方…"。note は解説に添える補足（首都が複数ある国など）。
  // イスラエルは首都の扱いに国際的な争いがあるため、首都の問題には出さない。
  const CAP = {
    af: "カブール", ae: "アブダビ", ye: "サヌア", iq: "バグダッド|バグダード", ir: "テヘラン", in: "ニューデリー|デリー",
    id: "ジャカルタ|ヌサンタラ", uz: "タシケント", om: "マスカット", kz: "アスタナ", qa: "ドーハ", kh: "プノンペン",
    kw: "クウェート|クウェートシティ", kg: "ビシュケク", sa: "リヤド", sy: "ダマスカス", sg: "シンガポール", lk: "スリジャヤワルダナプラコッテ|コッテ",
    th: "バンコク", kr: "ソウル", tj: "ドゥシャンベ", cn: "北京|ペキン", kp: "平壌|ピョンヤン", tr: "アンカラ",
    tm: "アシガバット|アシュハバード", jp: "東京|とうきょう", np: "カトマンズ", bh: "マナーマ", pk: "イスラマバード", bd: "ダッカ",
    tl: "ディリ", ph: "マニラ", bt: "ティンプー", bn: "バンダルスリブガワン", vn: "ハノイ", my: "クアラルンプール|プトラジャヤ",
    mm: "ネピドー", mv: "マレ", mn: "ウランバートル", jo: "アンマン", la: "ビエンチャン", lb: "ベイルート",
    is: "レイキャビク|レイキャヴィーク", ie: "ダブリン", az: "バクー", al: "ティラナ", am: "エレバン", ad: "アンドララベリャ|アンドラ・ラ・ベリャ",
    it: "ローマ", ua: "キーウ|キエフ", gb: "ロンドン", ee: "タリン", at: "ウィーン", nl: "アムステルダム",
    cy: "ニコシア", gr: "アテネ", hr: "ザグレブ", ge: "トビリシ", sm: "サンマリノ", ch: "ベルン",
    se: "ストックホルム", es: "マドリード|マドリッド", sk: "ブラチスラバ", si: "リュブリャナ", rs: "ベオグラード", cz: "プラハ",
    dk: "コペンハーゲン", de: "ベルリン", no: "オスロ", hu: "ブダペスト", fi: "ヘルシンキ", fr: "パリ",
    bg: "ソフィア", by: "ミンスク", be: "ブリュッセル", pl: "ワルシャワ", ba: "サラエボ", pt: "リスボン",
    mt: "バレッタ", mc: "モナコ", md: "キシナウ|キシニョフ", me: "ポドゴリツァ", lv: "リガ", lt: "ビリニュス|ヴィリニュス",
    li: "ファドゥーツ", lu: "ルクセンブルク", ro: "ブカレスト", ru: "モスクワ", mk: "スコピエ",
    dz: "アルジェ", ao: "ルアンダ", ug: "カンパラ", eg: "カイロ", et: "アディスアベバ", er: "アスマラ",
    gh: "アクラ", cv: "プライア", ga: "リーブルビル", cm: "ヤウンデ", gm: "バンジュール", gn: "コナクリ",
    gw: "ビサウ", ke: "ナイロビ", ci: "ヤムスクロ|アビジャン", km: "モロニ", cg: "ブラザビル", cd: "キンシャサ",
    st: "サントメ", zm: "ルサカ", sl: "フリータウン", dj: "ジブチ", zw: "ハラレ", sd: "ハルツーム",
    sz: "ムババーネ|ロバンバ", sc: "ビクトリア|ヴィクトリア", gq: "マラボ", sn: "ダカール", so: "モガディシュ", tz: "ドドマ",
    td: "ンジャメナ", cf: "バンギ", tn: "チュニス", tg: "ロメ", ng: "アブジャ", na: "ウィントフック",
    ne: "ニアメ", bf: "ワガドゥグー", bi: "ギテガ", bj: "ポルトノボ", bw: "ハボローネ", mg: "アンタナナリボ",
    mw: "リロングウェ", ml: "バマコ", za: "プレトリア|ケープタウン|ブルームフォンテーン", ss: "ジュバ", mz: "マプト", mu: "ポートルイス",
    mr: "ヌアクショット", ma: "ラバト", ly: "トリポリ", lr: "モンロビア", rw: "キガリ", ls: "マセル",
    us: "ワシントンD.C.|ワシントン", ag: "セントジョンズ", sv: "サンサルバドル", ca: "オタワ", cu: "ハバナ", gt: "グアテマラシティ",
    gd: "セントジョージズ", cr: "サンホセ", jm: "キングストン", kn: "バセテール", vc: "キングスタウン", lc: "カストリーズ",
    do: "サントドミンゴ", dm: "ロゾー", tt: "ポートオブスペイン", ni: "マナグア", ht: "ポルトープランス", pa: "パナマシティ",
    bs: "ナッソー", bb: "ブリッジタウン", bz: "ベルモパン", hn: "テグシガルパ", mx: "メキシコシティ",
    ar: "ブエノスアイレス", uy: "モンテビデオ", ec: "キト", gy: "ジョージタウン", co: "ボゴタ", sr: "パラマリボ",
    cl: "サンティアゴ", py: "アスンシオン", br: "ブラジリア", ve: "カラカス", pe: "リマ", bo: "スクレ|ラパス",
    au: "キャンベラ", ki: "タラワ|南タラワ", ws: "アピア", sb: "ホニアラ", tv: "フナフティ", to: "ヌクアロファ",
    nr: "ヤレン", nz: "ウェリントン", vu: "ポートビラ", pg: "ポートモレスビー", pw: "マルキョク|ンゲルルムド", fj: "スバ",
    mh: "マジュロ", fm: "パリキール"
  };
  const CAP_NOTE = {
    in: "デリーと答えても正解にしている。",
    id: "新首都ヌサンタラへの移転が進められており、ヌサンタラでも正解にしている。",
    lk: "最大の都市はコロンボ。",
    my: "行政の中心はプトラジャヤで、こちらでも正解にしている。",
    nl: "憲法上の首都はアムステルダム。国会や政府はハーグにある。",
    ch: "法律で定めた首都はなく、ベルンは「連邦都市」とよばれる。",
    ci: "憲法上の首都はヤムスクロ。経済の中心はアビジャンで、こちらでも正解にしている。",
    sz: "行政の首都はムババーネ、王室と議会の首都はロバンバ。",
    tz: "法律上の首都はドドマ。最大の都市はダルエスサラーム。",
    bi: "2019 年にブジュンブラからギテガへ首都を移した。",
    bj: "憲法上の首都はポルトノボ。政府の多くはコトヌーにある。",
    za: "行政の首都はプレトリア、立法はケープタウン、司法はブルームフォンテーン。どれでも正解にしている。",
    bo: "憲法上の首都はスクレ、政府はラパスにある。どちらでも正解にしている。",
    nr: "法律で定めた首都はなく、政府はヤレン地区にある。",
    pw: "首都はマルキョク州のンゲルルムド。",
    ki: "首都はタラワ環礁の南タラワ。",
    au: "最大の都市はシドニー。", ca: "最大の都市はトロント。", us: "最大の都市はニューヨーク。", tr: "最大の都市はイスタンブール。",
    br: "最大の都市はサンパウロ。", nz: "最大の都市はオークランド。", ng: "最大の都市はラゴス。", pk: "最大の都市はカラチ。",
    kz: "以前の首都はアルマトイ。", mm: "以前の首都はヤンゴン。"
  };
  const CAPS = ALL.filter(function (c) { return CAP[c.code]; }).map(function (c) {
    const list = CAP[c.code].split("|");
    return Object.assign({ cap: list[0], capAll: list, note: CAP_NOTE[c.code] || "" }, c);
  });
  function capPool(region) { return region ? CAPS.filter(function (c) { return c.region === region; }) : CAPS; }
  function capExpl(c) { return c.name + "（" + c.region + "）の首都は" + c.cap + "。" + (c.note ? c.note : ""); }

  // 国名を見て首都を答える
  function capQ(region) {
    return function (r) {
      const c = r.pick(capPool(region));
      return {
        text: "「" + c.name + "」の首都はどこか。",
        answer: c.capAll, answerDisplay: c.cap, match: "exact", placeholder: "首都名を入力",
        explanation: capExpl(c) + (c.capAll.length > 1 && !c.note ? "「" + c.capAll.slice(1).join("」「") + "」でも正解。" : "")
      };
    };
  }
  // 首都を見て国名を答える
  function capNameQ(region) {
    return function (r) {
      const c = r.pick(capPool(region));
      return {
        text: "首都が「" + c.cap + "」である国はどこか。国名を答えよ。",
        answer: [c.name].concat(c.alias), answerDisplay: c.name, match: "exact", placeholder: "国名を入力",
        explanation: capExpl(c)
      };
    };
  }
  // 国名を見て首都を 4 つから選ぶ（誤答は同じ地域の国の首都）
  function capChoiceQ(region) {
    return function (r) {
      const c = r.pick(capPool(region));
      let cand = capPool(region || c.region).filter(function (x) { return x !== c && x.cap !== c.cap; });
      const picks = [];
      while (picks.length < 3 && cand.length) {
        const x = r.pick(cand);
        picks.push(x);
        cand = cand.filter(function (y) { return y !== x; });
      }
      const opts = [c].concat(picks);
      const order = opts.map(function (_, i) { return i; });
      for (let i = order.length - 1; i > 0; i--) { const j = r.int(0, i); const t = order[i]; order[i] = order[j]; order[j] = t; }
      const labels = ["a", "b", "c", "d"], k = order.indexOf(0);
      return {
        text: "「" + c.name + "」の首都はどれか。",
        choices: order.map(function (i) { return opts[i].cap; }),
        match: "set", answer: labels[k], answerDisplay: labels[k] + "（" + c.cap + "）",
        explanation: capExpl(c) + "ほかの選択肢は " +
          order.filter(function (i) { return i !== 0; }).map(function (i) { return opts[i].cap + "（" + opts[i].name + "）"; }).join("、") + "。"
      };
    };
  }

  // ===================== 国の位置（地図） =====================
  // 地図は world-atlas（Natural Earth の 1:50m データ、TopoJSON）を d3-geo で描く。
  // 問題データには地図そのものを入れず、q.render の指定から表示のたびに SVG を作る（記録した問題を軽くするため）。
  const NUM = {
    af: "004", ae: "784", ye: "887", il: "376", iq: "368", ir: "364", in: "356", id: "360", uz: "860", om: "512", kz: "398", qa: "634",
    kh: "116", kw: "414", kg: "417", sa: "682", sy: "760", sg: "702", lk: "144", th: "764", kr: "410", tj: "762", cn: "156", kp: "408",
    tr: "792", tm: "795", jp: "392", np: "524", bh: "048", pk: "586", bd: "050", tl: "626", ph: "608", bt: "064", bn: "096", vn: "704",
    my: "458", mm: "104", mv: "462", mn: "496", jo: "400", la: "418", lb: "422",
    is: "352", ie: "372", az: "031", al: "008", am: "051", ad: "020", it: "380", ua: "804", gb: "826", ee: "233", at: "040", nl: "528",
    cy: "196", gr: "300", hr: "191", ge: "268", sm: "674", ch: "756", se: "752", es: "724", sk: "703", si: "705", rs: "688", cz: "203",
    dk: "208", de: "276", no: "578", hu: "348", fi: "246", fr: "250", bg: "100", by: "112", be: "056", pl: "616", ba: "070", pt: "620",
    mt: "470", mc: "492", md: "498", me: "499", lv: "428", lt: "440", li: "438", lu: "442", ro: "642", ru: "643", mk: "807",
    dz: "012", ao: "024", ug: "800", eg: "818", et: "231", er: "232", gh: "288", cv: "132", ga: "266", cm: "120", gm: "270", gn: "324",
    gw: "624", ke: "404", ci: "384", km: "174", cg: "178", cd: "180", st: "678", zm: "894", sl: "694", dj: "262", zw: "716", sd: "729",
    sz: "748", sc: "690", gq: "226", sn: "686", so: "706", tz: "834", td: "148", cf: "140", tn: "788", tg: "768", ng: "566", na: "516",
    ne: "562", bf: "854", bi: "108", bj: "204", bw: "072", mg: "450", mw: "454", ml: "466", za: "710", ss: "728", mz: "508", mu: "480",
    mr: "478", ma: "504", ly: "434", lr: "430", rw: "646", ls: "426",
    us: "840", ag: "028", sv: "222", ca: "124", cu: "192", gt: "320", gd: "308", cr: "188", jm: "388", kn: "659", vc: "670", lc: "662",
    do: "214", dm: "212", tt: "780", ni: "558", ht: "332", pa: "591", bs: "044", bb: "052", bz: "084", hn: "340", mx: "484",
    ar: "032", uy: "858", ec: "218", gy: "328", co: "170", sr: "740", cl: "152", py: "600", br: "076", ve: "862", pe: "604", bo: "068",
    au: "036", ki: "296", ws: "882", sb: "090", tv: "798", to: "776", nr: "520", nz: "554", vu: "548", pg: "598", pw: "585", fj: "242",
    mh: "584", fm: "583"
  };
  const LIBS = [
    "https://cdn.jsdelivr.net/npm/d3-array@3.2.4/dist/d3-array.min.js",
    "https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/dist/d3-geo.min.js",
    "https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js"
  ];
  const ATLAS = "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json";
  // 地域ごとの地図の中心の経度
  const ROT = { "": 10, "アジア": 90, "ヨーロッパ": 15, "アフリカ": 18, "北・中央アメリカ": -90, "南アメリカ": -60, "オセアニア": 165 };
  let WORLD = null; // { feats: [...], byCode: { jp: { f, main, c } } }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function loadWorld() {
    if (WORLD) return Promise.resolve();
    let chain = Promise.resolve();
    if (!(window.d3 && window.d3.geoPath && window.topojson)) LIBS.forEach(function (src) { chain = chain.then(function () { return loadScript(src); }); });
    return chain.then(function () { return fetch(ATLAS); }).then(function (r) { return r.json(); }).then(function (topo) {
      const d3 = window.d3;
      const feats = window.topojson.feature(topo, topo.objects.countries).features;
      const byId = {};
      feats.forEach(function (f) { if (f.id) byId[f.id] = f; });
      const byCode = {};
      Object.keys(NUM).forEach(function (code) {
        const f = byId[NUM[code]];
        if (!f) return;
        // いちばん大きな陸地（フランスなら本土）。中心の位置と、地図の表示範囲に使う
        let main = f;
        if (f.geometry.type === "MultiPolygon") {
          let best = -1;
          f.geometry.coordinates.forEach(function (poly) {
            const g = { type: "Polygon", coordinates: poly }, a = d3.geoArea(g);
            if (a > best) { best = a; main = { type: "Feature", geometry: g }; }
          });
        }
        byCode[code] = { f: f, main: main, c: d3.geoCentroid(main) };
      });
      WORLD = { feats: feats, byCode: byCode };
    }).catch(function () { WORLD = null; });
  }
  // 地図にある国（小さな島国などデータにない国は出さない）
  function mapPool(region) { return pool(region).filter(function (c) { return WORLD && WORLD.byCode[c.code]; }); }

  // 地図の SVG（data URL）。spec = { kind: "worldmap", region, hi: [code…], labels }
  function drawMap(spec) {
    if (!WORLD) return null;
    const d3 = window.d3, W = 640, H = 420, pad = 14;
    const hi = spec.hi.map(function (c) { return WORLD.byCode[c]; });
    const proj = d3.geoNaturalEarth1().rotate([-(ROT[spec.region || ""] || 0), 0]);
    if (spec.labels) {
      // 選ぶ問題: 4 つの国のまわりを大きく写す（まわりの国も見えるよう余白を広めに）
      const px = W * 0.2, py = H * 0.18;
      proj.fitExtent([[px, py], [W - px, H - py]], { type: "FeatureCollection", features: hi.map(function (h) { return h.main; }) });
    } else if (spec.region) {
      const ext = mapPool(spec.region).filter(function (c) { return c.code !== "ru"; })
        .map(function (c) { return WORLD.byCode[c.code].main; }).concat(hi.map(function (h) { return h.main; }));
      proj.fitExtent([[pad, pad], [W - pad, H - pad]], { type: "FeatureCollection", features: ext });
    } else {
      proj.fitExtent([[pad, pad], [W - pad, H - pad]], { type: "Sphere" });
    }
    proj.clipExtent([[0, 0], [W, H]]);
    const path = d3.geoPath(proj).digits(spec.region ? 1 : 0); // 世界地図は細かくしなくてよい
    const hiSet = spec.hi.map(function (c) { return NUM[c]; });
    const fill = spec.labels ? "#f59e0b" : "#dc2626";
    let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">' +
      '<rect width="' + W + '" height="' + H + '" fill="#cfe3f5"/>';
    if (!spec.region) svg += '<path d="' + path({ type: "Sphere" }) + '" fill="#b9d6f0"/>';
    svg += '<g fill="#eceae4" stroke="#8d8d8d" stroke-width="0.5" stroke-linejoin="round">';
    WORLD.feats.forEach(function (f) {
      if (hiSet.indexOf(f.id) >= 0) return;
      const d = path(f);
      if (d) svg += '<path d="' + d + '"/>';
    });
    svg += "</g>";
    hi.forEach(function (h, k) {
      const d = path(h.f);
      const col = spec.labels ? ["#f59e0b", "#10b981", "#a855f7", "#ec4899"][k] : fill; // 選ぶ問題は国ごとに色を変える
      if (d) svg += '<path d="' + d + '" fill="' + col + '" stroke="' + (spec.labels ? "#ffffff" : "#7a1d1d") + '" stroke-width="' + (spec.labels ? 1.2 : 0.6) + '"/>';
      const p = proj(h.c);
      if (!p) return;
      const b = path.bounds(h.main), small = (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]) < 40;
      if (small) svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="10" fill="none" stroke="' + fill + '" stroke-width="2.5"/>';
      if (spec.labels) {
        const lab = "abcd"[k];
        svg += '<g font-family="sans-serif" font-weight="700" font-size="20" text-anchor="middle">' +
          '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="15" fill="#1e3a8a" stroke="#fff" stroke-width="2"/>' +
          '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 7).toFixed(1) + '" fill="#fff">' + lab + "</text></g>";
      }
    });
    svg += "</svg>";
    // data URL だと 1 枚が 1MB を超えるので、Blob の URL にする（同じ地図は作り直さない）
    return URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  }
  const mapCache = {};
  window.ShikenRender = window.ShikenRender || {};
  window.ShikenRender.worldmap = function (spec) {
    const key = JSON.stringify([spec.region || "", spec.hi, !!spec.labels]);
    if (!mapCache[key]) { const u = drawMap(spec); if (!u) return null; mapCache[key] = u; }
    return mapCache[key];
  };
  window.ShikenRender._mapCodes = function () { return WORLD ? Object.keys(WORLD.byCode) : []; };
  const NOMAP = { text: "地図を読み込めませんでした。インターネットにつながっているか確かめてから、ページを読み込み直してください。", answer: ["-"], match: "exact" };

  // 地図でぬった国の名前を答える
  function posNameQ(region) {
    return function (r) {
      const list = mapPool(region);
      if (!list.length) return NOMAP;
      const c = r.pick(list);
      return {
        text: "地図で赤くぬった国（小さな国は赤い丸で囲んだ国）はどこか。国名を答えよ。",
        render: { kind: "worldmap", region: region, hi: [c.code] }, imageClass: "map-img",
        answer: [c.name].concat(c.alias), answerDisplay: c.name, match: "exact", placeholder: "国名を入力",
        explanation: c.name + "（" + c.region + "）。" + (c.alias.length ? "「" + c.alias.join("」「") + "」でも正解。" : "")
      };
    };
  }
  // 国名を見て、地図の a〜d から位置を選ぶ（ほかの 3 つは近くの国から選ぶ）
  function posChoiceQ(region) {
    return function (r) {
      const list = mapPool(region);
      if (!list.length) return NOMAP;
      const c = r.pick(list), d3 = window.d3, cc = WORLD.byCode[c.code].c;
      const near = mapPool(c.region).filter(function (x) { return x.code !== c.code; })
        .sort(function (a, b) { return d3.geoDistance(cc, WORLD.byCode[a.code].c) - d3.geoDistance(cc, WORLD.byCode[b.code].c); })
        .slice(0, 8);
      const picks = [];
      while (picks.length < 3 && near.length) picks.push(near.splice(r.int(0, near.length - 1), 1)[0]);
      const opts = [c].concat(picks);
      const order = opts.map(function (_, i) { return i; });
      for (let i = order.length - 1; i > 0; i--) { const j = r.int(0, i); const t = order[i]; order[i] = order[j]; order[j] = t; }
      const labels = ["a", "b", "c", "d"], k = order.indexOf(0);
      return {
        text: "「" + c.name + "」はどこか。地図の a〜d から選べ。",
        render: { kind: "worldmap", region: c.region, hi: order.map(function (i) { return opts[i].code; }), labels: true }, imageClass: "map-img",
        choices: labels.map(function (l) { return l + " の国"; }),
        match: "set", answer: labels[k], answerDisplay: labels[k] + "（" + c.name + "）",
        explanation: c.name + "（" + c.region + "）は " + labels[k] + "。ほかは " +
          order.map(function (i, n) { return i === 0 ? null : labels[n] + " が" + opts[i].name; }).filter(Boolean).join("、") + "。"
      };
    };
  }

  const questions = [];
  const areas = [null].concat(Object.keys(REGIONS));
  areas.forEach(function (reg) {
    questions.push({ category: "国旗", format: "国名を答える", type: "国旗を見て国名を答える（" + (reg || "全世界") + "）", generate: nameQ(reg) });
  });
  areas.forEach(function (reg) {
    questions.push({ category: "国旗", format: "国旗を選ぶ", type: "国名を見て国旗を選ぶ（" + (reg || "全世界") + "）", generate: flagQ(reg) });
  });
  areas.forEach(function (reg) {
    questions.push({ category: "首都", format: "首都を答える", type: "国名を見て首都を答える（" + (reg || "全世界") + "）", generate: capQ(reg) });
  });
  areas.forEach(function (reg) {
    questions.push({ category: "首都", format: "国名を答える", type: "首都を見て国名を答える（" + (reg || "全世界") + "）", generate: capNameQ(reg) });
  });
  areas.forEach(function (reg) {
    questions.push({ category: "首都", format: "首都を選ぶ", type: "国名を見て首都を選ぶ（" + (reg || "全世界") + "）", generate: capChoiceQ(reg) });
  });
  areas.forEach(function (reg) {
    questions.push({ category: "国の位置", format: "国名を答える", type: "地図の国の名前を答える（" + (reg || "全世界") + "）", generate: posNameQ(reg) });
  });
  areas.forEach(function (reg) {
    questions.push({ category: "国の位置", format: "位置を選ぶ", type: "国の位置を地図から選ぶ（" + (reg || "全世界") + "）", generate: posChoiceQ(reg) });
  });

  registerExam({
    format: "answer",
    title: "地理",
    keyboard: false,
    testCount: 20,
    practiceCount: 10,
    testNote: "国は解くたびに変わります。",
    practiceNote: "国はランダム",
    ready: loadWorld(),
    questions: questions
  });
})();

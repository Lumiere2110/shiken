// 趣味試験 ／ 社会 ／ 地理
// 国旗: 国連加盟 193 か国の国旗を見て国名を答える問題と、国名から国旗を選ぶ問題。
// 首都: 国名→首都の入力・首都→国名の入力・国名→首都の 4 択（イスラエルを除く 192 か国）。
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

  registerExam({
    format: "answer",
    title: "地理",
    keyboard: false,
    testCount: 20,
    practiceCount: 10,
    testNote: "国は解くたびに変わります。",
    practiceNote: "国はランダム",
    questions: questions
  });
})();

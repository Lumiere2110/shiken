// 趣味試験 ／ 社会 ／ 地理
// 国旗: 国連加盟 193 か国の国旗を見て国名を答える問題と、国名から国旗を選ぶ問題。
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

  const questions = [];
  const areas = [null].concat(Object.keys(REGIONS));
  areas.forEach(function (reg) {
    questions.push({ category: "国旗", format: "国名を答える", type: "国旗を見て国名を答える（" + (reg || "全世界") + "）", generate: nameQ(reg) });
  });
  areas.forEach(function (reg) {
    questions.push({ category: "国旗", format: "国旗を選ぶ", type: "国名を見て国旗を選ぶ（" + (reg || "全世界") + "）", generate: flagQ(reg) });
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

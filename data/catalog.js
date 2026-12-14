/*
 * 試験カタログ
 *
 * ジャンル → 試験の種類 → 年度（回）の3階層で登録します。
 * 各「年度」の file には問題データ（data/ 以下の .js）を指定します。
 * 追加方法は README.md を参照してください。
 *
 * group はジャンル選択画面での区分（"資格試験" / "大学試験"）です。
 * kind: "subject" のジャンル（大学試験）は「ジャンル → 科目」の 2 階層です。
 * 科目の file に問題プール（data/<ジャンル>/<科目>.js）を指定すると、
 * 100 点満点テストと問題の種類別練習ができるようになります。file が無い科目は「問題準備中」。
 */
window.EXAM_CATALOG = [
  {
    id: "it",
    group: "資格試験",
    name: "情報系",
    description: "IPA の情報処理技術者試験など",
    exams: [
      {
        id: "ip",
        name: "ITパスポート試験",
        description: "ITを利活用する社会人・学生向けの国家試験",
        years: [
          { id: "r08", label: "令和8年度 公開問題", file: "data/it/ip/r08.js" },
          { id: "r07", label: "令和7年度 公開問題", file: "data/it/ip/r07.js" },
          { id: "r06", label: "令和6年度 公開問題", file: "data/it/ip/r06.js" }
        ]
      },
      {
        id: "fe",
        name: "基本情報技術者試験",
        description: "ITエンジニアの登竜門となる国家試験（科目A形式）",
        years: [
          { id: "r08a", label: "令和8年度 公開問題 科目A", file: "data/it/fe/r08a.js" },
          { id: "r08b", label: "令和8年度 公開問題 科目B", file: "data/it/fe/r08b.js" },
          { id: "r07a", label: "令和7年度 公開問題 科目A", file: "data/it/fe/r07a.js" },
          { id: "r07b", label: "令和7年度 公開問題 科目B", file: "data/it/fe/r07b.js" }
        ]
      },
      {
        id: "ap",
        name: "応用情報技術者試験",
        description: "ワンランク上のITエンジニア向け国家試験（科目A＝旧午前・多肢選択式／科目B＝旧午後・記述式）",
        years: [
          { id: "r07a", label: "令和7年度 秋期 午前（科目A）", file: "data/it/ap/r07a.js" },
          { id: "r07a-pm", label: "令和7年度 秋期 午後（科目B・記述式）", file: "data/it/ap/r07a_pm.js" },
          { id: "r07h", label: "令和7年度 春期 午前（科目A）", file: "data/it/ap/r07h.js" },
          { id: "r07h-pm", label: "令和7年度 春期 午後（科目B・記述式）", file: "data/it/ap/r07h_pm.js" },
          { id: "r06a", label: "令和6年度 秋期 午前（科目A）", file: "data/it/ap/r06a.js" },
          { id: "r06a-pm", label: "令和6年度 秋期 午後（科目B・記述式）", file: "data/it/ap/r06a_pm.js" },
          { id: "r06h", label: "令和6年度 春期 午前（科目A）", file: "data/it/ap/r06h.js" },
          { id: "r06h-pm", label: "令和6年度 春期 午後（科目B・記述式）", file: "data/it/ap/r06h_pm.js" },
          { id: "r05a", label: "令和5年度 秋期 午前", file: "data/it/ap/r05a.js" },
          { id: "r05a-pm", label: "令和5年度 秋期 午後（記述式）", file: "data/it/ap/r05a_pm.js" },
          { id: "r05h", label: "令和5年度 春期 午前", file: "data/it/ap/r05h.js" },
          { id: "r05h-pm", label: "令和5年度 春期 午後（記述式）", file: "data/it/ap/r05h_pm.js" },
          { id: "r04a", label: "令和4年度 秋期 午前", file: "data/it/ap/r04a.js" },
          { id: "r04a-pm", label: "令和4年度 秋期 午後（記述式）", file: "data/it/ap/r04a_pm.js" },
          { id: "r04h", label: "令和4年度 春期 午前", file: "data/it/ap/r04h.js" },
          { id: "r04h-pm", label: "令和4年度 春期 午後（記述式）", file: "data/it/ap/r04h_pm.js" },
          { id: "r03a-pm", label: "令和3年度 秋期 午後（記述式）", file: "data/it/ap/r03a_pm.js" },
          { id: "r03h-pm", label: "令和3年度 春期 午後（記述式）", file: "data/it/ap/r03h_pm.js" }
        ]
      }
    ]
  },
  {
    id: "en",
    group: "資格試験",
    name: "英語",
    description: "英検・TOEIC などの英語の試験",
    exams: [
      {
        id: "eiken",
        name: "英検",
        description: "日本英語検定協会の実用英語技能検定",
        years: []
      },
      {
        id: "toeic",
        name: "TOEIC",
        description: "ETS が実施する英語コミュニケーション能力テスト（L&R）",
        years: []
      }
    ]
  },
  {
    id: "elec",
    group: "資格試験",
    name: "電気・電子",
    description: "電気主任技術者試験など電気・電子の試験",
    exams: [
      {
        id: "denken3",
        name: "第三種電気主任技術者試験",
        description: "電験三種。理論・電力・機械・法規の4科目からなる国家試験",
        years: []
      }
    ]
  },
  {
    id: "math",
    group: "大学試験",
    name: "数学",
    description: "問題を見て最終的な答えを入力（途中式は採点しません）",
    kind: "subject",
    exams: [
      { id: "calculus", name: "微分・積分", description: "関数の微分・積分の計算", file: "data/math/calculus.js" },
      { id: "complex", name: "複素解析学", description: "複素関数・留数・複素積分" },
      { id: "linalg", name: "線形代数", description: "固有値・固有ベクトル・対角化・行列の n 乗・2次形式（重点）、行列・行列式・ベクトル空間", file: "data/math/linalg.js" },
      { id: "ode", name: "微分方程式", description: "常微分方程式の解法" },
      { id: "infomath", name: "情報数学", description: "集合と論理・写像・2項関係・順序集合と束・同値関係", file: "data/math/infomath.js" }
    ]
  },
  {
    id: "physics",
    group: "大学試験",
    name: "物理学",
    description: "問題を見て最終的な答えを入力（途中式は採点しません）",
    kind: "subject",
    exams: [
      { id: "mechanics", name: "力学", description: "運動学・運動方程式・エネルギー・運動量と衝突・円運動と単振動・万有引力・剛体（応用問題つき）", file: "data/physics/mechanics.js" },
      { id: "thermo", name: "熱力学", description: "状態方程式・熱力学第一・第二法則・エントロピー" },
      { id: "em", name: "電磁気学", description: "静電場（クーロンの法則・電場・ガウスの法則・電位・静電容量）の練習問題", file: "data/physics/em.js" },
      { id: "elec", name: "電気・電子", description: "電気回路・交流・電子回路・半導体" }
    ]
  },
  {
    id: "info",
    group: "大学試験",
    name: "情報",
    description: "問題を見て答えを入力（最終的な答えだけを採点します）",
    kind: "subject",
    exams: [
      { id: "algorithm", name: "アルゴリズム", description: "探索・整列・計算量・データ構造" },
      { id: "c", name: "C言語", description: "printf・入力・演算・条件分岐・繰り返し・配列・文字列（出力予測・穴埋め・意味選択・コード記述）", file: "data/info/c.js" },
      { id: "python", name: "Python", description: "Python のプログラムの実行結果・文法" },
      { id: "java", name: "Java", description: "Java のプログラムの実行結果・文法" },
      { id: "html", name: "HTML", description: "HTML のタグ・要素・属性" }
    ]
  },
  {
    id: "lang",
    group: "大学試験",
    name: "外国語",
    description: "問題を見て答えを入力（最終的な答えだけを採点します）",
    kind: "subject",
    exams: [
      { id: "chinese", name: "中国語", description: "発音・文法・語彙・翻訳" }
    ]
  },
  {
    id: "japanese",
    group: "大学試験",
    name: "国語",
    description: "問題を見て答えを入力（最終的な答えだけを採点します）",
    kind: "subject",
    exams: [
      { id: "expression", name: "日本語表現法", description: "敬語・文章表現・語彙" }
    ]
  },
  {
    id: "social",
    group: "大学試験",
    name: "社会学",
    description: "問題を見て答えを入力（最終的な答えだけを採点します）",
    kind: "subject",
    exams: [
      { id: "economics", name: "経済学", description: "ミクロ経済学・マクロ経済学" },
      { id: "law", name: "法学", description: "憲法・民法・法学の基礎" }
    ]
  },
  {
    id: "hobby-social",
    group: "趣味試験",
    name: "社会",
    description: "趣味で楽しむ社会の問題（地理など）。問題を見て答えを入力・選択",
    kind: "subject",
    exams: [
      { id: "geography", name: "地理", description: "国旗（国旗を見て国名を答える・国名から国旗を選ぶ）・首都（国名と首都を答える・選ぶ）・国の位置（地図の国を答える・地図から選ぶ）", file: "data/hobby/geography.js" }
    ]
  }
];

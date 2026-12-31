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
      },
      {
        id: "sc",
        name: "情報処理安全確保支援士試験",
        description: "サイバーセキュリティの専門知識・技能を問う国家試験（登録セキスペ）",
        years: []
      },
      {
        id: "nw",
        name: "ネットワークスペシャリスト試験",
        description: "ネットワークの設計・構築・運用の専門知識を問う国家試験",
        years: []
      },
      {
        id: "db",
        name: "データベーススペシャリスト試験",
        description: "データベースの設計・構築・運用の専門知識を問う国家試験",
        years: []
      },
      {
        id: "st",
        name: "ITストラテジスト試験",
        description: "ITを活用した経営戦略・事業企画の専門知識を問う国家試験",
        years: []
      }
    ]
  },
  {
    id: "ai",
    group: "資格試験",
    name: "AI・データサイエンス系",
    description: "G検定・E資格・統計検定など、AI とデータ分析の試験",
    exams: [
      {
        id: "g",
        name: "G検定",
        description: "日本ディープラーニング協会（JDLA）の検定。AI・ディープラーニングを事業に活用するための知識を問う",
        years: []
      },
      {
        id: "e",
        name: "E資格",
        description: "日本ディープラーニング協会（JDLA）の資格。ディープラーニングの理論と実装の力を問う",
        years: []
      },
      {
        id: "toukei3",
        name: "統計検定3級",
        description: "データの整理・確率・推定と検定の初歩など、統計の基礎を問う検定",
        years: []
      },
      {
        id: "toukei2",
        name: "統計検定2級",
        description: "大学基礎レベルの統計学（確率分布・推定・検定・回帰分析など）を問う検定",
        years: []
      },
      {
        id: "toukei-p1",
        name: "統計検定準1級",
        description: "2級の内容を発展させ、多変量解析・時系列解析などの統計手法を実際の問題に使う力を問う検定",
        years: []
      },
      {
        id: "ds",
        name: "データサイエンティスト検定",
        description: "データサイエンティスト協会の検定（リテラシーレベル）。データサイエンス・データエンジニアリング・ビジネスの基礎を問う",
        years: []
      }
    ]
  },
  {
    id: "science",
    group: "資格試験",
    name: "数学・科学系",
    description: "数学検定・統計検定・物理検定・化学検定・気象予報士など、数学と理科の試験",
    exams: [
      {
        id: "suken2",
        name: "実用数学技能検定2級",
        description: "日本数学検定協会の検定（数検2級）。高校2年程度（数学Ⅱ・B など）の計算技能と数理技能を問う",
        years: []
      },
      {
        id: "toukei",
        name: "統計検定",
        description: "統計に関する知識と活用力を問う検定（4級〜1級など）",
        years: []
      },
      {
        id: "butsuri",
        name: "物理検定",
        description: "高校物理を中心に、物理の知識と考え方を問う検定",
        years: []
      },
      {
        id: "kagaku",
        name: "化学検定",
        description: "高校化学を中心に、化学の知識と考え方を問う検定",
        years: []
      },
      {
        id: "kisho",
        name: "気象予報士",
        description: "天気の予報に必要な国家資格。学科試験（一般知識・専門知識）と実技試験からなる",
        years: []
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
      { id: "complex", name: "複素解析学", description: "複素数・n 乗根・極限・正則関数・初等関数・cos z = b 型の方程式・複素積分・コーシーの定理と積分表示（応用問題つき）", file: "data/math/complex.js" },
      { id: "linalg", name: "線形代数", description: "固有値・固有ベクトル・対角化・行列の n 乗・2次形式（重点）、行列・行列式・ベクトル空間", file: "data/math/linalg.js" },
      { id: "ode", name: "微分方程式", description: "常微分方程式の解法" },
      { id: "infomath", name: "情報数学", description: "集合と論理・写像・2項関係・順序集合と束・同値関係・商集合と剰余類・有限集合の要素の個数（応用問題つき）", file: "data/math/infomath.js" }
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
      { id: "em", name: "電磁気学（静電場）", description: "静電場（クーロンの法則・電場・ガウスの法則・電位・静電容量）の練習問題", file: "data/physics/em.js" },
      { id: "magnet", name: "電磁気学（静磁場）", description: "静磁場（電流と抵抗・直線電流の磁場・ローレンツ力・ビオ・サバールの法則・アンペールの法則）の練習問題", file: "data/physics/magnet.js" },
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

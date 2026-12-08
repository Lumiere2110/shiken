// 情報 ／ C言語
// プログラミング演習1（第1回〜第9回・中間試験）のソースコードを参考にした問題。
// 環境は Visual Studio（scanf_s を使う）。分野ごとに次の 4 つの形式がある。
//   出力予測 … プログラムの実行結果を書く（match: "output"、行中の空白・タブの数は問わない）
//   穴埋め   … 空欄【A】に入るコードを書く（match: "code"、空白は問わない）
//   意味選択 … 指定した部分の意味を選ぶ（choices）
//   コード記述 … 課題のプログラムをすべて書く（match: "run"。書いたプログラムを実際に実行し、
//               tests の入力で期待どおりに表示されれば正解。rules はプログラムの書き方の条件）
// 値・文字列・選択肢の順番は解くたびに変わる。
(function () {
  "use strict";

  const C = String.raw; // C のソースをそのまま書く（\n などをエスケープしない）
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ff(x) { return x.toFixed(6); } // printf("%f") と同じ小数 6 桁

  // main 関数の中身（4 文字字下げ）からプログラム全体を作る
  function prog(body, pre) {
    return (pre ? pre + "\n" : "") + "#include <stdio.h>\n\nint main(void)\n{\n" +
      body.split("\n").map(function (l) { return l ? "    " + l : l; }).join("\n") + "\n\n    return 0;\n}";
  }

  const F_OUT = "出力予測", F_FILL = "穴埋め", F_CHOICE = "意味選択", F_CODE = "コード記述";
  function OUT(text, code, output, expl) {
    return { format: F_OUT, text: text + "\n実行したときに表示される内容をそのまま書け（改行も含める。タブは空白 1 つで書いてよい）。", code: code, answer: output, match: "output", multiline: true,
      rows: Math.max(3, output.split("\n").length + 1), explanation: expl };
  }
  function FILL(text, code, answers, expl) {
    return { format: F_FILL, text: text, code: code, answer: answers, answerDisplay: answers[0], match: "code", explanation: expl };
  }
  // opts[0] が正解。表示順はシャッフル
  function CHOICE(text, code, opts, expl) {
    const order = shuffle(opts.map(function (_, i) { return i; }));
    const labels = ["a", "b", "c", "d", "e"];
    const k = order.indexOf(0);
    return { format: F_CHOICE, text: text, code: code, choices: order.map(function (i) { return opts[i]; }), answer: labels[k], answerDisplay: labels[k] + "（" + opts[0] + "）", match: "set", explanation: expl };
  }
  // tests: [{ input: キーボードから入れる内容, expect: [表示に含まれる内容…], not: [表示されてはいけない内容], lines: 行のとおりに表示 }]
  function CODE(text, model, expl, tests, rules) {
    return { format: F_CODE, text: text, answer: model, match: "run", language: "c", tests: tests, rules: rules || [], multiline: true, explanation: expl };
  }
  function T(input, expect, not) { return { input: input === "" ? "" : [].concat(input).join("\n") + "\n", expect: [].concat(expect), not: not ? [].concat(not) : [] }; }
  const USE_ARRAY = { re: /\w\s*\[/, msg: "配列を使う" };

  const questions = [];
  // 形式（format）は種類ごとに 1 つ。科目ページで形式を選べるよう、登録時に 1 回作って調べておく
  function add(category, type, generate) { questions.push({ category: category, type: type, format: generate().format, generate: function () { return generate(); } }); }

  // =============================================================
  // printf と書式指定子（第1回・第2回）
  // =============================================================
  const CAT1 = "printfと書式指定子";
  add(CAT1, "printf の表示", function () {
    const parts = [];
    const pool = [
      function () { const a = rint(1, 999); return [C`printf("%d\n", ` + a + ");", a + "\n"]; },
      function () { const ch = pick("ABCKXYZ".split("")); return [C`printf("%c\n", '` + ch + "');", ch + "\n"]; },
      function () { const d = pick([1.5, 2.25, 10.5, 3.75, 0.125, 12.5]); return [C`printf("%f\n", ` + d + ");", ff(d) + "\n"]; },
      function () { const a = rint(1, 50), b = rint(1, 50); return [C`printf("%d+%d=%d\n", ` + a + ", " + b + ", " + a + " + " + b + ");", a + "+" + b + "=" + (a + b) + "\n"]; },
      function () { const w = shuffle(["1", "2", "3"]); return [C`printf("` + w.join(C`\t`) + C`\n");`, w.join("\t") + "\n"]; },
      function () { const w = pick(["Hello", "C言語", "abc"]); return ["printf(\"" + w + "\");", w]; },
      function () { const a = rint(10, 99); return [C`printf("%dは整数です。\n", ` + a + ");", a + "は整数です。\n"]; }
    ];
    const chosen = shuffle(pool).slice(0, 3).map(function (f) { return f(); });
    chosen.forEach(function (c) { parts.push(c); });
    const code = prog(parts.map(function (p) { return p[0]; }).join("\n"));
    return OUT("次のプログラムを実行する。", code, parts.map(function (p) { return p[1]; }).join("").replace(/\n?$/, "\n"),
      "%d は整数、%c は 1 文字、%f は小数（小数点以下 6 桁）を表示する。\\n で改行、\\t でタブ。\\n のない printf の後は同じ行に続けて表示される。");
  });
  add(CAT1, "8進数・16進数の表示", function () {
    const lines = [], outs = [];
    for (let k = 0; k < 3; k++) {
      const v = rint(5, 60);
      if (Math.random() < 0.5) { lines.push(C`printf("%d\n", 0x` + v.toString(16).toUpperCase() + ");"); }
      else { lines.push(C`printf("%d\n", 0` + v.toString(8) + ");"); }
      outs.push(v);
    }
    return OUT("次のプログラムを実行する。", prog(lines.join("\n")), outs.join("\n") + "\n",
      "0 で始まる数は 8 進数、0x で始まる数は 16 進数。%d で 10 進数に直して表示される（例: 024 = 2×8+4 = 20、0x14 = 1×16+4 = 20）。");
  });
  add(CAT1, "書式指定子", function () {
    const k = rint(0, 2);
    if (k === 0) { const a = rint(10, 999); return FILL("整数を表示したい。空欄【A】に入る書式指定子を答えよ。", prog(C`printf("【A】は整数です。\n", ` + a + ");"), ["%d", "%i"], "int（整数）は %d。"); }
    if (k === 1) { const ch = pick("ABCXYZ".split("")); return FILL("文字を表示したい。空欄【A】に入る書式指定子を答えよ。", prog(C`printf("【A】は文字です。\n", '` + ch + "');"), ["%c"], "char（1 文字）は %c。"); }
    const d = pick([10.5, 3.14, 2.5]);
    return FILL("小数を表示したい。空欄【A】に入る書式指定子を答えよ。", prog(C`printf("【A】は小数です。\n", ` + d + ");"), ["%f", "%lf"], "double（小数）の表示は %f。");
  });
  add(CAT1, "エスケープシーケンス", function () {
    const items = [
      [C`\n`, "改行する"], [C`\t`, "タブ（水平タブ）を入れる"], [C`\\`, "「\\」（円記号・バックスラッシュ）を 1 つ表示する"], [C`\"`, "「\"」（ダブルクォーテーション）を表示する"]
    ];
    const it = pick(items);
    const others = items.filter(function (x) { return x !== it; }).map(function (x) { return x[1]; });
    return CHOICE("printf の文字列の中に書く " + it[0] + " の意味として正しいものを選べ。", prog(C`printf("A` + it[0] + C`B\n");`),
      [it[1]].concat(others).concat(["文字列の終わりを表す"]).slice(0, 4), "エスケープシーケンス：\\n 改行、\\t タブ、\\\\ は \\ そのもの、\\\" は \" そのもの。");
  });
  add(CAT1, "文字を表示するプログラム", function () {
    const pairs = [["こんにちは", "さようなら"], ["おはよう", "またあした"], ["123", "C言語の練習"], ["Hello", "World"]];
    const p = pick(pairs);
    return CODE("画面に「" + p[0] + "」と表示して改行し、次の行に「" + p[1] + "」と表示して改行するプログラムを書け。",
      prog(C`printf("` + p[0] + C`\n");` + "\n" + C`printf("` + p[1] + C`\n");`), "printf で 1 行ずつ表示し、行の終わりに \\n を付ける。",
      [{ input: "", expect: [p[0], p[1]], lines: true }]);
  });

  // =============================================================
  // 変数と入力（第3回）
  // =============================================================
  const CAT2 = "変数と入力";
  add(CAT2, "scanf_s と getchar", function () {
    const k = rint(0, 3);
    if (k === 0) return FILL("キーボードから整数を読み込んで変数 num に入れたい。空欄【A】に入る記号を答えよ。", prog("int num;\n\n" + C`scanf_s("%d", 【A】num);` + "\n" + C`printf("%d\n", num);`), ["&"], "scanf_s には変数のアドレスを渡すので & を付ける。");
    if (k === 1) return FILL("キーボードから小数（double 型）を読み込みたい。空欄【A】に入る書式指定子を答えよ。", prog("double num;\n\n" + C`scanf_s("【A】", &num);` + "\n" + C`printf("%f\n", num);`), ["%lf"], "double を scanf_s で読み込むときは %lf。");
    if (k === 2) return FILL("キーボードから 1 文字を読み込んで変数 ch に入れたい。空欄【A】に入るコードを答えよ（関数を使う）。", prog("char ch;\n\nch = 【A】;\n" + C`printf("%c\n", ch);`), ["getchar()"], "getchar() はキーボードから 1 文字を読み込んで返す。");
    return FILL("int 型の変数を宣言したい。空欄【A】に入る型名を答えよ。", prog("【A】 num;\n\nnum = 25;\n" + C`printf("%d\n", num);`), ["int"], "整数の変数は int で宣言する。");
  });
  add(CAT2, "入力に関する意味", function () {
    const k = rint(0, 3);
    if (k === 0) return CHOICE("下のプログラムの &num の「&」の意味として正しいものを選べ。", prog("int num;\n\n" + C`scanf_s("%d", &num);`),
      ["変数 num のアドレス（置き場所）を scanf_s に渡す", "num の値を scanf_s に渡す", "「かつ（論理積）」を表す", "num を 0 にしてから読み込む"], "scanf_s は読み込んだ値を書き込む場所（アドレス）を必要とするので & を付ける。");
    if (k === 1) return CHOICE("下のプログラムの「%lf」の意味として正しいものを選べ。", prog("double num;\n\n" + C`scanf_s("%lf", &num);`),
      ["double 型の小数を読み込む", "int 型の整数を読み込む", "1 文字を読み込む", "文字列を読み込む"], "%lf は double 型を読み込む書式指定子。");
    if (k === 2) return CHOICE("下のプログラムの ch = getchar(); の意味として正しいものを選べ。", prog("char ch;\n\nch = getchar();"),
      ["キーボードから 1 文字を読み込み ch に入れる", "ch の文字を画面に表示する", "キーボードから整数を読み込む", "ch を空の文字にする"], "getchar() は 1 文字を読み込む関数。");
    return CHOICE("プログラムの先頭に書いた「#define _CRT_SECURE_NO_WARNINGS」の役割として正しいものを選べ。", "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>",
      ["Visual Studio で scanf などを使ったときの警告（エラー）を出さないようにする", "stdio.h を読み込む", "プログラムを高速にする", "定数 NUM を定義する"], "Visual Studio では scanf を使うと安全でないという警告が出るため、それを止める。");
  });
  add(CAT2, "入力した値の計算", function () {
    const a = rint(2, 20), b = rint(2, 20);
    const ops = shuffle([["a + b", a + b], ["a - b", a - b], ["a * b", a * b]]).slice(0, 2);
    const code = prog("int a, b;\n\n" + C`scanf_s("%d", &a);` + "\n" + C`scanf_s("%d", &b);` + "\n" + ops.map(function (o) { return C`printf("%d\n", ` + o[0] + ");"; }).join("\n"));
    return OUT("次のプログラムを実行し、キーボードから " + a + " と " + b + " をこの順に入力した。", code, ops.map(function (o) { return o[1]; }).join("\n") + "\n",
      "a = " + a + "、b = " + b + " として計算する。");
  });
  add(CAT2, "入力した値を表示するプログラム", function () {
    const k = rint(0, 1);
    const ages = [rint(10, 40), rint(41, 90)], dn = [rint(2, 50), rint(51, 999), rint(1, 30)];
    if (k === 0) return CODE("「あなたは何歳ですか？」と表示し、キーボードから整数（年齢）を入力させて、「あなたは○歳です。」（○は入力した数）と表示するプログラムを書け。",
      prog("int num;\n\n" + C`printf("あなたは何歳ですか？\n");` + "\n" + C`scanf_s("%d", &num);` + "\n" + C`printf("あなたは%d歳です。\n", num);`), "int の変数に scanf_s(\"%d\", &num) で読み込み、%d で表示する。",
      [T(ages[0], "あなたは" + ages[0] + "歳です。"), T(ages[1], "あなたは" + ages[1] + "歳です。")]);
    return CODE("キーボードから整数を 1 つ入力させ、その数の 2 倍の値を表示するプログラムを書け。",
      prog("int num;\n\n" + C`printf("整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &num);` + "\n" + C`printf("%d\n", num * 2);`), "読み込んだ値に 2 を掛けて %d で表示する。",
      [T(dn[0], String(dn[0] * 2)), T(dn[1], String(dn[1] * 2)), T(-dn[2], String(-dn[2] * 2))]);
  });

  // =============================================================
  // 演算と型変換（第4回）
  // =============================================================
  const CAT3 = "演算と型変換";
  add(CAT3, "整数の割り算と余り", function () {
    const a = rint(10, 99), b = pick([3, 6, 7, 9, 11, 12]);
    const lines = [
      [C`printf("%d\n", ` + a + " / " + b + ");", String(Math.trunc(a / b))],
      [C`printf("%d\n", ` + a + " % " + b + ");", String(a % b)],
      [C`printf("%f\n", ` + a + " / (double)" + b + ");", ff(a / b)],
      [C`printf("%f\n", (double)(` + a + " / " + b + "));", ff(Math.trunc(a / b))]
    ];
    const ch = shuffle(lines).slice(0, 3);
    return OUT("次のプログラムを実行する。", prog(ch.map(function (l) { return l[0]; }).join("\n")), ch.map(function (l) { return l[1]; }).join("\n") + "\n",
      "int どうしの / は小数点以下を切り捨てた商、% は余り。片方を (double) にすると小数の割り算。(double)(" + a + " / " + b + ") は先に整数の割り算をしてから double にする。");
  });
  add(CAT3, "代入演算子とインクリメント", function () {
    let x = rint(1, 9);
    const b = rint(2, 9), c = rint(2, 4), d = rint(1, 9), m = rint(3, 7);
    const code = prog("int x, y;\n\nx = " + x + ";\nx += " + b + ";\nx *= " + c + ";\nx -= " + d + ";\nx++;\ny = x % " + m + ";\n" + C`printf("%d\n", x);` + "\n" + C`printf("%d\n", y);`);
    x = ((x + b) * c - d) + 1;
    return OUT("次のプログラムを実行する。", code, x + "\n" + (x % m) + "\n",
      "x += b は x = x + b、x *= c は x = x * c、x -= d は x = x - d、x++ は x を 1 増やす。y は x を " + m + " で割った余り。");
  });
  add(CAT3, "型変換と代入演算子", function () {
    const k = rint(0, 1);
    if (k === 0) return FILL("5 科目の合計 sum（int 型）から平均を小数で表示したい。空欄【A】に入るコードを答えよ。",
      prog("int sum = 352;\n\n" + C`printf("%f\n", sum / 【A】5);`), ["(double)", "(float)", "(double )"], "int どうしの割り算は切り捨てられるので、(double) で小数にしてから割る。");
    const v = rint(2, 9);
    return FILL("x に " + v + " を足して x に入れたい（x = x + " + v + " と同じ）。空欄【A】に入る演算子を答えよ。",
      prog("int x = 10;\n\nx 【A】 " + v + ";\n" + C`printf("%d\n", x);`), ["+="], "複合代入演算子 += は「足して代入」。");
  });
  add(CAT3, "演算子の意味", function () {
    const k = rint(0, 3);
    if (k === 0) { const a = rint(20, 50), b = rint(3, 9); return CHOICE("式 " + a + " % " + b + " の値として正しいものを選べ。", null,
      [String(a % b) + "（" + a + " を " + b + " で割った余り）", String(Math.trunc(a / b)) + "（商）", String((a / b).toFixed(2)), String(a * b)], "% は割り算の余りを求める演算子。"); }
    if (k === 1) { const a = pick([5, 7, 9, 11]); return CHOICE("int 型どうしの式 " + a + " / 2 の値として正しいものを選べ。", null,
      [String(Math.trunc(a / 2)) + "（小数点以下は切り捨て）", String(a / 2), String(Math.trunc(a / 2) + 1) + "（四捨五入）", "コンパイルエラーになる"], "int どうしの割り算の結果は int で、小数点以下は切り捨てられる。"); }
    if (k === 2) return CHOICE("下のプログラムの num++; の意味として正しいものを選べ。", prog("int num = 5;\n\nnum++;"),
      ["num の値を 1 増やす", "num の値を 2 倍にする", "num に 0 を代入する", "num の値を表示する"], "++ はインクリメント演算子（1 増やす）。");
    return CHOICE("下のプログラムの sum += num; の意味として正しいものを選べ。", prog("int sum = 0, num = 3;\n\nsum += num;"),
      ["sum に num を足した値を sum に入れる", "num に sum を足した値を num に入れる", "sum と num が等しいか調べる", "sum を num 倍する"], "sum += num は sum = sum + num と同じ。");
  });
  add(CAT3, "計算するプログラム", function () {
    const k = rint(0, 1);
    const hw = [rint(2, 20), rint(2, 20), 2 * rint(1, 10) + 1, 2 * rint(1, 10) + 1], sq = [rint(2, 30), rint(31, 99)];
    if (k === 0) return CODE("三角形の高さと底辺を整数でキーボードから入力させ、三角形の面積を小数（%f）で表示するプログラムを書け。",
      prog("int h, w;\n\n" + C`printf("三角形の高さを入力してください。\n");` + "\n" + C`scanf_s("%d", &h);` + "\n" + C`printf("三角形の底辺を入力してください。\n");` + "\n" + C`scanf_s("%d", &w);` + "\n" + C`printf("三角形の面積は%fです。\n", h * w / (double)2);`),
      "面積 = 高さ × 底辺 ÷ 2。int どうしだと切り捨てられるので (double) を使う。",
      [T([hw[0], hw[1]], ff(hw[0] * hw[1] / 2)), T([hw[2], hw[3]], ff(hw[2] * hw[3] / 2))]);
    return CODE("正方形の辺の長さを整数でキーボードから入力させ、正方形の面積を表示するプログラムを書け。",
      prog("int num;\n\n" + C`printf("正方形の辺の長さを入力してください。\n");` + "\n" + C`scanf_s("%d", &num);` + "\n" + C`printf("正方形の面積は%dです。\n", num * num);`), "面積 = 辺 × 辺。",
      [T(sq[0], String(sq[0] * sq[0])), T(sq[1], String(sq[1] * sq[1]))]);
  });

  // =============================================================
  // 条件分岐（第5回）
  // =============================================================
  const CAT4 = "条件分岐";
  add(CAT4, "if - else if の実行", function () {
    const sc = rint(0, 100), t = [80, 60, 40];
    const g = sc >= t[0] ? "A" : sc >= t[1] ? "B" : sc >= t[2] ? "C" : "D";
    const code = prog("int score;\n\n" + C`scanf_s("%d", &score);` + "\nif (score >= 80) {\n    " + C`printf("A\n");` + "\n}\nelse if (score >= 60) {\n    " + C`printf("B\n");` +
      "\n}\nelse if (score >= 40) {\n    " + C`printf("C\n");` + "\n}\nelse {\n    " + C`printf("D\n");` + "\n}");
    return OUT("次のプログラムを実行し、キーボードから " + sc + " を入力した。", code, g + "\n", "上の条件から順に調べ、最初に成り立ったところだけを実行する。");
  });
  add(CAT4, "switch 文と break", function () {
    const n = rint(1, 4), noBreak = rint(1, 3);
    const words = ["", "one", "two", "three"];
    let body = "switch (n) {\n";
    for (let c = 1; c <= 3; c++) body += "case " + c + ":\n    " + C`printf("` + words[c] + C`\n");` + "\n" + (c === noBreak ? "" : "    break;\n");
    body += "default:\n    " + C`printf("other\n");` + "\n    break;\n}";
    let out = "", started = false;
    for (let c = 1; c <= 4; c++) {
      if (!started && (c === n || (c === 4 && n > 3))) started = true;
      if (started) { out += (c === 4 ? "other" : words[c]) + "\n"; if (c === 4 || c !== noBreak) break; }
    }
    return OUT("次のプログラムを実行し、キーボードから " + n + " を入力した。", prog("int n;\n\n" + C`scanf_s("%d", &n);` + "\n" + body), out,
      "case " + noBreak + " には break がないので、そこから下の case も続けて実行される（フォールスルー）。どの case にも当てはまらなければ default を実行する。");
  });
  add(CAT4, "論理演算子 && と ||", function () {
    const a = rint(-5, 5), b = rint(-5, 5);
    const out = (a > 0 && b > 0) ? "both" : (a > 0 || b > 0) ? "one" : "none";
    const code = prog("int a = " + a + ", b = " + b + ";\n\nif (a > 0 && b > 0) {\n    " + C`printf("both\n");` + "\n}\nelse if (a > 0 || b > 0) {\n    " + C`printf("one\n");` + "\n}\nelse {\n    " + C`printf("none\n");` + "\n}");
    return OUT("次のプログラムを実行する。", code, out + "\n", "&& は「かつ」（両方成り立つ）、|| は「または」（どちらかが成り立つ）。");
  });
  add(CAT4, "条件式", function () {
    const k = rint(0, 3);
    if (k === 0) return FILL("num が偶数かどうかを判定したい。空欄【A】に入る演算子を答えよ。", prog("int num = 8;\n\nif (num % 2 【A】 0) {\n    " + C`printf("偶数です。\n");` + "\n}"), ["=="], "等しいかどうかは ==（= は代入）。");
    if (k === 1) return FILL("res が 0 以上 10 以下のときに「正解です。」と表示したい。空欄【A】に入る演算子を答えよ。", prog("int res = 7;\n\nif (res >= 0 【A】 res <= 10) {\n    " + C`printf("正解です。\n");` + "\n}"), ["&&"], "「かつ」は &&。");
    if (k === 2) return FILL("res が 'A' または 'B' のときに「正解です。」と表示したい。空欄【A】に入る演算子を答えよ。", prog("char res = 'B';\n\nif (res == 'A' 【A】 res == 'B') {\n    " + C`printf("正解です。\n");` + "\n}"), ["||"], "「または」は ||。");
    return FILL("case 1 の処理が終わったら switch 文を抜けたい。空欄【A】に入る文を答えよ。", prog("int n = 1;\n\nswitch (n) {\ncase 1:\n    " + C`printf("one\n");` + "\n    【A】;\ncase 2:\n    " + C`printf("two\n");` + "\n    break;\n}"), ["break"], "break で switch 文を抜ける。書かないと次の case も実行される。");
  });
  add(CAT4, "条件分岐の意味", function () {
    const k = rint(0, 3);
    if (k === 0) return CHOICE("条件 (res >= 0 && res <= 10) の意味として正しいものを選べ。", null,
      ["res が 0 以上 10 以下", "res が 0 以上または 10 以下", "res が 0 未満または 10 より大きい", "res が 0 か 10"], "&& は両方の条件が成り立つとき。");
    if (k === 1) return CHOICE("switch 文の default: の意味として正しいものを選べ。", null,
      ["どの case にも当てはまらないときに実行する", "最初に必ず実行する", "switch 文を終了する", "case 0 と同じ"], "default はどの case とも一致しないときの処理。");
    if (k === 2) return CHOICE("if (num = 5) と書いた場合について正しいものを選べ。", null,
      ["num に 5 が代入され、条件はいつも真になる（比較には == を使う）", "num が 5 のときだけ真になる", "コンパイルエラーになり実行できない", "num が 5 でないときだけ真になる"], "= は代入。代入した値 5 は 0 でないので真として扱われる。");
    return CHOICE("num % 2 == 1 が真になるのはどんなときか。", null,
      ["num が奇数のとき（正の数の場合）", "num が偶数のとき", "num が 2 のとき", "num が 1 のときだけ"], "2 で割った余りが 1 なら奇数。");
  });
  add(CAT4, "条件分岐のプログラム", function () {
    const k = rint(0, 2);
    const oe = [2 * rint(1, 49) + 1, 2 * rint(1, 49)], ab = [rint(1, 99), rint(51, 99), rint(1, 50)];
    if (k === 0) return CODE("キーボードから整数を入力させ、奇数なら「○は奇数です。」、偶数なら「○は偶数です。」（○は入力した数）と表示するプログラムを書け。",
      prog("int num;\n\n" + C`printf("整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &num);` + "\nif (num % 2 == 1) {\n    " + C`printf("%dは奇数です。\n", num);` + "\n}\nelse {\n    " + C`printf("%dは偶数です。\n", num);` + "\n}"), "2 で割った余りで判定する（負の数は考えなくてよい）。",
      [T(oe[0], oe[0] + "は奇数です。", "偶数"), T(oe[1], oe[1] + "は偶数です。", "奇数")]);
    if (k === 1) return CODE("キーボードから 0 から 10 までの整数を入力させ、範囲内なら「正解です。」、範囲外なら「間違いです。」と表示するプログラムを書け。",
      prog("int res;\n\n" + C`printf("0から10までの整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &res);` + "\nif (res >= 0 && res <= 10) {\n    " + C`printf("正解です。\n");` + "\n}\nelse {\n    " + C`printf("間違いです。\n");` + "\n}"), "0 以上かつ 10 以下を && で書く。",
      [T(rint(1, 9), "正解です。", "間違い"), T(0, "正解です。", "間違い"), T(10, "正解です。", "間違い"), T(rint(11, 30), "間違いです。", "正解です。"), T(-rint(1, 5), "間違いです。", "正解です。")]);
    return CODE("キーボードから 2 つの整数を入力させ、同じなら「2つの数は同じ値です。」、違えば大きいほうの数を「大きいのは○です。」と表示するプログラムを書け。",
      prog("int a, b;\n\n" + C`printf("2つの整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &a);` + "\n" + C`scanf_s("%d", &b);` + "\nif (a == b) {\n    " + C`printf("2つの数は同じ値です。\n");` + "\n}\nelse if (a > b) {\n    " + C`printf("大きいのは%dです。\n", a);` + "\n}\nelse {\n    " + C`printf("大きいのは%dです。\n", b);` + "\n}"), "等しいか、どちらが大きいかで 3 通りに分ける。",
      [T([ab[0], ab[0]], "2つの数は同じ値です。", "大きいのは"), T([ab[1], ab[2]], "大きいのは" + ab[1] + "です。", ["同じ値", "大きいのは" + ab[2]]), T([ab[2], ab[1]], "大きいのは" + ab[1] + "です。", ["同じ値", "大きいのは" + ab[2]])]);
  });

  // =============================================================
  // 繰り返し（第6回・中間試験）
  // =============================================================
  const CAT5 = "繰り返し";
  add(CAT5, "for 文の実行", function () {
    if (Math.random() < 0.5) {
      const s = rint(1, 5), st = rint(1, 3), e = s + st * rint(3, 5) + rint(0, st - 1);
      const vals = []; for (let i = s; i <= e; i += st) vals.push(i);
      return OUT("次のプログラムを実行する。", prog("int i;\n\nfor (i = " + s + "; i <= " + e + "; i += " + st + ") {\n    " + C`printf("%d ", i);` + "\n}\n" + C`printf("\n");`), vals.join(" ") + "\n",
        "i = " + s + " から始めて、i <= " + e + " の間、i を " + st + " ずつ増やしながら表示する。");
    }
    const n = rint(4, 10); let sum = 0; for (let i = 1; i <= n; i++) sum += i;
    return OUT("次のプログラムを実行する。", prog("int i, sum = 0;\n\nfor (i = 1; i <= " + n + "; i++) {\n    sum += i;\n}\n" + C`printf("%d\n", sum);`), sum + "\n", "1 から " + n + " までの和。");
  });
  add(CAT5, "while 文（桁の逆順・素因数分解）", function () {
    if (Math.random() < 0.5) {
      const num = rint(1000, 9999);
      const out = String(num).split("").reverse().join("");
      return OUT("次のプログラム（中間試験の問題4）を実行し、キーボードから " + num + " を入力した。", prog("int num;\nint i;\n\n" + C`scanf_s("%d", &num);` + "\nfor (i = 0; i < 4; i++) {\n    " + C`printf("%d", num % 10);` + "\n    num = num / 10;\n}\n" + C`printf("\n");`), out + "\n",
        "num % 10 で一の位を取り出して表示し、num / 10 で一の位を消す。これを 4 回くり返すと逆順になる。");
    }
    let n = pick([12, 18, 20, 24, 28, 30, 36, 42, 45, 50, 60, 63, 72, 84, 90, 100]); const orig = n;
    const fs = []; let d = 2; while (n > 1) { if (n % d === 0) { fs.push(d); n /= d; } else d++; }
    return OUT("次のプログラム（中間試験の問題5）を実行し、キーボードから " + orig + " を入力した。", prog("int num;\nint d;\n\n" + C`scanf_s("%d", &num);` + "\nd = 2;\nwhile (num > 1) {\n    if (num % d == 0) {\n        " + C`printf("%d", d);` + "\n        num = num / d;\n        if (num > 1) {\n            " + C`printf(" ");` + "\n        }\n    }\n    else {\n        d++;\n    }\n}\n" + C`printf("\n");`),
      fs.join(" ") + "\n", "割り切れる間は d で割って d を表示し、割り切れなくなったら d を 1 増やす（素因数分解）。");
  });
  add(CAT5, "do-while 文の実行", function () {
    if (Math.random() < 0.5) {
      const ins = []; for (let k = 0; k < rint(2, 4); k++) ins.push(rint(10, 90)); ins.push(0);
      return OUT("次のプログラムを実行し、キーボードから " + ins.join("、") + " をこの順に入力した。", prog("int num, sum;\n\nnum = 0;\nsum = 0;\ndo {\n    " + C`scanf_s("%d", &num);` + "\n    sum += num;\n} while (num != 0);\n" + C`printf("合計は%dです。\n", sum);`),
        "合計は" + ins.reduce(function (a, b) { return a + b; }, 0) + "です。\n", "0 が入力されるまで読み込んで足し続ける。最後の 0 も足すが値は変わらない。");
    }
    const i0 = rint(5, 9), n = rint(1, 4);
    return OUT("次のプログラムを実行する。", prog("int i = " + i0 + ";\n\ndo {\n    " + C`printf("%d\n", i);` + "\n    i++;\n} while (i < " + n + ");"), i0 + "\n",
      "do-while 文は条件を後で調べるので、最初の 1 回は条件に関係なく必ず実行される。");
  });
  add(CAT5, "繰り返しの条件", function () {
    const k = rint(0, 2);
    if (k === 0) return FILL("1 から n までの合計を求めたい（n も含める）。空欄【A】に入る条件式を答えよ。", prog("int i, n = 10, sum = 0;\n\nfor (i = 1; 【A】; i++) {\n    sum += i;\n}\n" + C`printf("%d\n", sum);`),
      ["i <= n", "i < n + 1", "n >= i", "i < n+1", "i<=n"], "n も含めるので i <= n。");
    if (k === 1) return FILL("0 が入力されるまで点数を読み込んで合計したい。空欄【A】に入る演算子を答えよ。", prog("int num, sum = 0;\n\ndo {\n    " + C`scanf_s("%d", &num);` + "\n    sum += num;\n} while (num 【A】 0);"), ["!="], "num が 0 でない間くり返すので !=（等しくない）。");
    return FILL("num が i で割り切れたらすぐに for 文を抜けたい（素数判定）。空欄【A】に入る文を答えよ。", prog("int num = 91, i;\n\nfor (i = 2; i < num; i++) {\n    if (num % i == 0) {\n        【A】;\n    }\n}"), ["break"], "break でループを途中で抜ける。");
  });
  add(CAT5, "繰り返しの意味", function () {
    const k = rint(0, 3);
    if (k === 0) return CHOICE("下の素数判定のプログラムで、ループのあとの if (i == num) が真になるのはどんなときか。", prog("for (i = 2; i < num; i++) {\n    if (num % i == 0) {\n        break;\n    }\n}\nif (i == num) {\n    " + C`printf("%dは素数です。\n", num);` + "\n}"),
      ["2 から num-1 のどの数でも割り切れず、break せずにループが最後まで回ったとき", "num が 2 で割り切れたとき", "break でループを抜けたとき", "num が偶数のとき"], "break しなければ i は num まで増えて終わる。割り切れる数があると途中で break し、i < num のまま。");
    if (k === 1) return CHOICE("do-while 文と while 文の違いとして正しいものを選べ。", null,
      ["do-while 文は条件を後で調べるので、中身を少なくとも 1 回は実行する", "do-while 文は条件が偽の間くり返す", "while 文は中身を必ず 1 回は実行する", "違いはない"], "do { ... } while (条件); は実行してから条件を調べる。");
    if (k === 2) return CHOICE("for (i = 0; i < 5; i++) の中身は何回実行されるか。", null, ["5 回", "4 回", "6 回", "無限に続く"], "i = 0, 1, 2, 3, 4 の 5 回。");
    return CHOICE("for (i = 1; i <= 10; i--) と書いた場合について正しいものを選べ。", null,
      ["i が減り続けて i <= 10 がずっと真なので、終わらない（無限ループ）", "10 回実行される", "1 回も実行されない", "コンパイルエラーになる"], "i-- だと i は 1, 0, -1, … と減るので条件が偽にならない。");
  });
  add(CAT5, "繰り返しのプログラム", function () {
    const k = rint(0, 2);
    const sn = [rint(5, 20), rint(50, 100)], pr = [pick([7, 13, 29, 31, 53, 97]), pick([9, 15, 21, 49, 51, 91])], sc = [rint(1, 100), rint(1, 100), rint(1, 100)];
    if (k === 0) return CODE("キーボードから正の整数 n を入力させ、1 から n までの合計を表示するプログラムを書け。",
      prog("int n, i, sum = 0;\n\n" + C`printf("正の整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &n);` + "\nfor (i = 1; i <= n; i++) {\n    sum += i;\n}\n" + C`printf("合計は%dです。\n", sum);`), "for 文で 1 から n まで足していく。",
      [T(sn[0], String(sn[0] * (sn[0] + 1) / 2)), T(sn[1], String(sn[1] * (sn[1] + 1) / 2)), T(1, "1")]);
    if (k === 1) return CODE("キーボードから 2 以上の整数を入力させ、素数なら「○は素数です。」、そうでなければ「○は素数ではありません。」と表示するプログラムを書け。",
      prog("int num, i;\n\n" + C`printf("2以上の整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &num);` + "\nfor (i = 2; i < num; i++) {\n    if (num % i == 0) {\n        break;\n    }\n}\nif (i == num) {\n    " + C`printf("%dは素数です。\n", num);` + "\n}\nelse {\n    " + C`printf("%dは素数ではありません。\n", num);` + "\n}"), "2 から num-1 で割り切れるか調べ、割り切れたら break。",
      [T(pr[0], pr[0] + "は素数です。", "ではありません"), T(pr[1], pr[1] + "は素数ではありません。", pr[1] + "は素数です。"), T(2, "2は素数です。", "ではありません")]);
    return CODE("テストの点数を 0 が入力されるまで何回でも入力させ、その合計点を表示するプログラムを書け（do-while 文を使うこと）。",
      prog("int num, sum;\n\nnum = 0;\nsum = 0;\n" + C`printf("テストの点数を入力してください。(0で終了)\n");` + "\ndo {\n    " + C`scanf_s("%d", &num);` + "\n    sum += num;\n} while (num != 0);\n" + C`printf("テストの合計点は%dです。\n", sum);`), "do { 読み込む; 足す; } while (num != 0);",
      [T(sc.concat([0]), String(sc.reduce(function (x, y) { return x + y; }, 0))), T([0], "0")], [{ re: /\bdo\b[\s\S]*\bwhile\b/, msg: "do-while 文を使う" }]);
  });

  // =============================================================
  // 多重ループ（第7回・中間試験）
  // =============================================================
  const CAT6 = "多重ループ";
  add(CAT6, "* の図形", function () {
    const n = rint(3, 6), k = rint(0, 2);
    let code, out = "";
    if (k === 0) {
      code = prog("int i, j;\n\nfor (i = 1; i <= " + n + "; i++) {\n    for (j = 1; j <= i; j++) {\n        " + C`printf("*");` + "\n    }\n    " + C`printf("\n");` + "\n}");
      for (let i = 1; i <= n; i++) out += "*".repeat(i) + "\n";
    } else if (k === 1) {
      code = prog("int i, j;\n\nfor (i = " + n + "; i >= 1; i--) {\n    for (j = 1; j <= i; j++) {\n        " + C`printf("*");` + "\n    }\n    " + C`printf("\n");` + "\n}");
      for (let i = n; i >= 1; i--) out += "*".repeat(i) + "\n";
    } else {
      code = prog("int i, j;\n\nfor (i = 1; i <= " + n + "; i++) {\n    for (j = 1; j <= " + n + " - i; j++) {\n        " + C`printf(" ");` + "\n    }\n    for (j = 1; j <= i; j++) {\n        " + C`printf("*");` + "\n    }\n    " + C`printf("\n");` + "\n}");
      for (let i = 1; i <= n; i++) out += " ".repeat(n - i) + "*".repeat(i) + "\n";
    }
    return OUT("次のプログラムを実行する。", code, out, "外側のループが行、内側のループがその行に表示する文字の数を決める。行の始めの空白の数も正確に書くこと。");
  });
  add(CAT6, "掛け算の表", function () {
    const n = rint(2, 4), m = rint(2, 5);
    let out = ""; for (let i = 1; i <= n; i++) { const row = []; for (let j = 1; j <= m; j++) row.push(i * j); out += row.join("\t") + "\t\n"; }
    return OUT("次のプログラム（中間試験の問題2）を実行し、n に " + n + "、m に " + m + " を入力した。", prog("int n, m;\nint i, j;\n\n" + C`scanf_s("%d%d", &n, &m);` + "\nfor (i = 1; i <= n; i++) {\n    for (j = 1; j <= m; j++) {\n        " + C`printf("%d\t", i * j);` + "\n    }\n    " + C`printf("\n");` + "\n}"), out,
      "i 行目には i×1, i×2, …, i×m がタブ区切りで並ぶ。");
  });
  add(CAT6, "多重ループの穴埋め", function () {
    const k = rint(0, 1);
    if (k === 0) return FILL("1 行目に *、2 行目に **、… と i 行目に i 個の * を表示したい。空欄【A】に入るものを答えよ。", prog("int i, j;\n\nfor (i = 1; i <= 5; i++) {\n    for (j = 1; j <= 【A】; j++) {\n        " + C`printf("*");` + "\n    }\n    " + C`printf("\n");` + "\n}"), ["i"], "i 行目に i 個なので、内側のループは j = 1 から i まで。");
    return FILL("九九の表を表示したい。空欄【A】に入る式を答えよ。", prog("int i, j;\n\nfor (i = 1; i <= 9; i++) {\n    for (j = 1; j <= 9; j++) {\n        " + C`printf("%d\t", 【A】);` + "\n    }\n    " + C`printf("\n");` + "\n}"), ["i * j", "j * i", "i*j", "j*i"], "i の段の j 番目は i × j。");
  });
  add(CAT6, "多重ループの意味", function () {
    const k = rint(0, 1);
    if (k === 0) return CHOICE("下の九九のプログラムで、外側のループの中にある printf(\"\\n\"); の役割として正しいものを選べ。", prog("for (i = 1; i <= 9; i++) {\n    for (j = 1; j <= 9; j++) {\n        " + C`printf("%d\t", i * j);` + "\n    }\n    " + C`printf("\n");` + "\n}"),
      ["1 つの段（1 行分）を表示し終えたら改行する", "数と数の間を空ける", "プログラムを終了する", "九九の答えを計算する"], "内側のループで 1 行分を表示し、その後で改行する。");
    let a, b;
    do { a = rint(3, 6); b = rint(2, 5); } while (a === b || a * b === a + b);
    return CHOICE("下のプログラムで printf(\"*\"); は全部で何回実行されるか。", prog("for (i = 1; i <= " + a + "; i++) {\n    for (j = 1; j <= " + b + "; j++) {\n        " + C`printf("*");` + "\n    }\n}"),
      [String(a * b) + " 回", String(a + b) + " 回", String(a) + " 回", String(b) + " 回"], "外側 " + a + " 回 × 内側 " + b + " 回。");
  });
  add(CAT6, "多重ループのプログラム", function () {
    const k = rint(0, 1);
    if (k === 0) return CODE("九九の表（1 の段から 9 の段まで、1 行に 1 つの段、数はタブで区切る）を表示するプログラムを書け。",
      prog("int i, j;\n\nfor (i = 1; i <= 9; i++) {\n    for (j = 1; j <= 9; j++) {\n        " + C`printf("%d\t", i * j);` + "\n    }\n    " + C`printf("\n");` + "\n}"), "外側のループで段、内側のループで掛ける数を変える。",
      [T("", [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (j) { return i * j; }).join(" "); }))]);
    return CODE("1 行目に *、2 行目に **、…、5 行目に ***** と表示するプログラムを、for 文を 2 重にして書け。",
      prog("int i, j;\n\nfor (i = 1; i <= 5; i++) {\n    for (j = 1; j <= i; j++) {\n        " + C`printf("*");` + "\n    }\n    " + C`printf("\n");` + "\n}"), "i 行目に i 個の * を表示してから改行する。",
      [{ input: "", expect: ["*", "**", "***", "****", "*****"], lines: true }], [{ re: /\bfor\b[\s\S]*\bfor\b/, msg: "for 文を 2 重にする" }]);
  });

  // =============================================================
  // 配列（第9回）
  // =============================================================
  const CAT7 = "配列";
  function arr5() { const a = []; for (let k = 0; k < 5; k++) a.push(rint(40, 100)); return a; }
  add(CAT7, "配列の最大値・合計・個数", function () {
    const a = arr5(), k = rint(0, 2);
    const init = "#define NUM 5", decl = "int test[NUM] = {" + a.join(", ") + "};\nint i;\n";
    if (k === 0) return OUT("次のプログラムを実行する。", prog(decl + "int max;\n\nmax = test[0];\nfor (i = 0; i < NUM; i++) {\n    if (test[i] > max) {\n        max = test[i];\n    }\n}\n" + C`printf("最高点は%d点です。\n", max);`, init),
      "最高点は" + Math.max.apply(null, a) + "点です。\n", "max を test[0] にしておき、それより大きい点数があれば入れ替える。");
    if (k === 1) { const t = pick([60, 70, 80]); return OUT("次のプログラムを実行する。", prog(decl + "int count = 0;\n\nfor (i = 0; i < NUM; i++) {\n    if (test[i] >= " + t + ") {\n        count++;\n    }\n}\n" + C`printf("%d点以上は%d人です。\n", ` + t + ", count);", init),
      t + "点以上は" + a.filter(function (x) { return x >= t; }).length + "人です。\n", t + " 点以上の要素の数を数える。"); }
    return OUT("次のプログラムを実行する。", prog(decl + "int sum = 0;\n\nfor (i = 0; i < NUM; i++) {\n    sum += test[i];\n}\n" + C`printf("合計は%d点です。\n", sum);` + "\n" + C`printf("平均は%f点です。\n", sum / (double)NUM);`, init),
      "合計は" + a.reduce(function (x, y) { return x + y; }, 0) + "点です。\n平均は" + ff(a.reduce(function (x, y) { return x + y; }, 0) / 5) + "点です。\n", "要素をすべて足して合計、それを 5 で割って平均。");
  });
  add(CAT7, "配列の添字", function () {
    const a = []; for (let k = 0; k < 5; k++) a.push(rint(1, 9));
    if (Math.random() < 0.5) return OUT("次のプログラムを実行する。", prog("int a[5] = {" + a.join(", ") + "};\nint i;\n\nfor (i = 4; i >= 0; i--) {\n    " + C`printf("%d ", a[i]);` + "\n}\n" + C`printf("\n");`), a.slice().reverse().join(" ") + "\n",
      "a[4] から a[0] まで逆の順に表示する。");
    const p = rint(0, 4), q2 = rint(0, 4);
    const b = a.slice(); b[p] = b[q2] * 2;
    return OUT("次のプログラムを実行する。", prog("int a[5] = {" + a.join(", ") + "};\n\na[" + p + "] = a[" + q2 + "] * 2;\n" + C`printf("%d %d\n", a[0], a[` + p + "]);"), b[0] + " " + b[p] + "\n",
      "添字は 0 から始まる。a[" + q2 + "] は " + (q2 + 1) + " 番目の要素。");
  });
  add(CAT7, "配列の穴埋め", function () {
    const k = rint(0, 2);
    if (k === 0) return FILL("要素数 NUM の int 型配列 test を宣言したい。空欄【A】に入るものを答えよ。", prog("int test[【A】];\nint i;\n\nfor (i = 0; i < NUM; i++) {\n    " + C`scanf_s("%d", &test[i]);` + "\n}", "#define NUM 5"), ["NUM", "5"], "#define で決めた NUM を要素数に使う。");
    if (k === 1) return FILL("配列 test の最高点を max に求めたい。空欄【A】に入る演算子を答えよ。", prog("int test[5] = {70, 85, 60, 90, 75};\nint max, i;\n\nmax = test[0];\nfor (i = 0; i < 5; i++) {\n    if (test[i] 【A】 max) {\n        max = test[i];\n    }\n}", "#define NUM 5"), [">", ">="], "今の max より大きければ入れ替える。");
    return FILL("配列 test のすべての要素（添字 0〜NUM-1）を表示したい。空欄【A】に入る演算子を答えよ。", prog("int test[NUM] = {70, 85, 60, 90, 75};\nint i;\n\nfor (i = 0; i 【A】 NUM; i++) {\n    " + C`printf("%d\n", test[i]);` + "\n}", "#define NUM 5"), ["<"], "添字は 0 から NUM-1 までなので i < NUM。");
  });
  add(CAT7, "配列の意味", function () {
    const k = rint(0, 2);
    if (k === 0) return CHOICE("int test[5]; と宣言した配列で使える添字の範囲として正しいものを選べ。", null, ["0 から 4 まで", "1 から 5 まで", "0 から 5 まで", "1 から 4 まで"], "要素数 5 の配列の添字は 0〜4。");
    if (k === 1) return CHOICE("#define NUM 5 の意味として正しいものを選べ。", null, ["プログラム中の NUM を 5 に置きかえる（定数を決める）", "変数 NUM に 5 を入力させる", "配列を 5 個作る", "NUM という関数を定義する"], "#define はマクロ（記号定数）の定義。");
    return CHOICE("int a[5] = {3, 1, 4, 1, 5}; のとき、a[2] の値として正しいものを選べ。", null, ["4", "1", "3", "5"], "添字は 0 から数えるので a[2] は 3 番目の 4。");
  });
  add(CAT7, "配列のプログラム", function () {
    const k = rint(0, 1);
    const m5 = [arr5(), arr5()];
    if (m5[1].reduce(function (x, y) { return x + y; }, 0) % 5 === 0) m5[1][0]++; // 平均が割り切れない例を必ず入れる
    if (k === 0) return CODE("#define NUM 5 で人数を決め、5 人のテストの点数をキーボードから配列に入力させて、最高点を表示するプログラムを書け。",
      prog("int test[NUM];\nint max;\nint i;\n\n" + C`printf("テストの点数を入力してください。\n");` + "\nfor (i = 0; i < NUM; i++) {\n    " + C`scanf_s("%d", &test[i]);` + "\n}\nmax = test[0];\nfor (i = 0; i < NUM; i++) {\n    if (test[i] > max) {\n        max = test[i];\n    }\n}\n" + C`printf("最高点は%d点です。\n", max);`, "#define NUM 5"), "配列に読み込み、max を更新しながら最大値を探す。",
      [T(m5[0], String(Math.max.apply(null, m5[0]))), T(m5[1], String(Math.max.apply(null, m5[1])))], [USE_ARRAY, { re: /#\s*define\s+NUM\s+5\b/, msg: "#define NUM 5 で人数を決める" }]);
    return CODE("5 人のテストの点数をキーボードから配列に入力させて、平均点を小数（%f）で表示するプログラムを書け。",
      prog("int test[NUM];\nint sum = 0;\nint i;\n\n" + C`printf("テストの点数を入力してください。\n");` + "\nfor (i = 0; i < NUM; i++) {\n    " + C`scanf_s("%d", &test[i]);` + "\n    sum += test[i];\n}\n" + C`printf("平均点は%f点です。\n", sum / (double)NUM);`, "#define NUM 5"), "合計を (double) にしてから人数で割る。",
      [T(m5[0], ff(m5[0].reduce(function (x, y) { return x + y; }, 0) / 5)), T(m5[1], ff(m5[1].reduce(function (x, y) { return x + y; }, 0) / 5))], [USE_ARRAY]);
  });

  // =============================================================
  // 文字列（第9回）
  // =============================================================
  const CAT8 = "文字列";
  const WORDS = ["banana", "abracadabra", "java", "pascal", "alabama", "salad", "panama", "cabbage"];
  add(CAT8, "文字列の処理", function () {
    const w = pick(WORDS), k = rint(0, 2);
    const head = "char str[100] = \"" + w + "\";\nint i;\n";
    if (k === 0) return OUT("次のプログラムを実行する。", prog(head + "\nfor (i = 0; str[i] != '\\0'; i++) {\n}\n" + C`printf("長さは%dです。\n", i);`), "長さは" + w.length + "です。\n",
      "'\\0'（終わりの印）が見つかるまで i を増やすので、i は文字数になる。");
    if (k === 1) { const c = pick(["a", "b", "n", "l"]); return OUT("次のプログラムを実行する。", prog(head + "int count = 0;\n\nfor (i = 0; str[i] != '\\0'; i++) {\n    if (str[i] == '" + c + "') {\n        count++;\n    }\n}\n" + C`printf("%sの中に` + c + C`は%d個あります。\n", str, count);`),
      w + "の中に" + c + "は" + (w.split(c).length - 1) + "個あります。\n", "1 文字ずつ調べて '" + c + "' の数を数える。%s は文字列を表示する。"); }
    const c1 = pick(["a", "n", "l"]), c2 = pick(["o", "x", "z"]);
    return OUT("次のプログラムを実行する。", prog(head + "\nfor (i = 0; str[i] != '\\0'; i++) {\n    if (str[i] == '" + c1 + "') {\n        str[i] = '" + c2 + "';\n    }\n}\n" + C`printf("%s\n", str);`), w.split(c1).join(c2) + "\n",
      "'" + c1 + "' を見つけたら '" + c2 + "' に置きかえる。");
  });
  add(CAT8, "文字列の穴埋め", function () {
    const k = rint(0, 2);
    if (k === 0) return FILL("文字列 str の終わりまで 1 文字ずつ調べたい。空欄【A】に入る演算子を答えよ。", prog("char str[100] = \"hello\";\nint i;\n\nfor (i = 0; str[i] 【A】 '\\0'; i++) {\n    " + C`printf("%c\n", str[i]);` + "\n}"), ["!="], "'\\0' でない間くり返す。");
    if (k === 1) return FILL("文字列を表示したい。空欄【A】に入る書式指定子を答えよ。", prog("char str[100] = \"hello\";\n\n" + C`printf("【A】\n", str);`), ["%s"], "文字列は %s。");
    return FILL("キーボードから文字列を読み込みたい（Visual Studio の scanf_s）。空欄【A】に入るもの（配列の大きさ）を答えよ。", prog("char str[100];\n\n" + C`scanf_s("%s", str, 【A】);`), ["100", "sizeof(str)", "sizeof str"], "scanf_s で %s を読むときは、最後に配列の大きさを渡す。");
  });
  add(CAT8, "文字列の意味", function () {
    const k = rint(0, 2);
    if (k === 0) return CHOICE("文字列の最後に入っている '\\0' の意味として正しいものを選べ。", null, ["文字列の終わりを表す印（ヌル文字）", "数字の 0", "改行", "空白"], "C の文字列は最後に '\\0' が入り、そこで終わりと分かる。");
    if (k === 1) return CHOICE("scanf_s(\"%s\", str, 100); で str に & を付けない理由として正しいものを選べ。", null, ["配列名 str がそのまま先頭のアドレスを表すから", "文字列は値を変えられないから", "& は整数にしか使えないから", "100 文字までしか読まないから"], "配列名は先頭要素のアドレスとして扱われる。");
    return CHOICE("char str[100]; で宣言した配列に入れられる文字列の長さとして正しいものを選べ。", null, ["99 文字まで（最後の '\\0' の分を残す）", "100 文字まで", "101 文字まで", "1 文字だけ"], "'\\0' の 1 文字分が必要。");
  });
  add(CAT8, "文字列のプログラム", function () {
    const k = rint(0, 1);
    const ws = [pick(WORDS), pick(["apple", "data", "alpha", "kanagawa", "c"])];
    if (k === 0) return CODE("キーボードから文字列を入力させ、その文字列の長さを表示するプログラムを書け（strlen は使わず、'\\0' まで数えること）。",
      prog("char str[100];\nint i;\n\n" + C`printf("文字列を入力してください。\n");` + "\n" + C`scanf_s("%s", str, 100);` + "\nfor (i = 0; str[i] != '\\0'; i++) {\n}\n" + C`printf("文字列の長さは%dです。\n", i);`), "'\\0' が出るまで i を増やす。",
      [T(ws[0], String(ws[0].length)), T(ws[1], String(ws[1].length))], [{ re: /\bstrlen\b/, not: true, msg: "strlen は使わない" }]);
    return CODE("キーボードから文字列を入力させ、その中の a をすべて b に置きかえて表示するプログラムを書け。",
      prog("char str[100];\nint i;\n\n" + C`printf("文字列を入力してください。\n");` + "\n" + C`scanf_s("%s", str, 100);` + "\nfor (i = 0; str[i] != '\\0'; i++) {\n    if (str[i] == 'a') {\n        str[i] = 'b';\n    }\n}\n" + C`printf("%sに置きかえました。\n", str);`), "1 文字ずつ調べ、'a' なら 'b' を代入する。",
      [T(ws[0], ws[0].split("a").join("b")), T(ws[1], ws[1].split("a").join("b"))]);
  });

  registerExam({
    format: "answer",
    title: "C言語",
    keyboard: false,
    testCount: 20,
    practiceCount: 5,
    help: [
      "<b>出力予測</b>：表示される内容をそのまま書きます（改行も）。タブは空白 1 つで書いてかまいません。行の中の空白の数と行末の空白は問いませんが、行の始めの空白（図形の字下げ）は数えます。",
      "<b>穴埋め</b>：空欄【A】に入るコードだけを書きます。空白の有無は問いません。",
      "<b>意味選択</b>：選択肢のボタンを押して選びます。",
      "<b>コード記述</b>：エディタにプログラムをすべて書きます（行番号・色分け・自動字下げ・括弧の自動補完つき。Tab / Shift+Tab で字下げ、Ctrl+/ でコメント）。「▶ 実行」で実際に動かして結果を確かめられます。",
      "<b>コード記述の採点</b>：書いたプログラムを実際に実行し、問題に書かれた実行例の入力で、期待した内容が表示されれば正解です。入力をうながす文（「整数を入力してください。」など）は自由に表示してかまいません。コンパイルエラー・実行時エラー・無限ループは不正解です。scanf_s と scanf のどちらを使ってもかまいません。"
    ],
    questions: questions
  });
})();

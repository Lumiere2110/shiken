// 情報 ／ C言語
// プログラミング演習1（第1回〜第9回・中間試験）のソースコードを参考にした問題。
// 環境は Visual Studio（scanf_s を使う）。分野ごとに次の 4 つの形式がある。
//   出力予測 … プログラムの実行結果を書く（match: "output"、行中の空白・タブの数は問わない）
//   穴埋め   … 空欄【A】に入るコードを書く（match: "code"、空白は問わない）
//   意味選択 … 指定した部分の意味を選ぶ（choices）
//   コード記述 … 課題のプログラムをすべて書く（match: "ai"。自己採点か、Claude にコピペで採点してもらう）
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
  function CODE(text, model, expl) {
    return { format: F_CODE, text: text, answer: model, match: "ai", multiline: true, explanation: expl };
  }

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
      prog(C`printf("` + p[0] + C`\n");` + "\n" + C`printf("` + p[1] + C`\n");`), "printf で 1 行ずつ表示し、行の終わりに \\n を付ける。");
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
    if (k === 0) return CODE("「あなたは何歳ですか？」と表示し、キーボードから整数（年齢）を入力させて、「あなたは○歳です。」（○は入力した数）と表示するプログラムを書け。",
      prog("int num;\n\n" + C`printf("あなたは何歳ですか？\n");` + "\n" + C`scanf_s("%d", &num);` + "\n" + C`printf("あなたは%d歳です。\n", num);`), "int の変数に scanf_s(\"%d\", &num) で読み込み、%d で表示する。");
    return CODE("キーボードから整数を 1 つ入力させ、その数の 2 倍の値を表示するプログラムを書け。",
      prog("int num;\n\n" + C`printf("整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &num);` + "\n" + C`printf("%d\n", num * 2);`), "読み込んだ値に 2 を掛けて %d で表示する。");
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
    if (k === 0) return CODE("三角形の高さと底辺を整数でキーボードから入力させ、三角形の面積を小数（%f）で表示するプログラムを書け。",
      prog("int h, w;\n\n" + C`printf("三角形の高さを入力してください。\n");` + "\n" + C`scanf_s("%d", &h);` + "\n" + C`printf("三角形の底辺を入力してください。\n");` + "\n" + C`scanf_s("%d", &w);` + "\n" + C`printf("三角形の面積は%fです。\n", h * w / (double)2);`),
      "面積 = 高さ × 底辺 ÷ 2。int どうしだと切り捨てられるので (double) を使う。");
    return CODE("正方形の辺の長さを整数でキーボードから入力させ、正方形の面積を表示するプログラムを書け。",
      prog("int num;\n\n" + C`printf("正方形の辺の長さを入力してください。\n");` + "\n" + C`scanf_s("%d", &num);` + "\n" + C`printf("正方形の面積は%dです。\n", num * num);`), "面積 = 辺 × 辺。");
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
    if (k === 0) return CODE("キーボードから整数を入力させ、奇数なら「○は奇数です。」、偶数なら「○は偶数です。」（○は入力した数）と表示するプログラムを書け。",
      prog("int num;\n\n" + C`printf("整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &num);` + "\nif (num % 2 == 1) {\n    " + C`printf("%dは奇数です。\n", num);` + "\n}\nelse {\n    " + C`printf("%dは偶数です。\n", num);` + "\n}"), "2 で割った余りで判定する（負の数は考えなくてよい）。");
    if (k === 1) return CODE("キーボードから 0 から 10 までの整数を入力させ、範囲内なら「正解です。」、範囲外なら「間違いです。」と表示するプログラムを書け。",
      prog("int res;\n\n" + C`printf("0から10までの整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &res);` + "\nif (res >= 0 && res <= 10) {\n    " + C`printf("正解です。\n");` + "\n}\nelse {\n    " + C`printf("間違いです。\n");` + "\n}"), "0 以上かつ 10 以下を && で書く。");
    return CODE("キーボードから 2 つの整数を入力させ、同じなら「2つの数は同じ値です。」、違えば大きいほうの数を「大きいのは○です。」と表示するプログラムを書け。",
      prog("int a, b;\n\n" + C`printf("2つの整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &a);` + "\n" + C`scanf_s("%d", &b);` + "\nif (a == b) {\n    " + C`printf("2つの数は同じ値です。\n");` + "\n}\nelse if (a > b) {\n    " + C`printf("大きいのは%dです。\n", a);` + "\n}\nelse {\n    " + C`printf("大きいのは%dです。\n", b);` + "\n}"), "等しいか、どちらが大きいかで 3 通りに分ける。");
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
    if (k === 0) return CODE("キーボードから正の整数 n を入力させ、1 から n までの合計を表示するプログラムを書け。",
      prog("int n, i, sum = 0;\n\n" + C`printf("正の整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &n);` + "\nfor (i = 1; i <= n; i++) {\n    sum += i;\n}\n" + C`printf("合計は%dです。\n", sum);`), "for 文で 1 から n まで足していく。");
    if (k === 1) return CODE("キーボードから 2 以上の整数を入力させ、素数なら「○は素数です。」、そうでなければ「○は素数ではありません。」と表示するプログラムを書け。",
      prog("int num, i;\n\n" + C`printf("2以上の整数を入力してください。\n");` + "\n" + C`scanf_s("%d", &num);` + "\nfor (i = 2; i < num; i++) {\n    if (num % i == 0) {\n        break;\n    }\n}\nif (i == num) {\n    " + C`printf("%dは素数です。\n", num);` + "\n}\nelse {\n    " + C`printf("%dは素数ではありません。\n", num);` + "\n}"), "2 から num-1 で割り切れるか調べ、割り切れたら break。");
    return CODE("テストの点数を 0 が入力されるまで何回でも入力させ、その合計点を表示するプログラムを書け（do-while 文を使うこと）。",
      prog("int num, sum;\n\nnum = 0;\nsum = 0;\n" + C`printf("テストの点数を入力してください。(0で終了)\n");` + "\ndo {\n    " + C`scanf_s("%d", &num);` + "\n    sum += num;\n} while (num != 0);\n" + C`printf("テストの合計点は%dです。\n", sum);`), "do { 読み込む; 足す; } while (num != 0);");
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
      prog("int i, j;\n\nfor (i = 1; i <= 9; i++) {\n    for (j = 1; j <= 9; j++) {\n        " + C`printf("%d\t", i * j);` + "\n    }\n    " + C`printf("\n");` + "\n}"), "外側のループで段、内側のループで掛ける数を変える。");
    return CODE("1 行目に *、2 行目に **、…、5 行目に ***** と表示するプログラムを、for 文を 2 重にして書け。",
      prog("int i, j;\n\nfor (i = 1; i <= 5; i++) {\n    for (j = 1; j <= i; j++) {\n        " + C`printf("*");` + "\n    }\n    " + C`printf("\n");` + "\n}"), "i 行目に i 個の * を表示してから改行する。");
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
    if (k === 0) return CODE("#define NUM 5 で人数を決め、5 人のテストの点数をキーボードから配列に入力させて、最高点を表示するプログラムを書け。",
      prog("int test[NUM];\nint max;\nint i;\n\n" + C`printf("テストの点数を入力してください。\n");` + "\nfor (i = 0; i < NUM; i++) {\n    " + C`scanf_s("%d", &test[i]);` + "\n}\nmax = test[0];\nfor (i = 0; i < NUM; i++) {\n    if (test[i] > max) {\n        max = test[i];\n    }\n}\n" + C`printf("最高点は%d点です。\n", max);`, "#define NUM 5"), "配列に読み込み、max を更新しながら最大値を探す。");
    return CODE("5 人のテストの点数をキーボードから配列に入力させて、平均点を小数（%f）で表示するプログラムを書け。",
      prog("int test[NUM];\nint sum = 0;\nint i;\n\n" + C`printf("テストの点数を入力してください。\n");` + "\nfor (i = 0; i < NUM; i++) {\n    " + C`scanf_s("%d", &test[i]);` + "\n    sum += test[i];\n}\n" + C`printf("平均点は%f点です。\n", sum / (double)NUM);`, "#define NUM 5"), "合計を (double) にしてから人数で割る。");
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
    if (k === 0) return CODE("キーボードから文字列を入力させ、その文字列の長さを表示するプログラムを書け（strlen は使わず、'\\0' まで数えること）。",
      prog("char str[100];\nint i;\n\n" + C`printf("文字列を入力してください。\n");` + "\n" + C`scanf_s("%s", str, 100);` + "\nfor (i = 0; str[i] != '\\0'; i++) {\n}\n" + C`printf("文字列の長さは%dです。\n", i);`), "'\\0' が出るまで i を増やす。");
    return CODE("キーボードから文字列を入力させ、その中の a をすべて b に置きかえて表示するプログラムを書け。",
      prog("char str[100];\nint i;\n\n" + C`printf("文字列を入力してください。\n");` + "\n" + C`scanf_s("%s", str, 100);` + "\nfor (i = 0; str[i] != '\\0'; i++) {\n    if (str[i] == 'a') {\n        str[i] = 'b';\n    }\n}\n" + C`printf("%sに置きかえました。\n", str);`), "1 文字ずつ調べ、'a' なら 'b' を代入する。");
  });

  // =====================================================================
  // 応用問題（授業で習った範囲：繰り返し・配列・文字列を組み合わせたアルゴリズム）
  // =====================================================================
  const AC1 = "応用：アルゴリズム", AC2 = "応用：配列の処理", AC3 = "応用：文字列の処理";
  function gcdJs(a, b) { while (b) { const t = a % b; a = b; b = t; } return a; }

  add(AC1, "ユークリッドの互除法", function () {
    const a = rint(30, 300), b = rint(10, 200);
    let x = a, y = b, steps = 0; while (y !== 0) { const t = x % y; x = y; y = t; steps++; }
    if (Math.random() < 0.5) return OUT("次のプログラムを実行する。", prog("int a = " + a + ", b = " + b + ";\nint r;\n\nwhile (b != 0) {\n    r = a % b;\n    a = b;\n    b = r;\n}\n" + C`printf("%d\n", a);`), gcdJs(a, b) + "\n",
      "ユークリッドの互除法：$a$ を $b$ で割った余りで置きかえていくと、最後に残った $a$ が最大公約数。");
    return OUT("次のプログラムを実行する（ループが何回まわるかを数える）。", prog("int a = " + a + ", b = " + b + ";\nint r, count = 0;\n\nwhile (b != 0) {\n    r = a % b;\n    a = b;\n    b = r;\n    count++;\n}\n" + C`printf("%d %d\n", a, count);`), gcdJs(a, b) + " " + steps + "\n",
      "1 回ごとに (a, b) → (b, a % b) と変わる。b が 0 になるまでの回数と、そのときの a（最大公約数）を表示する。");
  });
  add(AC1, "2進数への変換", function () {
    const n = rint(5, 200);
    return OUT("次のプログラムを実行する。", prog("int n = " + n + ";\nint bit[32];\nint i = 0;\n\nwhile (n > 0) {\n    bit[i] = n % 2;\n    n = n / 2;\n    i++;\n}\nfor (i = i - 1; i >= 0; i--) {\n    " + C`printf("%d", bit[i]);` + "\n}\n" + C`printf("\n");`), n.toString(2) + "\n",
      "2 で割った余りを下の桁から配列にためて、最後に逆順に表示すると 2 進数になる。");
  });
  add(AC1, "フィボナッチ数列", function () {
    const n = rint(6, 12), a0 = pick([0, 1]);
    const f = [a0, 1]; while (f.length < n) f.push(f[f.length - 1] + f[f.length - 2]);
    return OUT("次のプログラムを実行する。", prog("int a = " + a0 + ", b = 1, c;\nint i;\n\n" + C`printf("%d %d ", a, b);` + "\nfor (i = 3; i <= " + n + "; i++) {\n    c = a + b;\n    " + C`printf("%d ", c);` + "\n    a = b;\n    b = c;\n}\n" + C`printf("\n");`), f.join(" ") + "\n",
      "直前の 2 つの和を表示して、a, b を 1 つずつずらす。全部で " + n + " 個表示される。");
  });
  add(AC1, "約数と完全数", function () {
    const n = pick([6, 12, 18, 20, 24, 28, 30, 36, 45, 48]);
    const ds = []; for (let i = 1; i < n; i++) if (n % i === 0) ds.push(i);
    const s = ds.reduce(function (x, y) { return x + y; }, 0);
    return OUT("次のプログラムを実行する。", prog("int n = " + n + ";\nint i, sum = 0;\n\nfor (i = 1; i < n; i++) {\n    if (n % i == 0) {\n        " + C`printf("%d ", i);` + "\n        sum += i;\n    }\n}\n" + C`printf("\n%d\n", sum);` + "\nif (sum == n) {\n    " + C`printf("完全数\n");` + "\n}"),
      ds.join(" ") + "\n" + s + "\n" + (s === n ? "完全数\n" : ""), "n 未満の約数を表示して足す。約数の和が n に等しい数を完全数という（6, 28 など）。");
  });
  add(AC1, "アルゴリズムの穴埋め", function () {
    const k = rint(0, 2);
    if (k === 0) return FILL("最大公約数を求めるユークリッドの互除法。空欄【A】に入る式を答えよ。", prog("int a = 84, b = 36, r;\n\nwhile (b != 0) {\n    r = 【A】;\n    a = b;\n    b = r;\n}\n" + C`printf("%d\n", a);`), ["a % b", "a%b"], "a を b で割った余り。");
    if (k === 1) return FILL("1 から n までのうち、3 の倍数でも 5 の倍数でもない数の個数を数えたい。空欄【A】に入る条件を答えよ。", prog("int n = 30, i, count = 0;\n\nfor (i = 1; i <= n; i++) {\n    if (【A】) {\n        count++;\n    }\n}\n" + C`printf("%d\n", count);`),
      ["i % 3 != 0 && i % 5 != 0", "i%3!=0&&i%5!=0", "i % 5 != 0 && i % 3 != 0", "!(i % 3 == 0 || i % 5 == 0)", "i % 15 != 0 && i % 3 != 0 && i % 5 != 0"], "「3 の倍数でない」かつ「5 の倍数でない」。");
    return FILL("数の桁の和を求めたい（例: 1234 → 10）。空欄【A】に入る式を答えよ。", prog("int num = 1234, sum = 0;\n\nwhile (num > 0) {\n    sum += 【A】;\n    num = num / 10;\n}\n" + C`printf("%d\n", sum);`), ["num % 10", "num%10"], "一の位は num % 10。");
  });
  add(AC1, "アルゴリズムのプログラム", function () {
    const k = rint(0, 2);
    if (k === 0) return CODE("キーボードから 2 つの正の整数を入力させ、ユークリッドの互除法で最大公約数を求めて表示するプログラムを書け。",
      prog("int a, b, r;\n\n" + C`printf("2つの正の整数を入力してください。\n");` + "\n" + C`scanf_s("%d%d", &a, &b);` + "\nwhile (b != 0) {\n    r = a % b;\n    a = b;\n    b = r;\n}\n" + C`printf("最大公約数は%dです。\n", a);`), "a を b で割った余りで置きかえることをくり返す。");
    if (k === 1) return CODE("キーボードから正の整数 n を入力させ、フィボナッチ数列 1, 1, 2, 3, 5, … の最初の n 項を空白区切りで表示するプログラムを書け。",
      prog("int n, i;\nint a = 1, b = 1, c;\n\n" + C`scanf_s("%d", &n);` + "\nfor (i = 1; i <= n; i++) {\n    " + C`printf("%d ", a);` + "\n    c = a + b;\n    a = b;\n    b = c;\n}\n" + C`printf("\n");`), "直前の 2 項の和で次の項を作る。");
    return CODE("キーボードから正の整数を入力させ、それを 2 進数で表示するプログラムを書け（配列に余りをためて逆順に表示する）。",
      prog("int n, i = 0;\nint bit[32];\n\n" + C`scanf_s("%d", &n);` + "\nwhile (n > 0) {\n    bit[i] = n % 2;\n    n = n / 2;\n    i++;\n}\nfor (i = i - 1; i >= 0; i--) {\n    " + C`printf("%d", bit[i]);` + "\n}\n" + C`printf("\n");`), "2 で割った余りを下の桁から求める。");
  });

  add(AC2, "バブルソート", function () {
    const a = []; while (a.length < 5) { const v = rint(1, 30); if (a.indexOf(v) < 0) a.push(v); }
    const passes = rint(1, 4), b = a.slice();
    for (let i = 0; i < passes; i++) for (let j = 0; j < 4 - i; j++) if (b[j] > b[j + 1]) { const t = b[j]; b[j] = b[j + 1]; b[j + 1] = t; }
    return OUT("次のプログラム（バブルソートを途中まで行う）を実行する。", prog("int a[5] = {" + a.join(", ") + "};\nint i, j, tmp;\n\nfor (i = 0; i < " + passes + "; i++) {\n    for (j = 0; j < 4 - i; j++) {\n        if (a[j] > a[j + 1]) {\n            tmp = a[j];\n            a[j] = a[j + 1];\n            a[j + 1] = tmp;\n        }\n    }\n}\nfor (i = 0; i < 5; i++) {\n    " + C`printf("%d ", a[i]);` + "\n}\n" + C`printf("\n");`),
      b.join(" ") + "\n", "外側のループが 1 回終わるごとに、残りの中で最大の数が後ろに移って確定する。ここでは " + passes + " 回分。");
  });
  add(AC2, "配列の逆順・回転", function () {
    const a = []; for (let k = 0; k < 6; k++) a.push(rint(1, 9));
    if (Math.random() < 0.5) {
      const b = a.slice().reverse();
      return OUT("次のプログラムを実行する。", prog("int a[6] = {" + a.join(", ") + "};\nint i, tmp;\n\nfor (i = 0; i < 3; i++) {\n    tmp = a[i];\n    a[i] = a[5 - i];\n    a[5 - i] = tmp;\n}\nfor (i = 0; i < 6; i++) {\n    " + C`printf("%d ", a[i]);` + "\n}\n" + C`printf("\n");`), b.join(" ") + "\n",
        "前と後ろを入れかえていくので、配列全体が逆順になる（半分の 3 回だけ入れかえる）。");
    }
    const b = a.slice(1).concat([a[0]]);
    return OUT("次のプログラムを実行する。", prog("int a[6] = {" + a.join(", ") + "};\nint i, tmp;\n\ntmp = a[0];\nfor (i = 0; i < 5; i++) {\n    a[i] = a[i + 1];\n}\na[5] = tmp;\nfor (i = 0; i < 6; i++) {\n    " + C`printf("%d ", a[i]);` + "\n}\n" + C`printf("\n");`), b.join(" ") + "\n",
      "先頭を tmp に退避して全体を 1 つ左にずらし、最後に先頭の値を入れる（左回転）。");
  });
  add(AC2, "最大値の位置と条件つきの合計", function () {
    const a = []; for (let k = 0; k < 6; k++) a.push(rint(-9, 20));
    let mi = 0; for (let k = 1; k < 6; k++) if (a[k] > a[mi]) mi = k;
    let s = 0; for (let k = 0; k < 6; k++) { if (a[k] < 0) continue; if (a[k] > 15) break; s += a[k]; }
    return OUT("次のプログラムを実行する。", prog("int a[6] = {" + a.join(", ") + "};\nint i, maxi = 0, sum = 0;\n\nfor (i = 1; i < 6; i++) {\n    if (a[i] > a[maxi]) {\n        maxi = i;\n    }\n}\nfor (i = 0; i < 6; i++) {\n    if (a[i] < 0) {\n        continue;\n    }\n    if (a[i] > 15) {\n        break;\n    }\n    sum += a[i];\n}\n" + C`printf("%d %d\n", maxi, sum);`),
      mi + " " + s + "\n", "maxi は最大値の添字（同じ値なら最初のもの）。continue は負の数を飛ばし、break は 15 より大きい数が出たところで終わる。");
  });
  add(AC2, "配列の処理の穴埋め", function () {
    const k = rint(0, 1);
    if (k === 0) return FILL("隣り合う 2 つを入れかえたい（バブルソートの一部）。空欄【A】に入るものを答えよ。", prog("int a[5] = {5, 3, 4, 1, 2};\nint j = 0, tmp;\n\nif (a[j] > a[j + 1]) {\n    tmp = a[j];\n    a[j] = a[j + 1];\n    a[j + 1] = 【A】;\n}"), ["tmp"], "退避しておいた tmp を入れる。");
    return FILL("配列 a（要素数 6）を逆順にしたい。空欄【A】に入る式を答えよ。", prog("int a[6] = {1, 2, 3, 4, 5, 6};\nint i, tmp;\n\nfor (i = 0; i < 3; i++) {\n    tmp = a[i];\n    a[i] = a[【A】];\n    a[【A】] = tmp;\n}"), ["5 - i", "5-i", "6 - 1 - i", "6-1-i", "6 - i - 1", "6-i-1"], "i 番目と対応する後ろからの位置は 5 - i。");
  });
  add(AC2, "ソートの考え方", function () {
    const k = rint(0, 1);
    if (k === 0) return CHOICE("要素数 n の配列を昇順に並べるバブルソートで、外側のループが 1 回終わったときに必ず成り立つことはどれか。", null,
      ["最大の値が配列の最後に移っている", "最小の値が配列の先頭に移っている", "配列全体が並び終わっている", "先頭と最後の値が入れかわっている"], "隣どうしを比べて大きいほうを後ろへ送るので、1 周で最大値が最後まで運ばれる。");
    return CHOICE("要素数 n の配列をバブルソートで並べるとき、比べる回数（if の実行回数）はおよそどれくらいか。", null,
      ["n(n - 1)/2 回（n の 2 乗に比例）", "n 回", "2n 回", "n の 3 乗に比例"], "(n - 1) + (n - 2) + … + 1 = n(n - 1)/2 回。");
  });
  add(AC2, "配列の処理のプログラム", function () {
    return CODE("#define NUM 5 で個数を決め、整数 5 個をキーボードから配列に入力させて、バブルソートで小さい順に並べて表示するプログラムを書け。",
      prog("int a[NUM];\nint i, j, tmp;\n\nfor (i = 0; i < NUM; i++) {\n    " + C`scanf_s("%d", &a[i]);` + "\n}\nfor (i = 0; i < NUM - 1; i++) {\n    for (j = 0; j < NUM - 1 - i; j++) {\n        if (a[j] > a[j + 1]) {\n            tmp = a[j];\n            a[j] = a[j + 1];\n            a[j + 1] = tmp;\n        }\n    }\n}\nfor (i = 0; i < NUM; i++) {\n    " + C`printf("%d ", a[i]);` + "\n}\n" + C`printf("\n");`, "#define NUM 5"),
      "隣どうしを比べて逆なら入れかえる。外側のループを NUM - 1 回まわす。");
  });

  add(AC3, "回文の判定", function () {
    const w = pick(["level", "radar", "racecar", "banana", "noon", "kayak", "abcba", "abcd", "refer", "hello", "stats", "civic"]);
    const pal = w === w.split("").reverse().join("");
    return OUT("次のプログラムを実行する。", prog("char str[100] = \"" + w + "\";\nint len = 0, i, ok = 1;\n\nwhile (str[len] != '\\0') {\n    len++;\n}\nfor (i = 0; i < len / 2; i++) {\n    if (str[i] != str[len - 1 - i]) {\n        ok = 0;\n    }\n}\nif (ok == 1) {\n    " + C`printf("回文です\n");` + "\n}\nelse {\n    " + C`printf("回文ではありません\n");` + "\n}"),
      pal ? "回文です\n" : "回文ではありません\n", "前から i 番目と後ろから i 番目（len - 1 - i）を比べる。");
  });
  add(AC3, "大文字への変換と文字の数え上げ", function () {
    const w = pick(["hello", "program", "Clang", "abcXYZ", "visual", "studio", "Toyama"]);
    if (Math.random() < 0.5) {
      return OUT("次のプログラムを実行する。", prog("char str[100] = \"" + w + "\";\nint i;\n\nfor (i = 0; str[i] != '\\0'; i++) {\n    if (str[i] >= 'a' && str[i] <= 'z') {\n        str[i] = str[i] - 'a' + 'A';\n    }\n}\n" + C`printf("%s\n", str);`), w.toUpperCase() + "\n",
        "小文字なら 'a' との差を 'A' に足すと大文字になる（文字は整数として計算できる）。");
    }
    const v = w.split("").filter(function (c) { return "aeiouAEIOU".indexOf(c) >= 0; }).length;
    return OUT("次のプログラムを実行する。", prog("char str[100] = \"" + w + "\";\nint i, count = 0;\n\nfor (i = 0; str[i] != '\\0'; i++) {\n    if (str[i] == 'a' || str[i] == 'e' || str[i] == 'i' || str[i] == 'o' || str[i] == 'u') {\n        count++;\n    }\n}\n" + C`printf("%d\n", count);`),
      w.split("").filter(function (c) { return "aeiou".indexOf(c) >= 0; }).length + "\n", "小文字の母音 a, e, i, o, u の数を数える（大文字は数えない）。" + (v ? "" : ""));
  });
  add(AC3, "文字の計算", function () {
    const k = rint(0, 2);
    if (k === 0) return CHOICE("char 型の変数 c に 'C' が入っているとき、printf(\"%c\", c + 2); で表示されるものはどれか。", null, ["E", "C2", "A", "67"], "文字は文字コード（整数）なので、'C' + 2 は 'E'。");
    if (k === 1) return CHOICE("str[i] - 'a' + 'A' の意味として正しいものはどれか（str[i] は小文字とする）。", null, ["小文字を対応する大文字に変える", "大文字を小文字に変える", "文字を数字に変える", "文字の位置を 1 つずらす"], "'a' からの距離を 'A' に足すと、同じ位置の大文字になる。");
    return CHOICE("文字 '7' を整数 7 に変える式として正しいものはどれか（ch = '7' とする）。", null, ["ch - '0'", "ch + '0'", "(int)ch", "ch / 10"], "'0'〜'9' の文字コードは連続しているので、'0' を引けば数値になる。");
  });
  add(AC3, "文字列の処理のプログラム", function () {
    return CODE("キーボードから文字列（英小文字）を入力させ、回文（前から読んでも後ろから読んでも同じ）なら「回文です」、そうでなければ「回文ではありません」と表示するプログラムを書け（strlen は使わない）。",
      prog("char str[100];\nint len = 0, i, ok = 1;\n\n" + C`scanf_s("%s", str, 100);` + "\nwhile (str[len] != '\\0') {\n    len++;\n}\nfor (i = 0; i < len / 2; i++) {\n    if (str[i] != str[len - 1 - i]) {\n        ok = 0;\n    }\n}\nif (ok == 1) {\n    " + C`printf("回文です\n");` + "\n}\nelse {\n    " + C`printf("回文ではありません\n");` + "\n}"),
      "長さを数えてから、前半と後半の対応する文字を比べる。");
  });

  registerExam({
    format: "answer",
    title: "C言語",
    keyboard: false,
    testCount: 20,
    practiceCount: 5,
    help: [
      "<b>出力予測</b>：表示される内容をそのまま書きます（改行も）。タブは空白 1 つで書いてかまいません。行の中の空白の数と行末の空白は問いませんが、行の始めの空白（図形の字下げ）は数えます。プログラムにそのまま書かれている英字は、大文字・小文字を間違えても正解にします（大文字に変換する問題などでは区別します）。",
      "<b>穴埋め</b>：空欄【A】に入るコードだけを書きます。空白の有無は問いません。",
      "<b>意味選択</b>：選択肢のボタンを押して選びます。",
      "<b>コード記述</b>：プログラムを最初からすべて書きます（括弧と引用符は閉じる側も自動で入り、改行すると自動で字下げされます。Tab キーでも字下げできます）。Gemini の API キー（無料）を保存すると、書いたプログラムを実行して結果を見たり、模範解答と実行結果が一致すれば正解にする自動採点ができます。キーがなくても、自己採点か、結果画面で採点用の文を Claude に貼る方法で採点できます。"
    ],
    questions: questions
  });
})();

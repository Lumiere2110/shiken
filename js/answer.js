/* 試験 - 解答入力モード（数学・物理学など）
 *
 * 問題を表示し、最終的な答えだけを入力欄に書いて採点する。途中式は採点しない。
 *
 * 正誤判定（1 問ごと）
 *   1. 表記をそろえて（全角→半角、空白除去、× → * など）正解の文字列と一致すれば正解
 *   2. 一致しなければ、両方を数式として解釈し、変数にランダムな値を入れて
 *      何回か計算する。全ての点で値が一致すれば「同じ式」として正解
 *      （例: 2x+1 と 1+2x、1/2 と 0.5、sqrt(2)/2 と 1/sqrt(2)、e^(i*pi) と -1）
 *   問題に match: "exact" を指定すると 2 は行わない（言葉で答える問題など）。
 */
(function () {
  "use strict";

  const KATEX = "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function nl2br(s) { return esc(s).replace(/\n/g, "<br>"); }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  // ---------- 数式の表示（KaTeX、$…$ と $$…$$） ----------
  let katexPromise = null;
  function loadKatex() {
    if (katexPromise) return katexPromise;
    katexPromise = new Promise(function (resolve) {
      const css = document.createElement("link");
      css.rel = "stylesheet"; css.href = KATEX + "katex.min.css";
      document.head.appendChild(css);
      const a = document.createElement("script");
      a.src = KATEX + "katex.min.js";
      a.onload = function () {
        const b = document.createElement("script");
        b.src = KATEX + "contrib/auto-render.min.js";
        b.onload = resolve; b.onerror = resolve;
        document.head.appendChild(b);
      };
      a.onerror = resolve; // 読めなくても $…$ のまま表示する
      document.head.appendChild(a);
    });
    return katexPromise;
  }
  function typeset(el) {
    loadKatex().then(function () {
      if (window.renderMathInElement) {
        window.renderMathInElement(el, {
          delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
          throwOnError: false
        });
      }
    });
  }

  // ---------- 表記の正規化 ----------
  function normalize(s) {
    return String(s || "").normalize("NFKC")
      .replace(/[\s　]+/g, "")
      .replace(/[−–—ー‐]/g, "-")
      .replace(/[×·⋅∙]/g, "*")
      .replace(/÷/g, "/")
      .replace(/π/g, "pi")
      .replace(/√/g, "sqrt")
      .replace(/\*\*/g, "^")
      .replace(/[。．]$/, "")
      .replace(/\\left|\\right/g, "")
      .replace(/\\cdot|\\times/g, "*")
      .replace(/\\pi/g, "pi")
      .replace(/\^\{([^{}]*)\}/g, "^($1)")
      .replace(/\\sqrt\{([^{}]*)\}/g, "sqrt($1)")
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
      .replace(/\\(sin|cos|tan|log|ln|exp)/g, "$1")
      .replace(/\|([^|]+)\|/g, "abs($1)")
      .replace(/[{}]/g, function (c) { return c === "{" ? "(" : ")"; });
  }

  // ---------- 複素数 ----------
  function C(re, im) { return { re: re, im: im || 0 }; }
  const cx = {
    add: function (a, b) { return C(a.re + b.re, a.im + b.im); },
    sub: function (a, b) { return C(a.re - b.re, a.im - b.im); },
    mul: function (a, b) { return C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); },
    div: function (a, b) {
      const d = b.re * b.re + b.im * b.im;
      if (d === 0) throw new Error("div0");
      return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
    },
    abs: function (a) { return Math.hypot(a.re, a.im); },
    exp: function (a) { const r = Math.exp(a.re); return C(r * Math.cos(a.im), r * Math.sin(a.im)); },
    log: function (a) { if (a.re === 0 && a.im === 0) throw new Error("log0"); return C(Math.log(cx.abs(a)), Math.atan2(a.im, a.re)); },
    pow: function (a, b) {
      if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 64) {
        let r = C(1), n = Math.abs(b.re);
        for (let k = 0; k < n; k++) r = cx.mul(r, a);
        return b.re < 0 ? cx.div(C(1), r) : r;
      }
      if (a.re === 0 && a.im === 0) return C(0);
      return cx.exp(cx.mul(b, cx.log(a)));
    },
    sqrt: function (a) { return cx.pow(a, C(0.5)); },
    sin: function (a) { return C(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im)); },
    cos: function (a) { return C(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im)); }
  };
  const FUNCS = {
    sqrt: cx.sqrt, exp: cx.exp, log: cx.log, ln: cx.log, sin: cx.sin, cos: cx.cos,
    tan: function (a) { return cx.div(cx.sin(a), cx.cos(a)); },
    sinh: function (a) { return cx.mul(C(0.5), cx.sub(cx.exp(a), cx.exp(C(-a.re, -a.im)))); },
    cosh: function (a) { return cx.mul(C(0.5), cx.add(cx.exp(a), cx.exp(C(-a.re, -a.im)))); },
    abs: function (a) { return C(cx.abs(a)); },
    arctan: function (a) { if (a.im) throw new Error("cplx"); return C(Math.atan(a.re)); },
    arcsin: function (a) { if (a.im || Math.abs(a.re) > 1) throw new Error("dom"); return C(Math.asin(a.re)); },
    arccos: function (a) { if (a.im || Math.abs(a.re) > 1) throw new Error("dom"); return C(Math.acos(a.re)); }
  };
  FUNCS.atan = FUNCS.arctan; FUNCS.asin = FUNCS.arcsin; FUNCS.acos = FUNCS.arccos;
  const FUNC_NAMES = Object.keys(FUNCS).sort(function (a, b) { return b.length - a.length; });

  // ---------- 数式パーサ（暗黙の掛け算に対応: 2x, 2(x+1), xy, x sin x） ----------
  function tokenize(s) {
    const t = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.]/.test(c)) {
        const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
        // 1e5 の e は指数、2e は 2×e
        let num = m[0];
        if (m[2] && /^e[+-]?\d+$/.test(m[2]) === false) num = m[1];
        t.push({ k: "num", v: parseFloat(num) }); i += num.length; continue;
      }
      if (/[a-zA-Z]/.test(c)) {
        const rest = s.slice(i);
        const f = FUNC_NAMES.find(function (n) { return rest.indexOf(n) === 0; });
        if (f) { t.push({ k: "fn", v: f }); i += f.length; continue; }
        if (rest.indexOf("pi") === 0) { t.push({ k: "const", v: C(Math.PI), n: "pi" }); i += 2; continue; }
        if (c === "e") { t.push({ k: "const", v: C(Math.E), n: "e" }); i++; continue; }
        if (c === "i") { t.push({ k: "const", v: C(0, 1), n: "i" }); i++; continue; }
        t.push({ k: "var", v: c }); i++; continue;
      }
      if ("+-*/^()".indexOf(c) >= 0) { t.push({ k: c }); i++; continue; }
      if (c === "[") { t.push({ k: "(" }); i++; continue; }
      if (c === "]") { t.push({ k: ")" }); i++; continue; }
      throw new Error("bad char " + c);
    }
    return t;
  }

  // 返り値: (env) => Complex
  function parse(src) {
    const t = tokenize(src);
    let p = 0;
    const vars = {};
    function peek() { return t[p]; }
    function eat(k) { if (t[p] && t[p].k === k) return t[p++]; throw new Error("expect " + k); }
    function startsAtom(tok) { return tok && (tok.k === "num" || tok.k === "var" || tok.k === "const" || tok.k === "fn" || tok.k === "("); }

    function expr() {
      let l = term();
      while (peek() && (peek().k === "+" || peek().k === "-")) {
        const op = t[p++].k, r = term(), L = l;
        l = op === "+" ? function (e) { return cx.add(L(e), r(e)); } : function (e) { return cx.sub(L(e), r(e)); };
      }
      return l;
    }
    function term() {
      let l = unary();
      for (;;) {
        const tok = peek();
        if (tok && (tok.k === "*" || tok.k === "/")) {
          p++; const r = unary(), L = l;
          l = tok.k === "*" ? function (e) { return cx.mul(L(e), r(e)); } : function (e) { return cx.div(L(e), r(e)); };
        } else if (startsAtom(tok)) { // 暗黙の掛け算
          const r = power(), L = l;
          l = function (e) { return cx.mul(L(e), r(e)); };
        } else return l;
      }
    }
    function unary() {
      if (peek() && peek().k === "-") { p++; const u = unary(); return function (e) { const v = u(e); return C(-v.re, -v.im); }; }
      if (peek() && peek().k === "+") { p++; return unary(); }
      return power();
    }
    function power() {
      const b = atom();
      if (peek() && peek().k === "^") { p++; const x = unary(); return function (e) { return cx.pow(b(e), x(e)); }; }
      return b;
    }
    function atom() {
      const tok = t[p++];
      if (!tok) throw new Error("eof");
      if (tok.k === "num") { const v = C(tok.v); return function () { return v; }; }
      if (tok.k === "const") { const v = tok.v; return function () { return v; }; }
      if (tok.k === "var") { vars[tok.v] = true; return function (e) { return e[tok.v]; }; }
      if (tok.k === "(") { const x = expr(); eat(")"); return x; }
      if (tok.k === "fn") {
        const f = FUNCS[tok.v];
        // sin^2 x / sin^2(x) の形
        let ex = null;
        if (peek() && peek().k === "^") { p++; ex = atom(); }
        let arg;
        if (peek() && peek().k === "(") { p++; arg = expr(); eat(")"); }
        else {
          // sin 2x → sin(2x)。次の関数・演算子・括弧の手前までを引数にする
          arg = power();
          while (peek() && (peek().k === "num" || peek().k === "var" || peek().k === "const")) {
            const L = arg, R2 = power();
            arg = function (e) { return cx.mul(L(e), R2(e)); };
          }
        }
        return ex ? function (e) { return cx.pow(f(arg(e)), ex(e)); } : function (e) { return f(arg(e)); };
      }
      throw new Error("unexpected " + tok.k);
    }
    const fn = expr();
    if (p !== t.length) throw new Error("trailing");
    fn.vars = Object.keys(vars);
    return fn;
  }

  // ---------- 入力した答えを数式として表示（プレビュー用の TeX に変換） ----------
  const TEX_FN = { sin: "\\sin", cos: "\\cos", tan: "\\tan", log: "\\log", ln: "\\ln", exp: "\\exp", sinh: "\\sinh", cosh: "\\cosh",
    arcsin: "\\arcsin", arccos: "\\arccos", arctan: "\\arctan", asin: "\\arcsin", acos: "\\arccos", atan: "\\arctan" };
  function toTex(src) {
    const t = [];
    let p = 0;
    function peek() { return t[p]; }
    function startsAtom(tok) { return tok && (tok.k === "num" || tok.k === "var" || tok.k === "const" || tok.k === "fn" || tok.k === "("); }
    // 返り値 { s: TeX, inner: 括弧を外した中身（括弧で囲まれた式のとき） }
    function expr() {
      let s = term().s;
      while (peek() && (peek().k === "+" || peek().k === "-")) { const op = t[p++].k; s += op + term().s; }
      return { s: s };
    }
    function term() {
      let l = unary();
      for (;;) {
        const tok = peek();
        if (tok && tok.k === "*") { p++; l = { s: l.s + " \\times " + unary().s }; }
        else if (tok && tok.k === "/") { p++; const r = unary(); l = { s: "\\frac{" + (l.inner || l.s) + "}{" + (r.inner || r.s) + "}" }; }
        else if (startsAtom(tok)) { const r = power(); l = { s: l.s + (/\d$/.test(l.s) && /^\d/.test(r.s) ? " \\cdot " : " ") + r.s }; }
        else return l;
      }
    }
    function unary() {
      if (peek() && peek().k === "-") { p++; return { s: "-" + unary().s }; }
      if (peek() && peek().k === "+") { p++; return unary(); }
      return power();
    }
    function power() {
      const b = atom();
      if (peek() && peek().k === "^") { p++; const x = unary(); return { s: "{" + b.s + "}^{" + (x.inner || x.s) + "}" }; }
      return b;
    }
    function atom() {
      const tok = t[p++];
      if (!tok) throw new Error("eof");
      if (tok.k === "num") return { s: String(tok.v) };
      if (tok.k === "const") return { s: tok.n === "pi" ? "\\pi" : tok.n };
      if (tok.k === "var") return { s: tok.v };
      if (tok.k === "(") {
        // 入力途中の空の括弧（雛形の空欄）は □ で表示
        if (!peek() || peek().k === ")") { if (peek()) p++; return { s: "\\left(\\square\\right)", inner: "\\square" }; }
        const x = expr();
        if (peek() && peek().k === ")") p++;
        return { s: "\\left(" + x.s + "\\right)", inner: x.s };
      }
      if (tok.k === "fn") {
        let ex = null;
        if (peek() && peek().k === "^") { p++; ex = atom(); }
        let arg;
        if (peek() && peek().k === "(") {
          p++;
          if (!peek() || peek().k === ")") { if (peek()) p++; arg = "\\square"; }
          else { arg = expr().s; if (peek() && peek().k === ")") p++; }
        }
        else arg = power().s;
        if (tok.v === "sqrt") return { s: "\\sqrt{" + arg + "}" };
        if (tok.v === "abs") return { s: "\\left|" + arg + "\\right|" };
        const name = TEX_FN[tok.v] || "\\operatorname{" + tok.v + "}";
        return { s: name + (ex ? "^{" + (ex.inner || ex.s) + "}" : "") + "\\left(" + arg + "\\right)" };
      }
      throw new Error("unexpected " + tok.k);
    }
    // 複数の答え（カンマ区切り）や「y=…」にも対応
    return src.split(/(,|=)/).map(function (part) {
      if (part === "," ) return ",\\ ";
      if (part === "=") return " = ";
      if (!part) return "";
      t.length = 0; p = 0;
      Array.prototype.push.apply(t, tokenize(part));
      const r = expr();
      if (p < t.length) throw new Error("trailing");
      return r.s;
    }).join("");
  }

  function close(a, b, tol) {
    const scale = Math.max(1, cx.abs(a), cx.abs(b));
    return cx.abs(cx.sub(a, b)) <= tol * scale;
  }

  // 1 つの式どうしが同じかどうか
  function sameExpr(input, key, q) {
    let fa, fb;
    try { fa = parse(input); fb = parse(key); } catch (e) { return false; }
    const vars = Array.from(new Set(fa.vars.concat(fb.vars)));
    const tol = q.tolerance != null ? q.tolerance : 1e-9;
    // upToConstant（不定積分）: 定数の差は同じとみなす
    let tried = 0, ok = 0, d0 = null;
    for (let k = 0; k < 40 && ok < 6; k++) {
      const env = {};
      vars.forEach(function (v) { env[v] = C(0.3 + Math.random() * 2.2); });
      let a, b;
      try { a = fa(env); b = fb(env); } catch (e) { continue; }
      if (!isFinite(a.re) || !isFinite(a.im) || !isFinite(b.re) || !isFinite(b.im)) continue;
      tried++;
      if (q.upToConstant) {
        const d = cx.sub(a, b);
        if (d0 === null) d0 = d;
        else if (cx.abs(cx.sub(d, d0)) > tol * Math.max(1, cx.abs(a), cx.abs(b))) return false;
      } else if (!close(a, b, tol)) return false;
      ok++;
      if (!vars.length && !q.upToConstant) break; // 定数なら 1 回で十分
    }
    return tried > 0;
  }

  // カンマ区切りの複数解（順不同）。例: 正解 "1, -2" に 「-2,1」 も正解
  function splitList(s) { return s.split(/[,、;]/).filter(Boolean); }
  function stripLhs(s, key) {
    // 「y=2x」「x=3」と書いても、正解が式だけならその右辺で判定
    if (key.indexOf("=") < 0 && s.split("=").length === 2) return s.split("=")[1];
    return s;
  }

  // ---------- 集合で答える問題（match: "set"） ----------
  // {1, 2} と {2,1,1} は同じ。外側の { } は省略可。( ) は順序対（順番を区別）。
  // 「なし」「∅」「空集合」は空集合 {}。要素どうしの区切りはカンマ・読点。
  function canonSet(raw) {
    let s = String(raw || "").normalize("NFKC").replace(/[\s　]+/g, "")
      .replace(/[、，]/g, ",").replace(/なし|空集合|∅|φ|ϕ|Ø/g, "{}").toLowerCase();
    if (!s) return null;
    // 外側の { } を省略した書き方（例: 2,5 や {1},{2}）も受け付ける
    return canonParse(s) || canonParse("{" + s + "}");
  }
  function canonParse(s) {
    if (s[0] !== "{") return null;
    let i = 0;
    function item() {
      const c = s[i];
      if (c === "{" || c === "(") {
        const close = c === "{" ? "}" : ")";
        i++;
        const parts = [];
        if (s[i] === close) { i++; }
        else {
          for (;;) {
            parts.push(item());
            if (s[i] === ",") { i++; continue; }
            if (s[i] === close) { i++; break; }
            throw new Error("bad set");
          }
        }
        if (c === "(") return "(" + parts.join(",") + ")";
        const uniq = Array.from(new Set(parts)).sort(function (a, b) { return a.localeCompare(b, "ja", { numeric: true }); });
        return "{" + uniq.join(",") + "}";
      }
      let j = i;
      while (j < s.length && ",{}()".indexOf(s[j]) < 0) j++;
      if (j === i) throw new Error("empty item");
      const atom = s.slice(i, j); i = j;
      return atom;
    }
    try { const v = item(); return i === s.length ? v : null; } catch (e) { return null; }
  }

  // ---------- プログラムの問題 ----------
  // match: "output" … 実行結果。行頭の空白は区別し、行中の空白・タブの数と行末の空白、前後の空行は無視
  function normOutput(s) {
    const lines = String(s || "").normalize("NFKC").replace(/\r/g, "").split("\n").map(function (line) {
      const lead = line.match(/^ */)[0];
      const rest = line.slice(lead.length).replace(/[\t ]+/g, " ").replace(/ +$/, "");
      return rest ? lead + rest : "";
    });
    while (lines.length && !lines[0]) lines.shift();
    while (lines.length && !lines[lines.length - 1]) lines.pop();
    return lines.join("\n");
  }
  // match: "code" … 穴埋め。空白と末尾の ; は無視
  function normCode(s) { return String(s || "").normalize("NFKC").replace(/\s+/g, "").replace(/;+$/, ""); }

  function judge(q, raw) {
    if (q.match === "output" || q.match === "code") {
      const f = q.match === "output" ? normOutput : normCode, a = f(raw);
      if (!a) return false;
      return (Array.isArray(q.answer) ? q.answer : [q.answer]).some(function (k) { return f(k) === a; });
    }
    if (q.match === "ai") return false; // AI 採点（gradeAI）の結果を使う
    if (q.match === "run") return gradeRun(q, raw).ok; // プログラムを実際に実行して採点
    if (q.match === "set") {
      const a = canonSet(raw);
      if (a === null) return false;
      return (Array.isArray(q.answer) ? q.answer : [q.answer]).some(function (k) { return canonSet(k) === a; });
    }
    let input = normalize(raw);
    // 不定積分の積分定数（+C）は書いても書かなくてもよい
    if (q.upToConstant) input = input.replace(/\+[cC]$/, "");
    if (!input) return false;
    const keys = (Array.isArray(q.answer) ? q.answer : [q.answer]).map(normalize);
    return keys.some(function (key) {
      if (input === key) return true;
      if (q.match === "exact") {
        // 言葉で答える問題：句読点と大文字・小文字の違いは無視
        const strip = function (x) { return x.replace(/[,.!?;:、。，．！？；：「」『』（）()]/g, "").toLowerCase(); };
        return strip(input) === strip(key);
      }
      const a = splitList(stripLhs(input, key)), b = splitList(key);
      if (a.length !== b.length) return false;
      if (a.length === 1) return a[0] === b[0] || sameExpr(a[0], b[0], q);
      // 順不同の対応付け
      const used = b.map(function () { return false; });
      return a.every(function (x) {
        const j = b.findIndex(function (y, k) { return !used[k] && (x === y || sameExpr(x, y, q)); });
        if (j < 0) return false;
        used[j] = true; return true;
      });
    });
  }

  // ---------- プログラムを実際に実行して採点（match: "run"） ----------
  // 問題データ:
  //   language: "c"
  //   tests: [{ input: "キーボードから入れる内容", expect: ["表示に含まれていればよい内容", …], not: ["表示されてはいけない内容"], lines: true }]
  //     expect … 順番どおりに表示に含まれていれば正解（入力をうながす文などはあってもよい）
  //              行中の空白・タブの数は問わない。数は前後に別の数字が続いていないこと（"14" は "114" や "14.5" には含まれない）
  //     lines  … true なら expect の各行がこのとおりの行として続けて表示されること（図形など。行頭の空白も区別）
  //   rules: [{ re: /正規表現/, msg: "条件の説明", not: true }] … プログラムの書き方の条件（not: true は「使ってはいけない」）
  const RUNNERS = { c: function (code, stdin) { return window.CInterp.run(code, stdin); } };
  function canRun(q) { return q.match === "run" && !!RUNNERS[q.language || "c"] && (q.language !== "c" || !!window.CInterp); }
  function runProgram(q, code, stdin) { return RUNNERS[q.language || "c"](code, stdin); }
  function normRunLine(l) {
    const lead = l.match(/^ */)[0];
    return lead + l.slice(lead.length).replace(/[ \t]+/g, " ").replace(/ +$/, "");
  }
  function normRunText(s) { return String(s || "").normalize("NFKC").replace(/\r/g, "").replace(/\t/g, " ").split("\n").map(normRunLine); }
  // text の中で、pos 以降に item が（数の区切りを守って）現れる位置。なければ -1
  function findItem(text, item, pos) {
    const word = /[0-9A-Za-z]/;
    for (let k = text.indexOf(item, pos); k >= 0; k = text.indexOf(item, k + 1)) {
      const b = text[k - 1] || "", a = text[k + item.length] || "";
      if (word.test(item[0]) && (word.test(b) || (/[0-9]/.test(item[0]) && (b === "." || b === "-")))) continue;
      if (word.test(item[item.length - 1]) && (word.test(a) || (/[0-9]/.test(item[item.length - 1]) && a === "." && /[0-9]/.test(text[k + item.length + 1] || "")))) continue;
      return k;
    }
    return -1;
  }
  function checkTest(t, out) {
    const lines = normRunText(out);
    if (t.lines) {
      const want = t.expect.map(function (x) { return normRunLine(String(x).normalize("NFKC").replace(/\t/g, " ")); });
      for (let k = 0; k + want.length <= lines.length; k++) {
        if (want.every(function (w, j) { return lines[k + j] === w; })) return { ok: true };
      }
      return { ok: false, why: "表示が期待どおりの行になっていません" };
    }
    const text = lines.join("\n");
    let pos = 0;
    for (let j = 0; j < t.expect.length; j++) {
      const item = normRunText(t.expect[j]).join("\n").trim();
      const k = findItem(text, item, pos);
      if (k < 0) return { ok: false, why: findItem(text, item, 0) >= 0 ? "「" + item + "」の表示の順番が違います" : "「" + item + "」が表示されていません" };
      pos = k + item.length;
    }
    for (let j = 0; j < (t.not || []).length; j++) {
      const item = normRunText(t.not[j]).join("\n").trim();
      if (findItem(text, item, 0) >= 0) return { ok: false, why: "表示してはいけない「" + item + "」が表示されています" };
    }
    return { ok: true };
  }
  // すべてのテストを実行して採点（同じプログラムは結果を使い回す）
  function gradeRun(q, code) {
    code = String(code || "");
    if (q._run && q._run.code === code) return q._run.res;
    let res;
    if (!code.trim()) res = { ok: false, empty: true, tests: [], rules: [] };
    else if (!canRun(q)) res = { ok: false, unsupported: true, tests: [], rules: [] };
    else {
      const rules = (q.rules || []).map(function (r) {
        const hit = r.re.test(code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, " "));
        return { msg: r.msg, ok: r.not ? !hit : hit };
      });
      const tests = (q.tests || []).map(function (t) {
        const r = runProgram(q, code, t.input || "");
        const c = r.error ? { ok: false, why: r.error.kind === "compile" ? "コンパイルエラー" : r.error.kind === "limit" ? "途中で止めました" : "実行時エラー" } : checkTest(t, r.stdout);
        return { t: t, r: r, ok: c.ok, why: c.why || "" };
      });
      res = { ok: tests.length > 0 && tests.every(function (x) { return x.ok; }) && rules.every(function (x) { return x.ok; }), tests: tests, rules: rules };
    }
    q._run = { code: code, res: res };
    return res;
  }
  function consoleHtml(r) {
    const kinds = { compile: "コンパイルエラー", runtime: "実行時エラー", limit: "停止" };
    return esc(r.stdout) +
      (r.error ? '<span class="con-err">' + (r.stdout && !/\n$/.test(r.stdout) ? "\n" : "") + "【" + kinds[r.error.kind] + "】" + (r.error.line ? r.error.line + " 行目: " : "") + esc(r.error.message) + "</span>"
        : '<span class="con-info">' + (r.stdout && !/\n$/.test(r.stdout) ? "\n" : "") + "（プログラムが終了しました。終了コード " + r.exitCode + "）</span>");
  }
  function expectHtml(t) {
    if (t.lines) return '表示がこのとおりになる（行頭の空白も含む）<pre class="code answer-pre">' + esc(t.expect.join("\n")) + "</pre>";
    return "表示に " + t.expect.map(function (x) { return "<code>" + esc(x) + "</code>"; }).join(" → ") + " が" + (t.expect.length > 1 ? "この順に" : "") + "含まれる" +
      ((t.not || []).length ? "（" + t.not.map(function (x) { return "<code>" + esc(x) + "</code>"; }).join("・") + " は表示しない）" : "");
  }
  function inputLabel(t) { return t.input ? "<code>" + esc(t.input.replace(/\n$/, "").replace(/\n/g, " ⏎ ")) + "</code>" : "（入力なし）"; }
  function testsInfoHtml(q) {
    return '<div class="run-tests"><b>採点に使う実行例</b>（プログラムを実際に実行し、すべての例で期待どおりに表示されれば正解）<ol>' +
      q.tests.map(function (t) { return "<li>入力 " + inputLabel(t) + " → " + expectHtml(t) + "</li>"; }).join("") + "</ol>" +
      ((q.rules || []).length ? '<p class="note">条件: ' + q.rules.map(function (r) { return esc(r.msg); }).join(" ／ ") + "</p>" : "") + "</div>";
  }
  function runReportHtml(res) {
    if (res.empty) return '<p class="note">プログラムが書かれていません。</p>';
    if (res.unsupported) return '<p class="note">この言語の実行には対応していません。</p>';
    return '<table class="run-report"><thead><tr><th></th><th>入力</th><th>期待</th><th>あなたのプログラムの表示</th></tr></thead><tbody>' +
      res.tests.map(function (x, k) {
        return '<tr class="' + (x.ok ? "ok" : "ng") + '"><td class="mark">' + (x.ok ? "○" : "×") + "<br><small>例" + (k + 1) + "</small></td><td>" + inputLabel(x.t) + "</td><td>" + expectHtml(x.t) +
          '</td><td><pre class="console small">' + consoleHtml(x.r) + "</pre>" + (x.ok ? "" : '<p class="note ng">' + esc(x.why) + "</p>") + "</td></tr>";
      }).join("") + "</tbody></table>" +
      res.rules.map(function (r) { return '<p class="note ' + (r.ok ? "" : "ng") + '">' + (r.ok ? "○" : "×") + " 条件: " + esc(r.msg) + "</p>"; }).join("");
  }
  const C_TEMPLATE = "#include <stdio.h>\n\nint main(void)\n{\n    \n\n    return 0;\n}\n";

  // ---------- 類題（数値を変えた問題）の生成 ----------
  // 問題データの書き方:
  //   variants: [{ text, answer, explanation }, ...]   … 用意した類題から毎回 1 つを選ぶ
  //   generate: function (r) { return { text, answer, explanation }; } … 毎回数値を作る
  //     r.int(min, max)        min〜max の整数
  //     r.nonzero(min, max)    0 を除く整数
  //     r.pick([..])           配列から 1 つ
  //     r.distinct(n, min, max) 互いに異なる整数 n 個
  //     r.coef(k, "x", first)  係数付きの項を整形（1x→x, -1x→-x, +の付け方）
  const R = {
    int: function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
    nonzero: function (a, b) { let v; do { v = R.int(a, b); } while (v === 0); return v; },
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    distinct: function (n, a, b) { const out = []; while (out.length < n) { const v = R.int(a, b); if (out.indexOf(v) < 0) out.push(v); } return out; },
    coef: function (k, v, first) {
      if (k === 0) return "";
      const sign = k < 0 ? "-" : first ? "" : "+";
      const m = Math.abs(k);
      return sign + (v && m === 1 ? "" : m) + (v || "");
    }
  };
  function materialize(q) {
    let extra = null;
    if (typeof q.generate === "function") {
      for (let k = 0; k < 20 && !extra; k++) { try { extra = q.generate(R); } catch (e) { extra = null; } }
    } else if (Array.isArray(q.variants) && q.variants.length) extra = R.pick(q.variants);
    return extra ? Object.assign({}, q, extra) : q;
  }
  function variantCount(q) {
    if (typeof q.generate === "function") return "∞";
    return Array.isArray(q.variants) ? q.variants.length : 1;
  }

  // ---------- 画面 ----------
  // 科目ページ: 「100 点満点テスト」（問題をランダムに選ぶ）と「問題の種類別に練習」
  //
  // 科目の問題データ（data/<ジャンル>/<科目>.js）:
  //   registerExam({
  //     format: "answer",
  //     title: "微分・積分",
  //     testCount: 10,      // 100 点満点テストの問題数の初期値（既定 10、画面で変えられる）
  //     practiceCount: 5,   // 種類別練習の問題数の初期値（既定 5、画面で変えられる）
  //     timeLimit: 60,      // テストの制限時間（分、省略でなし）
  //     match: "exact",     // 全問を言葉で判定する科目（中国語など）
  //     questions: [{ category: "微分", type: "多項式の微分", generate: ... }, ...]
  //   });
  let ctx = null, session = null, timerId = null;

  function isActive() { return !!session && !session.finished; }
  function leave() { if (timerId) clearInterval(timerId); timerId = null; session = null; window.onbeforeunload = null; }
  function hash() { return session ? "#/" + [session.g.id, session.e.id].join("/") : "#/"; }

  function figuresHtml(q) {
    return (q.image ? [q.image] : []).concat(q.images || []).map(function (src) {
      return '<img class="qimg" src="' + esc(src) + '" alt="図">';
    }).join("");
  }
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function typeOf(q) { return q.type || q.category || "その他"; }

  // カテゴリ → 種類 → 問題 のまとまり
  function groups(data) {
    const cats = [];
    data.questions.forEach(function (q) {
      const cn = q.category || "その他";
      let c = cats.find(function (x) { return x.name === cn; });
      if (!c) { c = { name: cn, types: [] }; cats.push(c); }
      let t = c.types.find(function (x) { return x.name === typeOf(q); });
      if (!t) { t = { name: typeOf(q), qs: [] }; c.types.push(t); }
      t.qs.push(q);
    });
    return cats;
  }

  function historyKey(g, e, mode) { return g.id + "/" + e.id + "/" + mode; }
  function loadHist() { try { return JSON.parse(localStorage.getItem("shiken-history-v1") || "{}"); } catch (err) { return {}; } }

  function renderSubject(c, g, e, data) {
    ctx = c;
    ctx.topbarRight.innerHTML = "";
    const counts = loadCounts(g, e);
    const testN = counts.test || data.testCount || 10;
    const hist = loadHist();
    const recs = hist[historyKey(g, e, "test")] || [];
    const best = recs.length ? Math.max.apply(null, recs.map(function (r) { return r.rate; })) : null;
    const cats = groups(data);
    // 問題の形式（format: "出力予測" など）がある科目は、形式を選んで受けられる
    const formats = [];
    data.questions.forEach(function (q) { if (q.format && formats.indexOf(q.format) < 0) formats.push(q.format); });
    const fmtChecks = formats.length ? '<fieldset class="opts"><legend>出題する形式</legend>' + formats.map(function (f) {
      return '<label><input type="checkbox" class="fmtSel" value="' + esc(f) + '" checked> ' + esc(f) + "</label>";
    }).join("") + "</fieldset>" : "";
    const custom = formats.length ? '<h2>分野と形式を選んで練習</h2><div class="subject-test custom">' +
      '<label>分野 <select id="cuCat"><option value="">すべての分野</option>' + cats.map(function (c) { return "<option>" + esc(c.name) + "</option>"; }).join("") + "</select></label> " +
      '<label>形式 <select id="cuFmt"><option value="">すべての形式</option>' + formats.map(function (f) { return "<option>" + esc(f) + "</option>"; }).join("") + "</select></label> " +
      '<label>問題数 <input type="number" id="cuN" class="count-input" min="1" max="' + MAX_COUNT + '" step="1" inputmode="numeric" value="' + (counts.custom || 10) + '"> 問</label>' +
      '<p class="note">1 問ごとに答え合わせできます。数値やプログラムは解くたびに変わります。</p>' +
      '<button class="btn primary" id="cuBtn">練習を始める</button> <span class="note" id="cuMsg"></span></div>' : "";
    let ti = 0;
    ctx.app.innerHTML = ctx.breadcrumb([{ label: "ジャンル", href: "#/" }, { label: g.name, href: "#/" + g.id }, { label: e.name }]) +
      '<section class="start"><h1>' + esc(data.title || e.name) + "</h1>" +
      '<div class="subject-test"><h2>' + (formats.length ? "総合問題（100 点満点）" : "100 点満点テスト") + "</h2>" +
      "<p>" + (formats.length ? "すべての分野から、いろいろな形式で" : "全 " + data.questions.length + " 種類の問題から") + "ランダムに出題します（1 問あたり 100 ÷ 問題数 点）。" +
      (formats.length ? "" : "数値は解くたびに変わります。") + (data.timeLimit ? "制限時間 " + data.timeLimit + " 分。" : "") + "</p>" +
      (recs.length ? '<p class="note">受験 ' + recs.length + " 回 ・ 最高 " + best + " 点 ・ 前回 " + recs[recs.length - 1].rate + " 点</p>" : "") +
      '<p><label>問題数 <input type="number" id="testN" class="count-input" min="1" max="' + MAX_COUNT + '" step="1" inputmode="numeric" value="' + testN + '"> 問</label> <span class="note" id="testPts">各 ' + fmtPts(100 / testN) + " 点</span></p>" +
      fmtChecks +
      (data.timeLimit ? '<label><input type="checkbox" id="optNoTimer"> 制限時間なし</label>' : "") +
      '<button class="btn primary big" id="testBtn">テストを開始する</button> <span class="note" id="testMsg"></span></div>' + custom +
      '<h2>問題の種類別に練習</h2><p class="note">種類を選ぶと、その種類の問題を続けて解けます（数値違いの類題）。1 問ごとに答え合わせできます。</p>' +
      '<p><label>1 回の問題数 <input type="number" id="typeN" class="count-input" min="1" max="' + MAX_COUNT + '" step="1" inputmode="numeric" value="' + (counts.type || data.practiceCount || 5) + '"> 問</label></p>' +
      cats.map(function (cat) {
        return '<h3 class="cat-h">' + esc(cat.name) + '</h3><div class="list">' + cat.types.map(function (t) {
          const idx = ti++;
          const r = hist[historyKey(g, e, "type:" + t.name)] || [];
          const tf = t.qs[0].format;
          return '<a class="row" href="javascript:void 0" data-type="' + idx + '"><span class="row-title">' + (tf ? '<span class="tag fmt">' + esc(tf) + "</span> " : "") + esc(t.name) + '</span><span class="row-meta">' +
            (r.length ? "練習 " + r.length + " 回 ・ 前回 " + r[r.length - 1].rate + "%" : "未練習") + '</span><span class="chev">›</span></a>';
        }).join("") + "</div>";
      }).join("") +
      inputHelpHtml(data) + "</section>";

    const flat = [];
    cats.forEach(function (cat) { cat.types.forEach(function (t) { flat.push(t); }); });
    function readCount(id, msgId) {
      const el = document.getElementById(id), n = Number(el.value);
      if (!Number.isInteger(n) || n < 1 || n > MAX_COUNT) {
        const m = msgId && document.getElementById(msgId);
        if (m) m.textContent = "問題数は 1〜" + MAX_COUNT + " の整数で入力してください。"; else alert("問題数は 1〜" + MAX_COUNT + " の整数で入力してください。");
        el.focus();
        return 0;
      }
      return n;
    }
    const tn = document.getElementById("testN");
    tn.oninput = function () { const n = Number(tn.value); document.getElementById("testPts").textContent = Number.isInteger(n) && n >= 1 && n <= MAX_COUNT ? "各 " + fmtPts(100 / n) + " 点" : "1〜" + MAX_COUNT + " の整数"; };
    document.getElementById("testBtn").onclick = function () {
      const nTest = readCount("testN", "testMsg");
      if (!nTest) return;
      saveCounts(g, e, { test: nTest });
      const nt = document.getElementById("optNoTimer");
      let src = data;
      if (formats.length) {
        const on = Array.from(document.querySelectorAll(".fmtSel:checked")).map(function (x) { return x.value; });
        if (!on.length) { document.getElementById("testMsg").textContent = "形式を 1 つ以上選んでください。"; return; }
        src = { questions: data.questions.filter(function (q) { return on.indexOf(q.format) >= 0; }) };
      }
      const picked = pickMixed(src.questions, nTest);
      if (!picked.length) { document.getElementById("testMsg").textContent = "出題できる問題がありません。"; return; }
      start(g, e, data, { kind: "test", noTimer: !data.timeLimit || (nt && nt.checked) }, picked);
    };
    const cu = document.getElementById("cuBtn");
    if (cu) cu.onclick = function () {
      const c = document.getElementById("cuCat").value, f = document.getElementById("cuFmt").value, n = readCount("cuN", "cuMsg");
      if (!n) return;
      saveCounts(g, e, { custom: n });
      const pool = data.questions.filter(function (q) { return (!c || q.category === c) && (!f || q.format === f); });
      if (!pool.length) { document.getElementById("cuMsg").textContent = "この組み合わせの問題はありません。"; return; }
      start(g, e, data, { kind: "practice", type: (c || "全分野") + "・" + (f || "全形式"), noTimer: true }, pickMixed(pool, n));
    };
    ctx.app.querySelectorAll("[data-type]").forEach(function (a) {
      a.onclick = function (ev) {
        ev.preventDefault();
        const t = flat[Number(a.dataset.type)];
        const n = readCount("typeN");
        if (!n) return;
        saveCounts(g, e, { type: n });
        start(g, e, data, { kind: "practice", type: t.name, noTimer: true }, pickPractice(t.qs, n));
      };
    });
    typeset(ctx.app);
  }
  function fmtPts(x) { return Math.round(x * 10) / 10; }
  // 問題数（入力した値を科目ごとに覚えておく）
  const MAX_COUNT = 100, COUNT_KEY = "shiken-qcount-v1";
  function loadCounts(g, e) { try { return (JSON.parse(localStorage.getItem(COUNT_KEY) || "{}"))[g.id + "/" + e.id] || {}; } catch (err) { return {}; } }
  function saveCounts(g, e, v) {
    try {
      const all = JSON.parse(localStorage.getItem(COUNT_KEY) || "{}"), k = g.id + "/" + e.id;
      all[k] = Object.assign(all[k] || {}, v);
      localStorage.setItem(COUNT_KEY, JSON.stringify(all));
    } catch (err) { /* 保存できない環境では無視 */ }
  }

  // テスト: カテゴリが偏らないよう、カテゴリを順番に回しながらランダムに選ぶ
  function pickTest(data, n) {
    const byCat = groups(data).map(function (c) {
      return shuffle([].concat.apply([], c.types.map(function (t) { return t.qs; })));
    });
    const out = [];
    let order = shuffle(byCat.map(function (_, i) { return i; }));
    while (out.length < n) {
      let added = false;
      order.forEach(function (ci) { if (out.length < n && byCat[ci].length) { out.push(byCat[ci].shift()); added = true; } });
      if (!added) break;
      order = shuffle(order);
    }
    return shuffle(out);
  }
  // 分野・形式を混ぜて n 問。カテゴリが偏らないように選び、足りなければ類題を作れる問題をくり返し使う
  function pickMixed(qs, n) {
    const out = pickTest({ questions: qs }, n);
    const rep = qs.filter(function (q) { return typeof q.generate === "function" || (Array.isArray(q.variants) && q.variants.length > 1); });
    while (out.length < n && rep.length) out.push(rep[Math.floor(Math.random() * rep.length)]);
    return shuffle(out);
  }
  // 種類別練習: その種類の問題を n 問。数値を作れる問題は同じ問題から何度でも類題を作る
  function pickPractice(qs, n) {
    const out = [];
    let pool = [];
    while (out.length < n) {
      if (!pool.length) pool = shuffle(qs);
      const q = pool.shift();
      const repeatable = typeof q.generate === "function" || (Array.isArray(q.variants) && q.variants.length > 1);
      if (out.indexOf(q) >= 0 && !repeatable && qs.length < n) break; // 固定の問題を使い切った
      out.push(q);
    }
    return out;
  }

  function inputHelpHtml(data) {
    if (data.help) {
      return '<details class="ans"><summary>答えの書き方</summary><ul class="note">' +
        data.help.map(function (h) { return "<li>" + h + "</li>"; }).join("") + "</ul></details>";
    }
    if (data.match === "exact") {
      return '<details class="ans"><summary>答えの書き方</summary><ul class="note">' +
        "<li>最終的な答えだけを書きます。</li><li>句読点（。、？！など）、空白、大文字・小文字の違いは無視して判定します。</li>" +
        "<li>正解として認める書き方が複数ある問題は、そのどれと一致しても正解です。</li></ul></details>";
    }
    return '<details class="ans"><summary>答えの書き方</summary><ul class="note">' +
      "<li>最終的な答えだけを書きます（途中式は不要）。</li>" +
      "<li>掛け算は <code>*</code> か省略（<code>2x</code>）、累乗は <code>^</code>（<code>x^2</code>）、分数は <code>/</code>（<code>(x+1)/2</code>）。</li>" +
      "<li><code>sqrt(2)</code>、<code>pi</code>、<code>e^(2x)</code>、<code>log(x)</code>（自然対数）、<code>sin(x)</code>、虚数単位 <code>i</code> が使えます。√ や π も可。</li>" +
      "<li>答えが複数あるときはカンマで区切ります（順不同）：<code>1, -2</code></li>" +
      "<li>同じ値・同じ式なら書き方が違っても正解です（<code>1/2</code> と <code>0.5</code>、<code>2x+1</code> と <code>1+2x</code> など）。</li>" +
      "</ul></details>";
  }

  function start(g, e, data, opts, picked) {
    session = {
      g: g, e: e, data: data, opts: opts, picked: picked,
      qs: picked.map(function (q) { return materialize(Object.assign({ match: data.match, language: data.language }, q)); }),
      cur: 0, start: Date.now(), limit: opts.noTimer || !data.timeLimit ? 0 : data.timeLimit * 60, finished: false
    };
    session.answers = session.qs.map(function () { return ""; });
    session.checked = session.qs.map(function () { return false; });
    session.rewritten = session.qs.map(function () { return null; }); // 「回答を書き換え」で表示した答え
    session.manual = session.qs.map(function () { return null; });    // プログラムを書く問題の採点（true/false、未採点は null）
    session.reasons = session.qs.map(function () { return ""; });     // Claude の採点理由
    session.stdin = session.qs.map(function (q) { return q.tests && q.tests[0] ? q.tests[0].input || "" : ""; }); // 「実行」で使う入力
    session.runOut = session.qs.map(function () { return null; });    // 「実行」の結果
    window.onbeforeunload = function () { return "解答中です。"; };
    renderQuestion();
    if (timerId) clearInterval(timerId);
    timerId = setInterval(tick, 500);
  }

  function tick() {
    if (!session || session.finished) return;
    const el = document.getElementById("timer");
    const elapsed = (Date.now() - session.start) / 1000;
    if (session.limit) {
      const left = session.limit - elapsed;
      if (el) { el.textContent = "残り " + fmtTime(left); el.classList.toggle("warn", left <= 300); }
      if (left <= 0) finish(true);
    } else if (el) el.textContent = "経過 " + fmtTime(elapsed);
  }

  function modeTitle(s) { return s.opts.kind === "test" ? "100 点満点テスト" : "練習：" + s.opts.type; }

  // ---------- プログラムの表示・選択肢・複数行の解答欄 ----------
  // q.code    … 問題のプログラム（【A】は空欄、// ←(ア) などの印はそのまま表示）
  // q.choices … 選択肢の配列。ボタンで選び、答えは a, b, c… の記号（match: "set"）
  // q.multiline … 複数行の解答欄（実行結果・プログラムを書く問題）
  const CH_LABELS = ["a", "b", "c", "d", "e", "f"];
  function codeHtml(q) {
    if (!q.code) return "";
    if (q.language === "c" && window.CodeEditor) return '<pre class="code hl">' + window.CodeEditor.highlight(q.code).replace(/【([A-Zア-ン])】/g, '<span class="blank">$1</span>') + "</pre>";
    return '<pre class="code">' + esc(q.code).replace(/【([A-Zア-ン])】/g, '<span class="blank">$1</span>') + "</pre>";
  }
  function isLong(q) { return !!q.multiline; }
  function answerBlock(text, long, lang) {
    if (long && lang === "c" && window.CodeEditor) return '<pre class="code answer-pre hl">' + window.CodeEditor.highlight(text) + "</pre>";
    return long ? '<pre class="code answer-pre">' + esc(text) + "</pre>" : '<span class="math">' + esc(text) + "</span>";
  }
  function answerFieldHtml(s, i, q, checked) {
    if (q.match === "run") {
      return testsInfoHtml(q) +
        '<div class="answer-label">プログラム <span class="note">（' + (checked ? "答え合わせ済み" : "Tab で字下げ、Ctrl+/ でコメント。下の「▶ 実行」で動かせます") + "）</span></div>" +
        '<div id="codeEd"></div>' +
        '<div class="run-panel"><label class="run-stdin">キーボードからの入力（実行するときに使う。複数あるときは改行か空白で区切る）' +
        '<textarea id="runStdin" class="essay-input code-input" rows="' + Math.min(6, Math.max(2, s.stdin[i].split("\n").length)) + '" spellcheck="false" autocomplete="off">' + esc(s.stdin[i]) + "</textarea></label>" +
        '<div class="actions"><button type="button" class="btn primary" id="runBtn">▶ 実行</button>' +
        (q.tests && q.tests.length > 1 ? q.tests.map(function (t, k) { return '<button type="button" class="btn small" data-ex="' + k + '">例' + (k + 1) + "の入力</button>"; }).join("") : "") + "</div>" +
        '<div class="console-label">実行結果</div><pre class="console" id="runOut">' + (s.runOut[i] || '<span class="con-info">「▶ 実行」を押すと、ここに表示されます。</span>') + "</pre></div>";
    }
    if (q.choices) {
      return '<div class="choice-list">' + q.choices.map(function (c, k) {
        const lab = CH_LABELS[k], on = s.answers[i] === lab;
        return '<button type="button" class="choice-btn' + (on ? " chosen" : "") + '" data-choice="' + lab + '"' + (checked ? " disabled" : "") + "><b>" + lab + "</b> " + esc(c) + "</button>";
      }).join("") + '</div><input type="hidden" id="ansInput" value="' + esc(s.answers[i]) + '">';
    }
    const ph = q.placeholder || (q.match === "ai" ? "プログラムをすべて書く" : q.match === "output" ? "表示される内容をそのまま書く（改行も含める）" : "最終的な答えを入力");
    if (isLong(q)) {
      return '<label class="answer-label">' + (q.match === "ai" ? "プログラム" : "答え") +
        '<textarea id="ansInput" class="essay-input code-input" rows="' + (q.rows || (q.match === "ai" ? 14 : 6)) + '" autocomplete="off" spellcheck="false"' + (checked ? " disabled" : "") + ' placeholder="' + esc(ph) + '">' + esc(s.answers[i]) + "</textarea></label>";
    }
    return '<label class="answer-label">答え' + (q.unit ? "（単位: " + esc(q.unit) + "）" : "") +
      '<input type="text" id="ansInput" class="essay-input' + (q.match === "code" ? " code-input" : "") + '" autocomplete="off" spellcheck="false" value="' + esc(s.answers[i]) + '"' + (checked ? " disabled" : "") + ' placeholder="' + esc(ph) + '"></label>';
  }
  // 正誤（プログラムを書く問題は、自己採点か Claude の採点結果）
  function judgeAt(s, k) {
    const q = s.qs[k];
    if (q.match === "ai") return s.manual[k] === true;
    if (q.match === "run") return gradeRun(q, s.answers[k]).ok;
    return judge(q, s.answers[k]);
  }

  function renderQuestion() {
    const s = session, i = s.cur, q = s.qs[i];
    const practice = s.opts.kind === "practice";
    const checked = s.checked[i], ok = checked && judgeAt(s, i);
    const ai = q.match === "ai";
    ctx.topbarRight.innerHTML = '<span class="timer" id="timer"></span><button class="btn danger" id="finishBtn">終了して採点</button>';
    let fb = "";
    if (checked && q.match === "run") {
      const res = gradeRun(q, s.answers[i]);
      fb = '<div class="feedback ' + (res.ok ? "ok" : "ng") + '"><b>' + (res.ok ? "○ 正解（すべての実行例で期待どおりに動きました）" : "× 不正解") + "</b>" + runReportHtml(res) +
        "<p><b>模範解答（例）</b></p>" + answerBlock(displayAnswer(q), true, q.language) +
        (q.explanation ? '<div class="expl math"><b>解説</b><p>' + nl2br(q.explanation) + "</p></div>" : "") + "</div>";
    } else if (checked && ai) {
      fb = '<div class="feedback"><b>模範解答（例）</b>' + answerBlock(displayAnswer(q), true) +
        (q.explanation ? '<div class="expl math"><b>解説</b><p>' + nl2br(q.explanation) + "</p></div>" : "") +
        '<p class="note">プログラムの書き方は 1 通りではありません。模範解答と見比べて、自分のプログラムが課題どおりに動くか判定してください（結果画面では Claude にまとめて採点してもらうこともできます）。</p>' +
        '<div class="actions"><button class="btn' + (s.manual[i] === true ? " primary" : "") + '" data-self="1">○ 正しく動く</button><button class="btn' + (s.manual[i] === false ? " primary" : "") + '" data-self="0">× 動かない・違う</button></div></div>';
    } else if (checked) {
      fb = '<div class="feedback ' + (ok ? "ok" : "ng") + '"><b>' + (ok ? "○ 正解" : "× 不正解") + "</b><p>正解: " + answerBlock(displayAnswer(q), isLong(q)) + "</p>" +
        (q.explanation ? '<div class="expl math"><b>解説</b><p>' + nl2br(q.explanation) + "</p></div>" : "") + "</div>";
    }
    const plain = q.choices || isLong(q) || q.match === "code";
    ctx.app.innerHTML = '<div class="answer-mode"><p class="note">' + esc(s.e.name) + " ・ " + esc(modeTitle(s)) + "</p>" +
      '<nav class="essay-tabs">' + s.qs.map(function (_, k) {
        return '<button class="btn' + (k === i ? " primary" : "") + (s.answers[k].trim() ? " done" : "") + '" data-go="' + k + '">' + (k + 1) + "</button>";
      }).join("") + "</nav>" +
      '<section class="qpane"><div class="qhead"><span class="qno">問' + (i + 1) + "</span>" +
      (q.category ? '<span class="tag">' + esc(q.category) + "</span>" : "") + (q.format ? '<span class="tag fmt">' + esc(q.format) + "</span>" : "") +
      (q.type && !practice ? "<span>" + esc(q.type) + "</span>" : "") + "</div>" +
      '<div class="qtext math">' + nl2br(q.text) + "</div>" + codeHtml(q) + figuresHtml(q) +
      answerFieldHtml(s, i, q, checked) +
      (checked || plain ? "" : rewriteHtml(s, i) + (useKeyboard(s) ? keyboardHtml(s) : "")) +
      fb +
      '<div class="qnav"><button class="btn" id="prevBtn"' + (i === 0 ? " disabled" : "") + ">‹ 前へ</button>" +
      (practice && !checked ? '<button class="btn" id="checkBtn">' + (ai ? "模範解答を見て自己採点" : q.match === "run" ? "実行して答え合わせ" : "答え合わせ") + "</button>" : "") +
      (i < s.qs.length - 1 ? '<button class="btn primary" id="nextBtn">次へ ›</button>' : '<button class="btn primary" id="endBtn">終了して採点</button>') +
      "</div></section></div>";

    const inp = document.getElementById("ansInput");
    if (q.match === "run") bindRun(s, i, q, checked);
    if (inp) {
    function changed() { s.answers[i] = inp.value; inp.dispatchEvent(new Event("input")); }
    inp.oninput = function () { s.answers[i] = inp.value; };
    if (!plain) { bindKeyboard(inp, changed); bindRewrite(s, i, inp); }
    inp.onkeydown = function (ev) {
      if (inp.tagName === "TEXTAREA") {
        if (ev.key === "Tab" && !ev.isComposing) { // Tab で字下げ（4 文字の空白）
          ev.preventDefault();
          const a = inp.selectionStart, z = inp.selectionEnd, v = inp.value;
          inp.value = v.slice(0, a) + "    " + v.slice(z);
          inp.setSelectionRange(a + 4, a + 4);
          s.answers[i] = inp.value;
        }
        return;
      }
      if (ev.key !== "Enter" || ev.isComposing) return;
      const cb = document.getElementById("checkBtn");
      (cb || document.getElementById("nextBtn") || document.getElementById("endBtn")).click();
    };
    ctx.app.querySelectorAll("[data-choice]").forEach(function (b) {
      b.onclick = function () { s.answers[i] = b.dataset.choice; renderQuestion(); };
    });
    ctx.app.querySelectorAll("[data-self]").forEach(function (b) {
      b.onclick = function () { s.manual[i] = b.dataset.self === "1"; renderQuestion(); };
    });
    if (!checked && !q.choices) inp.focus();
    }
    ctx.app.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { go(Number(b.dataset.go)); }; });
    document.getElementById("prevBtn").onclick = function () { go(i - 1); };
    const nb = document.getElementById("nextBtn"); if (nb) nb.onclick = function () { go(i + 1); };
    const eb = document.getElementById("endBtn"); if (eb) eb.onclick = confirmFinish;
    const cb = document.getElementById("checkBtn"); if (cb) cb.onclick = function () { s.checked[i] = true; renderQuestion(); };
    document.getElementById("finishBtn").onclick = confirmFinish;
    typeset(ctx.app);
    tick();
  }

  // ---------- プログラムを書く問題のエディタと「実行」 ----------
  function bindRun(s, i, q, checked) {
    const box = document.getElementById("codeEd");
    const tab = ctx.app.querySelector('[data-go="' + i + '"]');
    const ed = window.CodeEditor ? window.CodeEditor.create(box, {
      value: s.answers[i] || (q.language === "c" ? C_TEMPLATE : ""),
      readOnly: checked,
      onChange: function (v) { s.answers[i] = v; if (tab) tab.classList.toggle("done", !!v.trim()); }
    }) : null;
    if (!ed) box.innerHTML = '<p class="note">エディタを読み込めませんでした。</p>';
    const stdin = document.getElementById("runStdin"), out = document.getElementById("runOut");
    stdin.oninput = function () { s.stdin[i] = stdin.value; };
    ctx.app.querySelectorAll("[data-ex]").forEach(function (b) {
      b.onclick = function () {
        stdin.value = s.stdin[i] = q.tests[Number(b.dataset.ex)].input || "";
        stdin.rows = Math.min(6, Math.max(2, stdin.value.split("\n").length));
      };
    });
    document.getElementById("runBtn").onclick = function () {
      const code = ed ? ed.getValue() : s.answers[i];
      if (!canRun(q)) { out.innerHTML = '<span class="con-err">この言語の実行には対応していません。</span>'; return; }
      let input = stdin.value;
      if (input && !/\n$/.test(input)) input += "\n"; // 最後の Enter を補う
      out.innerHTML = '<span class="con-info">実行中…</span>';
      setTimeout(function () { // 「実行中…」を表示してから実行する
        const r = runProgram(q, code, input);
        s.runOut[i] = consoleHtml(r);
        out.innerHTML = s.runOut[i];
        out.classList.toggle("has-err", !!r.error);
      }, 10);
    };
    if (ed && !checked && !s.answers[i]) setTimeout(function () { // ひな形の main の中にカーソルを置く
      const ta = ed.textarea, p = C_TEMPLATE.indexOf("    \n") + 4;
      if (q.language === "c") { ta.focus(); ta.setSelectionRange(p, p); }
    }, 0);
  }

  // ---------- 数式キーボード（数学・物理学） ----------
  // ins の "|" は入力後のカーソル位置。文字を選択してから押すと、選択部分を | の位置に入れる。
  // タブの切り替えなしで全てのキーを 1 画面に並べる（左: 数字と演算、右: 文字・記号・関数、物理学は変数も）
  const KB_NUM = [
    ["7", "7"], ["8", "8"], ["9", "9"], ["$\\div$", "/"], ["$($", "("],
    ["4", "4"], ["5", "5"], ["6", "6"], ["$\\times$", "*"], ["$)$", ")"],
    ["1", "1"], ["2", "2"], ["3", "3"], ["$-$", "-"], ["$=$", "="],
    ["0", "0"], [".", "."], ["$,$", ", "], ["$+$", "+"], ["$\\pi$", "pi"]
  ];
  const KB_FN = [
    ["$x$", "x"], ["$y$", "y"], ["$e$", "e"], ["$i$", "i"], ["$|\\square|$", "abs(|)"],
    ["$\\square^{\\square}$", "^(|)"], ["$x^2$", "^2"], ["$\\sqrt{\\square}$", "sqrt(|)"], ["$\\frac{\\square}{\\square}$", "(|)/()"], ["$x^{-1}$", "^(-1)"],
    ["$\\sin$", "sin(|)"], ["$\\cos$", "cos(|)"], ["$\\tan$", "tan(|)"], ["$\\log$", "log(|)"], ["$e^{\\square}$", "e^(|)"],
    ["$\\arcsin$", "arcsin(|)"], ["$\\arccos$", "arccos(|)"], ["$\\arctan$", "arctan(|)"], ["$\\sinh$", "sinh(|)"], ["$\\cosh$", "cosh(|)"]
  ];
  const KB_PHYS = [
    ["$\\times 10^{\\square}$", "*10^(|)"], ["$t$", "t"], ["$m$", "m"], ["$v$", "v"], ["$a$", "a"],
    ["$g$", "g"], ["$k$", "k"], ["$q$", "q"], ["$r$", "r"], ["$R$", "R"]
  ];
  function useKeyboard(s) { return s.data.keyboard != null ? !!s.data.keyboard : s.g.id === "math" || s.g.id === "physics"; }
  function keyboardHtml(s) {
    function block(keys, cls) {
      return '<div class="mathkb-keys ' + cls + '">' + keys.map(function (key) {
        return '<button type="button" class="mathkb-key" data-ins="' + esc(key[1]) + '">' + key[0] + "</button>";
      }).join("") + "</div>";
    }
    return '<div class="mathkb" id="mathkb"><div class="mathkb-blocks">' + block(KB_NUM, "num") + block(KB_FN, "fn") +
      (s.g.id === "physics" ? block(KB_PHYS, "phys") : "") + "</div>" +
      '<div class="mathkb-ctl"><button type="button" class="mathkb-key" data-kbctl="left">←</button><button type="button" class="mathkb-key" data-kbctl="right">→</button>' +
      '<button type="button" class="mathkb-key" data-kbctl="back">⌫</button><button type="button" class="mathkb-key" data-kbctl="clear">クリア</button></div></div>';
  }
  function bindKeyboard(inp, onChange) {
    const kb = document.getElementById("mathkb");
    if (!kb) return;
    // ボタンを押しても入力欄のカーソルが外れないようにする
    kb.addEventListener("mousedown", function (ev) { if (ev.target.closest("button")) ev.preventDefault(); });
    kb.querySelectorAll("[data-ins]").forEach(function (b) {
      b.onclick = function () {
        const v = inp.value, a = inp.selectionStart == null ? v.length : inp.selectionStart, z = inp.selectionEnd == null ? v.length : inp.selectionEnd;
        const sel = v.slice(a, z), tpl = b.dataset.ins, bar = tpl.indexOf("|");
        let ins, caret;
        if (bar >= 0) { ins = tpl.slice(0, bar) + sel + tpl.slice(bar + 1); caret = a + bar + sel.length; }
        else { ins = tpl; caret = a + tpl.length; }
        inp.value = v.slice(0, a) + ins + v.slice(z);
        inp.focus(); inp.setSelectionRange(caret, caret);
        onChange();
      };
    });
    kb.querySelectorAll("[data-kbctl]").forEach(function (b) {
      b.onclick = function () {
        const c = b.dataset.kbctl, v = inp.value;
        let a = inp.selectionStart == null ? v.length : inp.selectionStart, z = inp.selectionEnd == null ? v.length : inp.selectionEnd;
        if (c === "clear") { inp.value = ""; a = 0; }
        else if (c === "back") {
          if (a === z && a > 0) a--;
          inp.value = v.slice(0, a) + v.slice(z);
        } else if (c === "left") a = Math.max(0, a - 1);
        else a = Math.min(v.length, (a === z ? a + 1 : z));
        inp.focus(); inp.setSelectionRange(a, a);
        onChange();
      };
    });
  }
  // ---------- 「回答を書き換え」: 入力した答えを、数式（数学・物理学）や普通の文字として別の枠に表示 ----------
  let rewriteSeq = 0;
  function renderAnswer(el, v, asMath) {
    const seq = ++rewriteSeq; // 古い描画が後から上書きしないように
    el.dataset.seq = seq;
    if (!v) { el.innerHTML = '<span class="note">答えが入力されていません</span>'; return; }
    if (!asMath) { el.textContent = v; return; }
    let tex = null;
    try { tex = toTex(normalize(v)); } catch (e) { tex = null; }
    if (tex === null) { el.innerHTML = '<span class="note">式として読み取れません（括弧の対応などを確認）</span>'; return; }
    loadKatex().then(function () {
      if (el.dataset.seq !== String(seq)) return;
      if (window.katex) { try { window.katex.render(tex, el, { throwOnError: false, displayMode: true }); return; } catch (e) { /* 下へ */ } }
      el.textContent = v;
    });
  }
  function rewriteHtml(s, i) {
    const done = s.rewritten[i] != null;
    return '<div class="rewrite"><button type="button" class="btn" id="rewriteBtn">回答を書き換え</button>' +
      '<span class="note">入力した答えを' + (useKeyboard(s) ? "数式" : "文字") + 'にして下の枠に表示します</span></div>' +
      '<div class="rewrite-box"' + (done ? "" : " hidden") + ' id="rewriteBox"><div class="rewrite-label">書き換えた回答<span class="note" id="rewriteStale" hidden>（入力が変わりました。もう一度押すと更新されます）</span></div>' +
      '<div class="rewrite-out" id="rewriteOut"></div></div>';
  }
  function bindRewrite(s, i, inp) {
    const btn = document.getElementById("rewriteBtn");
    if (!btn) return;
    const box = document.getElementById("rewriteBox"), out = document.getElementById("rewriteOut"), stale = document.getElementById("rewriteStale");
    function show() {
      box.hidden = false;
      renderAnswer(out, s.rewritten[i].trim(), useKeyboard(s));
      stale.hidden = s.rewritten[i] === inp.value;
    }
    btn.addEventListener("mousedown", function (ev) { ev.preventDefault(); }); // 入力欄のカーソルを外さない
    btn.onclick = function () { s.rewritten[i] = inp.value; show(); };
    inp.addEventListener("input", function () { if (s.rewritten[i] != null) stale.hidden = s.rewritten[i] === inp.value; });
    if (s.rewritten[i] != null) show();
  }

  function displayAnswer(q) { return q.answerDisplay || (Array.isArray(q.answer) ? q.answer[0] : q.answer); }

  function go(k) { if (k < 0 || k >= session.qs.length) return; session.cur = k; renderQuestion(); window.scrollTo(0, 0); }

  function confirmFinish() {
    const empty = session.answers.filter(function (a) { return !a.trim(); }).length;
    if (confirm("終了して採点しますか？" + (empty ? "\n（未解答が " + empty + " 問あります）" : ""))) finish(false);
  }

  // ---------- プログラムを書く問題を Claude にまとめて採点してもらう（無料：コピペ） ----------
  function aiPending(s) { return s.qs.map(function (q, k) { return k; }).filter(function (k) { return s.qs[k].match === "ai"; }); }
  function buildCodePrompt(s) {
    const ks = aiPending(s).filter(function (k) { return s.answers[k].trim(); });
    return [
      "あなたは大学の C 言語（プログラミング演習）の採点者です。次の各問について、受験者のプログラムが課題の条件どおりに動くかを判定してください。",
      "- 環境は Visual Studio の C。scanf_s / scanf のどちらを使ってもよい。",
      "- 表示する文の言い回しや空白の違いは、課題で指定されていない限り問わない。",
      "- コンパイルエラーになる誤り、課題と違う動作、無限ループなどは不正解。模範解答と書き方が違っても、動作が正しければ正解。",
      "- 返事は次の形の JSON だけにしてください（説明文は不要）。",
      '{"results":[{"no":問番号,"correct":true または false,"reason":"短い理由"}]}',
      ""
    ].concat(ks.map(function (k) {
      const q = s.qs[k];
      return "## 問" + (k + 1) + "\n### 課題\n" + q.text + "\n### 模範解答（参考）\n```c\n" + displayAnswer(q) + "\n```\n### 受験者のプログラム\n```c\n" + s.answers[k] + "\n```\n";
    })).join("\n");
  }
  function applyCodeReply(s, text) {
    const a = text.indexOf("{"), z = text.lastIndexOf("}");
    if (a < 0 || z <= a) return 0;
    let obj;
    try { obj = JSON.parse(text.slice(a, z + 1)); } catch (e) { return 0; }
    let n = 0;
    (obj.results || []).forEach(function (r) {
      const k = Number(r.no) - 1;
      if (s.qs[k] && s.qs[k].match === "ai" && typeof r.correct === "boolean") { s.manual[k] = r.correct; s.reasons[k] = String(r.reason || ""); n++; }
    });
    return n;
  }

  function finish(timeUp) {
    const s = session;
    s.finished = true;
    if (timerId) clearInterval(timerId); timerId = null;
    window.onbeforeunload = null;
    s.elapsed = Math.min((Date.now() - s.start) / 1000, s.limit || Infinity);
    s.timeUp = timeUp;
    s.histIdx = null;
    renderResult(s);
  }

  function renderResult(s) {
    const elapsed = s.elapsed, timeUp = s.timeUp;
    const isTest = s.opts.kind === "test";
    // 配点: points があればその比で、なければ均等。合計 100 点に換算
    const w = s.qs.map(function (q) { return q.points || 1; });
    const wsum = w.reduce(function (a, b) { return a + b; }, 0);
    const results = s.qs.map(function (q, k) {
      const ok = judgeAt(s, k);
      const pending = q.match === "ai" && s.manual[k] === null && !!s.answers[k].trim();
      if (q.match === "run") gradeRun(q, s.answers[k]);
      return { q: q, src: s.picked[k], ans: s.answers[k].trim(), ok: ok, pending: pending, pts: 100 * w[k] / wsum };
    });
    const correct = results.filter(function (r) { return r.ok; }).length;
    const score = Math.round(results.reduce(function (a, r) { return a + (r.ok ? r.pts : 0); }, 0));
    const pass = isTest && s.data.passingRate != null ? score >= s.data.passingRate : null;
    try { // 記録（あとから採点し直したら同じ記録を更新）
      const h = loadHist();
      const key = historyKey(s.g, s.e, isTest ? "test" : "type:" + s.opts.type);
      const rec = { date: new Date().toISOString(), correct: correct, total: results.length, rate: score };
      h[key] = h[key] || [];
      if (s.histIdx === null) { h[key].push(rec); s.histIdx = h[key].length - 1; } else h[key][s.histIdx] = rec;
      localStorage.setItem("shiken-history-v1", JSON.stringify(h));
    } catch (err) { /* 無視 */ }

    ctx.topbarRight.innerHTML = "";
    const wrong = results.filter(function (r) { return !r.ok; });
    const nPending = results.filter(function (r) { return r.pending; }).length;
    const hasAi = results.some(function (r) { return r.q.match === "ai" && r.ans; });
    const aiPanel = hasAi ? '<div class="ai-grade"><h2>プログラムを書く問題の採点' + (nPending ? "（未採点 " + nPending + " 問）" : "") + "</h2>" +
      '<p class="note">各問の「○ 正しく動く／× 動かない」で自己採点するか、下の手順で Claude にまとめて採点してもらえます（無料）。</p>' +
      '<ol class="note"><li><button class="btn" id="copyPrompt">採点用の文をコピー</button> を押し、Claude（claude.ai やアプリ）に貼り付けて送る。</li>' +
      '<li>Claude の返事（JSON）をそのまま下に貼り付けて「採点に反映」を押す。</li></ol>' +
      '<textarea id="aiReply" class="essay-input code-input" rows="4" placeholder="{&quot;results&quot;:[...]} を貼り付け"></textarea>' +
      '<div class="actions"><button class="btn primary" id="applyReply">採点に反映</button><span class="note" id="aiMsg"></span></div></div>' : "";
    ctx.app.innerHTML = '<section class="result">' +
      (timeUp ? '<p class="timeup">制限時間になったため、自動で採点しました。</p>' : "") +
      "<h1>" + esc(s.e.name) + " ・ " + esc(modeTitle(s)) + " の結果</h1>" +
      '<div class="score"><div class="big-rate ' + (pass === null ? "" : pass ? "ok" : "ng") + '">' + score + "<small>" + (isTest ? "点" : "%") + "</small></div>" +
      "<div><p>" + correct + " / " + results.length + " 問正解" + (isTest ? "（100 点満点）" : "") + "</p><p>所要時間 " + fmtTime(elapsed) + "</p>" +
      (pass === null ? "" : '<p class="verdict ' + (pass ? "ok" : "ng") + '">' + (pass ? "合格ライン到達" : "合格ライン未達") + "（" + s.data.passingRate + " 点）</p>") + "</div></div>" +
      '<div class="actions">' + (wrong.length ? '<button class="btn primary" id="retryWrong">間違えた問題の類題を解く</button>' : "") +
      '<button class="btn' + (wrong.length ? "" : " primary") + '" id="again">' + (isTest ? "新しいテストを受ける" : "同じ種類をもう一度") + "</button>" +
      '<button class="btn" id="backSubj">' + esc(s.e.name) + " に戻る</button></div>" + aiPanel +
      '<div class="answers">' + results.map(function (r, k) {
        const long = isLong(r.q), ai = r.q.match === "ai";
        const mark = r.pending ? "？" : r.ok ? "○" : "×";
        const run = r.q.match === "run";
        const mine = !r.ans ? "未解答" : r.q.choices ? esc(r.ans) + "（" + esc(r.q.choices[CH_LABELS.indexOf(r.ans)] || "") + "）" : long ? answerBlock(r.ans, true, r.q.language) : "<code>" + esc(r.ans) + "</code>";
        return '<details class="ans ' + (r.pending ? "pending" : r.ok ? "ok" : "ng") + '"' + (r.ok ? "" : " open") + '><summary><span class="mark">' + mark + "</span> 問" + (k + 1) +
          (r.q.type || r.q.category ? "　" + esc(r.q.type || r.q.category) : "") + (r.q.format ? "　［" + esc(r.q.format) + "］" : "") +
          (isTest ? "　" + (r.ok ? fmtPts(r.pts) : 0) + " / " + fmtPts(r.pts) + " 点" : "") + (r.pending ? "　未採点" : "") + "</summary>" +
          '<div class="qtext math">' + nl2br(r.q.text) + "</div>" + codeHtml(r.q) + figuresHtml(r.q) +
          "<div>あなたの答え: " + mine + "</div>" +
          (r.ans && useKeyboard(s) && !long && !r.q.choices ? '<div class="rewrite-out small" data-rend="' + k + '"></div>' : "") +
          (run && r.ans ? '<div class="run-result"><b>実行して採点した結果</b>' + runReportHtml(gradeRun(r.q, s.answers[k])) + "</div>" : "") +
          "<div>" + (ai || run ? "模範解答（例）" : "正解") + ": " + answerBlock(displayAnswer(r.q), long, r.q.language) + "</div>" +
          (ai && s.reasons[k] ? '<p class="note">Claude の判定理由: ' + esc(s.reasons[k]) + "</p>" : "") +
          (ai && r.ans ? '<div class="actions"><button class="btn' + (s.manual[k] === true ? " primary" : "") + '" data-rself="' + k + '" data-v="1">○ 正しく動く</button><button class="btn' + (s.manual[k] === false ? " primary" : "") + '" data-rself="' + k + '" data-v="0">× 動かない・違う</button></div>' : "") +
          (r.q.explanation ? '<div class="expl math"><b>解説</b><p>' + nl2br(r.q.explanation) + "</p></div>" : "") + "</details>";
      }).join("") + "</div></section>";
    ctx.app.querySelectorAll("[data-rself]").forEach(function (b) {
      b.onclick = function () { s.manual[Number(b.dataset.rself)] = b.dataset.v === "1"; const y = window.scrollY; renderResult(s); window.scrollTo(0, y); };
    });
    const cp = document.getElementById("copyPrompt");
    if (cp) cp.onclick = function () {
      const text = buildCodePrompt(s), msg = document.getElementById("aiMsg");
      if (!text.includes("## 問")) { msg.textContent = "採点するプログラムがありません。"; return; }
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { msg.textContent = "コピーしました。Claude に貼り付けて送ってください。"; },
        function () { document.getElementById("aiReply").value = text; msg.textContent = "コピーできなかったので、下の欄に表示しました。全部選んでコピーしてください。"; });
    };
    const ap = document.getElementById("applyReply");
    if (ap) ap.onclick = function () {
      const n = applyCodeReply(s, document.getElementById("aiReply").value);
      if (!n) { document.getElementById("aiMsg").textContent = "JSON を読み取れませんでした。Claude の返事をそのまま貼り付けてください。"; return; }
      renderResult(s);
      document.getElementById("aiMsg").textContent = n + " 問の採点を反映しました。";
    };
    document.getElementById("again").onclick = function () {
      if (isTest) start(s.g, s.e, s.data, s.opts, pickTest(s.data, s.qs.length));
      else start(s.g, s.e, s.data, s.opts, pickPractice(s.picked.filter(function (q, k, a) { return a.indexOf(q) === k; }), s.qs.length));
    };
    document.getElementById("backSubj").onclick = function () { session = null; renderSubject(ctx, s.g, s.e, s.data); window.scrollTo(0, 0); };
    const rw = document.getElementById("retryWrong");
    if (rw) rw.onclick = function () {
      start(s.g, s.e, s.data, { kind: "practice", type: "間違えた問題の類題", noTimer: true }, wrong.map(function (r) { return r.src; }));
    };
    ctx.app.querySelectorAll("[data-rend]").forEach(function (el) { renderAnswer(el, results[Number(el.dataset.rend)].ans, true); });
    typeset(ctx.app);
    window.scrollTo(0, 0);
  }

  window.AnswerMode = { _normalize: normalize, _parse: parse, _gradeRun: gradeRun, renderSubject: renderSubject, isActive: isActive, leave: leave, hash: hash, judge: judge, materialize: materialize };
})();

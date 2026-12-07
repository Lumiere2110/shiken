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

  function judge(q, raw) {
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
  //     testCount: 10,      // 100 点満点テストの出題数（既定 10）
  //     practiceCount: 5,   // 種類別練習の出題数（既定 5）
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
    const testN = Math.min(data.testCount || 10, data.questions.length);
    const hist = loadHist();
    const recs = hist[historyKey(g, e, "test")] || [];
    const best = recs.length ? Math.max.apply(null, recs.map(function (r) { return r.rate; })) : null;
    const cats = groups(data);
    let ti = 0;
    ctx.app.innerHTML = ctx.breadcrumb([{ label: "ジャンル", href: "#/" }, { label: g.name, href: "#/" + g.id }, { label: e.name }]) +
      '<section class="start"><h1>' + esc(data.title || e.name) + "</h1>" +
      '<div class="subject-test"><h2>100 点満点テスト</h2>' +
      "<p>全 " + data.questions.length + " 種類の問題からランダムに " + testN + " 問（各 " + fmtPts(100 / testN) + " 点）出題します。数値は解くたびに変わります。" +
      (data.timeLimit ? "制限時間 " + data.timeLimit + " 分。" : "") + "</p>" +
      (recs.length ? '<p class="note">受験 ' + recs.length + " 回 ・ 最高 " + best + " 点 ・ 前回 " + recs[recs.length - 1].rate + " 点</p>" : "") +
      (data.timeLimit ? '<label><input type="checkbox" id="optNoTimer"> 制限時間なし</label>' : "") +
      '<button class="btn primary big" id="testBtn">テストを開始する</button></div>' +
      '<h2>問題の種類別に練習</h2><p class="note">種類を選ぶと、その種類の問題を ' + (data.practiceCount || 5) + " 問（数値違いの類題）続けて解けます。1 問ごとに答え合わせできます。</p>" +
      cats.map(function (cat) {
        return '<h3 class="cat-h">' + esc(cat.name) + '</h3><div class="list">' + cat.types.map(function (t) {
          const idx = ti++;
          const r = hist[historyKey(g, e, "type:" + t.name)] || [];
          return '<a class="row" href="javascript:void 0" data-type="' + idx + '"><span class="row-title">' + esc(t.name) + '</span><span class="row-meta">' +
            (r.length ? "練習 " + r.length + " 回 ・ 前回 " + r[r.length - 1].rate + "%" : "未練習") + '</span><span class="chev">›</span></a>';
        }).join("") + "</div>";
      }).join("") +
      inputHelpHtml(data) + "</section>";

    const flat = [];
    cats.forEach(function (cat) { cat.types.forEach(function (t) { flat.push(t); }); });
    document.getElementById("testBtn").onclick = function () {
      const nt = document.getElementById("optNoTimer");
      start(g, e, data, { kind: "test", noTimer: !data.timeLimit || (nt && nt.checked) }, pickTest(data, testN));
    };
    ctx.app.querySelectorAll("[data-type]").forEach(function (a) {
      a.onclick = function (ev) {
        ev.preventDefault();
        const t = flat[Number(a.dataset.type)];
        start(g, e, data, { kind: "practice", type: t.name, noTimer: true }, pickPractice(t.qs, data.practiceCount || 5));
      };
    });
    typeset(ctx.app);
  }
  function fmtPts(x) { return Math.round(x * 10) / 10; }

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
      qs: picked.map(function (q) { return materialize(Object.assign({ match: data.match }, q)); }),
      cur: 0, start: Date.now(), limit: opts.noTimer || !data.timeLimit ? 0 : data.timeLimit * 60, finished: false
    };
    session.answers = session.qs.map(function () { return ""; });
    session.checked = session.qs.map(function () { return false; });
    session.rewritten = session.qs.map(function () { return null; }); // 「回答を書き換え」で表示した答え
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

  function renderQuestion() {
    const s = session, i = s.cur, q = s.qs[i];
    const practice = s.opts.kind === "practice";
    const checked = s.checked[i], ok = checked && judge(q, s.answers[i]);
    ctx.topbarRight.innerHTML = '<span class="timer" id="timer"></span><button class="btn danger" id="finishBtn">終了して採点</button>';
    ctx.app.innerHTML = '<div class="answer-mode"><p class="note">' + esc(s.e.name) + " ・ " + esc(modeTitle(s)) + "</p>" +
      '<nav class="essay-tabs">' + s.qs.map(function (_, k) {
        return '<button class="btn' + (k === i ? " primary" : "") + (s.answers[k].trim() ? " done" : "") + '" data-go="' + k + '">' + (k + 1) + "</button>";
      }).join("") + "</nav>" +
      '<section class="qpane"><div class="qhead"><span class="qno">問' + (i + 1) + "</span>" +
      (q.category ? '<span class="tag">' + esc(q.category) + "</span>" : "") + (q.type && !practice ? "<span>" + esc(q.type) + "</span>" : "") + "</div>" +
      '<div class="qtext math">' + nl2br(q.text) + "</div>" + figuresHtml(q) +
      '<label class="answer-label">答え' + (q.unit ? "（単位: " + esc(q.unit) + "）" : "") +
      '<input type="text" id="ansInput" class="essay-input" autocomplete="off" spellcheck="false" value="' + esc(s.answers[i]) + '"' + (checked ? " disabled" : "") + ' placeholder="最終的な答えを入力"></label>' +
      (checked ? "" : rewriteHtml(s, i) + (useKeyboard(s) ? keyboardHtml(s) : "")) +
      (checked ? '<div class="feedback ' + (ok ? "ok" : "ng") + '"><b>' + (ok ? "○ 正解" : "× 不正解") + '</b><p class="math">正解: ' + esc(displayAnswer(q)) + "</p>" +
        (q.explanation ? '<div class="expl math"><b>解説</b><p>' + nl2br(q.explanation) + "</p></div>" : "") + "</div>" : "") +
      '<div class="qnav"><button class="btn" id="prevBtn"' + (i === 0 ? " disabled" : "") + ">‹ 前へ</button>" +
      (practice && !checked ? '<button class="btn" id="checkBtn">答え合わせ</button>' : "") +
      (i < s.qs.length - 1 ? '<button class="btn primary" id="nextBtn">次へ ›</button>' : '<button class="btn primary" id="endBtn">終了して採点</button>') +
      "</div></section></div>";

    const inp = document.getElementById("ansInput");
    function changed() { s.answers[i] = inp.value; inp.dispatchEvent(new Event("input")); }
    inp.oninput = function () { s.answers[i] = inp.value; };
    bindKeyboard(inp, changed);
    bindRewrite(s, i, inp);
    inp.onkeydown = function (ev) {
      if (ev.key !== "Enter" || ev.isComposing) return;
      const cb = document.getElementById("checkBtn");
      (cb || document.getElementById("nextBtn") || document.getElementById("endBtn")).click();
    };
    if (!checked) inp.focus();
    ctx.app.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { go(Number(b.dataset.go)); }; });
    document.getElementById("prevBtn").onclick = function () { go(i - 1); };
    const nb = document.getElementById("nextBtn"); if (nb) nb.onclick = function () { go(i + 1); };
    const eb = document.getElementById("endBtn"); if (eb) eb.onclick = confirmFinish;
    const cb = document.getElementById("checkBtn"); if (cb) cb.onclick = function () { s.checked[i] = true; renderQuestion(); };
    document.getElementById("finishBtn").onclick = confirmFinish;
    typeset(ctx.app);
    tick();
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

  function finish(timeUp) {
    const s = session;
    s.finished = true;
    if (timerId) clearInterval(timerId); timerId = null;
    window.onbeforeunload = null;
    const elapsed = Math.min((Date.now() - s.start) / 1000, s.limit || Infinity);
    const isTest = s.opts.kind === "test";
    // 配点: points があればその比で、なければ均等。合計 100 点に換算
    const w = s.qs.map(function (q) { return q.points || 1; });
    const wsum = w.reduce(function (a, b) { return a + b; }, 0);
    const results = s.qs.map(function (q, k) {
      const ok = judge(q, s.answers[k]);
      return { q: q, src: s.picked[k], ans: s.answers[k].trim(), ok: ok, pts: 100 * w[k] / wsum };
    });
    const correct = results.filter(function (r) { return r.ok; }).length;
    const score = Math.round(results.reduce(function (a, r) { return a + (r.ok ? r.pts : 0); }, 0));
    const pass = isTest && s.data.passingRate != null ? score >= s.data.passingRate : null;
    try {
      const h = loadHist();
      const key = historyKey(s.g, s.e, isTest ? "test" : "type:" + s.opts.type);
      (h[key] = h[key] || []).push({ date: new Date().toISOString(), correct: correct, total: results.length, rate: score });
      localStorage.setItem("shiken-history-v1", JSON.stringify(h));
    } catch (err) { /* 無視 */ }

    ctx.topbarRight.innerHTML = "";
    const wrong = results.filter(function (r) { return !r.ok; });
    ctx.app.innerHTML = '<section class="result">' +
      (timeUp ? '<p class="timeup">制限時間になったため、自動で採点しました。</p>' : "") +
      "<h1>" + esc(s.e.name) + " ・ " + esc(modeTitle(s)) + " の結果</h1>" +
      '<div class="score"><div class="big-rate ' + (pass === null ? "" : pass ? "ok" : "ng") + '">' + score + "<small>" + (isTest ? "点" : "%") + "</small></div>" +
      "<div><p>" + correct + " / " + results.length + " 問正解" + (isTest ? "（100 点満点）" : "") + "</p><p>所要時間 " + fmtTime(elapsed) + "</p>" +
      (pass === null ? "" : '<p class="verdict ' + (pass ? "ok" : "ng") + '">' + (pass ? "合格ライン到達" : "合格ライン未達") + "（" + s.data.passingRate + " 点）</p>") + "</div></div>" +
      '<div class="actions">' + (wrong.length ? '<button class="btn primary" id="retryWrong">間違えた問題の類題を解く</button>' : "") +
      '<button class="btn' + (wrong.length ? "" : " primary") + '" id="again">' + (isTest ? "新しいテストを受ける" : "同じ種類をもう一度") + "</button>" +
      '<button class="btn" id="backSubj">' + esc(s.e.name) + " に戻る</button></div>" +
      '<div class="answers">' + results.map(function (r, k) {
        return '<details class="ans ' + (r.ok ? "ok" : "ng") + '"' + (r.ok ? "" : " open") + '><summary><span class="mark">' + (r.ok ? "○" : "×") + "</span> 問" + (k + 1) +
          (r.q.type || r.q.category ? "　" + esc(r.q.type || r.q.category) : "") + (isTest ? "　" + (r.ok ? fmtPts(r.pts) : 0) + " / " + fmtPts(r.pts) + " 点" : "") + "</summary>" +
          '<div class="qtext math">' + nl2br(r.q.text) + "</div>" + figuresHtml(r.q) +
          "<p>あなたの答え: " + (r.ans ? "<code>" + esc(r.ans) + "</code>" : "未解答") + "</p>" +
          (r.ans && useKeyboard(s) ? '<div class="rewrite-out small" data-rend="' + k + '"></div>' : "") + '<p class="math">正解: ' + esc(displayAnswer(r.q)) + "</p>" +
          (r.q.explanation ? '<div class="expl math"><b>解説</b><p>' + nl2br(r.q.explanation) + "</p></div>" : "") + "</details>";
      }).join("") + "</div></section>";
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

  window.AnswerMode = { _normalize: normalize, _parse: parse, renderSubject: renderSubject, isActive: isActive, leave: leave, hash: hash, judge: judge, materialize: materialize };
})();

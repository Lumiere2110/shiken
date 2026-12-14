// 数学 ／ 情報数学
// 情報数学2（教科書：嘉田勝『論理と集合から始める数学の基礎』）の授業内容に沿った計算問題。
//   集合と論理（第1〜4章の復習）、写像（第7章）、2項関係（第8章）、順序集合と束（第9章）、同値関係と商集合（第10章）
// どの問題も解くたびに集合・写像・関係が変わる（類題）。答えは集合の形で書くものが多い（match: "set"）。
(function () {
  "use strict";

  // ---------- 道具 ----------
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function sample(arr, n) { return shuffle(arr).slice(0, n).sort(function (x, y) { return x - y; }); }
  function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }
  function num(a, b) { return a - b; }
  function uniqSorted(a) { return Array.from(new Set(a)).sort(num); }

  // 表示（LaTeX）と答え（文字列）
  function setTex(a) { return a.length ? "\\{" + a.join(", ") + "\\}" : "\\emptyset"; }
  function setStr(a) { return "{" + a.join(",") + "}"; }
  function pairsTex(ps) { return ps.length ? "\\{" + ps.map(function (p) { return "(" + p[0] + ", " + p[1] + ")"; }).join(", ") + "\\}" : "\\emptyset"; }
  function pairsStr(ps) { return "{" + ps.map(function (p) { return "(" + p[0] + "," + p[1] + ")"; }).join(",") + "}"; }
  function setsTex(ss) { return ss.length ? "\\{" + ss.map(setTex).join(", ") + "\\}" : "\\emptyset"; }
  function setsStr(ss) { return "{" + ss.map(setStr).join(",") + "}"; }
  function sortPairs(ps) { return ps.slice().sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; }); }
  function hasPair(ps, x, y) { return ps.some(function (p) { return p[0] === x && p[1] === y; }); }
  // 写像の表: x の行と f(x) の行
  function mapTable(dom, f, name) {
    return "\\begin{array}{c|" + dom.map(function () { return "c"; }).join("") + "} x & " + dom.join(" & ") +
      " \\\\ \\hline " + name + "(x) & " + dom.map(function (x) { return f[x]; }).join(" & ") + "\\end{array}";
  }

  function SET(text, ans, expl, disp) {
    return { text: text, answer: ans.str, answerDisplay: "$" + (disp || ans.tex) + "$", explanation: expl, match: "set" };
  }
  function setAns(a) { return { str: setStr(a), tex: setTex(a) }; }
  function pairsAns(ps) { ps = sortPairs(ps); return { str: pairsStr(ps), tex: pairsTex(ps) }; }
  // 記号で選ぶ問題（複数選択も集合として判定）
  function CHOICE(text, opts, correct, expl) {
    const labels = ["a", "b", "c", "d", "e"];
    const body = text + "\n" + opts.map(function (o, i) { return "(" + labels[i] + ") " + o; }).join("　") +
      "\n記号で答えよ" + (correct.length === 1 ? "。" : "（当てはまるものをすべて、カンマ区切り。ない場合は「なし」）。");
    const ans = correct.map(function (i) { return labels[i]; });
    return { text: body, answer: setStr(ans), answerDisplay: ans.length ? ans.join(", ") + "（" + correct.map(function (i) { return opts[i]; }).join("、") + "）" : "なし", explanation: expl, match: "set" };
  }
  function CHOICES_ALL(text, opts, correct, expl) {
    const r = CHOICE(text, opts, correct, expl);
    if (correct.length === 1) r.text = r.text.replace("記号で答えよ。", "記号で答えよ（当てはまるものをすべて、カンマ区切り。ない場合は「なし」）。");
    return r;
  }

  // ---------- 命題論理 ----------
  const VARS = ["p", "q", "r"];
  function fVar(v) { return { k: "v", v: v }; }
  function fNot(a) { return { k: "not", a: a }; }
  function fBin(op, a, b) { return { k: op, a: a, b: b }; }
  function fEval(f, env) {
    switch (f.k) {
      case "v": return env[f.v];
      case "not": return !fEval(f.a, env);
      case "and": return fEval(f.a, env) && fEval(f.b, env);
      case "or": return fEval(f.a, env) || fEval(f.b, env);
      case "imp": return !fEval(f.a, env) || fEval(f.b, env);
      case "iff": return fEval(f.a, env) === fEval(f.b, env);
    }
  }
  const OPTEX = { and: "\\land", or: "\\lor", imp: "\\Rightarrow", iff: "\\Leftrightarrow" };
  function fTex(f, top) {
    if (f.k === "v") return f.v;
    if (f.k === "not") return "\\lnot " + fTex(f.a, false);
    const s = fTex(f.a, false) + " " + OPTEX[f.k] + " " + fTex(f.b, false);
    return top ? s : "(" + s + ")";
  }
  function fRandom(vars, depth) {
    if (depth === 0 || Math.random() < 0.25) { const v = fVar(pick(vars)); return Math.random() < 0.35 ? fNot(v) : v; }
    const op = pick(["and", "or", "imp", "and", "or", "iff"]);
    const f = fBin(op, fRandom(vars, depth - 1), fRandom(vars, depth - 1));
    return Math.random() < 0.2 ? fNot(f) : f;
  }
  function rows(n) { // T が先、F が後（教科書の真理値表の並び）
    const out = [];
    for (let m = 0; m < (1 << n); m++) { const env = {}; for (let i = 0; i < n; i++) env[VARS[i]] = !((m >> (n - 1 - i)) & 1); out.push(env); }
    return out;
  }

  // ---------- 整除の順序（確認レポートⅡと同じ x ≤ y ⇔ x | y） ----------
  function divisors(n) { return range(1, n).filter(function (d) { return n % d === 0; }); }
  function le(x, y) { return y % x === 0; }
  function upper(U, X) { return U.filter(function (u) { return X.every(function (x) { return le(x, u); }); }); }
  function lower(U, X) { return U.filter(function (l) { return X.every(function (x) { return le(l, x); }); }); }
  function minimum(S) { const m = S.filter(function (a) { return S.every(function (x) { return le(a, x); }); }); return m.length ? m[0] : null; }
  function maximum(S) { const m = S.filter(function (a) { return S.every(function (x) { return le(x, a); }); }); return m.length ? m[0] : null; }
  function maximal(S) { return S.filter(function (a) { return !S.some(function (x) { return x !== a && le(a, x); }); }); }
  function minimal(S) { return S.filter(function (a) { return !S.some(function (x) { return x !== a && le(x, a); }); }); }
  function sup(U, X) { return minimum(upper(U, X)); }
  function inf(U, X) { return maximum(lower(U, X)); }
  function isTotal(U) { return U.every(function (x) { return U.every(function (y) { return le(x, y) || le(y, x); }); }); }
  function isLattice(U) { return U.every(function (x) { return U.every(function (y) { return sup(U, [x, y]) !== null && inf(U, [x, y]) !== null; }); }); }
  function covers(U) {
    const r = [];
    U.forEach(function (x) { U.forEach(function (y) {
      if (x !== y && le(x, y) && !U.some(function (z) { return z !== x && z !== y && le(x, z) && le(z, y); })) r.push([x, y]);
    }); });
    return r;
  }
  const BASES = [12, 18, 20, 24, 28, 30, 36, 40, 42, 44, 45, 48, 60, 72];
  function randPoset(min, max) { const N = pick(BASES); const D = divisors(N); return sample(D, Math.min(D.length, rint(min, max))); }
  const ORDER_NOTE = "$x \\le y \\iff x \\mid y$（$x$ は $y$ の約数）で順序を定める。";

  // ---------- 2項関係 ----------
  function props(U, R) {
    const has = function (x, y) { return hasPair(R, x, y); };
    return {
      refl: U.every(function (x) { return has(x, x); }),
      sym: R.every(function (p) { return has(p[1], p[0]); }),
      anti: R.every(function (p) { return p[0] === p[1] || !has(p[1], p[0]); }),
      trans: R.every(function (p) { return R.every(function (q) { return p[1] !== q[0] || has(p[0], q[1]); }); })
    };
  }
  function randRel(U) {
    let R = [];
    U.forEach(function (x) { U.forEach(function (y) { if (Math.random() < 0.3) R.push([x, y]); }); });
    if (Math.random() < 0.5) U.forEach(function (x) { if (!hasPair(R, x, x)) R.push([x, x]); });
    if (Math.random() < 0.35) R.slice().forEach(function (p) { if (!hasPair(R, p[1], p[0])) R.push([p[1], p[0]]); });
    if (Math.random() < 0.35) { // 推移的閉包
      let changed = true;
      while (changed) { changed = false; R.slice().forEach(function (p) { R.slice().forEach(function (q) { if (p[1] === q[0] && !hasPair(R, p[0], q[1])) { R.push([p[0], q[1]]); changed = true; } }); }); }
    }
    return sortPairs(R);
  }

  const questions = [
    // ===================== 集合と論理（第1〜4章の復習） =====================
    { category: "集合と論理", type: "集合の演算", generate: function () {
        const U = range(1, 10), A = sample(U, rint(3, 6)), B = sample(U, rint(3, 6));
        const ops = [
          ["A \\cap B", A.filter(function (x) { return B.indexOf(x) >= 0; }), "共通部分は $A$ にも $B$ にも属する要素。"],
          ["A \\cup B", uniqSorted(A.concat(B)), "和集合は $A$ または $B$ に属する要素。"],
          ["A - B", A.filter(function (x) { return B.indexOf(x) < 0; }), "差集合 $A - B$ は $A$ に属し $B$ に属さない要素。"],
          ["B - A", B.filter(function (x) { return A.indexOf(x) < 0; }), "差集合 $B - A$ は $B$ に属し $A$ に属さない要素。"],
          ["A \\mathbin{\\Delta} B", uniqSorted(A.filter(function (x) { return B.indexOf(x) < 0; }).concat(B.filter(function (x) { return A.indexOf(x) < 0; }))), "対称差は $A$ と $B$ のどちらか一方だけに属する要素。"],
          ["(A \\cup B)^c", U.filter(function (x) { return A.indexOf(x) < 0 && B.indexOf(x) < 0; }), "$A \\cup B$ を求めてから、$U$ の中でそれに属さない要素。"],
          ["A^c \\cap B", B.filter(function (x) { return A.indexOf(x) < 0; }), "$A^c \\cap B$ は $B$ に属し $A$ に属さない要素（$B - A$ と同じ）。"]
        ];
        const o = pick(ops);
        return SET("普遍集合を $U = \\{1, 2, \\dots, 10\\}$ とし、$A = " + setTex(A) + "$、$B = " + setTex(B) + "$ とする。$" + o[0] + "$ を外延的記法で求めよ（空集合なら「なし」）。",
          setAns(o[1]), o[2]);
    } },
    { category: "集合と論理", type: "真理値表", generate: function () {
        const n = Math.random() < 0.7 ? 2 : 3, vars = VARS.slice(0, n);
        let f, col;
        do { f = fRandom(vars, 2); col = rows(n).map(function (e) { return fEval(f, e) ? "T" : "F"; }).join(""); }
        while (vars.some(function (v) { return fTex(f, true).indexOf(v) < 0; }) || /^T+$|^F+$/.test(col));
        const head = n === 2 ? "$(p, q) = $ (T,T), (T,F), (F,T), (F,F)" : "$(p, q, r) = $ (T,T,T), (T,T,F), (T,F,T), (T,F,F), (F,T,T), (F,T,F), (F,F,T), (F,F,F)";
        return {
          text: "命題 $" + fTex(f, true) + "$ の真理値を、" + head + " の順に T と F で並べて答えよ（例: TFFT）。",
          answer: [col, col.replace(/T/g, "1").replace(/F/g, "0")], answerDisplay: col, match: "exact",
          explanation: "内側の式から順に真理値表の列を作る。$\\Rightarrow$ は前件が T で後件が F のときだけ F、$\\Leftrightarrow$ は両辺の真理値が等しいとき T。"
        };
    } },
    { category: "集合と論理", type: "恒真命題・矛盾命題", generate: function () {
        const p = fVar("p"), q = fVar("q");
        const taut = [
          fBin("imp", fBin("and", p, q), p), fBin("imp", p, fBin("or", p, q)), fBin("or", p, fNot(p)),
          fBin("imp", fBin("and", fBin("imp", p, q), p), q), fBin("iff", fNot(fBin("and", p, q)), fBin("or", fNot(p), fNot(q))),
          fBin("iff", fBin("imp", p, q), fBin("imp", fNot(q), fNot(p))), fBin("iff", fBin("imp", p, q), fBin("or", fNot(p), q))
        ];
        const contra = [
          fBin("and", p, fNot(p)), fBin("and", fBin("and", p, q), fNot(p)), fNot(fBin("imp", fBin("and", p, q), p)),
          fBin("and", fBin("or", p, q), fBin("and", fNot(p), fNot(q))), fBin("iff", p, fNot(p))
        ];
        const kind = rint(0, 2);
        let f = kind === 0 ? pick(taut) : kind === 1 ? pick(contra) : fRandom(["p", "q"], 2);
        const vals = rows(2).map(function (e) { return fEval(f, e); });
        const c = vals.every(Boolean) ? 0 : vals.every(function (v) { return !v; }) ? 1 : 2;
        return CHOICE("命題 $" + fTex(f, true) + "$ は次のどれか。", ["恒真命題（トートロジー）", "矛盾命題", "どちらでもない"], [c],
          "真理値表で $(p,q)$ の 4 通りすべてを調べる。すべて T なら恒真、すべて F なら矛盾。（この式の真理値: " + vals.map(function (v) { return v ? "T" : "F"; }).join("") + "）");
    } },
    { category: "集合と論理", type: "直積", generate: function () {
        const A = sample(range(1, 5), rint(2, 3)), B = sample(range(1, 6), rint(2, 3));
        const ps = [];
        A.forEach(function (a) { B.forEach(function (b) { ps.push([a, b]); }); });
        if (Math.random() < 0.6) return SET("$A = " + setTex(A) + "$、$B = " + setTex(B) + "$ のとき、直積 $A \\times B$ を外延的記法で求めよ（順序対は $(1,2)$ のように書く）。",
          pairsAns(ps), "$A \\times B = \\{(a, b) \\mid a \\in A,\\ b \\in B\\}$。要素の個数は $|A| \\times |B| = " + ps.length + "$。");
        const s = rint(4, 8), sub = ps.filter(function (p) { return p[0] + p[1] === s; });
        return SET("$A = " + setTex(A) + "$、$B = " + setTex(B) + "$ とする。$A \\times B$ の部分集合 $\\{(x, y) \\in A \\times B \\mid x + y = " + s + "\\}$ を外延的記法で求めよ（空集合なら「なし」）。",
          pairsAns(sub), "$A \\times B$ の順序対のうち、成分の和が " + s + " になるものを集める。");
    } },
    { category: "集合と論理", type: "べき集合", generate: function () {
        const kind = rint(0, 2);
        if (kind === 0) {
          const A = sample(range(1, 9), 2), P = [[], [A[0]], [A[1]], A];
          return SET("$A = " + setTex(A) + "$ のべき集合 $\\mathcal{P}(A)$ を外延的記法で求めよ（空集合は「なし」または ∅ と書く）。",
            { str: "{{}," + P.slice(1).map(setStr).join(",") + "}", tex: "\\{\\emptyset, " + P.slice(1).map(setTex).join(", ") + "\\}" },
            "$\\mathcal{P}(A)$ は $A$ の部分集合すべての集合。空集合と $A$ 自身も含む。");
        }
        if (kind === 1) {
          const n = rint(3, 7), A = range(1, n);
          return { text: "$A = " + setTex(A) + "$ のとき、べき集合 $\\mathcal{P}(A)$ の要素の個数 $|\\mathcal{P}(A)|$ を求めよ。", answer: String(Math.pow(2, n)), answerDisplay: "$" + Math.pow(2, n) + "$",
            explanation: "各要素を入れる・入れないの 2 通りなので $2^{" + n + "} = " + Math.pow(2, n) + "$。" };
        }
        const A = sample(range(1, 9), 3), a = pick(A);
        const subs = [];
        for (let m = 0; m < 8; m++) { const X = A.filter(function (_, i) { return (m >> i) & 1; }); if (X.indexOf(a) >= 0) subs.push(X); }
        return SET("$A = " + setTex(A) + "$ とする。$\\{X \\in \\mathcal{P}(A) \\mid " + a + " \\in X\\}$ を外延的記法で求めよ。",
          { str: setsStr(subs), tex: setsTex(subs) }, "$A$ の部分集合のうち " + a + " を含むものは、残り 2 要素の入れ方で $2^2 = 4$ 個。");
    } },

    // ===================== 写像（第7章） =====================
    { category: "写像", type: "像と逆像", generate: function () {
        const A = range(1, 6), B = range(1, 5), f = {};
        A.forEach(function (x) { f[x] = rint(1, 5); });
        const tbl = mapTable(A, f, "f");
        if (Math.random() < 0.5) {
          const X = sample(A, rint(2, 4)), img = uniqSorted(X.map(function (x) { return f[x]; }));
          return SET("写像 $f: \\{1, \\dots, 6\\} \\to \\{1, \\dots, 5\\}$ を次の表で定める。$$" + tbl + "$$ $X = " + setTex(X) + "$ の像 $f(X)$ を求めよ。",
            setAns(img), "$f(X) = \\{f(x) \\mid x \\in X\\}$。$X$ の各要素の行き先を集める。");
        }
        const Y = sample(B, rint(1, 3)), pre = A.filter(function (x) { return Y.indexOf(f[x]) >= 0; });
        return SET("写像 $f: \\{1, \\dots, 6\\} \\to \\{1, \\dots, 5\\}$ を次の表で定める。$$" + tbl + "$$ $Y = " + setTex(Y) + "$ の逆像 $f^{-1}(Y)$ を求めよ（空集合なら「なし」）。",
          setAns(pre), "$f^{-1}(Y) = \\{x \\mid f(x) \\in Y\\}$。行き先が $Y$ に入る $x$ を集める。");
    } },
    { category: "写像", type: "単射と全射", generate: function () {
        const m = rint(3, 5), n = rint(3, 5), A = range(1, m), B = range(1, n), f = {};
        if (m === n && Math.random() < 0.5) { const p = shuffle(B); A.forEach(function (x, i) { f[x] = p[i]; }); }
        else if (m <= n && Math.random() < 0.5) { const p = shuffle(B); A.forEach(function (x, i) { f[x] = p[i]; }); }
        else if (m >= n && Math.random() < 0.5) { const p = shuffle(A); p.forEach(function (x, i) { f[x] = B[i % n]; }); }
        else A.forEach(function (x) { f[x] = rint(1, n); });
        const vals = A.map(function (x) { return f[x]; });
        const inj = uniqSorted(vals).length === m, sur = uniqSorted(vals).length === n;
        const c = inj && sur ? 2 : inj ? 0 : sur ? 1 : 3;
        return CHOICE("写像 $f: \\{1, \\dots, " + m + "\\} \\to \\{1, \\dots, " + n + "\\}$ を次の表で定める。$$" + mapTable(A, f, "f") + "$$ $f$ は次のどれか。",
          ["単射だが全射でない", "全射だが単射でない", "全単射", "単射でも全射でもない"], [c],
          "単射：異なる要素の行き先がすべて異なる（" + (inj ? "満たす" : "同じ行き先がある") + "）。全射：終域のすべての要素が行き先になっている（" + (sur ? "満たす" : "行き先にならない要素がある") + "）。");
    } },
    { category: "写像", type: "合成写像と逆写像", generate: function () {
        const A = range(1, 4);
        if (Math.random() < 0.6) {
          const f = {}, g = {};
          A.forEach(function (x) { f[x] = rint(1, 4); g[x] = rint(1, 4); });
          const gf = Math.random() < 0.5;
          const res = A.map(function (x) { return gf ? g[f[x]] : f[g[x]]; });
          const name = gf ? "g \\circ f" : "f \\circ g";
          return { text: "写像 $f, g: \\{1,2,3,4\\} \\to \\{1,2,3,4\\}$ を次の表で定める。$$" + mapTable(A, f, "f") + "\\qquad " + mapTable(A, g, "g") + "$$ 合成写像 $" + name + "$ について、$(" + name + ")(1), (" + name + ")(2), (" + name + ")(3), (" + name + ")(4)$ をこの順にカンマ区切りで答えよ。",
            answer: res.join(","), answerDisplay: res.join(", "), match: "exact",
            explanation: "$(" + name + ")(x) = " + (gf ? "g(f(x))" : "f(g(x))") + "$。内側の写像を先に適用する。" };
        }
        const p = shuffle(A), f = {}, inv = {};
        A.forEach(function (x, i) { f[x] = p[i]; inv[p[i]] = x; });
        const res = A.map(function (y) { return inv[y]; });
        return { text: "全単射 $f: \\{1,2,3,4\\} \\to \\{1,2,3,4\\}$ を次の表で定める。$$" + mapTable(A, f, "f") + "$$ 逆写像 $f^{-1}$ について、$f^{-1}(1), f^{-1}(2), f^{-1}(3), f^{-1}(4)$ をこの順にカンマ区切りで答えよ。",
          answer: res.join(","), answerDisplay: res.join(", "), match: "exact",
          explanation: "$f^{-1}(y) = x \\iff f(x) = y$。表の下の行から上の行へ逆にたどる。" };
    } },
    { category: "写像", type: "写像の個数", generate: function () {
        const m = rint(2, 4), n = rint(m, 5), kind = rint(0, 1);
        if (kind === 0) return { text: "要素数 " + m + " の集合 $A$ から要素数 " + n + " の集合 $B$ への写像は全部で何個あるか。", answer: String(Math.pow(n, m)), answerDisplay: "$" + Math.pow(n, m) + "$",
          explanation: "$A$ の各要素の行き先が " + n + " 通りずつなので $" + n + "^{" + m + "} = " + Math.pow(n, m) + "$。" };
        let v = 1; for (let i = 0; i < m; i++) v *= (n - i);
        return { text: "要素数 " + m + " の集合 $A$ から要素数 " + n + " の集合 $B$ への単射は全部で何個あるか。", answer: String(v), answerDisplay: "$" + v + "$",
          explanation: "行き先を重複なく選ぶので $" + range(0, m - 1).map(function (i) { return n - i; }).join(" \\times ") + " = " + v + "$。" };
    } },

    // ===================== 2項関係（第8章） =====================
    { category: "2項関係", type: "関係の性質", generate: function () {
        const U = range(1, rint(3, 4));
        let R; do { R = randRel(U); } while (R.length === 0);
        const pr = props(U, R), c = [];
        if (pr.refl) c.push(0); if (pr.sym) c.push(1); if (pr.anti) c.push(2); if (pr.trans) c.push(3);
        return CHOICES_ALL("集合 $U = " + setTex(U) + "$ 上の2項関係 $R = " + pairsTex(R) + "$ が満たす性質を選べ。", ["反射律", "対称律", "反対称律", "推移律"], c,
          "反射律：すべての $x$ で $(x,x) \\in R$。対称律：$(x,y) \\in R \\Rightarrow (y,x) \\in R$。反対称律：$(x,y), (y,x) \\in R \\Rightarrow x = y$。推移律：$(x,y), (y,z) \\in R \\Rightarrow (x,z) \\in R$。");
    } },
    { category: "2項関係", type: "逆関係と合成関係", generate: function () {
        const U = range(1, 4);
        const rand = function () { const r = []; U.forEach(function (x) { U.forEach(function (y) { if (Math.random() < 0.22) r.push([x, y]); }); }); return r.length ? sortPairs(r) : [[1, 2]]; };
        const R = rand();
        if (Math.random() < 0.4) return SET("集合 $U = \\{1,2,3,4\\}$ 上の2項関係 $R = " + pairsTex(R) + "$ の逆関係 $R^{-1}$ を求めよ。",
          pairsAns(R.map(function (p) { return [p[1], p[0]]; })), "$R^{-1} = \\{(y, x) \\mid (x, y) \\in R\\}$。各順序対の成分を入れ替える。");
        const S = rand(), comp = [];
        R.forEach(function (p) { S.forEach(function (q) { if (p[1] === q[0] && !hasPair(comp, p[0], q[1])) comp.push([p[0], q[1]]); }); });
        return SET("集合 $U = \\{1,2,3,4\\}$ 上の2項関係 $R = " + pairsTex(R) + "$、$S = " + pairsTex(S) + "$ について、合成関係 $S \\circ R = \\{(x, z) \\mid \\exists y\\,((x, y) \\in R \\land (y, z) \\in S)\\}$ を求めよ（空集合なら「なし」）。",
          pairsAns(comp), "$R$ で $x \\to y$、続けて $S$ で $y \\to z$ とたどれる組 $(x, z)$ を集める。");
    } },
    { category: "2項関係", type: "関係の外延的記法", generate: function () {
        const n = rint(5, 7), U = range(1, n);
        const conds = [
          ["x \\mid y \\text{ かつ } x \\ne y", function (x, y) { return y % x === 0 && x !== y; }],
          ["x + y = " + (n + 1), function (x, y) { return x + y === n + 1; }],
          ["y - x = 2", function (x, y) { return y - x === 2; }],
          ["x < y \\text{ かつ } x + y \\text{ は奇数}", function (x, y) { return x < y && (x + y) % 2 === 1; }],
          ["x \\equiv y \\pmod 3 \\text{ かつ } x < y", function (x, y) { return x < y && (x - y) % 3 === 0; }],
          ["xy = " + pick([4, 6, 8, 12]), null]
        ];
        let c = pick(conds);
        if (!c[1]) { const k = Number(c[0].split("= ")[1]); c = [c[0], function (x, y) { return x * y === k; }]; }
        const R = [];
        U.forEach(function (x) { U.forEach(function (y) { if (c[1](x, y)) R.push([x, y]); }); });
        return SET("集合 $U = " + setTex(U) + "$ 上の2項関係 $R = \\{(x, y) \\in U \\times U \\mid " + c[0] + "\\}$ を外延的記法で求めよ（空集合なら「なし」）。",
          pairsAns(R), "$U \\times U$ の順序対を 1 つずつ調べ、条件を満たすものを集める。");
    } },

    // ===================== 順序集合と束（第9章） =====================
    { category: "順序集合と束", type: "極大元・極小元", generate: function () {
        const U = randPoset(5, 7), mx = Math.random() < 0.5;
        const ans = mx ? maximal(U) : minimal(U);
        return SET("集合 $U = " + setTex(U) + "$ に " + ORDER_NOTE + " $(U, \\le)$ の" + (mx ? "極大元" : "極小元") + "をすべて求めよ。",
          setAns(ans), mx ? "極大元：$U$ の中にそれより大きい（その数の倍数である）要素がないもの。複数あることがある。" : "極小元：$U$ の中にそれより小さい（その数の約数である）要素がないもの。複数あることがある。");
    } },
    { category: "順序集合と束", type: "最大元・最小元", generate: function () {
        const U = randPoset(4, 6), mx = Math.random() < 0.5;
        const v = mx ? maximum(U) : minimum(U);
        return SET("集合 $U = " + setTex(U) + "$ に " + ORDER_NOTE + " $(U, \\le)$ の" + (mx ? "最大元" : "最小元") + "を求めよ（存在しない場合は「なし」）。",
          setAns(v === null ? [] : [v]), (mx ? "最大元：$U$ のすべての要素 $x$ について $x \\le a$（すべての要素の倍数）。" : "最小元：$U$ のすべての要素 $x$ について $a \\le x$（すべての要素の約数）。") + "存在すれば 1 つ。",
          v === null ? "\\text{なし}" : String(v));
    } },
    { category: "順序集合と束", type: "上界・下界・上限・下限", generate: function () {
        const U = randPoset(5, 8), X = sample(U, 2), k = rint(0, 3);
        const names = ["上界", "下界", "上限 \\sup", "下限 \\inf"];
        let ans, disp;
        if (k === 0) ans = upper(U, X); else if (k === 1) ans = lower(U, X);
        else { const v = k === 2 ? sup(U, X) : inf(U, X); ans = v === null ? [] : [v]; disp = v === null ? "\\text{なし}" : String(v); }
        const what = k < 2 ? "$\\{" + X.join(", ") + "\\}$ の" + names[k] + "をすべて求めよ（ない場合は「なし」）" : "$\\{" + X.join(", ") + "\\}$ の$" + names[k] + "$を求めよ（存在しない場合は「なし」）";
        return SET("集合 $U = " + setTex(U) + "$ に " + ORDER_NOTE + " 部分集合 " + what + "。", setAns(ans),
          "上界：$X$ のすべての要素以上（すべての倍数）の $U$ の要素。下界：すべての要素以下（すべての約数）。上限は上界の集合の最小元、下限は下界の集合の最大元。", disp);
    } },
    { category: "順序集合と束", type: "束の判定", generate: function () {
        let U, c, t = 0;
        const want = rint(0, 2);
        do { U = randPoset(4, 6); c = isTotal(U) ? 0 : isLattice(U) ? 1 : 2; t++; } while (c !== want && t < 200);
        return CHOICE("集合 $U = " + setTex(U) + "$ に " + ORDER_NOTE + " $(U, \\le)$ は次のどれか。", ["全順序集合", "束であるが全順序集合でない", "順序集合であるが束でない"], [c],
          "全順序：どの 2 要素も比較可能（一方が他方の約数）。束：どの 2 要素 $\\{x, y\\}$ にも上限と下限が $U$ の中に存在する。");
    } },
    { category: "順序集合と束", type: "ハッセ図", generate: function () {
        const U = randPoset(4, 6), cv = covers(U);
        return SET("集合 $U = " + setTex(U) + "$ に " + ORDER_NOTE + " $(U, \\le)$ のハッセ図で線分で結ばれる要素の組を、$(下, 上)$ の順序対の集合として答えよ（例: $(1, 2), (2, 4)$）。",
          pairsAns(cv), "$x < y$ で、間に $x < z < y$ となる $z$ がない組だけを結ぶ（反射律・推移律から分かる辺は省く）。");
    } },

    // ===================== 同値関係と商集合（第10章） =====================
    { category: "同値関係", type: "同値関係の判定", generate: function () {
        const m = rint(2, 6);
        const list = [
          ["\\mathbb{Z}", "x - y \\text{ は } " + m + " \\text{ の倍数}", true, "$m$ を法とする合同関係。反射・対称・推移律をすべて満たす。"],
          ["\\mathbb{N}", "x + y \\text{ は偶数}", true, "$x$ と $y$ の偶奇が一致することと同じ。3 つの性質を満たす。"],
          ["\\mathbb{Z}", "x \\bmod " + m + " = y \\bmod " + m, true, "写像 $f(x) = x \\bmod " + m + "$ による同値関係 $f(x) = f(y)$。"],
          ["\\mathbb{Z}", "x^2 = y^2", true, "写像 $f(x) = x^2$ による同値関係 $f(x) = f(y)$。"],
          ["\\mathbb{N}", "x \\ne y", false, "$x \\ne x$ は成り立たないので反射律を満たさない。"],
          ["\\mathbb{N}", "x \\le y", false, "$1 \\le 2$ だが $2 \\le 1$ ではないので対称律を満たさない（これは順序関係）。"],
          ["\\mathbb{N}", "x \\mid y", false, "$1 \\mid 2$ だが $2 \\mid 1$ ではないので対称律を満たさない（これは順序関係）。"],
          ["\\mathbb{R}", "|x - y| \\le " + m, false, "$|0 - " + m + "| \\le " + m + "$、$|" + m + " - " + (2 * m) + "| \\le " + m + "$ だが $|0 - " + (2 * m) + "| > " + m + "$ なので推移律を満たさない。"],
          ["\\mathbb{N}", "|x - y| = " + m, false, "$|x - x| = 0 \\ne " + m + "$ なので反射律を満たさない。"],
          ["\\mathbb{N}", "x + y \\text{ は } 3 \\text{ の倍数}", false, "$1 + 1 = 2$ は 3 の倍数でないので反射律を満たさない。"],
          ["\\mathbb{Z} - \\{0\\}", "xy > 0", true, "$x$ と $y$ の符号が等しいことと同じ。3 つの性質を満たす。"]
        ];
        const it = pick(list);
        return CHOICE("$" + it[0] + "$ 上の2項関係 $x \\mathrel{R} y \\iff " + it[1] + "$ は同値関係か。", ["同値関係である", "同値関係でない"], [it[2] ? 0 : 1],
          "同値関係 ⇔ 反射律・対称律・推移律をすべて満たす。" + it[3]);
    } },
    { category: "同値関係", type: "同値類（合同関係）", generate: function () {
        const m = rint(3, 6), n = rint(12, 20), a = rint(1, n), U = range(1, n);
        const cls = U.filter(function (x) { return (x - a) % m === 0; });
        return SET("$U = \\{1, 2, \\dots, " + n + "\\}$ 上の同値関係 $x \\equiv_{" + m + "} y \\iff x - y \\text{ は } " + m + " \\text{ の倍数}$ について、" + a + " を代表元とする同値類 $[" + a + "]$ を外延的記法で求めよ。",
          setAns(cls), "$[" + a + "] = \\{x \\in U \\mid x \\equiv_{" + m + "} " + a + "\\}$。" + m + " で割った余りが " + a + " と同じ要素を集める。");
    } },
    { category: "同値関係", type: "写像による同値関係と商集合", generate: function () {
        const n = rint(5, 7), U = range(1, n), f = {};
        U.forEach(function (x) { f[x] = rint(1, Math.max(2, n - 3)); });
        const groups = {};
        U.forEach(function (x) { (groups[f[x]] = groups[f[x]] || []).push(x); });
        const classes = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (p, q) { return p[0] - q[0]; });
        if (Math.random() < 0.5) return SET("写像 $f$ を次の表で定め、$U = " + setTex(U) + "$ 上の同値関係を $x \\sim_f y \\iff f(x) = f(y)$ とする。$$" + mapTable(U, f, "f") + "$$ 商集合 $U / {\\sim_f}$（同値類全体の集合）を求めよ。",
          { str: setsStr(classes), tex: setsTex(classes) }, "行き先 $f(x)$ が同じ要素どうしが同じ同値類になる。");
        const a = rint(1, n);
        return SET("写像 $f$ を次の表で定め、$U = " + setTex(U) + "$ 上の同値関係を $x \\sim_f y \\iff f(x) = f(y)$ とする。$$" + mapTable(U, f, "f") + "$$ 同値類 $[" + a + "]$ を求めよ。",
          setAns(groups[f[a]]), "$f(" + a + ") = " + f[a] + "$ なので、$f(x) = " + f[a] + "$ となる $x$ を集める。");
    } },
    { category: "同値関係", type: "同値類の個数", generate: function () {
        const n = pick([5, 6, 7, 8, 9, 10, 11, 12, 13]), U = range(0, n - 1);
        const vals = uniqSorted(U.map(function (x) { return (x * x) % n; }));
        return { text: "$U = \\{0, 1, \\dots, " + (n - 1) + "\\}$ 上の同値関係を $x \\sim y \\iff x^2 \\bmod " + n + " = y^2 \\bmod " + n + "$ とする。同値類はいくつあるか（商集合 $U/{\\sim}$ の要素の個数）。",
          answer: String(vals.length), answerDisplay: "$" + vals.length + "$",
          explanation: "写像 $g(x) = x^2 \\bmod " + n + "$ による同値関係なので、同値類の個数は $g$ の値の種類の数。$g$ の値は $" + setTex(vals) + "$。" };
    } }
  ];

  // =====================================================================
  // 応用問題（_verify は検算用。総当たりなど別の方法で答えを確かめる）
  // =====================================================================
  function comb(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
  function gcd(a, b) { while (b) { const t = a % b; a = b; b = t; } return a; }
  function NUM(text, v, expl, verify) { return { text: text, answer: String(v), answerDisplay: "$" + v + "$", explanation: expl, _verify: verify }; }
  function allMaps(m, n) { const out = []; const f = []; (function rec(i) { if (i === m) { out.push(f.slice()); return; } for (let y = 0; y < n; y++) { f[i] = y; rec(i + 1); } })(0); return out; }
  function partitions(n) { // 集合 {0..n-1} の分割（総当たり）
    const res = []; (function rec(i, blocks) { if (i === n) { res.push(blocks.map(function (b) { return b.slice(); })); return; }
      blocks.forEach(function (b) { b.push(i); rec(i + 1, blocks); b.pop(); }); blocks.push([i]); rec(i + 1, blocks); blocks.pop(); })(0, []);
    return res;
  }
  function closure(U, R, refl, sym) { // 反射・対称・推移閉包（到達可能性で求める）
    const adj = {}; U.forEach(function (x) { adj[x] = []; });
    R.forEach(function (p) { adj[p[0]].push(p[1]); if (sym) adj[p[1]].push(p[0]); });
    const out = [];
    U.forEach(function (x) {
      const seen = {}, st = adj[x].slice();
      while (st.length) { const y = st.pop(); if (seen[y]) continue; seen[y] = true; adj[y].forEach(function (z) { st.push(z); }); }
      if (refl) seen[x] = true;
      U.forEach(function (y) { if (seen[y]) out.push([x, y]); });
    });
    return out;
  }
  const B1 = "応用：数え上げ", B2 = "応用：関係と閉包", B3 = "応用：束と写像";
  function AQ(cat, type, gen) { questions.push({ category: cat, type: type, generate: gen }); }

  AQ(B1, "全射の個数", function () {
    const n = rint(2, 4), m = rint(n, 5);
    let v = 0; for (let k = 0; k <= n; k++) v += (k % 2 ? -1 : 1) * comb(n, k) * Math.pow(n - k, m);
    return NUM("要素数 " + m + " の集合 $A$ から要素数 " + n + " の集合 $B$ への全射は何個あるか。", v,
      "包除原理：すべての写像 $" + n + "^{" + m + "}$ 個から、$B$ のどれかの要素に写らないものを除く。$\\sum_{k=0}^{" + n + "} (-1)^k \\binom{" + n + "}{k} (" + n + " - k)^{" + m + "} = " + v + "$。",
      function (x) { return x === allMaps(m, n).filter(function (f) { return new Set(f).size === n; }).length; });
  });
  AQ(B1, "包除原理", function () {
    const U = range(1, 30), A = sample(U, rint(8, 14)), B = sample(U, rint(8, 14)), Cc = sample(U, rint(8, 14));
    const I = function () { const sets = Array.prototype.slice.call(arguments); return sets[0].filter(function (x) { return sets.every(function (s) { return s.indexOf(x) >= 0; }); }).length; };
    const v = uniqSorted(A.concat(B, Cc)).length;
    return NUM("有限集合 $A, B, C$ について $|A| = " + A.length + ",\\ |B| = " + B.length + ",\\ |C| = " + Cc.length + ",\\ |A \\cap B| = " + I(A, B) + ",\\ |B \\cap C| = " + I(B, Cc) + ",\\ |A \\cap C| = " + I(A, Cc) + ",\\ |A \\cap B \\cap C| = " + I(A, B, Cc) + "$ のとき、$|A \\cup B \\cup C|$ を求めよ。", v,
      "$|A \\cup B \\cup C| = |A| + |B| + |C| - |A \\cap B| - |B \\cap C| - |A \\cap C| + |A \\cap B \\cap C|$。",
      function (x) { return x === A.length + B.length + Cc.length - I(A, B) - I(B, Cc) - I(A, Cc) + I(A, B, Cc); });
  });
  AQ(B1, "同値関係の個数", function () {
    const n = rint(2, 5), bell = [1, 1, 2, 5, 15, 52][n];
    return NUM("要素数 " + n + " の集合上の同値関係は全部で何個あるか。", bell,
      "同値関係は集合の分割（同値類への分け方）と 1 対 1 に対応する。分割の個数（ベル数）を数える。",
      function (x) { return x === partitions(n).length; });
  });
  AQ(B1, "鳩の巣原理", function () {
    const k = rint(0, 2);
    if (k === 0) { const t = rint(2, 5); return NUM("何人集まれば、誕生月が同じ人が必ず " + t + " 人以上いるといえるか。最も少ない人数を答えよ。", 12 * (t - 1) + 1,
      "鳩の巣原理：12 か月それぞれに " + (t - 1) + " 人ずつなら " + 12 * (t - 1) + " 人で全員違えられるので、あと 1 人で必ず " + t + " 人の月ができる。", function (x) { return x === 12 * (t - 1) + 1; }); }
    if (k === 1) { const n = 2 * rint(3, 10); return NUM("$\\{1, 2, \\dots, " + n + "\\}$ から異なる数をいくつか選ぶ。和が " + (n + 1) + " になる 2 数が必ず含まれるようにするには、最低何個選べばよいか。", n / 2 + 1,
      "和が " + (n + 1) + " になる組 $\\{1, " + n + "\\}, \\{2, " + (n - 1) + "\\}, \\dots$ は " + n / 2 + " 組。各組から 1 つずつなら " + n / 2 + " 個まで避けられるので、" + (n / 2 + 1) + " 個で必ず 1 組そろう。",
      function (x) { // 総当たり：x 個どれを選んでも組が含まれ、x-1 個では避けられる
        const ok = function (cnt) { let all = true; (function rec(s, arr) { if (!all) return; if (arr.length === cnt) { if (!arr.some(function (a) { return arr.indexOf(n + 1 - a) >= 0 && a !== n + 1 - a; })) all = false; return; } for (let v = s; v <= n; v++) { arr.push(v); rec(v + 1, arr); arr.pop(); } })(1, []); return all; };
        return n <= 10 ? ok(x) && !ok(x - 1) : x === n / 2 + 1; }); }
    const m = rint(3, 7);
    return NUM("整数をいくつか集める。どんな整数を集めても「" + (m - 1) + " で割った余りが等しい 2 数」が必ず含まれるようにするには、最低何個集めればよいか。", m,
      (m - 1) + " で割った余りは " + (m - 1) + " 通りなので、" + m + " 個あれば鳩の巣原理で必ず 2 つが同じ余りになる。", function (x) { return x === m; });
  });
  AQ(B1, "条件つきの部分集合の個数", function () {
    const n = rint(4, 8), k = rint(1, n - 1), U = range(1, n), a = rint(1, n);
    if (Math.random() < 0.5) return NUM("$\\{1, 2, \\dots, " + n + "\\}$ の部分集合のうち、要素数が " + k + " で " + a + " を含むものは何個あるか。", comb(n - 1, k - 1),
      a + " を入れて、残り " + (n - 1) + " 個から " + (k - 1) + " 個選ぶので $\\binom{" + (n - 1) + "}{" + (k - 1) + "}$。",
      function (x) { let c = 0; for (let m = 0; m < (1 << n); m++) { const S = U.filter(function (_, i) { return (m >> i) & 1; }); if (S.length === k && S.indexOf(a) >= 0) c++; } return x === c; });
    let b; do { b = rint(1, n); } while (b === a);
    return NUM("$\\{1, 2, \\dots, " + n + "\\}$ の部分集合のうち、" + a + " を含み " + b + " を含まないものは何個あるか。", Math.pow(2, n - 2),
      "残り " + (n - 2) + " 個の要素はそれぞれ入れる・入れないの 2 通りなので $2^{" + (n - 2) + "}$。",
      function (x) { let c = 0; for (let m = 0; m < (1 << n); m++) { const S = U.filter(function (_, i) { return (m >> i) & 1; }); if (S.indexOf(a) >= 0 && S.indexOf(b) < 0) c++; } return x === c; });
  });

  AQ(B2, "推移的閉包", function () {
    const U = range(1, 4);
    let R; do { R = []; U.forEach(function (x) { U.forEach(function (y) { if (x !== y && Math.random() < 0.22) R.push([x, y]); }); }); } while (R.length < 2);
    R = sortPairs(R);
    // 答え：合成をくり返して閉包を作る
    let T = R.slice(), ch = true;
    while (ch) { ch = false; T.slice().forEach(function (p) { T.slice().forEach(function (q) { if (p[1] === q[0] && !hasPair(T, p[0], q[1])) { T.push([p[0], q[1]]); ch = true; } }); }); }
    return Object.assign(SET("集合 $U = \\{1, 2, 3, 4\\}$ 上の2項関係 $R = " + pairsTex(R) + "$ の推移的閉包（$R$ を含む最小の推移的な関係）を求めよ。", pairsAns(T),
      "$x \\to y \\to z$ とたどれる組 $(x, z)$ を、新しい組が増えなくなるまで加える。"), { _verifySet: function () { return pairsStr(sortPairs(closure(U, R, false, false))); } });
  });
  AQ(B2, "関係から生成される同値関係", function () {
    const n = rint(5, 7), U = range(1, n);
    const R = []; for (let k = 0; k < rint(2, 4); k++) { const x = rint(1, n), y = rint(1, n); if (x !== y && !hasPair(R, x, y)) R.push([x, y]); }
    // 答え：Union-Find で同値類
    const par = {}; U.forEach(function (x) { par[x] = x; });
    const find = function (x) { while (par[x] !== x) x = par[x]; return x; };
    R.forEach(function (p) { par[find(p[0])] = find(p[1]); });
    const g = {}; U.forEach(function (x) { (g[find(x)] = g[find(x)] || []).push(x); });
    const classes = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a[0] - b[0]; });
    return Object.assign(SET("集合 $U = " + setTex(U) + "$ 上で、$R = " + pairsTex(sortPairs(R)) + "$ を含む最小の同値関係を作る。その同値類全体の集合（商集合）を求めよ。", { str: setsStr(classes), tex: setsTex(classes) },
      "反射・対称・推移の 3 つの閉包をとる。つながっている要素どうしが同じ同値類になる（つながりのない要素は 1 つだけの同値類）。"),
      { _verifySet: function () { const C = closure(U, R, true, true); const cls = []; U.forEach(function (x) { const c = U.filter(function (y) { return hasPair(C, x, y); }); if (!cls.some(function (d) { return d[0] === c[0]; })) cls.push(c); }); return setsStr(cls.sort(function (a, b) { return a[0] - b[0]; })); } });
  });
  AQ(B2, "関係の性質（応用）", function () {
    const items = [
      ["$\\mathbb{Z}$ 上で $x \\mathrel{R} y \\iff x - y$ は偶数", [0, 1, 3]],
      ["$\\mathbb{N}$ 上で $x \\mathrel{R} y \\iff x \\mid y$", [0, 2, 3]],
      ["$\\mathbb{N}$ 上で $x \\mathrel{R} y \\iff x < y$", [2, 3]],
      ["$\\mathbb{Z}$ 上で $x \\mathrel{R} y \\iff |x - y| \\le 1$", [0, 1]],
      ["$\\mathbb{N}$ 上で $x \\mathrel{R} y \\iff x + y$ は奇数", [1]],
      ["$\\mathbb{Z}$ 上で $x \\mathrel{R} y \\iff xy \\ge 0$", [0, 1]],
      ["$\\mathcal{P}(\\{1,2,3\\})$ 上で $X \\mathrel{R} Y \\iff X \\subseteq Y$", [0, 2, 3]],
      ["$\\mathbb{Z}$ 上で $x \\mathrel{R} y \\iff x = y$", [0, 1, 2, 3]]
    ];
    const it = pick(items);
    return CHOICES_ALL(it[0] + " とする。$R$ が満たす性質をすべて選べ。", ["反射律", "対称律", "反対称律", "推移律"], it[1],
      "反例を 1 つ見つければその性質は成り立たない。例：$xy \\ge 0$ は $1 \\cdot 0 \\ge 0$、$0 \\cdot (-1) \\ge 0$ だが $1 \\cdot (-1) < 0$ なので推移律が成り立たない。");
  });

  AQ(B3, "約数の束の上限・下限", function () {
    const N = pick([12, 18, 24, 30, 36, 60, 72, 84, 90]), D = divisors(N), X = sample(D, 2), up = Math.random() < 0.5;
    const v = up ? X[0] * X[1] / gcd(X[0], X[1]) : gcd(X[0], X[1]);
    return NUM("$N = " + N + "$ の正の約数全体の集合 $D_{" + N + "}$ に、$x \\le y \\iff x \\mid y$ で順序を定める。$" + (up ? "\\sup" : "\\inf") + "\\{" + X[0] + ", " + X[1] + "\\}$ を求めよ。", v,
      "約数の束では、上限 $\\sup\\{x, y\\}$ は最小公倍数、下限 $\\inf\\{x, y\\}$ は最大公約数。",
      function (x) { return x === (up ? sup(D, X) : inf(D, X)); });
  });
  AQ(B3, "補元", function () {
    const N = pick([30, 42, 66, 70, 12, 18, 20, 36, 60]), D = divisors(N), a = pick(D.slice(1, -1));
    const comp = D.filter(function (b) { return gcd(a, b) === 1 && a * b / gcd(a, b) === N; });
    return Object.assign(SET("$D_{" + N + "}$（" + N + " の正の約数全体、$x \\le y \\iff x \\mid y$）は最小元 1、最大元 " + N + " の束である。" + a + " の補元をすべて求めよ（ない場合は「なし」）。",
      setAns(comp), "$a$ の補元 $b$ は $\\inf\\{a, b\\} = 1$（最大公約数 1）かつ $\\sup\\{a, b\\} = " + N + "$（最小公倍数 " + N + "）を満たす要素。"),
      { _verifySet: function () { return setStr(D.filter(function (b) { return inf(D, [a, b]) === 1 && sup(D, [a, b]) === N; })); } });
  });
  AQ(B3, "べき集合のハッセ図", function () {
    const n = rint(2, 5);
    return NUM("$\\mathcal{P}(\\{1, 2, \\dots, " + n + "\\})$ に包含関係 $\\subseteq$ で順序を定める。ハッセ図の線分（辺）は何本あるか。", n * Math.pow(2, n - 1),
      "$X$ と $X \\cup \\{a\\}$（$a \\notin X$）が結ばれる。各部分集合から追加できる要素の数を足すと $n \\cdot 2^{n-1}$。",
      function (x) { let c = 0; for (let a = 0; a < (1 << n); a++) for (let b = 0; b < (1 << n); b++) if ((a & b) === a && a !== b) { const d = b & ~a; if ((d & (d - 1)) === 0) c++; } return x === c; });
  });
  AQ(B3, "合成写像の性質", function () {
    const items = [
      ["$g \\circ f$ が単射ならば、$f$ は単射である。", true, "$f(x_1) = f(x_2)$ なら $g(f(x_1)) = g(f(x_2))$、$g \\circ f$ が単射なので $x_1 = x_2$。"],
      ["$g \\circ f$ が単射ならば、$g$ は単射である。", false, "反例：$f: \\{1\\} \\to \\{1, 2\\}$, $f(1) = 1$、$g(1) = g(2) = 1$。$g \\circ f$ は単射だが $g$ は単射でない。"],
      ["$g \\circ f$ が全射ならば、$g$ は全射である。", true, "$g \\circ f$ の値はすべて $g$ の値なので、$g$ も終域のすべての要素に届く。"],
      ["$g \\circ f$ が全射ならば、$f$ は全射である。", false, "反例：$f: \\{1\\} \\to \\{1, 2\\}$、$g(1) = g(2) = 1$ で $g \\circ f$ は全射だが $f$ は全射でない。"],
      ["$f, g$ がともに全単射ならば、$g \\circ f$ も全単射で $(g \\circ f)^{-1} = f^{-1} \\circ g^{-1}$。", true, "単射・全射はそれぞれ合成で保たれる。逆写像は逆順に合成する。"],
      ["$f$ が単射で $g$ が全射ならば、$g \\circ f$ は全単射である。", false, "反例：$f: \\{1\\} \\to \\{1, 2\\}$ は単射、$g = \\mathrm{id}$ は全射だが $g \\circ f$ は全射でない。"]
    ];
    const it = pick(items);
    return CHOICE("写像 $f: A \\to B$、$g: B \\to C$ について、次の命題は正しいか。" + it[0], ["正しい", "正しくない"], [it[1] ? 0 : 1], it[2]);
  });

  registerExam({
    format: "answer",
    title: "情報数学",
    help: [
      "集合はカンマ区切りで書きます。外側の <code>{ }</code> は省略できます（<code>2, 5</code> も <code>{5, 2}</code> も同じ）。順番と重複は関係ありません。",
      "順序対は <code>(1, 2)</code>、集合の集合は <code>{1}, {1, 2}</code> のように書きます。",
      "空集合は「なし」「∅」「{}」のどれでもかまいません。",
      "選択式の問題は記号（a, b, c, d）で答えます。複数あるときはカンマ区切りです。",
      "真理値表は T と F を並べて書きます（<code>TFFT</code>。1 と 0 でも可）。"
    ],
    testCount: 10,
    practiceCount: 5,
    questions: questions
  });
})();

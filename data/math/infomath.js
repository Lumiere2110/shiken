// 数学 ／ 情報数学
// 情報数学2（教科書：嘉田勝『論理と集合から始める数学の基礎』）の授業内容に沿った計算問題。
//   集合と論理（第1〜4章の復習）、写像（第7章）、2項関係（第8章）、順序集合と束（第9章）、同値関係と商集合・剰余類（第10章）、有限集合の要素の個数（第11章）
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
  // 第8〜10回の授業（ハッセ図、第10章 同値類・商集合・剰余類、第11章 有限集合の要素の個数）
  // _verify / _verifySet は検算用。答えを作るときとは別の方法（総当たりなど）で求める
  // =====================================================================
  function mod(x, m) { return ((x % m) + m) % m; }
  function ADD(cat, type, gen) { questions.push({ category: cat, type: type, generate: gen }); }
  function withV(q, f) { q._verifySet = f; return q; }
  // items: [表示, 正しいか, 理由]。順番を混ぜて「当てはまるものをすべて」選ばせる
  function JUDGE(text, items, n) {
    const its = shuffle(items).slice(0, n || 4), ok = [];
    its.forEach(function (it, i) { if (it[1]) ok.push(i); });
    const r = CHOICES_ALL(text, its.map(function (it) { return it[0]; }), ok,
      its.map(function (it, i) { return "(" + "abcde"[i] + ") " + (it[1] ? "○ " : "× ") + it[2]; }).join("\n"));
    r.text = r.text.replace(/　\(/g, "\n(");
    r.answerDisplay = ok.length ? ok.map(function (i) { return "abcde"[i]; }).join(", ") : "なし"; // 選択肢の文は解説にあるので記号だけ
    r._items = its;
    return r;
  }
  function labelsOf(its, f) { return setStr(its.map(function (it, i) { return f(it) ? "abcde"[i] : ""; }).filter(Boolean)); }

  // ---------- ハッセ図 ----------
  // nodes: [x, y]（y が大きいほど上）、edges: [下, 上]（番号は 0 から）
  const HASSE = [
    { n: [[2, 0], [1, 1], [2, 1], [3, 1], [2.4, 2.1], [1, 3.1], [2.4, 3.1]], e: [[0, 1], [0, 2], [0, 3], [2, 4], [3, 4], [1, 5], [4, 5], [4, 6]], lattice: false },
    { n: [[2, 0], [1, 1], [3, 1], [2, 2], [2, 3]], e: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], lattice: true },
    { n: [[2, 0], [1, 0.9], [3, 0.9], [2, 1.7], [1, 2.1], [3, 2.1], [2, 3]], e: [[0, 1], [0, 2], [1, 4], [1, 3], [2, 3], [2, 5], [4, 6], [3, 6], [5, 6]], lattice: true },
    { n: [[2, 0], [1, 1], [3, 1], [0.4, 2], [1.5, 2], [2.5, 2], [3.6, 2], [2, 3]], e: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [3, 7], [4, 7], [5, 7], [6, 7]], lattice: true },
    { n: [[2, 0], [1, 1], [2, 1], [3, 1], [1, 2], [2, 2]], e: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5]], lattice: false },
    { n: [[1, 0], [3, 0], [0.2, 1], [2, 1], [3.8, 1], [1, 2], [3, 2]], e: [[0, 2], [0, 3], [1, 3], [1, 4], [2, 5], [3, 5], [3, 6], [4, 6]], lattice: false },
    { n: [[2, 0], [1, 1], [2, 1], [3, 1], [2, 2]], e: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4]], lattice: true },
    { n: [[2, 0], [1, 0.8], [1, 1.9], [3, 1.35], [2, 2.7]], e: [[0, 1], [1, 2], [0, 3], [2, 4], [3, 4]], lattice: true },
    { n: [[2, 0], [2, 0.9], [2, 1.8], [2, 2.7]], e: [[0, 1], [1, 2], [2, 3]], lattice: true },
    { n: [[2, 0], [1, 1], [3, 1], [1, 2.2], [3, 2.2], [2, 3.2]], e: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 5], [4, 5]], lattice: false },
    { n: [[2, 0], [1, 1], [3, 1], [1, 2], [3, 2]], e: [[0, 1], [0, 2], [1, 3], [2, 4]], lattice: false },
    { n: [[1, 0], [3, 0], [2, 1], [1, 2], [3, 2]], e: [[0, 2], [1, 2], [2, 3], [2, 4]], lattice: false }
  ];
  // 番号をふり直した順序集合。le(x, y) は辺をたどって求める
  function hasse(T) {
    const lab = shuffle(range(1, T.n.length)), U = range(1, lab.length);
    const E = T.e.map(function (p) { return [lab[p[0]], lab[p[1]]]; });
    const up = {}; U.forEach(function (x) { up[x] = []; });
    E.forEach(function (p) { up[p[0]].push(p[1]); });
    function hle(x, y) { return x === y || up[x].some(function (z) { return hle(z, y); }); }
    const H = 62, W = 62, R = 15, maxY = Math.max.apply(null, T.n.map(function (p) { return p[1]; }));
    const X = function (p) { return Math.round(p[0] * W + 28); }, Y = function (p) { return Math.round((maxY - p[1]) * H + 26); };
    const w = 304, h = Math.round(maxY * H + 52);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '"><rect width="100%" height="100%" fill="#fff"/>' +
      T.e.map(function (p) { const a = T.n[p[0]], b = T.n[p[1]]; return '<line x1="' + X(a) + '" y1="' + Y(a) + '" x2="' + X(b) + '" y2="' + Y(b) + '" stroke="#333" stroke-width="2"/>'; }).join("") +
      T.n.map(function (p, i) { return '<circle cx="' + X(p) + '" cy="' + Y(p) + '" r="' + R + '" fill="#fff" stroke="#333" stroke-width="2"/><text x="' + X(p) + '" y="' + (Y(p) + 6) + '" font-size="17" font-family="sans-serif" text-anchor="middle" fill="#111">' + lab[i] + "</text>"; }).join("") + "</svg>";
    return { U: U, E: sortPairs(E), le: hle, fig: { image: "data:image/svg+xml," + encodeURIComponent(svg), imageClass: "hasse-img",
      imageText: "［ハッセ図の線（下, 上）: " + sortPairs(E).map(function (p) { return "(" + p[0] + ", " + p[1] + ")"; }).join(", ") + "］" } };
  }
  // 検算用：行列のべき乗（ワーシャル法）で順序を求め直す
  function hasseMatrix(P) {
    const M = {}; P.U.forEach(function (x) { M[x] = {}; P.U.forEach(function (y) { M[x][y] = x === y || hasPair(P.E, x, y); }); });
    P.U.forEach(function (k) { P.U.forEach(function (i) { P.U.forEach(function (j) { if (M[i][k] && M[k][j]) M[i][j] = true; }); }); });
    return M;
  }
  const HC = "順序集合と束";
  ADD(HC, "ハッセ図から極大元・極小元・最大元・最小元", function () {
    const P = hasse(pick(HASSE)), whole = Math.random() < 0.35, X = whole ? P.U : sample(P.U, rint(3, P.U.length - 1)), k = rint(0, 3);
    const le2 = P.le, name = ["極大元", "極小元", "最大元", "最小元"][k];
    const ans = X.filter(function (a) {
      if (k === 0) return !X.some(function (x) { return x !== a && le2(a, x); });
      if (k === 1) return !X.some(function (x) { return x !== a && le2(x, a); });
      return X.every(function (x) { return k === 2 ? le2(x, a) : le2(a, x); });
    });
    const q = SET("$U = " + setTex(P.U) + "$ 上の順序集合を次のハッセ図で定める。" + (whole ? "$U$" : "$U$ の部分集合 $X = " + setTex(X) + "$") + " の" + name + "を" + (k < 2 ? "すべて" : "") + "求めよ" + (k < 2 ? "。" : "（存在しない場合は「なし」）。"),
      setAns(ans), ["極大元：$X$ の中に、それより大きい（線を上にたどって着く）要素がないもの。複数あることがある。", "極小元：$X$ の中に、それより小さい（線を下にたどって着く）要素がないもの。複数あることがある。",
        "最大元：$X$ のすべての要素以上のもの。極大元が 2 つ以上あれば最大元はない。", "最小元：$X$ のすべての要素以下のもの。極小元が 2 つ以上あれば最小元はない。"][k] + "$X$ の外の要素は考えない（ただし、$X$ の外を通る線の上下関係は残る）。",
      ans.length ? null : "\\text{なし}");
    return withV(Object.assign(q, P.fig), function () {
      const M = hasseMatrix(P);
      const cnt = function (a) { return X.filter(function (x) { return k % 2 === 0 ? M[a][x] : M[x][a]; }).length; };
      const cnt2 = function (a) { return X.filter(function (x) { return k === 2 ? M[x][a] : M[a][x]; }).length; };
      return setStr(X.filter(function (a) { return k < 2 ? cnt(a) === 1 : cnt2(a) === X.length; }));
    });
  });
  ADD(HC, "ハッセ図から上界・下界・上限・下限", function () {
    const P = hasse(pick(HASSE)), X = sample(P.U, 2), k = rint(0, 3);
    const ub = P.U.filter(function (u) { return X.every(function (x) { return P.le(x, u); }); }), lb = P.U.filter(function (u) { return X.every(function (x) { return P.le(u, x); }); });
    const ans = k === 0 ? ub : k === 1 ? lb : k === 2 ? ub.filter(function (a) { return ub.every(function (x) { return P.le(a, x); }); }) : lb.filter(function (a) { return lb.every(function (x) { return P.le(x, a); }); });
    const q = SET("$U = " + setTex(P.U) + "$ 上の順序集合を次のハッセ図で定める。部分集合 $" + setTex(X) + "$ の" + ["上界をすべて", "下界をすべて", "上限を", "下限を"][k] + "求めよ（" + (k < 2 ? "ない" : "存在しない") + "場合は「なし」）。",
      setAns(ans), "上界全体の集合は $" + setTex(ub) + "$、下界全体の集合は $" + setTex(lb) + "$。上限は上界全体の最小元、下限は下界全体の最大元（最小元・最大元がなければ存在しない）。", ans.length ? null : "\\text{なし}");
    return withV(Object.assign(q, P.fig), function () {
      const M = hasseMatrix(P), S = P.U.filter(function (u) { return k % 2 === 0 ? M[X[0]][u] && M[X[1]][u] : M[u][X[0]] && M[u][X[1]]; });
      if (k < 2) return setStr(S);
      const c = S.filter(function (a) { return S.filter(function (x) { return k === 2 ? M[a][x] : M[x][a]; }).length === S.length; });
      return setStr(c);
    });
  });
  ADD(HC, "ハッセ図から束を判定", function () {
    const want = Math.random() < 0.5, T = pick(HASSE.filter(function (t) { return t.lattice === want; })), P = hasse(T);
    let bad = null;
    P.U.forEach(function (x) { P.U.forEach(function (y) {
      if (bad || x >= y) return;
      const ub = P.U.filter(function (u) { return P.le(x, u) && P.le(y, u); }), lb = P.U.filter(function (u) { return P.le(u, x) && P.le(u, y); });
      const s = ub.some(function (a) { return ub.every(function (b) { return P.le(a, b); }); }), i = lb.some(function (a) { return lb.every(function (b) { return P.le(b, a); }); });
      if (!s) bad = "$\\{" + x + ", " + y + "\\}$ の上界全体は $" + setTex(ub) + "$ で最小元がないので、上限が存在しない。";
      else if (!i) bad = "$\\{" + x + ", " + y + "\\}$ の下界全体は $" + setTex(lb) + "$ で最大元がないので、下限が存在しない。";
    }); });
    const q = CHOICE("次のハッセ図で表される順序集合は束か。", ["束である", "束ではない"], [bad ? 1 : 0],
      "束：どの 2 要素 $\\{x, y\\}$ にも上限と下限が存在する順序集合。" + (bad || "この図ではどの 2 要素にも上限と下限がある。"));
    return withV(Object.assign(q, P.fig), function () { return T.lattice ? "{a}" : "{b}"; });
  });

  // ===================== 同値関係（第10章前半） =====================
  const EC = "同値関係";
  ADD(EC, "同値関係の 3 つの条件", function () {
    const m = rint(2, 5), N = range(0, 12), Z = range(-8, 8);
    const it = pick([
      ["\\mathbb{N}", "x + y \\text{ は偶数}", N, function (x, y) { return (x + y) % 2 === 0; }],
      ["\\mathbb{N}", "x \\ne y", N, function (x, y) { return x !== y; }],
      ["\\mathbb{N}", "|x - y| = " + m, N, function (x, y) { return Math.abs(x - y) === m; }],
      ["\\mathbb{N}", "x \\text{ と } y \\text{ はどちらも自然数}", N, function () { return true; }],
      ["\\mathbb{Z}", "|x - y| \\le " + m, Z, function (x, y) { return Math.abs(x - y) <= m; }],
      ["\\mathbb{Z}", "x \\le y", Z, function (x, y) { return x <= y; }],
      ["\\mathbb{Z}", "x < y", Z, function (x, y) { return x < y; }],
      ["\\mathbb{Z}", "x - y \\text{ は } " + m + " \\text{ で割り切れる}", Z, function (x, y) { return mod(x - y, m) === 0; }],
      ["\\mathbb{Z}", "x^2 = y^2", Z, function (x, y) { return x * x === y * y; }],
      ["\\mathbb{Z}", "xy > 0", Z, function (x, y) { return x * y > 0; }],
      ["\\mathbb{Z}", "xy \\ge 0", Z, function (x, y) { return x * y >= 0; }],
      ["\\mathbb{Z}", "x + y \\text{ は } 3 \\text{ の倍数}", Z, function (x, y) { return mod(x + y, 3) === 0; }],
      ["\\mathbb{Z}", "x + y = " + (2 * m), Z, function (x, y) { return x + y === 2 * m; }],
      ["\\mathbb{Z}", "x = 2y", Z, function (x, y) { return x === 2 * y; }]
    ]);
    const S = it[2].slice().sort(function (a, b) { return Math.abs(a) - Math.abs(b) || b - a; }), R = it[3];
    let r = null, s = null, t = null;
    S.forEach(function (x) { if (r === null && !R(x, x)) r = x; });
    S.forEach(function (x) { S.forEach(function (y) { if (!s && R(x, y) && !R(y, x)) s = [x, y]; }); });
    S.forEach(function (x) { S.forEach(function (y) { S.forEach(function (z) { if (!t && R(x, y) && R(y, z) && !R(x, z)) t = [x, y, z]; }); }); });
    const c = []; if (r !== null) c.push(0); if (s) c.push(1); if (t) c.push(2);
    const q = CHOICES_ALL("$" + it[0] + "$ 上の2項関係 $x \\mathrel{R} y \\iff " + it[1] + "$ について、同値関係の条件のうち成り立たないものをすべて選べ（同値関係なら「なし」）。", ["反射律", "対称律", "推移律"], c,
      (r !== null ? "反射律 ×：$x = " + r + "$ で $x \\mathrel{R} x$ が成り立たない。" : "反射律 ○。") + "\n" +
      (s ? "対称律 ×：$" + s[0] + " \\mathrel{R} " + s[1] + "$ だが $" + s[1] + " \\mathrel{R} " + s[0] + "$ ではない。" : "対称律 ○。") + "\n" +
      (t ? "推移律 ×：$" + t[0] + " \\mathrel{R} " + t[1] + "$ かつ $" + t[1] + " \\mathrel{R} " + t[2] + "$ だが $" + t[0] + " \\mathrel{R} " + t[2] + "$ ではない。" : "推移律 ○。") + (c.length ? "\n1 つでも成り立たなければ同値関係ではない。" : "\n3 つとも成り立つので同値関係。"));
    if (!c.length) q.answerDisplay = "なし（同値関係である）";
    return withV(q, function () { // 広い範囲で調べ直す（反例が小さい数の範囲に出ることの確認も兼ねる）
      const V = it[0] === "\\mathbb{N}" ? range(0, 30) : range(-20, 20), out = [];
      if (!V.every(function (x) { return R(x, x); })) out.push("a");
      if (!V.every(function (x) { return V.every(function (y) { return R(x, y) === R(y, x); }); })) out.push("b");
      if (!V.every(function (x) { return V.every(function (y) { return !R(x, y) || V.every(function (z) { return !R(y, z) || R(x, z); }); }); })) out.push("c");
      return setStr(out);
    });
  });
  ADD(EC, "合同の判定", function () {
    const m = rint(3, 11), used = {}, items = [];
    while (items.length < 4) {
      const a = rint(-20, 40), good = Math.random() < 0.5, b = good ? a + m * pick([-4, -3, -2, -1, 1, 2, 3, 4]) : a + m * rint(-3, 3) + rint(1, m - 1);
      if (used[a + "," + b] || a === b) continue;
      used[a + "," + b] = true;
      items.push(["$" + a + " \\equiv " + b + " \\pmod{" + m + "}$", mod(a - b, m) === 0, "$" + a + " - (" + b + ") = " + (a - b) + "$ は $" + m + "$ で割り切れ" + (mod(a - b, m) === 0 ? "る（$" + (a - b) + " = " + (a - b) / m + " \\cdot " + m + "$）。" : "ない。"), a, b]);
    }
    const q = JUDGE("次のうち正しいものをすべて選べ。", items);
    return withV(q, function () { return labelsOf(q._items, function (it) { let d = Math.abs(it[3] - it[4]); while (d > 0) d -= m; return d === 0; }); });
  });
  // 用語と命題（授業のミニテストと同じ考え方の正誤問題）
  const CLASS_FACTS = [
    ["$C$ は $U$ の部分集合である。", true, "同値類は、互いに関係する $U$ の要素を集めた集合。"],
    ["$C$ は $U$ の要素である。", false, "$C$ は $U$ の部分集合。$C$ を要素に持つのは商集合 $U/{\\sim}$。"],
    ["$C$ は空集合ではない。", true, "同値類は代表元 $a$ を使って $[a]$ と書け、反射律から $a \\in [a]$。"],
    ["$C$ が空集合になることがある。", false, "反射律から $a \\in [a]$ なので、空にはならない。"],
    ["$C$ は商集合 $U/{\\sim}$ の要素である。", true, "商集合は同値類全体の集合。"],
    ["$C$ は商集合 $U/{\\sim}$ の部分集合である。", false, "商集合の要素が $C$。部分集合になるのは $\\{C\\}$。"],
    ["$x \\in C$ かつ $x \\sim z$ ならば $z \\in C$ である。", true, "同値類の 2 つ目の条件。"],
    ["$x \\in C$ かつ $y \\in C$ ならば $x \\sim y$ である。", true, "同値類の 1 つ目の条件。"],
    ["$C$ と異なる同値類 $D$ が、$C$ と共通の要素を持つことがある。", false, "$C \\cap D \\ne \\emptyset$ ならば $C = D$（命題10.7）。"],
    ["$U$ のどの要素も、いずれか 1 つの同値類だけに属する。", true, "どの要素 $x$ も $[x]$ に属し、異なる同値類は共通部分を持たない（命題10.7）。"],
    ["$C$ の代表元として選べる要素は 1 つに決まっている。", false, "$C$ のどの要素も代表元にできる。$a \\sim b$ ならば $[a] = [b]$。"]
  ];
  ADD(EC, "同値類の性質（正誤）", function () {
    let q; do { q = JUDGE("$U$ を空でない集合、$\\sim$ を $U$ 上の同値関係、$C$ を $\\sim$ に関する同値類の 1 つとする。つねに正しいものをすべて選べ。", CLASS_FACTS); } while (!q._items.some(function (i) { return i[1]; }));
    return q;
  });

  // ===================== 商集合と剰余類（第10章後半） =====================
  const QC = "商集合と剰余類";
  function classTable(n) { // 写像 f による同値類
    const U = range(1, n), f = {}; let cls;
    do {
      U.forEach(function (x) { f[x] = rint(1, n); });
      const g = {}; U.forEach(function (x) { (g[f[x]] = g[f[x]] || []).push(x); });
      cls = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a[0] - b[0]; });
    } while (cls.length < 2 || cls.length > n - 1);
    return { U: U, f: f, cls: cls };
  }
  ADD(QC, "代表系", function () {
    const c = classTable(rint(5, 6)), items = [], seen = {};
    const isRep = function (A) { return c.cls.every(function (k) { return k.filter(function (x) { return A.indexOf(x) >= 0; }).length === 1; }); };
    const why = function (A) {
      const two = c.cls.filter(function (k) { return k.filter(function (x) { return A.indexOf(x) >= 0; }).length > 1; })[0], none = c.cls.filter(function (k) { return !k.some(function (x) { return A.indexOf(x) >= 0; }); })[0];
      return two ? "同値類 $" + setTex(two) + "$ から 2 つ以上選んでいる。" : none ? "同値類 $" + setTex(none) + "$ から 1 つも選んでいない。" : "どの同値類からもちょうど 1 つずつ選んでいる。";
    };
    for (let t = 0; items.length < 4 && t < 400; t++) {
      const A = Math.random() < 0.5 ? c.cls.map(function (k) { return pick(k); }).sort(num) : sample(c.U, pick([c.cls.length, c.cls.length, c.cls.length - 1, c.cls.length + 1]));
      const key = A.join(","); if (!A.length || seen[key]) continue; seen[key] = true;
      items.push(["$" + setTex(A) + "$", isRep(A), why(A), A]);
    }
    const q = JUDGE("写像 $f$ を次の表で定め、$U = " + setTex(c.U) + "$ 上の同値関係を $x \\sim_f y \\iff f(x) = f(y)$ とする。$$" + mapTable(c.U, c.f, "f") + "$$ $\\sim_f$ に関する代表系であるものをすべて選べ。", items);
    q.explanation = "同値類は $" + c.cls.map(setTex).join(",\\ ") + "$。代表系は、各同値類から要素を 1 つずつ選んだ集合。\n" + q.explanation;
    return withV(q, function () { return labelsOf(q._items, function (it) { // f の値がすべて異なり、f の値をすべて尽くす
      const v = it[3].map(function (x) { return c.f[x]; }), all = uniqSorted(c.U.map(function (x) { return c.f[x]; })); return v.length === uniqSorted(v).length && uniqSorted(v).join() === all.join(); }); });
  });
  ADD(QC, "剰余系の判定", function () {
    const m = rint(3, 5), items = [], seen = {};
    for (let t = 0; items.length < 4 && t < 400; t++) {
      let A;
      if (Math.random() < 0.45) A = range(0, m - 1).map(function (k) { return k + m * rint(-3, 3); });
      else { A = []; while (A.length < m) { const x = rint(-9, 12); if (A.indexOf(x) < 0) A.push(x); } }
      A.sort(num); const key = A.join(","); if (seen[key]) continue; seen[key] = true;
      const r = A.map(function (x) { return mod(x, m); }), ok = uniqSorted(r).length === m;
      items.push(["$" + setTex(A) + "$", ok, "$" + m + "$ で割った余りは順に $" + r.join(", ") + "$。" + (ok ? "$0$ から $" + (m - 1) + "$ が 1 つずつ現れる。" : "同じ余りが重なり、現れない余りがある。"), A]);
    }
    const q = JUDGE("$" + m + "$ を法とする剰余集合 $\\mathbb{Z}_{" + m + "}$ の剰余系であるものをすべて選べ。", items);
    q.explanation = "剰余系は、$" + m + "$ 個の剰余類から 1 つずつ選んだ集合。負の数の余りも $0$ 以上 $" + (m - 1) + "$ 以下で考える（例: $-1 \\equiv " + (m - 1) + "$）。\n" + q.explanation;
    return withV(q, function () { return labelsOf(q._items, function (it) { const A = it[3]; return A.length === m && A.every(function (x, i) { return A.every(function (y, j) { return i === j || Math.abs(x - y) % m !== 0; }); }); }); });
  });
  ADD(QC, "剰余類の要素", function () {
    const m = rint(3, 9), k = rint(-12, 30), lo = -rint(1, 2) * m - rint(0, 3), hi = rint(1, 2) * m + rint(0, 4), V = range(lo, hi);
    return withV(SET("$" + m + "$ を法とする剰余類 $[" + k + "]_{" + m + "}$ の要素のうち、$" + lo + "$ 以上 $" + hi + "$ 以下のものをすべて求めよ。", setAns(V.filter(function (x) { return mod(x - k, m) === 0; })),
      "$[k]_m = \\{lm + k \\mid l \\in \\mathbb{Z}\\}$。$" + k + "$ に $" + m + "$ を足し引きして範囲に入るものを集める（$" + m + "$ で割った余りは $" + mod(k, m) + "$）。"),
    function () { const out = []; for (let l = -60; l <= 60; l++) { const x = l * m + k; if (x >= lo && x <= hi) out.push(x); } return setStr(out); });
  });
  ADD(QC, "剰余類の和と積", function () {
    const m = rint(4, 13), a = rint(-15, 40), b = rint(-15, 40), kind = rint(0, 2), c = rint(2, 9);
    const s = kind === 0 ? a + b : kind === 1 ? a * b : a * b + c;
    const ex = "[" + a + "]_{" + m + "} " + (kind === 0 ? "+" : "\\cdot") + " [" + b + "]_{" + m + "}" + (kind === 2 ? " + [" + c + "]_{" + m + "}" : "");
    const ra = mod(a, m), rb = mod(b, m);
    return NUM("剰余集合 $\\mathbb{Z}_{" + m + "}$ で $" + ex + " = [c]_{" + m + "}$ となる整数 $c$ を、$0 \\le c \\le " + (m - 1) + "$ の範囲で求めよ。", mod(s, m),
      "先に代表元を小さい数に取りかえてよい（和と積は代表元の選び方によらない）。$[" + a + "]_{" + m + "} = [" + ra + "]_{" + m + "}$、$[" + b + "]_{" + m + "} = [" + rb + "]_{" + m + "}$ なので、$" + (kind === 0 ? ra + " + " + rb + " = " + (ra + rb) : ra + " \\cdot " + rb + (kind === 2 ? " + " + c : "") + " = " + (ra * rb + (kind === 2 ? c : 0))) + "$ を $" + m + "$ で割った余り。",
      function (x) { let v = s; while (v < 0) v += m; while (v >= m) v -= m; return v === x; });
  });
  ADD(QC, "剰余環の逆元", function () {
    const m = rint(5, 13), a = rint(2, m - 1), inv = range(1, m - 1).filter(function (x) { return a * x % m === 1; });
    return withV(SET("剰余環 $\\mathbb{Z}_{" + m + "}$ で、$[" + a + "]_{" + m + "}$ の逆数、つまり $[" + a + "]_{" + m + "} \\cdot [x]_{" + m + "} = [1]_{" + m + "}$ となる整数 $x$（$0 \\le x \\le " + (m - 1) + "$）を求めよ（存在しない場合は「なし」）。", setAns(inv),
      inv.length ? "$" + a + " \\cdot " + inv[0] + " = " + a * inv[0] + " = " + (a * inv[0] - 1) / m + " \\cdot " + m + " + 1$。" : "$" + a + "$ と $" + m + "$ は公約数 $" + gcd(a, m) + "$ を持つので、$" + a + "x$ を $" + m + "$ で割った余りはいつも $" + gcd(a, m) + "$ の倍数になり、$1$ にならない。", inv.length ? null : "\\text{なし}"),
    function () { // 拡張ユークリッドの互除法
      let r0 = a, r1 = m, s0 = 1, s1 = 0; while (r1) { const t = Math.floor(r0 / r1); let u = r0 - t * r1; r0 = r1; r1 = u; u = s0 - t * s1; s0 = s1; s1 = u; } return r0 === 1 ? setStr([mod(s0, m)]) : "{}"; });
  });
  ADD(QC, "積が 0 になる剰余類", function () {
    const m = pick([6, 8, 9, 10, 12, 14, 15, 7, 11]), a = rint(2, m - 1), z = range(1, m - 1).filter(function (x) { return a * x % m === 0; }), g = gcd(a, m);
    return withV(SET("剰余環 $\\mathbb{Z}_{" + m + "}$ で、$[" + a + "]_{" + m + "} \\cdot [x]_{" + m + "} = [0]_{" + m + "}$ となる整数 $x$（$1 \\le x \\le " + (m - 1) + "$）をすべて求めよ（ない場合は「なし」）。", setAns(z),
      "$" + a + "x$ が $" + m + "$ の倍数になる $x$ を探す。$" + a + "$ と $" + m + "$ の最大公約数は $" + g + "$ なので、$x$ は $" + m + " / " + g + " = " + m / g + "$ の倍数。" + (z.length ? "0 でない 2 つの剰余類の積が 0 になることがある。" : "$x = " + m + "$ まで現れないので、範囲内にはない。"), z.length ? null : "\\text{なし}"),
    function () { const out = []; for (let x = m / g; x < m; x += m / g) out.push(x); return setStr(out); });
  });
  ADD(QC, "矛盾なく定義できる演算（well-defined）", function () {
    const m = pick([3, 4, 5, 6, 7, 9]), k = rint(2, 9), c = rint(2, 5);
    const ops = [
      ["[x + " + k + "]", function (x) { return x + k; }, "(x + " + k + ") - (y + " + k + ") = x - y"],
      ["[" + c + "x]", function (x) { return c * x; }, c + "x - " + c + "y = " + c + "(x - y)"],
      ["[x^2]", function (x) { return x * x; }, "x^2 - y^2 = (x + y)(x - y)"],
      ["[" + k + " - x]", function (x) { return k - x; }, "(" + k + " - x) - (" + k + " - y) = -(x - y)"],
      ["[x^2 + x]", function (x) { return x * x + x; }, "(x^2 + x) - (y^2 + y) = (x + y + 1)(x - y)"],
      ["[\\lfloor x / 2 \\rfloor]", function (x) { return Math.floor(x / 2); }, null],
      ["[\\lfloor x / 3 \\rfloor]", function (x) { return Math.floor(x / 3); }, null],
      ["[|x|]", function (x) { return Math.abs(x); }, null]
    ];
    const o = Math.random() < 0.5 ? pick(ops.slice(0, 5)) : pick(ops.slice(5));
    let ce = null; // 反例：[x] = [y] なのに結果が異なる
    for (let x = 0; x < 3 * m && !ce; x++) for (let y = -m; y < 4 * m && !ce; y++) if (y !== x && mod(x - y, m) === 0 && mod(o[1](x) - o[1](y), m) !== 0) ce = [x, y];
    const sub = "_{" + m + "}", nm = o[0].replace(/\]$/, "]" + sub);
    return withV(CHOICE("剰余集合 $\\mathbb{Z}_{" + m + "}$ 上の演算 $F([x]" + sub + ") = " + nm + "$ は矛盾なく定義できているか（代表元の選び方によらず同じ結果になるか）。", ["矛盾なく定義できている", "矛盾なく定義できていない"], [ce ? 1 : 0],
      ce ? "反例：$[" + ce[0] + "]" + sub + " = [" + ce[1] + "]" + sub + "$ だが、結果は $[" + o[1](ce[0]) + "]" + sub + "$ と $[" + o[1](ce[1]) + "]" + sub + "$ で異なる。" : "$[x]" + sub + " = [y]" + sub + "$ ならば $x - y = l \\cdot " + m + "$ となる整数 $l$ がある。$" + o[2] + "$ も $" + m + "$ の倍数になるので、結果は同じ剰余類。"),
    function () { return o[2] ? "{a}" : "{b}"; });
  });
  const QUOT_FACTS = [
    ["1 つの同値関係 $\\sim$ に対して、商集合 $U/{\\sim}$ はただ 1 つに決まる。", true, "同値類をすべて集めた集合なので、1 通りに決まる。"],
    ["1 つの同値関係 $\\sim$ に対して、商集合 $U/{\\sim}$ は複数ありうる。", false, "同値類をすべて集めた集合なので、1 通りに決まる（複数ありうるのは代表系）。"],
    ["1 つの同値関係 $\\sim$ に対して、代表系は複数ありうる。", true, "各同値類からどの要素を選ぶかで変わる。"],
    ["商集合 $U/{\\sim}$ の要素は、$U$ の部分集合である。", true, "商集合の要素は同値類で、同値類は $U$ の部分集合。"],
    ["商集合 $U/{\\sim}$ は、$U$ の部分集合である。", false, "商集合の要素は同値類（集合）。商集合は $\\mathcal{P}(U)$ の部分集合。"],
    ["$m$ を法とする剰余類 $[k]_m$ は無限集合である。", true, "$[k]_m = \\{lm + k \\mid l \\in \\mathbb{Z}\\}$。"],
    ["$m$ を法とする剰余類 $[k]_m$ は有限集合である。", false, "$[k]_m = \\{lm + k \\mid l \\in \\mathbb{Z}\\}$ は無限集合。"],
    ["剰余集合 $\\mathbb{Z}_m$ は $m$ 個の要素を持つ有限集合である。", true, "$\\mathbb{Z}_m = \\{[0]_m, [1]_m, \\dots, [m-1]_m\\}$。"],
    ["剰余集合 $\\mathbb{Z}_m$ は無限集合である。", false, "$\\mathbb{Z}_m$ の要素は剰余類で、ちょうど $m$ 個。"],
    ["剰余系は、$m$ を法とする合同関係の代表系のことである。", true, "同値類・商集合・代表系を、合同関係では剰余類・剰余集合・剰余系と呼ぶ。"],
    ["$[k]_m = \\{\\dots, k, 2k, 3k, \\dots\\}$ である。", false, "正しくは $\\{\\dots, k, m + k, 2m + k, \\dots\\}$。"],
    ["$[k]_m = \\{\\dots, m + k, 2m + k, 3m + k, \\dots\\}$ である。", true, "$[k]_m = \\{lm + k \\mid l \\in \\mathbb{Z}\\}$。"]
  ];
  ADD(QC, "商集合・剰余類・剰余集合の性質（正誤）", function () {
    let q; do { q = JUDGE("$\\sim$ を空でない集合 $U$ 上の同値関係、$m$ を 2 以上の自然数、$k$ を整数とする。つねに正しいものをすべて選べ。", QUOT_FACTS); } while (!q._items.some(function (i) { return i[1]; }));
    return q;
  });
  ADD(QC, "商集合を求める（連続する 6 つの数）", function () {
    const m = rint(10, 94), A = range(m, m + 5), d = rint(2, 5), p = rint(m + 1, m + 5);
    const dsum = function (x) { return String(x).split("").reduce(function (s, c) { return s + Number(c); }, 0); };
    const rel = pick([
      ["x + y \\text{ は偶数}", function (x, y) { return (x + y) % 2 === 0; }, function (x) { return x % 2; }],
      ["x \\equiv y \\pmod{" + d + "}", function (x, y) { return (x - y) % d === 0; }, function (x) { return x % d; }],
      ["x = y", function (x, y) { return x === y; }, function (x) { return x; }],
      ["x \\text{ と } y \\text{ はどちらも } A \\text{ の要素}", function () { return true; }, function () { return 0; }],
      ["x \\text{ と } y \\text{ は、どちらも } " + p + " \\text{ 以上か、どちらも } " + p + " \\text{ 未満}", function (x, y) { return (x >= p) === (y >= p); }, function (x) { return x >= p; }],
      ["\\lfloor x / " + d + " \\rfloor = \\lfloor y / " + d + " \\rfloor", function (x, y) { return Math.floor(x / d) === Math.floor(y / d); }, function (x) { return Math.floor(x / d); }],
      ["x \\text{ と } y \\text{ の十の位の数字が等しい}", function (x, y) { return Math.floor(x / 10) === Math.floor(y / 10); }, function (x) { return Math.floor(x / 10); }]
    ]);
    const cls = []; A.forEach(function (x) { const c = A.filter(function (y) { return rel[1](x, y); }); if (c[0] === x) cls.push(c); });
    const head = "$A = " + setTex(A) + "$ 上の同値関係を $x \\mathrel{R} y \\iff " + rel[0] + "$ で定める。";
    const g = function () { const o = {}; A.forEach(function (x) { const k = String(rel[2](x)); (o[k] = o[k] || []).push(x); }); return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return a[0] - b[0]; }); };
    if (Math.random() < 0.3) return NUM(head + "商集合 $A/R$ の要素数 $|A/R|$ を求めよ。", cls.length, "$A/R = " + setsTex(cls) + "$。", function (x) { return x === g().length; });
    return withV(SET(head + "商集合 $A/R$ を求めよ。", { str: setsStr(cls), tex: setsTex(cls) }, "互いに $R$ の関係にある要素をまとめたものが同値類で、それをすべて集めたものが商集合。$|A/R| = " + cls.length + "$。"),
      function () { return setsStr(g()); });
  });

  // ===================== 有限集合の要素の個数（第11章） =====================
  const NC = "有限集合の要素の個数";
  ADD(NC, "倍数の個数（包含と排除の原理）", function () {
    let a, b; do { a = rint(2, 9); b = rint(2, 12); } while (a >= b || b % a === 0);
    const N = pick([100, 200, 300, 500, 1000]), k = rint(0, 3), L = a * b / gcd(a, b);
    const A = Math.floor(N / a), B = Math.floor(N / b), I = Math.floor(N / L);
    const v = [A + B - I, N - (A + B - I), A - I, A + B - 2 * I][k];
    const w = ["$" + a + "$ または $" + b + "$ の倍数", "$" + a + "$ の倍数でも $" + b + "$ の倍数でもない", "$" + a + "$ の倍数だが $" + b + "$ の倍数でない", "$" + a + "$ の倍数か $" + b + "$ の倍数のどちらか一方だけである"][k];
    return NUM("$1$ 以上 $" + N + "$ 以下の自然数のうち、" + w + (k === 0 ? "である" : "") + "ものは何個あるか。", v,
      "$A$ を $" + a + "$ の倍数、$B$ を $" + b + "$ の倍数の集合とすると、$|A| = " + A + "$、$|B| = " + B + "$。$A \\cap B$ は最小公倍数 $" + L + "$ の倍数なので $|A \\cap B| = " + I + "$。" +
      ["$|A \\cup B| = " + A + " + " + B + " - " + I + "$。", "$|A \\cup B| = " + (A + B - I) + "$ を全体 $" + N + "$ から引く。", "$|A| - |A \\cap B|$。", "$|A| + |B| - 2|A \\cap B|$。"][k],
      function (x) { let c = 0; for (let i = 1; i <= N; i++) { const p = i % a === 0, r = i % b === 0; if ([p || r, !p && !r, p && !r, p !== r][k]) c++; } return c === x; });
  });
  ADD(NC, "3 つの数の倍数の個数", function () {
    const t = pick([[2, 3, 5], [2, 3, 7], [3, 4, 5], [2, 5, 7], [3, 5, 7], [4, 6, 9], [4, 6, 10], [2, 7, 9]]), N = pick([100, 120, 200, 210, 300, 500]), neg = Math.random() < 0.35;
    const l = function (x, y) { return x * y / gcd(x, y); }, f = function (x) { return Math.floor(N / x); };
    const ab = l(t[0], t[1]), ac = l(t[0], t[2]), bc = l(t[1], t[2]), abc = l(ab, t[2]);
    const u = f(t[0]) + f(t[1]) + f(t[2]) - f(ab) - f(ac) - f(bc) + f(abc);
    return NUM("$1$ 以上 $" + N + "$ 以下の自然数のうち、$" + t.join(", ") + "$ の" + (neg ? "どの倍数でもない" : "少なくとも 1 つの倍数である") + "ものは何個あるか。", neg ? N - u : u,
      "$|A \\cup B \\cup C| = |A| + |B| + |C| - |A \\cap B| - |A \\cap C| - |B \\cap C| + |A \\cap B \\cap C| = " + [f(t[0]), f(t[1]), f(t[2])].join(" + ") + " - " + [f(ab), f(ac), f(bc)].join(" - ") + " + " + f(abc) + " = " + u + "$（共通部分は最小公倍数の倍数）。" + (neg ? "これを $" + N + "$ から引く。" : ""),
      function (x) { let c = 0; for (let i = 1; i <= N; i++) if (t.some(function (d) { return i % d === 0; }) !== neg) c++; return c === x; });
  });
  ADD(NC, "和集合・共通部分・直積の要素数", function () {
    const both = rint(0, 6), oa = rint(1, 12), ob = rint(1, 12), A = oa + both, B = ob + both, k = rint(0, 3);
    if (k === 0) return NUM("有限集合 $A, B$ について $|A| = " + A + "$、$|B| = " + B + "$、" + (both ? "$|A \\cap B| = " + both + "$" : "$A \\cap B = \\emptyset$") + " のとき、$|A \\cup B|$ を求めよ。", oa + ob + both,
      both ? "包含と排除の原理：$|A \\cup B| = |A| + |B| - |A \\cap B|$。" : "共通部分が空なので和の法則：$|A \\cup B| = |A| + |B|$。", function (x) { return x === A + B - both; });
    if (k === 1) return NUM("有限集合 $A, B$ について $|A| = " + A + "$、$|B| = " + B + "$、$|A \\cup B| = " + (oa + ob + both) + "$ のとき、$|A \\cap B|$ を求めよ。", both, "$|A \\cap B| = |A| + |B| - |A \\cup B|$。", function (x) { return A + B - x === oa + ob + both; });
    if (k === 2) return NUM("有限集合 $A, B$ について $|A| = " + A + "$、$|B| = " + B + "$ のとき、$|A \\times B|$ を求めよ。", A * B, "$|A \\times B| = |A| \\cdot |B|$（定理11.5）。", function (x) { let c = 0; for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) c++; return c === x; });
    const n = rint(2, 4), m = rint(2, 3);
    return NUM("$|A| = " + n + "$、$|B| = " + m + "$ のとき、$A$ から $B$ への2項関係（$A \\times B$ の部分集合）は全部で何個あるか。", Math.pow(2, n * m), "$|A \\times B| = " + n * m + "$ なので、部分集合の個数は $2^{" + n * m + "}$。",
      function (x) { let c = 1; for (let i = 0; i < n * m; i++) c += c; return c === x; });
  });
  ADD(NC, "積の法則", function () {
    const k = rint(0, 2);
    if (k === 0) {
      const o = [["上着", "着"], ["ズボン", "本"], ["靴", "足"], ["帽子", "個"]].slice(0, rint(3, 4)).map(function (x) { return [x[0], x[1], rint(2, 6)]; }), v = o.reduce(function (s, x) { return s * x[2]; }, 1);
      return NUM(o.map(function (x) { return x[0] + "が " + x[2] + " " + x[1]; }).join("、") + "ある。それぞれから 1 つずつ選ぶ組み合わせは何通りあるか。", v, "積の法則：各段階の選択肢の数をかける。$" + o.map(function (x) { return x[2]; }).join(" \\times ") + " = " + v + "$。",
        function (x) { let c = 0; (function rec(i) { if (i === o.length) { c++; return; } for (let j = 0; j < o[i][2]; j++) rec(i + 1); })(0); return c === x; });
    }
    if (k === 1) {
      const L = rint(2, 4), d = rint(4, 7), rep = Math.random() < 0.5; let v = 1; for (let i = 0; i < L; i++) v *= rep ? d : d - i;
      return NUM("$1$ から $" + d + "$ までの数字を使って " + L + " 桁の暗証番号を作る。" + (rep ? "同じ数字を何度使ってもよい" : "同じ数字は 1 回しか使えない") + "とき、番号は何通りあるか。", v,
        rep ? "各桁が $" + d + "$ 通りなので $" + d + "^{" + L + "}$（写像の個数と同じ）。" : "選べる数字が 1 つずつ減るので $" + range(0, L - 1).map(function (i) { return d - i; }).join(" \\times ") + "$（単射の個数と同じ）。",
        function (x) { return allMaps(L, d).filter(function (f) { return rep || new Set(f).size === L; }).length === x; });
    }
    const n = rint(3, 10);
    return NUM("長さ $" + n + "$ のビット列（0 と 1 の並び）は全部で何通りあるか。", Math.pow(2, n), "各桁が 0 か 1 の 2 通りなので $2^{" + n + "}$。", function (x) { return (1 << n) === x; });
  });
  ADD(NC, "特性関数と部分集合", function () {
    const n = rint(4, 6), U = range(1, n);
    if (Math.random() < 0.25) return NUM("$U = " + setTex(U) + "$ の特性関数（$U$ から $\\{0, 1\\}$ への写像）は全部で何個あるか。", Math.pow(2, n), "$U$ の部分集合と 1 対 1 に対応するので $|\\mathcal{P}(U)| = 2^{" + n + "}$。", function (x) { return allMaps(n, 2).length === x; });
    const A = sample(U, rint(0, n)), bits = U.map(function (x) { return A.indexOf(x) >= 0 ? 1 : 0; });
    const ex = "特性関数 $\\chi_A$ は、$x \\in A$ のとき $\\chi_A(x) = 1$、$x \\notin A$ のとき $\\chi_A(x) = 0$。部分集合と特性関数は 1 対 1 に対応する。";
    if (Math.random() < 0.5) return { text: "$U = " + setTex(U) + "$ の部分集合 $A = " + setTex(A) + "$ の特性関数 $\\chi_A: U \\to \\{0, 1\\}$ について、$\\chi_A(1), \\chi_A(2), \\dots, \\chi_A(" + n + ")$ をこの順にカンマ区切りで答えよ。",
      answer: bits.join(","), answerDisplay: bits.join(", "), match: "exact", explanation: ex };
    const f = {}; U.forEach(function (x, i) { f[x] = bits[i]; });
    return withV(SET("$U = " + setTex(U) + "$ の部分集合 $A$ の特性関数 $\\chi_A$ が次の表で与えられている。$$" + mapTable(U, f, "\\chi_A") + "$$ $A$ を外延的記法で求めよ（空集合なら「なし」）。", setAns(A), ex),
      function () { return setStr(U.filter(function (x) { return f[x] === 1; })); });
  });
  ADD(NC, "単射と置換の個数", function () {
    const k = rint(0, 3);
    if (k === 0) { const n = rint(3, 7); let v = 1; for (let i = 2; i <= n; i++) v *= i;
      return NUM("要素数 $" + n + "$ の集合 $U$ 上の置換（$U$ から $U$ への全単射）は全部で何個あるか。", v, "$" + n + "! = " + range(1, n).reverse().join(" \\cdot ") + " = " + v + "$（系11.15）。", function (x) { return allMaps(Math.min(n, 6), Math.min(n, 6)).filter(function (f) { return new Set(f).size === f.length; }).length * (n === 7 ? 7 : 1) === x; }); }
    const n = rint(2, 4), m = rint(2, 6);
    if (k === 1) { let v = 1; for (let i = 0; i < n; i++) v *= Math.max(0, m - i);
      return NUM("$|U| = " + n + "$、$|V| = " + m + "$ のとき、$U$ から $V$ への単射は何個あるか（存在しない場合は $0$）。", v, n > m ? "$|U| > |V|$ なので単射は存在しない（定理11.12 の対偶、鳩の巣箱の原理）。" : "行き先を重複なく選ぶので $" + range(0, n - 1).map(function (i) { return m - i; }).join(" \\cdot ") + " = " + v + "$（定理11.13）。", function (x) { return allMaps(n, m).filter(function (f) { return new Set(f).size === n; }).length === x; }); }
    if (k === 2) { const M = m + 1, v = Math.pow(M, n) - range(0, n - 1).reduce(function (s, i) { return s * Math.max(0, M - i); }, 1);
      return NUM("$|U| = " + n + "$、$|V| = " + M + "$ のとき、$U$ から $V$ への写像のうち単射でないものは何個あるか。", v, "すべての写像 $" + M + "^{" + n + "} = " + Math.pow(M, n) + "$ 個から、単射の個数 $" + (Math.pow(M, n) - v) + "$ を引く。", function (x) { return allMaps(n, M).filter(function (f) { return new Set(f).size < n; }).length === x; }); }
    const p = rint(3, 5), a = rint(1, p), b = rint(1, p); let v = 1; for (let i = 2; i < p; i++) v *= i;
    return NUM("$U = " + setTex(range(1, p)) + "$ 上の置換 $f$ のうち、$f(" + a + ") = " + b + "$ となるものは何個あるか。", v, "$f(" + a + ")$ が決まっているので、残り $" + (p - 1) + "$ 個の要素の行き先を並べる $(" + (p - 1) + ")! = " + v + "$ 通り。",
      function (x) { return allMaps(p, p).filter(function (f) { return new Set(f).size === p && f[a - 1] === b - 1; }).length === x; });
  });
  ADD(NC, "一般化した鳩の巣箱の原理", function () {
    const k = rint(0, 2), V = rint(3, 12), U = rint(V + 1, V * 12), t = Math.ceil(U / V);
    if (k === 0) return NUM("$U = \\{1, 2, \\dots, " + U + "\\}$、$V = \\{1, 2, \\dots, " + V + "\\}$ とする。どのような写像 $f: U \\to V$ についても、ある $y \\in V$ で $|f^{-1}(\\{y\\})| \\ge t$ となる。このような $t$ の最大値を求めよ。", t,
      "$|U| > m|V|$ ならば $m + 1$ 個以上の要素が写ってくる $y$ がある（系11.19）。$" + U + " / " + V + "$ を切り上げて $" + t + "$。均等に写せばどの $y$ も $" + t + "$ 個以下にできるので、これが最大。",
      function (x) { const box = range(1, V).map(function () { return 0; }); for (let i = 0; i < U; i++) box[i % V]++; return Math.max.apply(null, box) === x; });
    if (k === 1) return NUM(U + " 羽の鳩が " + V + " 個の巣箱に入っている。どのように入っていても、少なくとも 1 つの巣箱には何羽以上いるといえるか。最も大きい数を答えよ。", t, "$" + U + " / " + V + "$ を切り上げる。平均以上の巣箱が必ずあるため。",
      function (x) { return (x - 1) * V < U && x * V >= U; });
    const w = rint(2, 6);
    return NUM("$V = \\{1, 2, \\dots, " + V + "\\}$ とする。どのような写像 $f: U \\to V$ についても、$" + w + "$ 個以上の要素が写ってくる $V$ の要素が必ずあるようにしたい。$|U|$ の最小値を求めよ。", (w - 1) * V + 1,
      "$|U| > " + (w - 1) + " \\cdot " + V + "$ であればよい（系11.19）。$|U| = " + (w - 1) * V + "$ だと、どの要素にもちょうど $" + (w - 1) + "$ 個ずつ写すことができてしまう。",
      function (x) { return Math.ceil(x / V) >= w && Math.ceil((x - 1) / V) < w; });
  });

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

  const B4 = "応用：剰余類と数え上げ";
  AQ(B4, "剰余環の方程式", function () {
    const m = rint(5, 12), a = rint(2, m - 1), b = rint(1, m - 1), c = rint(0, m - 1), g = gcd(a, m);
    const s = range(0, m - 1).filter(function (x) { return (a * x + b) % m === c; });
    return withV(SET("剰余環 $\\mathbb{Z}_{" + m + "}$ で、$[" + a + "]_{" + m + "} \\cdot [x]_{" + m + "} + [" + b + "]_{" + m + "} = [" + c + "]_{" + m + "}$ を満たす整数 $x$（$0 \\le x \\le " + (m - 1) + "$）をすべて求めよ（ない場合は「なし」）。", setAns(s),
      "$" + a + "x \\equiv " + mod(c - b, m) + " \\pmod{" + m + "}$ を解く。$" + a + "$ と $" + m + "$ の最大公約数は $" + g + "$ なので、右辺が $" + g + "$ の倍数なら解は $" + g + "$ 個、そうでなければ解はない。", s.length ? null : "\\text{なし}"),
    function () { const out = []; for (let l = 0; l <= 40; l++) { const y = c - b + l * m; if (y >= 0 && y % a === 0 && y / a < m) out.push(y / a); } return setStr(uniqSorted(out)); });
  });
  AQ(B4, "累乗の余り", function () {
    const m = pick([5, 6, 7, 8, 9, 10, 11, 13]), a = rint(2, 12), n = rint(20, 200);
    let v = 1; for (let i = 0; i < n; i++) v = v * (a % m) % m;
    const seq = []; let x = 1; for (let i = 1; i <= 6; i++) { x = x * (a % m) % m; seq.push(x); }
    return NUM("$" + a + "^{" + n + "}$ を $" + m + "$ で割った余りを求めよ。", v,
      "剰余類の積は代表元によらないので、余りだけをかけていけばよい。$" + a + "^1, " + a + "^2, \\dots$ の余りは $" + seq.join(", ") + ", \\dots$ と変わり、途中から同じ並びをくり返す。くり返しの長さで指数 $" + n + "$ を割って考える。",
      function (y) { let r = BigInt(a); r = r ** BigInt(n) % BigInt(m); return Number(r) === y; });
  });
  AQ(B4, "商集合の要素数から同値関係を数える", function () {
    const n = rint(3, 6), k = rint(2, n - 1);
    const S = function (a, b) { return b === 0 ? (a === 0 ? 1 : 0) : a < b ? 0 : b * S(a - 1, b) + S(a - 1, b - 1); };
    return NUM("要素数 $" + n + "$ の集合 $A$ 上の同値関係 $R$ のうち、商集合の要素数が $|A/R| = " + k + "$ となるものは何個あるか。", S(n, k),
      "$A$ を空でない $" + k + "$ 個のグループ（同値類）に分ける方法の数。1 つの要素に注目すると、$S(n, k) = k \\cdot S(n-1, k) + S(n-1, k-1)$ で求められる（すでにあるグループに入れるか、新しいグループを作るか）。",
      function (x) { return partitions(n).filter(function (p) { return p.length === k; }).length === x; });
  });
  AQ(B4, "連立合同式", function () {
    const t = pick([[3, 5], [4, 5], [3, 7], [5, 6], [4, 7], [5, 7], [3, 8], [2, 9], [3, 4, 5], [2, 3, 7]]), M = t.reduce(function (s, x) { return s * x; }, 1), x0 = rint(1, M - 1);
    const v = range(0, M - 1).filter(function (x) { return t.every(function (d) { return x % d === x0 % d; }); })[0];
    return NUM(t.map(function (d) { return "$" + d + "$ で割ると $" + x0 % d + "$ 余り"; }).join("、") + "、$0$ 以上 $" + (M - 1) + "$ 以下である整数を求めよ。", v,
      "$x \\in " + t.map(function (d) { return "[" + x0 % d + "]_{" + d + "}"; }).join(" \\cap ") + "$ となる $x$ を探す。まず $" + t[t.length - 1] + "$ を法とする条件を満たす数を並べ、ほかの条件も満たすものを選ぶ。割る数が互いに素なので、この範囲にただ 1 つある。",
      function (x) { return x === x0; });
  });

  registerExam({
    format: "answer",
    title: "情報数学",
    help: [
      "集合はカンマ区切りで書きます。外側の <code>{ }</code> は省略できます（<code>2, 5</code> も <code>{5, 2}</code> も同じ）。順番と重複は関係ありません。",
      "順序対は <code>(1, 2)</code>、集合の集合は <code>{1}, {1, 2}</code> のように書きます。",
      "剰余類の問題は、代表元の整数だけを書きます（<code>[3]₅</code> なら <code>3</code>）。負の数は <code>-3</code> のように書きます。",
      "空集合は「なし」「∅」「{}」のどれでもかまいません。",
      "選択式の問題は記号（a, b, c, d）で答えます。複数あるときはカンマ区切りです。",
      "真理値表は T と F を並べて書きます（<code>TFFT</code>。1 と 0 でも可）。"
    ],
    testCount: 20,
    practiceCount: 5,
    questions: questions
  });
})();

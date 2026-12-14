// 数学 ／ 線形代数
// 教科書（1. 行列 ～ 6. 固有値と固有ベクトル）と線形代数2 第9回「固有値・固有ベクトルから対角化へ」に沿った計算問題。
// 重点：第6章（固有値・固有ベクトル・固有空間・対角化・行列の n 乗・f(A)・実対称行列・2次形式）。
// 行列は「整数の固有値」と「行列式 ±1 の整数行列 P」から A = P D P⁻¹ として作るので、手計算できる数になる。
// 解くたびに行列が変わる（類題）。
(function () {
  "use strict";

  // ---------- 小道具 ----------
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function distinct(n, a, b) { const out = []; while (out.length < n) { const v = rint(a, b); if (out.indexOf(v) < 0) out.push(v); } return out; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function F(p, q) { q = q || 1; if (q < 0) { p = -p; q = -q; } const g = gcd(p, q); return { p: p / g, q: q / g }; }
  function isF(x) { return typeof x === "object"; }
  function tx(x) { // 成分の LaTeX
    if (!isF(x)) return String(x);
    if (x.q === 1) return String(x.p);
    return (x.p < 0 ? "-" : "") + "\\frac{" + Math.abs(x.p) + "}{" + x.q + "}";
  }
  function sx(x) { return !isF(x) ? String(x) : x.q === 1 ? String(x.p) : x.p + "/" + x.q; }

  function eye(n) { const I = []; for (let i = 0; i < n; i++) { I.push([]); for (let j = 0; j < n; j++) I[i].push(i === j ? 1 : 0); } return I; }
  function diag(d) { return d.map(function (x, i) { return d.map(function (_, j) { return i === j ? x : 0; }); }); }
  function mul(A, B) { return A.map(function (r) { return B[0].map(function (_, j) { return r.reduce(function (s, x, k) { return s + x * B[k][j]; }, 0); }); }); }
  function add(A, B) { return A.map(function (r, i) { return r.map(function (x, j) { return x + B[i][j]; }); }); }
  function scal(c, A) { return A.map(function (r) { return r.map(function (x) { return c * x; }); }); }
  function pow(A, n) { let R = eye(A.length); for (let k = 0; k < n; k++) R = mul(R, A); return R; }
  function maxAbs(A) { return Math.max.apply(null, A.map(function (r) { return Math.max.apply(null, r.map(Math.abs)); })); }
  function offDiag(A) { return A.some(function (r, i) { return r.some(function (x, j) { return i !== j && x !== 0; }); }); }
  function det(A) {
    if (A.length === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
    return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  }
  function adj(A) {
    if (A.length === 2) return [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]];
    const c = function (i, j) {
      const m = A.filter(function (_, r) { return r !== i; }).map(function (r) { return r.filter(function (_, k) { return k !== j; }); });
      return ((i + j) % 2 ? -1 : 1) * (m[0][0] * m[1][1] - m[0][1] * m[1][0]);
    };
    return [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return c(j, i); }); });
  }
  function invUni(P) { return scal(det(P), adj(P)); } // det(P) = ±1 のとき P⁻¹ = det(P)·adj(P)
  function trace(A) { return A.reduce(function (s, r, i) { return s + r[i]; }, 0); }
  function col(A, j) { return A.map(function (r) { return r[j]; }); }
  // 行列式 ±1 の整数行列（基本変形をくり返して作る）
  function unimod(n, lim) {
    for (;;) {
      let P = eye(n);
      const steps = n === 2 ? rint(2, 3) : rint(3, 5);
      for (let s = 0; s < steps; s++) {
        let i = rint(0, n - 1), j = rint(0, n - 1); if (i === j) j = (i + 1) % n;
        const c = pick([-1, 1, 1, 2, -2]);
        P = P.map(function (r, k) { return k === i ? r.map(function (x, m) { return x + c * P[j][m]; }) : r; });
      }
      if (Math.random() < 0.3) P = P.map(function (r) { return r.slice().reverse(); }); // 列の入れ替え（行列式の符号が変わる）
      if (maxAbs(P) <= (lim || 3) && Math.abs(det(P)) === 1) return P;
    }
  }
  // 固有値 d（対角）から A = P D P⁻¹ を作る
  function fromEigen(d, lim) {
    for (let t = 0; t < 200; t++) {
      const P = unimod(d.length), A = mul(mul(P, diag(d)), invUni(P));
      if (maxAbs(A) <= (lim || 9) && offDiag(A)) return { A: A, P: P };
    }
    const P = eye(d.length); return { A: diag(d), P: P };
  }

  // ---------- 表示と答え ----------
  function mtex(A) { return "\\begin{pmatrix}" + A.map(function (r) { return r.map(tx).join(" & "); }).join(" \\\\ ") + "\\end{pmatrix}"; }
  function mstr(A) { return "[" + A.map(function (r) { return "[" + r.map(sx).join(",") + "]"; }).join(",") + "]"; }
  function vtex(v) { return "\\begin{pmatrix}" + v.map(tx).join(" \\\\ ") + "\\end{pmatrix}"; }
  function vstr(v) { return "(" + v.map(sx).join(",") + ")"; }
  function sortNum(a) { return a.slice().sort(function (x, y) { return x - y; }); }
  function setStr(a) { return "{" + a.join(",") + "}"; }
  function setTex(a) { return "\\{" + a.join(", ") + "\\}"; }
  function uniq(a) { return Array.from(new Set(a)); }
  function lam(c, k, first) { // c λ^k の項
    if (c === 0) return "";
    const s = c < 0 ? "-" : first ? "" : "+", m = Math.abs(c);
    const body = k === 0 ? String(m) : (m === 1 ? "" : m) + "λ" + (k > 1 ? "^" + k : "");
    return s + body;
  }
  function polyStr(cs) { // cs[0] λ^n + … （高次から）
    let s = "", first = true; const n = cs.length - 1;
    cs.forEach(function (c, i) { const t = lam(c, n - i, first); if (t) { s += t; first = false; } });
    return s || "0";
  }
  function polyTex(cs) { return polyStr(cs).replace(/\^(\d+)/g, "^{$1}").replace(/λ/g, "\\lambda "); }
  function charPoly(A) { // det(A − λI) の係数（高次から）
    if (A.length === 2) return [1, -trace(A), det(A)];
    const c2 = (A[0][0] * A[1][1] - A[0][1] * A[1][0]) + (A[0][0] * A[2][2] - A[0][2] * A[2][0]) + (A[1][1] * A[2][2] - A[1][2] * A[2][1]);
    return [-1, trace(A), -c2, det(A)];
  }

  const MATRIX_NOTE = "（行列は [[1,2],[3,4]] や 1 2; 3 4 のように書く。分数は 1/2）";
  const VEC_NOTE = "（(1, -1) のように書く。0 でない定数倍はどれでも正解）";
  function Q(text, answer, disp, expl, match, extra) {
    return Object.assign({ text: text, answer: answer, answerDisplay: disp, explanation: expl, match: match }, extra || {});
  }
  function CH(text, opts, expl) { // opts[0] が正解
    const ord = opts.map(function (_, i) { return i; }).sort(function () { return Math.random() - 0.5; });
    const labels = ["a", "b", "c", "d"], k = ord.indexOf(0);
    return { text: text, choices: ord.map(function (i) { return opts[i]; }), answer: labels[k], answerDisplay: labels[k] + "（" + opts[0] + "）", explanation: expl, match: "set" };
  }

  const questions = [];
  function add2(category, type, gen) { questions.push({ category: category, type: type, generate: gen }); }

  // =====================================================================
  // 固有値
  // =====================================================================
  const C1 = "固有値";
  add2(C1, "2×2行列の固有値", function () {
    const d = distinct(2, -3, 5), r = fromEigen(d);
    const tr = trace(r.A), de = det(r.A);
    return Q("次の行列 $A$ の固有値をすべて求めよ（カンマ区切り）。$$A = " + mtex(r.A) + "$$", setStr(d), "$" + sortNum(d).join(",\\ ") + "$",
      "$\\det(A - \\lambda I) = \\lambda^2 - (" + tr + ")\\lambda + (" + de + ") = (\\lambda - " + d[0] + ")(\\lambda - " + d[1] + ")$ を解く（$\\lambda^2 - (\\mathrm{tr}\\,A)\\lambda + \\det A$）。".replace(/- -/g, "+ "), "set");
  });
  add2(C1, "三角行列の固有値", function () {
    const n = 3, d = [rint(-3, 5), rint(-3, 5), rint(-3, 5)];
    const A = d.map(function (x, i) { return d.map(function (_, j) { return j === i ? x : j > i ? rint(-3, 4) : 0; }); });
    const T = Math.random() < 0.5 ? A : A[0].map(function (_, j) { return A.map(function (r) { return r[j]; }); }); // 上三角か下三角
    return Q("次の行列 $A$ の固有値をすべて求めよ（同じ値は 1 回だけ書く）。$$A = " + mtex(T) + "$$", setStr(uniq(d)), "$" + sortNum(uniq(d)).join(",\\ ") + "$",
      "三角行列では $\\det(A - \\lambda I)$ が対角成分の積 $(" + d.map(function (x) { return x + " - \\lambda"; }).join(")(") + ")$ になるので、固有値は対角成分。", "set", { _n: n });
  });
  add2(C1, "3×3行列の固有値", function () {
    const d = distinct(3, -2, 4), r = fromEigen(d, 8);
    return Q("次の行列 $A$ の固有値をすべて求めよ（カンマ区切り）。$$A = " + mtex(r.A) + "$$", setStr(d), "$" + sortNum(d).join(",\\ ") + "$",
      "特性方程式 $\\det(A - \\lambda I) = 0$ を余因子展開で作り、因数分解する。検算：固有値の和 $" + d.reduce(function (s, x) { return s + x; }, 0) + " = \\mathrm{tr}\\,A$、積 $" + d.reduce(function (s, x) { return s * x; }, 1) + " = \\det A$。", "set");
  });
  add2(C1, "固有多項式", function () {
    const n = Math.random() < 0.5 ? 2 : 3;
    const A = []; for (let i = 0; i < n; i++) { A.push([]); for (let j = 0; j < n; j++) A[i].push(rint(-3, 4)); }
    const cs = charPoly(A);
    return Q("次の行列 $A$ について、$\\det(A - \\lambda I)$ を $\\lambda$ の多項式で求めよ（展開しても因数分解した形でもよい）。$$A = " + mtex(A) + "$$", polyStr(cs), "$" + polyTex(cs) + "$",
      n === 2 ? "$2 \\times 2$ では $\\det(A - \\lambda I) = \\lambda^2 - (\\mathrm{tr}\\,A)\\lambda + \\det A$。" : "$3 \\times 3$ では $-\\lambda^3 + (\\mathrm{tr}\\,A)\\lambda^2 - (\\text{主小行列式の和})\\lambda + \\det A$。余因子展開で計算してもよい。", "expr");
  });
  add2(C1, "固有値の性質", function () {
    const d = distinct(3, -3, 4), k = rint(0, 4);
    const D = "行列 $A$（$3 \\times 3$）の固有値が $" + d.join(",\\ ") + "$ のとき、";
    if (k === 0) return Q(D + "$\\mathrm{tr}\\,A$（対角成分の和）を求めよ。", String(d[0] + d[1] + d[2]), "$" + (d[0] + d[1] + d[2]) + "$", "トレースは固有値の和。", "expr");
    if (k === 1) return Q(D + "$\\det A$ を求めよ。", String(d[0] * d[1] * d[2]), "$" + d[0] * d[1] * d[2] + "$", "行列式は固有値の積。", "expr");
    if (k === 2) { const e = uniq(d.map(function (x) { return x * x; })); return Q(D + "$A^2$ の固有値をすべて求めよ（同じ値は 1 回）。", setStr(e), "$" + sortNum(e).join(",\\ ") + "$", "$Av = \\lambda v$ なら $A^2 v = \\lambda^2 v$。", "set"); }
    if (k === 3) { const c = rint(1, 4); const e = d.map(function (x) { return x + c; }); return Q(D + "$A + " + c + "I$ の固有値をすべて求めよ。", setStr(e), "$" + sortNum(e).join(",\\ ") + "$", "$(A + cI)v = (\\lambda + c)v$。", "set"); }
    const c = rint(2, 3); const e = d.map(function (x) { return c * x; });
    return Q(D + "$" + c + "A$ の固有値をすべて求めよ。", setStr(e), "$" + sortNum(e).join(",\\ ") + "$", "$(cA)v = c\\lambda v$。", "set");
  });

  // =====================================================================
  // 固有ベクトルと固有空間
  // =====================================================================
  const C2 = "固有ベクトルと固有空間";
  add2(C2, "2×2行列の固有ベクトル", function () {
    const d = distinct(2, -3, 5), r = fromEigen(d), i = rint(0, 1);
    const v = col(r.P, i);
    return Q("次の行列 $A$ の固有値 $" + d[i] + "$ に対する固有ベクトルを 1 つ求めよ" + VEC_NOTE + "。$$A = " + mtex(r.A) + "$$", vstr(v), "$" + vtex(v) + "$ の 0 でない定数倍",
      "$(A - " + d[i] + "I)v = 0$ を解く。2 つの式は同じ条件になるので、1 つの式から成分の比を求める。", "vecdir");
  });
  add2(C2, "3×3行列の固有ベクトル", function () {
    const d = distinct(3, -2, 4), r = fromEigen(d, 8), i = rint(0, 2);
    const v = col(r.P, i);
    return Q("次の行列 $A$ の固有値は $" + d.join(",\\ ") + "$ である。固有値 $" + d[i] + "$ に対する固有ベクトルを 1 つ求めよ" + VEC_NOTE + "。$$A = " + mtex(r.A) + "$$", vstr(v), "$" + vtex(v) + "$ の 0 でない定数倍",
      "$(A - " + d[i] + "I)v = 0$ の各行の式を書き、自由変数を 1 つ決めて残りを求める。検算として $Av = " + d[i] + "v$ を確かめる。", "vecdir");
  });
  // 重複固有値：対角化できる（固有空間が 2 次元）か、できない（1 次元）か
  function repeated() {
    const a = rint(-2, 4); let b; do { b = rint(-2, 4); } while (b === a);
    const ok = Math.random() < 0.5;
    const J = ok ? diag([a, a, b]) : [[a, 1, 0], [0, a, 0], [0, 0, b]];
    for (let t = 0; t < 200; t++) {
      const P = unimod(3), A = mul(mul(P, J), invUni(P));
      if (maxAbs(A) <= 8 && offDiag(A)) return { A: A, a: a, b: b, ok: ok };
    }
    return { A: J, a: a, b: b, ok: ok };
  }
  add2(C2, "固有空間の次元", function () {
    if (Math.random() < 0.35) { // 実習5 の J と K
      const a = rint(-2, 4), c = rint(-3, 3), A = [[a, c], [0, a]];
      return Q("次の行列 $A$ の固有値 $" + a + "$ に対する固有空間の次元（独立な固有ベクトルの本数）を求めよ。$$A = " + mtex(A) + "$$", String(c === 0 ? 2 : 1), "$" + (c === 0 ? 2 : 1) + "$",
        c === 0 ? "$A - " + a + "I$ は零行列なので条件がなく、解は平面全体（2 次元）。" : "$A - " + a + "I$ の条件は $y = 0$ だけなので解は $x$ 軸（1 次元）。", "expr");
    }
    const r = repeated();
    return Q("次の行列 $A$ の固有値は $" + r.a + "$（2 重根）と $" + r.b + "$ である。固有値 $" + r.a + "$ に対する固有空間の次元を求めよ。$$A = " + mtex(r.A) + "$$", String(r.ok ? 2 : 1), "$" + (r.ok ? 2 : 1) + "$",
      "固有空間の次元 $= 3 - \\mathrm{rank}(A - " + r.a + "I)$。$\\mathrm{rank}(A - " + r.a + "I) = " + (r.ok ? 1 : 2) + "$。", "expr");
  });
  add2(C2, "対角化可能かの判定", function () {
    const r = repeated();
    return CH("次の行列 $A$ の固有値は $" + r.a + "$（2 重根）と $" + r.b + "$ である。$A$ は対角化可能か。$$A = " + mtex(r.A) + "$$",
      r.ok ? ["対角化可能", "対角化できない"] : ["対角化できない", "対角化可能"],
      "2 重根 $" + r.a + "$ の固有空間の次元が 2 なら独立な固有ベクトルが 3 本そろい対角化可能、1 なら不可能。ここでは $\\mathrm{rank}(A - " + r.a + "I) = " + (r.ok ? 1 : 2) + "$ なので次元は " + (r.ok ? 2 : 1) + "。");
  });
  add2(C2, "固有ベクトルの検算", function () {
    const n = Math.random() < 0.5 ? 2 : 3;
    const d = distinct(n, -2, 4), r = fromEigen(d, 8), i = rint(0, n - 1);
    let v = col(r.P, i), yes = true;
    if (Math.random() < 0.45) { v = v.slice(); const k = rint(0, n - 1); v[k] += pick([-1, 1]); yes = d.some(function (_, j) { const w = col(r.P, j); return w.every(function (x, m) { return x * v[0] === v[m] * w[0] && x * v[1] === v[m] * w[1]; }); }); }
    const Av = mul(r.A, v.map(function (x) { return [x]; })).map(function (x) { return x[0]; });
    let lamv = null;
    if (v.some(function (x) { return x !== 0; })) {
      const k = v.findIndex(function (x) { return x !== 0; }); const l = Av[k] / v[k];
      if (Number.isInteger(l) && Av.every(function (x, m) { return x === l * v[m]; })) lamv = l;
    }
    return Q("次の行列 $A$ とベクトル $v$ について、$v$ が $A$ の固有ベクトルならその固有値を、固有ベクトルでなければ「なし」と答えよ。$$A = " + mtex(r.A) + ",\\quad v = " + vtex(v) + "$$",
      lamv === null ? "{}" : setStr([lamv]), lamv === null ? "なし" : "$" + lamv + "$",
      "$Av = " + vtex(Av) + "$ を計算し、$v$ の定数倍になっているか調べる（実習4 の検算）。" + (yes ? "" : ""), "set");
  });

  // =====================================================================
  // 対角化
  // =====================================================================
  const C3 = "対角化";
  add2(C3, "P⁻¹AP の計算", function () {
    const n = Math.random() < 0.6 ? 2 : 3;
    const d = distinct(n, -2, 5), r = fromEigen(d, 8);
    return Q("行列 $A$ と、固有ベクトルを列に並べた行列 $P$ がある。$P^{-1}AP$ を求めよ" + MATRIX_NOTE + "。$$A = " + mtex(r.A) + ",\\quad P = " + mtex(r.P) + "$$", mstr(diag(d)), "$" + mtex(diag(d)) + "$",
      "$P$ の第 $j$ 列が固有値 $\\lambda_j$ の固有ベクトルなら、$P^{-1}AP$ は $\\lambda_j$ を同じ順に並べた対角行列。$AP$ の各列が $P$ の列の何倍かを見るとよい。", "matrix");
  });
  add2(C3, "2×2行列の逆行列", function () {
    let P; do { P = [[rint(-3, 3), rint(-3, 3)], [rint(-3, 3), rint(-3, 3)]]; } while ([1, 2, 3].indexOf(Math.abs(det(P))) < 0);
    const de = det(P), A = adj(P);
    const inv = A.map(function (r) { return r.map(function (x) { return F(x, de); }); });
    return Q("次の行列 $P$ の逆行列 $P^{-1}$ を求めよ" + MATRIX_NOTE + "。$$P = " + mtex(P) + "$$", mstr(inv), "$" + mtex(inv) + "$",
      "$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}^{-1} = \\frac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$。ここでは $ad - bc = " + de + "$。", "matrix");
  });
  add2(C3, "対角化（固有値を小さい順に）", function () {
    const n = Math.random() < 0.5 ? 2 : 3;
    const d = distinct(n, -2, 4), r = fromEigen(d, 8), s = sortNum(d);
    return Q("次の行列 $A$ を $P^{-1}AP = D$ と対角化する。対角成分を左上から小さい順に並べたときの対角行列 $D$ を求めよ" + MATRIX_NOTE + "。$$A = " + mtex(r.A) + "$$", mstr(diag(s)), "$" + mtex(diag(s)) + "$",
      "$D$ の対角成分は $A$ の固有値。$P$ の列を固有値の順に並べると $D$ もその順になる。", "matrix");
  });

  // =====================================================================
  // 行列の n 乗と f(A)
  // =====================================================================
  const C4 = "行列のn乗とf(A)";
  add2(C4, "対角化による Aⁿ", function () {
    let d; do { d = distinct(2, -2, 3); } while (Math.abs(d[0]) + Math.abs(d[1]) > 5);
    const r = fromEigen(d, 6), n = rint(3, 6), An = pow(r.A, n);
    return Q("次の行列 $A$ について $A^{" + n + "}$ を求めよ" + MATRIX_NOTE + "。$$A = " + mtex(r.A) + "$$", mstr(An), "$" + mtex(An) + "$",
      "固有値は $" + d.join(",\\ ") + "$。$A = PDP^{-1}$（$P = " + mtex(r.P) + "$）と対角化すると $A^{" + n + "} = PD^{" + n + "}P^{-1}$、$D^{" + n + "}$ は対角成分を " + n + " 乗するだけ。", "matrix");
  });
  add2(C4, "対角行列の n 乗", function () {
    const d = [pick([-1, 1, 2, -2, 3]), pick([-1, 1, 2, -2, 3]), pick([-1, 1, 2, -2])], n = rint(3, 7);
    return Q("$D = " + mtex(diag(d)) + "$ のとき $D^{" + n + "}$ を求めよ" + MATRIX_NOTE + "。", mstr(diag(d.map(function (x) { return Math.pow(x, n); }))), "$" + mtex(diag(d.map(function (x) { return Math.pow(x, n); }))) + "$",
      "対角行列の累乗は、対角成分をそれぞれ累乗するだけ。", "matrix");
  });
  add2(C4, "多項式 f(A) の計算", function () {
    const A = [[rint(-2, 3), rint(-2, 3)], [rint(-2, 3), rint(-2, 3)]];
    const a = rint(1, 2), b = rint(-5, 5), c = rint(-6, 6);
    const R = add(add(scal(a, mul(A, A)), scal(b, A)), scal(c, eye(2)));
    const fx = (a === 1 ? "" : a) + "x^2" + (b ? (b > 0 ? " + " : " - ") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "x" : "") + (c ? (c > 0 ? " + " : " - ") + Math.abs(c) : "");
    return Q("$A = " + mtex(A) + "$、$f(x) = " + fx + "$ のとき、$f(A)$ を求めよ（定数項 $c$ は $cI$ と考える）" + MATRIX_NOTE + "。", mstr(R), "$" + mtex(R) + "$",
      "$f(A) = " + fx.replace(/x\^2/, "A^2").replace(/x/, "A") + (c ? "I" : "") + "$。まず $A^2$ を計算する。", "matrix");
  });
  add2(C4, "ケーリー・ハミルトンの定理", function () {
    const A = [[rint(-3, 4), rint(-3, 4)], [rint(-3, 4), rint(-3, 4)]], t = trace(A), de = det(A);
    return Q("$A = " + mtex(A) + "$ について $A^2 = pA + qI$ が成り立つ。$(p, q)$ を求めよ（$(1, 2)$ のように書く）。", vstr([t, -de]), "$(p, q) = (" + t + ", " + (-de) + ")$",
      "ケーリー・ハミルトンの定理 $A^2 - (\\mathrm{tr}\\,A)A + (\\det A)I = O$ より $p = \\mathrm{tr}\\,A = " + t + "$、$q = -\\det A = " + (-de) + "$。", "vec");
  });

  // =====================================================================
  // 実対称行列と2次形式
  // =====================================================================
  const C5 = "実対称行列と2次形式";
  // 固有値 l1, l2・直交する固有ベクトル v, w を持つ 2×2 の実対称行列
  function sym2() {
    for (;;) {
      const v = pick([[1, 1], [1, 2], [2, 1], [1, -1], [1, 3]]), w = [-v[1], v[0]], n2 = v[0] * v[0] + v[1] * v[1];
      const l1 = rint(-3, 6), l2 = rint(-3, 6); if (l1 === l2) continue;
      const A = [[0, 0], [0, 0]].map(function (_, i) { return [0, 1].map(function (j) { return (l1 * v[i] * v[j] + l2 * w[i] * w[j]) / n2; }); });
      if (A.every(function (r) { return r.every(Number.isInteger); }) && maxAbs(A) <= 9) return { A: A, l: [l1, l2], v: v, w: w, n2: n2 };
    }
  }
  function unitStr(v) { const n2 = v.reduce(function (s, x) { return s + x * x; }, 0); return "(" + v.map(function (x) { return x + "/sqrt(" + n2 + ")"; }).join(",") + ")"; }
  function unitTex(v) { const n2 = v.reduce(function (s, x) { return s + x * x; }, 0); return "\\frac{1}{\\sqrt{" + n2 + "}}" + vtex(v); }
  add2(C5, "実対称行列の固有値", function () {
    if (Math.random() < 0.6) { const s = sym2(); return Q("次の実対称行列 $A$ の固有値をすべて求めよ。$$A = " + mtex(s.A) + "$$", setStr(s.l), "$" + sortNum(s.l).join(",\\ ") + "$", "$\\lambda^2 - (\\mathrm{tr}\\,A)\\lambda + \\det A = 0$ を解く。実対称行列の固有値は必ず実数。", "set"); }
    const a = rint(-2, 3), b = pick([-2, -1, 1, 2]);
    const A = [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return (i === j ? a : 0) + b; }); });
    return Q("次の実対称行列 $A$ の固有値をすべて求めよ（同じ値は 1 回）。$$A = " + mtex(A) + "$$", setStr(uniq([a + 3 * b, a])), "$" + sortNum(uniq([a + 3 * b, a])).join(",\\ ") + "$",
      "$A = " + a + "I + " + b + "J$（$J$ はすべての成分が 1）。$J$ の固有値は $3, 0, 0$ なので $A$ の固有値は $" + (a + 3 * b) + "$ と $" + a + "$（2 重根）。", "set");
  });
  add2(C5, "直交行列の列（正規化した固有ベクトル）", function () {
    const s = sym2(), i = rint(0, 1), v = i === 0 ? s.v : s.w;
    return Q("実対称行列 $A = " + mtex(s.A) + "$ を直交行列 $P$ で対角化する。固有値 $" + s.l[i] + "$ に対応する $P$ の列（長さ 1 の固有ベクトル）を求めよ（符号はどちらでもよい。$\\sqrt{2}$ は sqrt(2) と書ける）。",
      unitStr(v), "$\\pm" + unitTex(v) + "$",
      "固有ベクトル $" + vtex(v) + "$ をその長さ $\\sqrt{" + s.n2 + "}$ で割る。異なる固有値の固有ベクトルは直交する。", "unitvec");
  });
  add2(C5, "2次形式の行列", function () {
    const a = rint(-4, 5), k = rint(-6, 6), c = rint(-4, 5);
    const term = function (co, v, first) { if (!co) return ""; const s = co < 0 ? " - " : first ? "" : " + "; return s + (Math.abs(co) === 1 ? "" : Math.abs(co)) + v; };
    const q = (term(a, "x^2", true) + term(k, "xy", !a) + term(c, "y^2", !a && !k)) || "0";
    const M = [[F(a), F(k, 2)], [F(k, 2), F(c)]];
    return Q("2次形式 $q(x, y) = " + q + "$ を $q = (x\\ y)\\,A\\,\\binom{x}{y}$（$A$ は対称行列）と表すとき、$A$ を求めよ" + MATRIX_NOTE + "。", mstr(M), "$" + mtex(M) + "$",
      "$x^2$ の係数を (1,1)、$y^2$ の係数を (2,2)、$xy$ の係数の半分を (1,2) と (2,1) に置く。", "matrix");
  });
  add2(C5, "2次形式の標準形", function () {
    const s = sym2(), A = s.A;
    const term = function (co, v, first) { if (!co) return ""; const sg = co < 0 ? " - " : first ? "" : " + "; return sg + (Math.abs(co) === 1 ? "" : Math.abs(co)) + v; };
    const q = (term(A[0][0], "x^2", true) + term(2 * A[0][1], "xy", !A[0][0]) + term(A[1][1], "y^2", !A[0][0] && !A[0][1])) || "0";
    return Q("2次形式 $q(x, y) = " + q + "$ を直交変換で標準形 $\\lambda_1 X^2 + \\lambda_2 Y^2$ にするとき、係数 $\\lambda_1, \\lambda_2$ をすべて求めよ。", setStr(s.l), "$" + sortNum(s.l).join(",\\ ") + "$",
      "2次形式の行列 $" + mtex(A) + "$ の固有値が標準形の係数になる。", "set");
  });
  add2(C5, "正定値の判定", function () {
    const s = sym2();
    const kind = s.l.every(function (x) { return x > 0; }) ? 0 : s.l.every(function (x) { return x < 0; }) ? 1 : s.l.every(function (x) { return x >= 0; }) ? 3 : s.l.every(function (x) { return x <= 0; }) ? 3 : 2;
    const opts = ["正定値", "負定値", "どちらでもない（正の値も負の値もとる）", "どちらでもない（0 になる方向がある）"];
    const ord = [kind].concat([0, 1, 2, 3].filter(function (x) { return x !== kind; }));
    return CH("実対称行列 $A = " + mtex(s.A) + "$ の2次形式 $\\,{}^t\\!xAx$ は次のどれか。", ord.map(function (i) { return opts[i]; }),
      "固有値は $" + sortNum(s.l).join(",\\ ") + "$。すべて正なら正定値、すべて負なら負定値。");
  });

  // =====================================================================
  // 行列と連立1次方程式（第1章・第2章）
  // =====================================================================
  const C6 = "行列と連立1次方程式";
  add2(C6, "行列の積", function () {
    const m = rint(2, 3);
    const A = [], B = [];
    for (let i = 0; i < 2; i++) { A.push([]); for (let k = 0; k < m; k++) A[i].push(rint(-3, 4)); }
    for (let k = 0; k < m; k++) { B.push([]); for (let j = 0; j < 2; j++) B[k].push(rint(-3, 4)); }
    return Q("$A = " + mtex(A) + "$、$B = " + mtex(B) + "$ のとき、積 $AB$ を求めよ" + MATRIX_NOTE + "。", mstr(mul(A, B)), "$" + mtex(mul(A, B)) + "$", "$AB$ の $(i, j)$ 成分は「$A$ の第 $i$ 行」と「$B$ の第 $j$ 列」の対応する成分を掛けて足したもの。", "matrix");
  });
  add2(C6, "3×3行列の逆行列", function () {
    const P = unimod(3, 3);
    return Q("次の行列 $A$ の逆行列を求めよ" + MATRIX_NOTE + "。$$A = " + mtex(P) + "$$", mstr(invUni(P)), "$" + mtex(invUni(P)) + "$",
      "行基本変形で $(A \\mid I) \\to (I \\mid A^{-1})$ とするか、余因子行列を使う。$\\det A = " + det(P) + "$。", "matrix");
  });
  add2(C6, "連立1次方程式", function () {
    const P = unimod(3, 3), x = [rint(-3, 3), rint(-3, 3), rint(-3, 3)];
    const b = mul(P, x.map(function (t) { return [t]; })).map(function (r) { return r[0]; });
    const vars = ["x", "y", "z"];
    const eq = P.map(function (r, i) {
      let s = "", first = true;
      r.forEach(function (c, j) { if (!c) return; s += (c < 0 ? " - " : first ? "" : " + ") + (Math.abs(c) === 1 ? "" : Math.abs(c)) + vars[j]; first = false; });
      return (s || "0") + " &= " + b[i];
    }).join(" \\\\ ");
    return Q("次の連立1次方程式を解き、$(x, y, z)$ を答えよ（$(1, 2, 3)$ のように書く）。$$\\begin{aligned} " + eq + " \\end{aligned}$$", vstr(x), "$(x, y, z) = (" + x.join(", ") + ")$",
      "拡大係数行列を行基本変形で階段行列にする（係数行列の行列式は $" + det(P) + "$ なので解はただ 1 つ）。", "vec");
  });
  add2(C6, "行列の階数", function () {
    const r = rint(1, 3);
    let M;
    for (;;) {
      const Cm = [], Rm = [];
      for (let i = 0; i < 3; i++) { Cm.push([]); for (let k = 0; k < r; k++) Cm[i].push(rint(-2, 2)); }
      for (let k = 0; k < r; k++) { Rm.push([]); for (let j = 0; j < 4; j++) Rm[k].push(rint(-2, 3)); }
      M = mul(Cm, Rm);
      if (rankOf(M) === r && maxAbs(M) <= 9) break;
    }
    return Q("次の行列の階数（rank）を求めよ。$$" + mtex(M) + "$$", String(r), "$" + r + "$", "行基本変形で階段行列にし、0 でない行の数を数える。", "expr");
  });
  function rankOf(M) { // 分数を使わない消去
    const A = M.map(function (r) { return r.slice(); }); let rank = 0; const cols = A[0].length;
    for (let c = 0; c < cols && rank < A.length; c++) {
      let p = -1; for (let i = rank; i < A.length; i++) if (A[i][c] !== 0) { p = i; break; }
      if (p < 0) continue;
      const t = A[p]; A[p] = A[rank]; A[rank] = t;
      for (let i = rank + 1; i < A.length; i++) { const f = A[i][c], g = A[rank][c]; A[i] = A[i].map(function (x, j) { return x * g - A[rank][j] * f; }); }
      rank++;
    }
    return rank;
  }

  // =====================================================================
  // 行列式（第3章）
  // =====================================================================
  const C7 = "行列式";
  add2(C7, "3×3行列の行列式", function () {
    const A = []; for (let i = 0; i < 3; i++) { A.push([]); for (let j = 0; j < 3; j++) A[i].push(Math.random() < 0.25 ? 0 : rint(-3, 4)); }
    return Q("次の行列式を求めよ。$$" + mtex(A).replace("pmatrix", "vmatrix").replace("pmatrix", "vmatrix") + "$$", String(det(A)), "$" + det(A) + "$",
      "0 の多い行・列で余因子展開するか、サラスの方法で計算する（符号は $+,-,+$）。", "expr");
  });
  add2(C7, "行列式の性質", function () {
    const d = pick([-3, -2, 2, 3, 4, 5]), e = pick([-2, 2, 3]), k = rint(0, 4);
    const pre = "$3 \\times 3$ 行列 $A, B$ について $\\det A = " + d + "$、$\\det B = " + e + "$ とする。";
    if (k === 0) return Q(pre + "$\\det(AB)$ を求めよ。", String(d * e), "$" + d * e + "$", "$\\det(AB) = \\det A \\cdot \\det B$。", "expr");
    if (k === 1) return Q(pre + "$\\det(2A)$ を求めよ。", String(8 * d), "$" + 8 * d + "$", "$3 \\times 3$ なので $\\det(cA) = c^3 \\det A$。", "expr");
    if (k === 2) return Q(pre + "$\\det({}^t\\!A)$ を求めよ。", String(d), "$" + d + "$", "転置しても行列式は変わらない。", "expr");
    if (k === 3) return Q(pre + "$\\det(A^{-1})$ を求めよ。", "1/(" + d + ")", "$" + (d < 0 ? "-" : "") + "\\frac{1}{" + Math.abs(d) + "}$", "$\\det(A^{-1}) = \\frac{1}{\\det A}$。", "expr");
    return Q(pre + "$\\det(A^2 B)$ を求めよ。", String(d * d * e), "$" + d * d * e + "$", "$\\det(A^2B) = (\\det A)^2 \\det B$。", "expr");
  });

  // =====================================================================
  // ベクトル空間と内積（第4章・第5章）
  // =====================================================================
  const C8 = "ベクトル空間と内積";
  add2(C8, "1次独立の判定", function () {
    let vs, dep = Math.random() < 0.5;
    for (;;) {
      const a = [rint(-2, 3), rint(-2, 3), rint(-2, 3)], b = [rint(-2, 3), rint(-2, 3), rint(-2, 3)];
      const c = dep ? (function () { const s = rint(-2, 2), t = pick([-1, 1, 2]); return a.map(function (x, i) { return s * x + t * b[i]; }); })() : [rint(-2, 3), rint(-2, 3), rint(-2, 3)];
      const D = det([a, b, c]);
      if ((dep && D === 0 || !dep && D !== 0) && [a, b, c].every(function (v) { return v.some(function (x) { return x; }); })) { vs = [a, b, c]; break; }
    }
    return CH("$\\mathbb{R}^3$ のベクトル $a_1 = " + vtex(vs[0]) + ",\\ a_2 = " + vtex(vs[1]) + ",\\ a_3 = " + vtex(vs[2]) + "$ は 1 次独立か。",
      dep ? ["1 次従属", "1 次独立"] : ["1 次独立", "1 次従属"], "$\\det(a_1\\ a_2\\ a_3) = " + det(vs) + "$。0 でなければ 1 次独立、0 なら 1 次従属。");
  });
  add2(C8, "核と像の次元", function () {
    const r = rint(1, 3);
    let M;
    for (;;) {
      const Cm = [], Rm = [];
      for (let i = 0; i < 3; i++) { Cm.push([]); for (let k = 0; k < r; k++) Cm[i].push(rint(-2, 2)); }
      for (let k = 0; k < r; k++) { Rm.push([]); for (let j = 0; j < 4; j++) Rm[k].push(rint(-2, 3)); }
      M = mul(Cm, Rm);
      if (rankOf(M) === r && maxAbs(M) <= 9) break;
    }
    const ker = Math.random() < 0.6;
    return Q("線形写像 $f: \\mathbb{R}^4 \\to \\mathbb{R}^3$ の表現行列が次の $A$ のとき、" + (ker ? "核 $\\mathrm{Ker}\\, f$" : "像 $\\mathrm{Im}\\, f$") + " の次元を求めよ。$$A = " + mtex(M) + "$$", String(ker ? 4 - r : r), "$" + (ker ? 4 - r : r) + "$",
      "$\\dim \\mathrm{Im}\\, f = \\mathrm{rank}\\, A = " + r + "$、次元定理より $\\dim \\mathrm{Ker}\\, f = 4 - \\mathrm{rank}\\, A = " + (4 - r) + "$。", "expr");
  });
  add2(C8, "内積とノルム", function () {
    const u = [rint(-3, 4), rint(-3, 4), rint(-3, 4)], v = [rint(-3, 4), rint(-3, 4), rint(-3, 4)];
    if (Math.random() < 0.5) { const ip = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; return Q("$u = " + vtex(u) + ",\\ v = " + vtex(v) + "$ の内積 $(u, v)$ を求めよ。", String(ip), "$" + ip + "$", "成分どうしの積の和。", "expr"); }
    const n2 = u[0] * u[0] + u[1] * u[1] + u[2] * u[2] || 1;
    return Q("$u = " + vtex(u) + "$ の長さ（ノルム）$\\|u\\|$ を求めよ（$\\sqrt{14}$ は sqrt(14) と書ける）。", "sqrt(" + n2 + ")", "$\\sqrt{" + n2 + "}$", "$\\|u\\| = \\sqrt{(u, u)}$。", "expr");
  });
  add2(C8, "グラム・シュミットの正規直交化", function () {
    for (;;) {
      const a1 = pick([[1, 0, 0], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]]), a2 = [rint(-2, 3), rint(-2, 3), rint(-2, 3)];
      const n1 = a1[0] * a1[0] + a1[1] * a1[1] + a1[2] * a1[2], ip = a1[0] * a2[0] + a1[1] * a2[1] + a1[2] * a2[2];
      const w = a2.map(function (x, i) { return n1 * x - ip * a1[i]; }); // n1·(a2 − (a2·a1/n1) a1)
      if (w.every(function (x) { return x === 0; })) continue;
      const g = w.reduce(function (s, x) { return gcd(s, x); }, 0), wi = w.map(function (x) { return x / g; });
      return Q("$a_1 = " + vtex(a1) + ",\\ a_2 = " + vtex(a2) + "$ をグラム・シュミットの方法で正規直交化して $u_1, u_2$ を作る。$u_2$ を求めよ（$\\frac{1}{\\sqrt{2}}$ は 1/sqrt(2) と書ける）。",
        unitStr(wi), "$" + unitTex(wi) + "$",
        "$u_1 = a_1/\\|a_1\\|$。$a_2' = a_2 - (a_2, u_1)u_1$ を作り、その長さで割る。$a_2'$ は $" + vtex(wi) + "$ の定数倍。", "unitvec");
    }
  });

  // =====================================================================
  // 応用問題（_verify は検算用。答えを別の方法で計算して確かめる）
  // =====================================================================
  const A1 = "応用：固有値と対角化", A2 = "応用：行列の応用", A3 = "応用：文字を含む行列";
  function W(q, verify) { q._verify = verify; return q; }
  function nearN(a, b) { return Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(b)); }
  function fracVal(f) { return isF(f) ? f.p / f.q : f; }

  add2(A1, "Aⁿ の一般項（n の式）", function () {
    let d; do { d = distinct(2, -2, 3); } while (d.indexOf(0) >= 0);
    const r = fromEigen(d, 6), Pi = invUni(r.P);
    let i, j, c;
    do { // (A^n)_ij = c0 λ0^n + c1 λ1^n（いつも 0 になる成分は選ばない）
      i = rint(0, 1); j = rint(0, 1);
      c = [0, 1].map(function (m) { return r.P[i][m] * Pi[m][j]; });
    } while (!c[0] && !c[1]);
    const term = function (co, l, first) { if (!co) return ""; const s = co < 0 ? "-" : first ? "" : "+"; return s + (Math.abs(co) === 1 ? "" : Math.abs(co) + "*") + "(" + l + ")^n"; };
    const str = (term(c[0], d[0], true) + term(c[1], d[1], !c[0])) || "0";
    const tex = str.replace(/\*/g, "\\cdot ").replace(/\((-?\d+)\)\^n/g, function (_, l) { return (Number(l) < 0 ? "(" + l + ")" : l) + "^{n}"; });
    return W(Q("$A = " + mtex(r.A) + "$ のとき、$A^n$ の $(" + (i + 1) + ", " + (j + 1) + ")$ 成分を $n$ の式で求めよ（$3^n$ は 3^n と書く）。", str, "$" + tex + "$",
      "固有値 $" + d.join(",\\ ") + "$ で $A = PDP^{-1}$（$P = " + mtex(r.P) + "$）と対角化し、$A^n = PD^nP^{-1}$ を計算する。", "expr"),
      function (f) { for (let n = 1; n <= 5; n++) { if (!nearN(f(n), pow(r.A, n)[i][j])) return false; } return true; });
  });
  add2(A1, "複素数の固有値", function () {
    const a = rint(-3, 4), b = rint(1, 4), A = [[a, b], [-b, a]];
    const z = function (s) { return (a ? a : "") + (s < 0 ? "-" : a ? "+" : "") + (b === 1 ? "" : b) + "i"; };
    const disp = "$" + (a ? a + " " : "") + "\\pm " + (b === 1 ? "" : b) + "i$";
    return W(Q("次の行列 $A$ の固有値をすべて求めよ（虚数単位は i）。$$A = " + mtex(A) + "$$", z(1) + ", " + z(-1), disp,
      "$\\det(A - \\lambda I) = (" + a + " - \\lambda)^2 + " + b * b + " = 0$ より $\\lambda = " + a + " \\pm " + b + "i$（6.7 の型）。", "expr"), null);
  });
  add2(A1, "3×3 の直交対角化（正規化した固有ベクトル）", function () {
    const a = rint(-2, 3), b = pick([-2, -1, 1, 2]);
    const A = [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return (i === j ? a : 0) + b; }); });
    return W(Q("実対称行列 $A = " + mtex(A) + "$ を直交行列で対角化する。固有値 $" + (a + 3 * b) + "$ に対応する長さ 1 の固有ベクトルを求めよ（符号はどちらでもよい）。", "(1/sqrt(3),1/sqrt(3),1/sqrt(3))", "$\\pm\\frac{1}{\\sqrt{3}}" + vtex([1, 1, 1]) + "$",
      "$A = " + a + "I + " + b + "J$（$J$ は全成分 1）。$J" + vtex([1, 1, 1]) + " = 3" + vtex([1, 1, 1]) + "$ なので固有値 $" + (a + 3 * b) + "$ の固有ベクトルは $(1,1,1)$ 方向。長さ $\\sqrt{3}$ で割る。", "unitvec"), null);
  });
  add2(A1, "トレースと Aⁿ", function () {
    const d = distinct(3, -2, 3), r = fromEigen(d, 8), n = rint(2, 4);
    const v = d.reduce(function (s, x) { return s + Math.pow(x, n); }, 0);
    return W(Q("行列 $A = " + mtex(r.A) + "$ の固有値は $" + d.join(",\\ ") + "$ である。$\\mathrm{tr}(A^{" + n + "})$ を求めよ。", String(v), "$" + v + "$",
      "$A^{" + n + "}$ の固有値は $\\lambda^{" + n + "}$ なので、$\\mathrm{tr}(A^{" + n + "}) = " + d.map(function (x) { return "(" + x + ")^{" + n + "}"; }).join(" + ") + "$。$A^{" + n + "}$ を計算しなくてよい。", "expr"),
      function (x) { return nearN(x, trace(pow(r.A, n))); });
  });
  add2(A1, "固有値・固有ベクトルから行列を作る", function () {
    const d = distinct(2, -3, 4), r = fromEigen(d, 9);
    return W(Q("$2 \\times 2$ 行列 $A$ は、固有値 $" + d[0] + "$ の固有ベクトル $" + vtex(col(r.P, 0)) + "$、固有値 $" + d[1] + "$ の固有ベクトル $" + vtex(col(r.P, 1)) + "$ をもつ。$A$ を求めよ" + MATRIX_NOTE + "。", mstr(r.A), "$" + mtex(r.A) + "$",
      "$P = " + mtex(r.P) + "$、$D = " + mtex(diag(d)) + "$ として $A = PDP^{-1}$。", "matrix"),
      function (M) { return [0, 1].every(function (k) { const v = col(r.P, k); const Av = mul(M, v.map(function (x) { return [x]; })); return Av.every(function (row, m) { return nearN(row[0], d[k] * v[m]); }); }); });
  });

  add2(A2, "漸化式と行列", function () {
    let r1, r2; do { r1 = rint(-2, 3); r2 = rint(-2, 3); } while (r1 === r2 || !r1 || !r2);
    const p = r1 + r2, qq = -r1 * r2, a1 = rint(-2, 3), a2 = rint(-2, 4), n = rint(7, 10);
    const seq = [a1, a2]; while (seq.length < n) seq.push(p * seq[seq.length - 1] + qq * seq[seq.length - 2]);
    const rec = "a_{n+2} = " + (p ? (p === 1 ? "" : p === -1 ? "-" : p) + "a_{n+1}" : "") + (qq ? (qq > 0 && p ? " + " : qq < 0 ? " - " : "") + (Math.abs(qq) === 1 ? "" : Math.abs(qq)) + "a_n" : "");
    return W(Q("数列 $\\{a_n\\}$ が $a_1 = " + a1 + "$、$a_2 = " + a2 + "$、$" + rec + "$ を満たすとき、$a_{" + n + "}$ を求めよ。", String(seq[n - 1]), "$" + seq[n - 1] + "$",
      "$\\binom{a_{n+2}}{a_{n+1}} = " + mtex([[p, qq], [1, 0]]) + "\\binom{a_{n+1}}{a_n}$。この行列の固有値は $" + r1 + ",\\ " + r2 + "$ なので $a_n = \\alpha(" + r1 + ")^{n} + \\beta(" + r2 + ")^{n}$ の形になる（直接計算してもよい）。", "expr"),
      function (x) { let s = [a1, a2]; for (let k = 2; k < n; k++) s.push(p * s[k - 1] + qq * s[k - 2]); return nearN(x, s[n - 1]); });
  });
  add2(A2, "マルコフ連鎖の定常状態", function () {
    const den = pick([4, 5, 6, 8, 10]), pn = rint(1, den - 1), qn = rint(1, den - 1), p = F(pn, den), q2 = F(qn, den);
    const s = F(qn, pn + qn), t = F(pn, pn + qn);
    const T = [[F(den - pn, den), q2], [p, F(den - qn, den)]];
    return W(Q("2 つの状態の割合 $\\binom{x_{k}}{y_{k}}$ が $\\binom{x_{k+1}}{y_{k+1}} = T\\binom{x_k}{y_k}$、$T = " + mtex(T) + "$ で変化する。$x + y = 1$ で $T\\binom{x}{y} = \\binom{x}{y}$ となる定常状態 $(x, y)$ を求めよ。", vstr([s, t]), "$(x, y) = (" + tx(s) + ", " + tx(t) + ")$",
      "固有値 1 の固有ベクトルを求め、成分の和が 1 になるようにする。$-" + tx(p) + "x + " + tx(q2) + "y = 0$ より $x : y = " + tx(q2) + " : " + tx(p) + "$。", "vec"),
      function (v) { const x = v[0], y = v[1]; return nearN(x + y, 1) && nearN((1 - pn / den) * x + (qn / den) * y, x); });
  });
  add2(A2, "ケーリー・ハミルトンと逆行列", function () {
    let A; do { A = [[rint(-3, 4), rint(-3, 4)], [rint(-3, 4), rint(-3, 4)]]; } while (!det(A));
    const t = trace(A), de = det(A), p = F(-1, de), qq = F(t, de);
    return W(Q("$A = " + mtex(A) + "$ について、$A^{-1} = pA + qI$ となる $(p, q)$ を求めよ（$(1, 2)$ のように書く。分数は 1/2）。", vstr([p, qq]), "$(p, q) = (" + tx(p) + ", " + tx(qq) + ")$",
      ("$A^2 - (" + t + ")A + (" + de + ")I = O$（ケーリー・ハミルトン）の両辺に $A^{-1}$ を掛けて $A - (" + t + ")I + (" + de + ")A^{-1} = O$。よって $A^{-1} = -\\frac{1}{" + de + "}A + \\frac{" + t + "}{" + de + "}I$。"), "vec"),
      function (v) { const M = [[v[0] * A[0][0] + v[1], v[0] * A[0][1]], [v[0] * A[1][0], v[0] * A[1][1] + v[1]]]; const I2 = mul(A, M); return nearN(I2[0][0], 1) && nearN(I2[1][1], 1) && nearN(I2[0][1], 0) && nearN(I2[1][0], 0); });
  });
  add2(A2, "2次形式の最大値・最小値", function () {
    const s = sym2(), A = s.A, mx = Math.random() < 0.5;
    const term = function (co, v, first) { if (!co) return ""; const sg = co < 0 ? " - " : first ? "" : " + "; return sg + (Math.abs(co) === 1 ? "" : Math.abs(co)) + v; };
    const qf = (term(A[0][0], "x^2", true) + term(2 * A[0][1], "xy", !A[0][0]) + term(A[1][1], "y^2", !A[0][0] && !A[0][1])) || "0";
    const v = mx ? Math.max(s.l[0], s.l[1]) : Math.min(s.l[0], s.l[1]);
    return W(Q("$x^2 + y^2 = 1$ のとき、$q(x, y) = " + qf + "$ の" + (mx ? "最大値" : "最小値") + "を求めよ。", String(v), "$" + v + "$",
      "$q$ の行列の固有値は $" + sortNum(s.l).join(",\\ ") + "$。直交変換で $q = \\lambda_1X^2 + \\lambda_2Y^2$（$X^2 + Y^2 = 1$）となるので、" + (mx ? "最大値は大きいほうの固有値" : "最小値は小さいほうの固有値") + "。", "expr"),
      function (x) { let best = mx ? -Infinity : Infinity; for (let k = 0; k < 3600; k++) { const th = k * Math.PI / 1800, c = Math.cos(th), sn = Math.sin(th); const val = A[0][0] * c * c + 2 * A[0][1] * c * sn + A[1][1] * sn * sn; best = mx ? Math.max(best, val) : Math.min(best, val); } return Math.abs(x - best) < 1e-4; });
  });

  add2(A3, "文字を含む行列式", function () {
    const a = pick([1, 2, 3, -1, -2]);
    const M = [["x", a, a], [a, "x", a], [a, a, "x"]];
    const str = "(x+" + 2 * a + ")*(x-" + a + ")^2";
    const tex = "(x " + (2 * a > 0 ? "+ " + 2 * a : "- " + -2 * a) + ")(x " + (a > 0 ? "- " + a : "+ " + -a) + ")^2";
    return W(Q("次の行列式を $x$ の式で求めよ（因数分解した形でも展開した形でもよい）。$$" + mtex(M).replace(/pmatrix/g, "vmatrix") + "$$", str.replace(/\+-/g, "-").replace(/--/g, "+"), "$" + tex + "$",
      "全部の行を第 1 行に足すと第 1 行がすべて $x + " + 2 * a + "$ になるので、それをくくり出してから各行から第 1 行の " + a + " 倍を引く。", "expr"),
      function (f) { return [0.7, 1.9, -1.3].every(function (x) { return nearN(f(x), det([[x, a, a], [a, x, a], [a, a, x]])); }); });
  });
  add2(A3, "解をもたないための条件", function () {
    for (;;) {
      const r1 = [1, rint(-2, 3), rint(-2, 3)], r2 = [rint(-2, 2), rint(-2, 3), rint(-2, 3)];
      if (det([r1, r2, [0, 0, 1]]) === 0 && det([r1, r2, [0, 1, 0]]) === 0 && det([r1, r2, [1, 0, 0]]) === 0) continue;
      const s = pick([1, -1, 2]), t = pick([1, -1, 1, 2]);
      const k0 = s * r1[2] + t * r2[2];
      const r3 = [s * r1[0] + t * r2[0], s * r1[1] + t * r2[1], "k"];
      const b1 = rint(-3, 3), b2 = rint(-3, 3), b3 = s * b1 + t * b2 + pick([1, 2, -1]);
      const row = function (r, b) { const vs = ["x", "y", "z"]; let st = "", first = true; r.forEach(function (c, j) { if (c === 0) return; if (c === "k") { st += (first ? "" : " + ") + "k" + vs[j]; first = false; return; } st += (c < 0 ? " - " : first ? "" : " + ") + (Math.abs(c) === 1 ? "" : Math.abs(c)) + vs[j]; first = false; }); return st + " &= " + b; };
      if (det([r1, r2, [r3[0], r3[1], k0]]) !== 0) continue;
      return W(Q("次の連立1次方程式が解をもたないような定数 $k$ の値を求めよ。$$\\begin{aligned} " + row(r1, b1) + " \\\\ " + row(r2, b2) + " \\\\ " + row(r3, b3) + " \\end{aligned}$$", String(k0), "$k = " + k0 + "$",
        "係数行列の行列式が 0 になる $k$ を求めると $k = " + k0 + "$。このとき第 3 式の左辺は（第 1 式）×" + s + " +（第 2 式）×" + t + " と同じになるが、右辺が一致しないので解なし。", "expr"),
        function (x) { return nearN(det([r1, r2, [r3[0], r3[1], x]]), 0); });
    }
  });
  add2(A3, "階数が変わる文字の値", function () {
    const rank1 = Math.random() < 0.5;
    const M = [[1, "a", 1], ["a", 1, 1], [1, 1, "a"]];
    return W(Q("次の行列の階数が " + (rank1 ? 1 : 2) + " になるような $a$ の値を求めよ。$$" + mtex(M) + "$$", rank1 ? "1" : "-2", "$a = " + (rank1 ? 1 : -2) + "$",
      "行列式は $-(a - 1)^2(a + 2)$。$a = 1$ ではすべての行が $(1, 1, 1)$ で階数 1、$a = -2$ では行列式が 0 で階数 2、それ以外は階数 3。", "expr"),
      function (x) { const m = [[1, x, 1], [x, 1, 1], [1, 1, x]].map(function (r) { return r.map(function (y) { return Math.round(y * 1e6) / 1e6; }); }); return rankOf(m.map(function (r) { return r.map(function (y) { return Math.round(y); }); })) === (rank1 ? 1 : 2) && Number.isInteger(x); });
  });

  registerExam({
    format: "answer",
    title: "線形代数",
    // 数式キーボードに足すキー（λ・行列の括弧・行の区切り）
    extraKeys: [["$\\lambda$", "λ"], ["$[\\,\\square\\,]$", "[|]"], ["$;$", "; "], ["$($ベクトル$)$", "(|)"], ["$\\sqrt{\\square}$", "sqrt(|)"],
      ["$-\\lambda$", "-λ"], ["$\\lambda^2$", "λ^2"], ["$\\lambda^3$", "λ^3"], ["$[[\\ ],[\\ ]]$", "[[|],[]]"], ["なし", "なし"]],
    testCount: 15,
    practiceCount: 5,
    help: [
      "<b>固有値・集合</b>：カンマ区切り（<code>-1, 2</code>）。順番は問いません。同じ値は 1 回だけ書きます。",
      "<b>行列</b>：<code>[[1,2],[3,4]]</code> か <code>1 2; 3 4</code>（行を ; で区切る）。分数は <code>1/2</code>、根号は <code>sqrt(2)</code> や √2。",
      "<b>固有ベクトル</b>：<code>(1, -1)</code> のように書きます。0 でない定数倍はどれでも正解です。",
      "<b>長さ 1 のベクトル</b>（直交行列の列・正規直交化）：<code>(1/sqrt(2), 1/sqrt(2))</code> のように書きます。符号（向き）はどちらでも正解です。",
      "<b>固有多項式</b>：λ を使って書きます（λ キーか <code>\\lambda</code>）。展開しても因数分解した形でもかまいません。",
      "「なし」と答える問題は「なし」と書きます。"
    ],
    questions: questions
  });
})();

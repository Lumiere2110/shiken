// 数学 ／ 複素解析学
// 講義「複素解析学」第1〜6回・第8〜10回（複素数・n 乗根・極限・正則関数・初等関数・複素積分・コーシーの定理と積分表示）
// の内容をもとに作った練習問題。過去問ではなくオリジナルの類題で、解くたびに数値や条件が変わる。
// 判定は「同じ値・同じ式かどうか」。答えが複数あるときはカンマ区切り（順不同）。
// 整数 n を使う一般解は、n の番号のずれや符号の違いがあっても正解にする（answer を配列にしている）。
// _verify は検算用（画面には出ない）。答えの式の値を、方程式への代入・数値積分・差分などの別の方法で確かめる。
//   _verify(v) … v は答えの各項を計算する関数の配列（v[0]({x:…}) → {re, im}）
(function () {
  "use strict";

  // ---------- 式を組み立てる道具 ----------
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  // 項 [分子, 分母, 記号の TeX, 記号の式] を足した式（0 の項は消える）
  function S(terms) {
    let tex = "", str = "";
    terms.forEach(function (t) {
      let p = t[0], q = t[1]; if (!p) return; if (q < 0) { p = -p; q = -q; }
      const g = gcd(p, q), neg = p < 0; p = Math.abs(p) / g; q /= g;
      const one = p === 1 && q === 1, c = q === 1 ? String(p) : "\\frac{" + p + "}{" + q + "}";
      tex += (neg ? "-" : tex ? "+" : "") + (t[2] ? (one ? "" : c) + t[2] : c);
      str += (neg ? "-" : str ? "+" : "") + "(" + p + "/" + q + ")" + (t[3] ? "*" + t[3] : "");
    });
    return tex ? { tex: tex, str: str } : { tex: "0", str: "0" };
  }
  function G(a, b, d) { return S([[a, d || 1, "", ""], [b, d || 1, "i", "i"]]); }        // (a+bi)/d
  function par(e) { return /[+]|.-/.test(e.tex) ? "(" + e.tex + ")" : e.tex; }
  // z − c（c = a+bi）の TeX
  function zm(a, b) { return a || b ? "z" + (b && a ? "-(" + G(a, b).tex + ")" : (function (t) { return t[0] === "-" ? t : "+" + t; })(G(-a, -b).tex)) : "z"; }
  function sg(t) { return t[0] === "-" ? t : "+" + t; }
  // 有名角の cos, sin（度）→ {p, q, r}：(p/q)√r
  function cosd(d) {
    d = ((d % 360) + 360) % 360;
    const m = { 0: [1, 1, 1], 30: [1, 2, 3], 45: [1, 2, 2], 60: [1, 2, 1], 90: [0, 1, 1] }, a = d > 180 ? 360 - d : d, b = a > 90 ? 180 - a : a, v = m[b];
    return { p: a > 90 ? -v[0] : v[0], q: v[1], r: v[2] };
  }
  function sind(d) { return cosd(90 - d); }
  // 項 k/l × (有名角の値) × 記号
  function T(v, k, l, tex, str) { const s = []; if (v.r > 1) s.push("sqrt(" + v.r + ")"); if (str) s.push(str); return [v.p * k, v.q * l, (v.r > 1 ? "\\sqrt{" + v.r + "}" : "") + (tex ? (v.r > 1 ? "\\," : "") + tex : ""), s.join("*")]; }
  function cis(d, k, l) { return S([T(cosd(d), k, l || 1, "", ""), T(sind(d), k, l || 1, "i", "i")]); } // (k/l)e^{i d}
  function pi(d) { return S([[d, 180, "\\pi", "pi"]]); }                                          // 角度 → π の式
  function Q(text, ans, expl, verify, extra) {
    return Object.assign({ text: text, answer: ans.keys || ans.str, answerDisplay: "$" + ans.tex + "$", explanation: expl, _verify: verify }, extra || {});
  }
  function list(a) { return { tex: a.map(function (e) { return e.tex; }).join(",\\ "), str: a.map(function (e) { return e.str; }).join(", ") }; }
  function choice(r, text, opts, expl) {
    const o = opts.map(function (_, i) { return i; });
    for (let i = o.length - 1; i > 0; i--) { const j = r.int(0, i), t = o[i]; o[i] = o[j]; o[j] = t; }
    const L = ["a", "b", "c", "d", "e", "f"], k = o.indexOf(0);
    return { text: text, choices: o.map(function (i) { return opts[i]; }), match: "set", answer: L[k], answerDisplay: L[k] + "（" + opts[0] + "）", explanation: expl };
  }
  // 整数 n を含む答え：n の番号のずれ・符号の違いも認める
  function withN(tex, make) {
    const keys = []; [0, 1, -1, 2, -2].forEach(function (s) { ["n", "(-n)"].forEach(function (n) { keys.push(make("(" + n + (s < 0 ? s : "+" + s) + ")")); }); });
    return { tex: tex, keys: keys };
  }
  const LIST = "（すべて求め、カンマで区切る）";
  const EX = "（$e$ や $\\pi$、根号はそのままでよい）";

  // ---------- 検算の道具（複素数の計算と数値積分） ----------
  const K = {
    c: function (a, b) { return { re: a, im: b || 0 }; },
    add: function (a, b) { return K.c(a.re + b.re, a.im + b.im); }, sub: function (a, b) { return K.c(a.re - b.re, a.im - b.im); },
    mul: function (a, b) { return K.c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); },
    div: function (a, b) { const d = b.re * b.re + b.im * b.im; return K.c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); },
    k: function (s, a) { return K.c(s * a.re, s * a.im); }, abs: function (a) { return Math.hypot(a.re, a.im); }, conj: function (a) { return K.c(a.re, -a.im); },
    exp: function (a) { const m = Math.exp(a.re); return K.c(m * Math.cos(a.im), m * Math.sin(a.im)); },
    pw: function (a, n) { let r = K.c(1); for (let i = 0; i < Math.abs(n); i++) r = K.mul(r, a); return n < 0 ? K.div(K.c(1), r) : r; },
    // cos, sin, cosh, sinh は指数関数による定義のまま計算する
    cosh: function (z) { return K.k(0.5, K.add(K.exp(z), K.exp(K.k(-1, z)))); }, sinh: function (z) { return K.k(0.5, K.sub(K.exp(z), K.exp(K.k(-1, z)))); },
    cos: function (z) { return K.cosh(K.mul(K.c(0, 1), z)); }, sin: function (z) { return K.mul(K.c(0, -1), K.sinh(K.mul(K.c(0, 1), z))); }
  };
  const I1 = K.c(0, 1);
  function eq(a, b, t) { return K.abs(K.sub(a, b)) <= (t || 1e-9) * Math.max(1, K.abs(a), K.abs(b)); }
  function cross(a, b) { return a[0] * b[1] - a[1] * b[0]; }
  // 曲線 p(t)（0≤t≤1）に沿う積分をリーマン和で計算
  function integ(f, p, N) { N = N || 6000; let s = K.c(0), a = p(0); for (let i = 1; i <= N; i++) { const b = p(i / N); s = K.add(s, K.mul(f(p((i - 0.5) / N)), K.sub(b, a))); a = b; } return s; }
  function arc(cx, cy, R, d1, d2) { return function (t) { const a = (d1 + (d2 - d1) * t) * Math.PI / 180; return K.c(cx + R * Math.cos(a), cy + R * Math.sin(a)); }; }
  function circ(cx, cy, R) { return arc(cx, cy, R, 0, 360); }
  function seg(a, b) { return function (t) { return K.add(a, K.k(t, K.sub(b, a))); }; }
  // f = u+iv が正則か：差分で C-R 方程式を確かめる
  function holo(u, v) { const h = 1e-4; return [[0.3, 0.7], [-0.6, 0.4], [0.9, -0.5]].every(function (p) { const x = p[0], y = p[1], d = function (g, a, b) { return (g(x + a, y + b) - g(x - a, y - b)) / (2 * h); };
    return Math.abs(d(u, h, 0) - d(v, 0, h)) < 1e-4 && Math.abs(d(u, 0, h) + d(v, h, 0)) < 1e-4; }); }
  // 解の一覧の検算：すべて方程式を満たし、互いに異なり、個数が合う
  function roots(v, n, ok) { const z = v.map(function (f) { return f(); }); return z.length === n && z.every(ok) && z.every(function (a, i) { return z.every(function (b, j) { return i === j || K.abs(K.sub(a, b)) > 1e-6; }); }); }

  const questions = [];
  function A(cat, type, gen) { questions.push({ category: cat, type: type, generate: gen }); }
  function nz(r, a, b) { let x; do { x = r.int(a, b); } while (!x); return x; }

  // ===================== 複素数の計算 =====================
  const C1 = "複素数の計算と図形";
  A(C1, "積と商", function (r) {
    const a = nz(r, -5, 5), b = nz(r, -5, 5), c = nz(r, -4, 4), d = nz(r, -4, 4), z = K.c(a, b), w = K.c(c, d);
    if (r.int(0, 1)) return Q("$(" + G(a, b).tex + ")(" + G(c, d).tex + ")$ を計算せよ。", G(a * c - b * d, a * d + b * c), "分配法則で展開し、$i^2 = -1$ を使う。", function (v) { return eq(v[0](), K.mul(z, w)); });
    return Q("$\\dfrac{" + G(a, b).tex + "}{" + G(c, d).tex + "}$ を $a + bi$ の形に直せ。", G(a * c + b * d, b * c - a * d, c * c + d * d), "分母の共役 $" + G(c, -d).tex + "$ を分母と分子にかける。分母は $" + (c * c + d * d) + "$ になる。", function (v) { return eq(K.mul(v[0](), w), z); });
  });
  A(C1, "絶対値", function (r) {
    const P = [[3, 4, 5], [1, 1, 0], [1, 2, 0], [5, 12, 13], [2, 1, 0], [1, 3, 0], [4, 3, 5]], a = r.pick(P), b = r.pick(P), n = r.int(2, 3), N = Math.pow(a[0] * a[0] + a[1] * a[1], n), D = b[0] * b[0] + b[1] * b[1], s = r.pick([1, -1]);
    const v2 = N * 1, sq = (function (m) { let k = 1; for (let i = 2; i * i <= m; i++) while (m % (i * i) === 0) { m /= i * i; k *= i; } return [k, m]; })(v2 * D);
    return Q("$\\left|\\dfrac{(" + G(a[0], a[1]).tex + ")^" + n + "}{" + G(b[0], s * b[1]).tex + "}\\right|$ を求めよ。", S([sq[1] === 1 ? [sq[0], D, "", ""] : [sq[0], D, "\\sqrt{" + sq[1] + "}", "sqrt(" + sq[1] + ")"]]),
      "$|zw| = |z||w|$、$\\left|\\dfrac{z}{w}\\right| = \\dfrac{|z|}{|w|}$ なので、展開しなくても $\\dfrac{\\sqrt{" + (a[0] * a[0] + a[1] * a[1]) + "}^{\\," + n + "}}{\\sqrt{" + D + "}}$ と計算できる。",
      function (v) { return eq(v[0](), K.c(K.abs(K.div(K.pw(K.c(a[0], a[1]), n), K.c(b[0], s * b[1]))))); });
  });
  A(C1, "2次方程式の複素数解", function (r) {
    const p = r.int(-4, 4), q = r.int(1, 5), b = -2 * p, c = p * p + q * q;
    return Q("$z^2" + (b ? sg((Math.abs(b) === 1 ? (b < 0 ? "-" : "") : b) + "z") : "") + "+" + c + " = 0$ を解け" + LIST + "。", list([G(p, q), G(p, -q)]), "判別式が負なので、解は互いに共役な 2 つの複素数：$z = " + (p || "") + "\\pm " + (q === 1 ? "" : q) + "i$。",
      function (v) { return roots(v, 2, function (z) { return eq(K.add(K.add(K.mul(z, z), K.k(b, z)), K.c(c)), K.c(0)); }); });
  });
  A(C1, "共役を含む方程式", function (r) {
    const x = r.int(-5, 5), y = nz(r, -5, 5), k = r.pick([2, 3, 4, -2, -3]), A0 = G((1 + k) * x, (1 - k) * y);
    return Q("$z " + (k < 0 ? "-" : "+") + " " + Math.abs(k) + "\\bar{z} = " + A0.tex + "$ を満たす複素数 $z$ を求めよ。", G(x, y), "$z = x + yi$ とおくと左辺は $" + (1 + k) + "x " + sg((1 - k) + "yi") + "$。実部と虚部をそれぞれ比べる。",
      function (v) { const z = v[0](); return eq(K.add(z, K.k(k, K.conj(z))), K.c((1 + k) * x, (1 - k) * y)); });
  });
  A(C1, "複素平面上の円", function (r) {
    const a = nz(r, -4, 4), b = nz(r, -4, 4), R = r.int(1, 5), c = a * a + b * b - R * R, rad = r.int(0, 1) === 1;
    const t = "z\\bar{z} " + "-(" + G(a, -b).tex + ")z -(" + G(a, b).tex + ")\\bar{z}" + (c ? sg(String(c)) : "") + " = 0";
    return Q("方程式 $" + t + "$ を満たす点 $z$ の集合は円である。この円の" + (rad ? "半径" : "中心を表す複素数") + "を求めよ。", rad ? { tex: String(R), str: String(R) } : G(a, b),
      "$|z - \\alpha|^2 = (z-\\alpha)(\\bar{z}-\\bar{\\alpha}) = z\\bar{z} - \\bar{\\alpha}z - \\alpha\\bar{z} + |\\alpha|^2$。比べると $\\alpha = " + G(a, b).tex + "$、半径の 2 乗は $|\\alpha|^2 - (" + c + ") = " + R * R + "$。",
      function (v) { const cc = rad ? K.c(a, b) : v[0](), RR = rad ? v[0]().re : R; return [20, 130, 250].every(function (d) { const z = K.add(cc, K.k(RR, K.exp(K.c(0, d)))); return Math.abs(K.abs(z) * K.abs(z) - 2 * (a * z.re + b * z.im) + c) < 1e-9; }); });
  });
  A(C1, "複素平面上の直線", function (r) {
    const p = nz(r, -4, 4), q = nz(r, -4, 4), b = nz(r, -6, 6);
    return Q("$a = " + G(p, q).tex + "$ とする。$\\bar{a}z + a\\bar{z} " + sg(String(2 * b)) + " = 0$ を満たす点 $z = x + yi$ の集合は直線である。この直線の式を $y = \\cdots$ の形で表せ（$x$ の式で答える）。", S([[-p, q, "x", "x"], [-b, q, "", ""]]),
      "$\\bar{a}z + a\\bar{z} = 2\\mathrm{Re}(\\bar{a}z) = 2(" + S([[p, 1, "x", "x"], [q, 1, "y", "y"]]).tex + ")$ なので $" + S([[p, 1, "x", "x"], [q, 1, "y", "y"], [b, 1, "", ""]]).tex + " = 0$。",
      function (v) { return [0.5, -2].every(function (x) { const z = K.c(x, v[0]({ x: x }).re), a = K.c(p, q); return eq(K.add(K.add(K.mul(K.conj(a), z), K.mul(a, K.conj(z))), K.c(2 * b)), K.c(0)); }); });
  });

  // ===================== 極形式と n 乗根 =====================
  const C2 = "極形式と n 乗根";
  // 有名角の複素数の材料 [度, TeX, re, im, 絶対値の TeX]
  const POL = [[45, 1, 1, 1, 1], [135, -1, 1, 1, 1], [-45, 1, 1, -1, 1], [-135, -1, 1, -1, 1], [30, 1, 3, 1, 1], [150, -1, 3, 1, 1], [-30, 1, 3, -1, 1], [-150, -1, 3, -1, 1], [60, 1, 1, 1, 3], [120, -1, 1, 1, 3], [-60, 1, 1, -1, 3], [-120, -1, 1, -1, 3]];
  function pol(e, k) { return { tex: S([[e[1] * k, 1, e[2] > 1 ? "\\sqrt{3}" : "", ""], [e[3] * k, 1, e[4] > 1 ? "\\sqrt{3}\\,i" : "i", ""]]).tex, v: K.c(k * e[1] * Math.sqrt(e[2]), k * e[3] * Math.sqrt(e[4])), d: e[0], r2: k * k * (e[2] + e[4]) }; }
  function mainArg(d) { d = ((d % 360) + 360) % 360; return d > 180 ? d - 360 : d; }
  function angOf(z) { return Math.atan2(z.im, z.re); }
  A(C2, "偏角を求める", function (r) {
    const z = pol(r.pick(POL), r.int(1, 4));
    return Q("$z = " + z.tex + "$ の偏角 $\\theta$ を $-\\pi < \\theta \\le \\pi$ の範囲で求めよ。", pi(z.d), "$|z| = \\sqrt{" + z.r2 + "}$ でくくり、$\\cos\\theta$ と $\\sin\\theta$ の値と点の象限から決める。$\\tan^{-1}(y/x)$ だけでは象限を区別できない。",
      function (v) { return Math.abs(v[0]().re - angOf(z.v)) < 1e-9; });
  });
  A(C2, "積と商の偏角", function (r) {
    const z = pol(r.pick(POL), r.int(1, 3)), w = pol(r.pick(POL), 1), div = r.int(0, 1) === 1, d = mainArg(div ? z.d - w.d : z.d + w.d);
    return Q("$z = " + z.tex + "$、$w = " + w.tex + "$ のとき、$" + (div ? "\\dfrac{z}{w}" : "zw") + "$ の偏角 $\\theta$ を $-\\pi < \\theta \\le \\pi$ の範囲で求めよ。", pi(d),
      "$\\arg" + (div ? "\\dfrac{z}{w} = \\arg z - \\arg w" : "(zw) = \\arg z + \\arg w") + "$。$\\arg z = " + pi(z.d).tex + "$、$\\arg w = " + pi(w.d).tex + "$。範囲からはみ出たら $2\\pi$ を足し引きする。",
      function (v) { const t = v[0]().re, x = div ? K.div(z.v, w.v) : K.mul(z.v, w.v); return t > -Math.PI - 1e-9 && t <= Math.PI + 1e-9 && eq(K.k(K.abs(x), K.exp(K.c(0, t))), x); });
  });
  A(C2, "ド・モアブルの定理", function (r) {
    const e = r.pick(POL), z = pol(e, 1), n = r.int(4, 10); let a = 1, b = 0, ans;
    if (z.r2 === 2) { for (let i = 0; i < n; i++) { const t = a * e[1] - b * e[3]; b = a * e[3] + b * e[1]; a = t; } ans = G(a, b); } else ans = cis(e[0] * n, Math.pow(2, n));
    return Q("$(" + z.tex + ")^{" + n + "}$ を計算せよ。", ans, "極形式に直すと絶対値 $" + (z.r2 === 2 ? "\\sqrt{2}" : "2") + "$、偏角 $" + pi(e[0]).tex + "$。$n$ 乗すると絶対値は $n$ 乗、偏角は $n$ 倍になる。", function (v) { return eq(v[0](), K.pw(z.v, n)); });
  });
  A(C2, "n 乗根をすべて求める", function (r) {
    const n = r.pick([3, 3, 4]), k = r.int(1, 3), d0 = n === 3 ? r.pick([0, 30, 60, 90]) : r.pick([0, 30, 45, 60]), R = Math.pow(k, n), D = d0 * n, rs = [];
    for (let i = 0; i < n; i++) rs.push(cis(d0 + 360 / n * i, k));
    const Z = cis(D, R);
    return Q("$w^" + n + " = " + Z.tex + "$ を満たす複素数 $w$ をすべて求めよ（$" + n + "$ 個。カンマで区切る。$a + bi$ の形か、$" + (k > 1 ? k : "") + "e^{i\\theta}$ の形のどちらでもよい）。", list(rs),
      "右辺の絶対値は $" + R + "$、偏角は $" + pi(D).tex + "$。$w_k = \\sqrt[" + n + "]{" + R + "}\\,e^{i(\\theta + 2k\\pi)/" + n + "}$ で、偏角は $\\dfrac{2\\pi}{" + n + "}$ ずつずれる。",
      function (v) { const c = K.k(R, K.exp(K.c(0, D * Math.PI / 180))); return roots(v, n, function (w) { return eq(K.pw(w, n), c, 1e-8); }); });
  });
  A(C2, "平方根", function (r) {
    const a = r.int(1, 5), b = nz(r, -5, 5);
    return Q("$w^2 = " + G(a * a - b * b, 2 * a * b).tex + "$ を満たす複素数 $w$ をすべて求めよ（カンマで区切る）。", list([G(a, b), G(-a, -b)]), "$w = x + yi$ とおくと $x^2 - y^2 = " + (a * a - b * b) + "$、$2xy = " + 2 * a * b + "$。$x^2 + y^2 = |w|^2 = " + (a * a + b * b) + "$ も使うと早い。",
      function (v) { return roots(v, 2, function (w) { return eq(K.mul(w, w), K.c(a * a - b * b, 2 * a * b)); }); });
  });

  // ===================== 極限と級数 =====================
  const C3 = "極限・級数・写像";
  A(C3, "無限等比級数", function (r) {
    let a, b, d; do { a = r.int(-2, 2); b = nz(r, -2, 2); d = r.int(2, 5); } while (a * a + b * b >= d * d); const x = d - a, y = -b, m = x * x + y * y, z = K.c(a / d, b / d);
    return Q("$z = " + G(a, b, d).tex + "$ のとき、無限級数 $\\displaystyle\\sum_{k=0}^{\\infty} z^k$ の和を求めよ。", G(d * x, -d * y, m), "$|z| < 1$ なので収束し、和は $\\dfrac{1}{1 - z}$。",
      function (v) { let s = K.c(0), p = K.c(1); for (let i = 0; i < 400; i++) { s = K.add(s, p); p = K.mul(p, z); } return eq(v[0](), s, 1e-8); });
  });
  A(C3, "数列の極限", function (r) {
    const a = nz(r, -3, 3), b = nz(r, -3, 3), c = nz(r, -3, 3), d = nz(r, -3, 3), e = r.int(1, 5), f = r.int(1, 5), m = c * c + d * d;
    return Q("$\\displaystyle\\lim_{n\\to\\infty}\\dfrac{(" + G(a, b).tex + ")n + " + e + "}{(" + G(c, d).tex + ")n + " + f + "i}$ を求めよ。", G(a * c + b * d, b * c - a * d, m), "分母と分子を $n$ で割ると、定数の項は 0 に近づく。極限は $\\dfrac{" + G(a, b).tex + "}{" + G(c, d).tex + "}$。",
      function (v) { const N = 1e9; return eq(v[0](), K.div(K.add(K.k(N, K.c(a, b)), K.c(e)), K.add(K.k(N, K.c(c, d)), K.c(0, f))), 1e-6); });
  });
  A(C3, "関数の極限", function (r) {
    const a = r.int(-2, 2), b = nz(r, -3, 3), n = r.int(0, 1) && !a ? 3 : 2, A0 = K.c(a, b);
    let c = -a, d = -b, ans, t;
    if (n === 3) { ans = G(-3 * b * b, 0); t = "\\dfrac{z^3" + sg(G(0, b * b * b).tex) + "}{" + zm(0, b) + "}"; }
    else { if (r.int(0, 1)) { c = r.int(-3, 3); d = 0; } ans = G(a - c, b - d); t = "\\dfrac{z^2" + (a + c || b + d ? "-(" + G(a + c, b + d).tex + ")z" : "") + ((a * c - b * d || a * d + b * c) ? sg("(" + G(a * c - b * d, a * d + b * c).tex + ")") : "") + "}{" + zm(a, b) + "}"; }
    return Q("$\\displaystyle\\lim_{z\\to " + G(a, b).tex + "}" + t + "$ を求めよ。", ans, n === 3 ? "分子は $z^3 - (" + G(0, b).tex + ")^3$。$z^3 - \\alpha^3 = (z-\\alpha)(z^2 + \\alpha z + \\alpha^2)$ なので極限は $3\\alpha^2$。" : "分子を $(" + zm(a, b) + ")(" + zm(c, d) + ")$ と因数分解して約分し、$z = " + G(a, b).tex + "$ を代入する。",
      function (v) { return [K.c(1e-5, 0), K.c(0, 1e-5), K.c(-1e-5, 1e-5)].every(function (h) { const z = K.add(A0, h), N = n === 3 ? K.sub(K.pw(z, 3), K.pw(A0, 3)) : K.add(K.sub(K.mul(z, z), K.mul(K.c(a + c, b + d), z)), K.mul(A0, K.c(c, d))); return eq(v[0](), K.div(N, h), 1e-3); }); });
  });
  A(C3, "写像 w = z² による直線の像", function (r) {
    const c = r.int(1, 5), im = r.int(0, 1) === 1;
    return Q("写像 $w = z^2$（$z = x + yi$、$w = u + vi$）によって、直線 $" + (im ? "y" : "x") + " = " + c + "$ は放物線に移る。$u$ を $v$ の式で表せ。", im ? S([[1, 4 * c * c, "v^2", "v^2"], [-c * c, 1, "", ""]]) : S([[c * c, 1, "", ""], [-1, 4 * c * c, "v^2", "v^2"]]),
      "$u = x^2 - y^2$、$v = 2xy$。$" + (im ? "y" : "x") + " = " + c + "$ を代入し、$" + (im ? "x" : "y") + " = \\dfrac{v}{" + 2 * c + "}$ を使って消去する。",
      function (v) { return [-1.3, 0.4, 2.2].every(function (t) { const w = K.pw(im ? K.c(t, c) : K.c(c, t), 2); return Math.abs(v[0]({ v: w.im }).re - w.re) < 1e-9; }); });
  });
  A(C3, "極限の考え方（選択）", function (r) {
    return r.pick([
      function () { return choice(r, "複素数列 zₙ = (−1)ⁿ について正しいものはどれか。", ["発散するが、∞ に発散するわけではない", "∞ に発散する", "0 に収束する", "1 に収束する"], "収束しないので「発散」。ただし $|z_n| = 1$ のままなので、∞ への発散（$|z_n| \\to +\\infty$）ではない。"); },
      function () { return choice(r, "複素数列が「∞ に発散する」とはどういうことか。", ["絶対値 |zₙ| が限りなく大きくなる", "実部が限りなく大きくなる", "実部と虚部がどちらも限りなく大きくなる", "偏角が限りなく大きくなる"], "複素数では方向を問わず、絶対値だけで決める。実部と虚部の一方だけが大きくなる場合も含む。"); },
      function () { return choice(r, "z → a のとき f(z) が極限 b をもつための条件として正しいものはどれか。", ["どの方向から a に近づいても、f(z) が同じ値 b に近づく", "実軸に平行に近づくとき、f(z) が b に近づけばよい", "f(a) = b であればよい", "上下左右の 4 方向から近づいて同じ値になればよい"], "近づき方は無数にある。4 方向だけでは足りない。また極限では $z \\ne a$ で考えるので、$f(a)$ の値は関係ない。"); },
      function () { return choice(r, "無限等比級数 1 + z + z² + … が収束するのはどのときか。", ["|z| < 1 のとき", "|z| ≤ 1 のとき", "Re(z) < 1 のとき", "z ≠ 1 のとき"], "部分和は $\\dfrac{1 - z^{n+1}}{1 - z}$。$|z| \\ge 1$ では $z^k$ が 0 に近づかないので発散する。"); }
    ])();
  });

  // ===================== 正則関数 =====================
  const C4 = "正則関数とコーシー・リーマンの方程式";
  A(C4, "実部と虚部に分ける", function (r) {
    const k = r.int(0, 2), im = r.int(0, 1) === 1, a = nz(r, -4, 4), b = nz(r, -4, 4); let t, e, f;
    if (k === 0) { t = "z^2" + sg((Math.abs(a) === 1 ? (a < 0 ? "-" : "") : a) + "z"); e = im ? [[2, 1, "xy", "x*y"], [a, 1, "y", "y"]] : [[1, 1, "x^2", "x^2"], [-1, 1, "y^2", "y^2"], [a, 1, "x", "x"]]; f = function (z) { return K.add(K.mul(z, z), K.k(a, z)); }; }
    else if (k === 1) { t = "(" + G(a, b).tex + ")z^2"; e = im ? [[b, 1, "x^2", "x^2"], [2 * a, 1, "xy", "x*y"], [-b, 1, "y^2", "y^2"]] : [[a, 1, "x^2", "x^2"], [-2 * b, 1, "xy", "x*y"], [-a, 1, "y^2", "y^2"]]; f = function (z) { return K.mul(K.c(a, b), K.mul(z, z)); }; }
    else { t = "z^3" + sg((Math.abs(b) === 1 ? (b < 0 ? "-" : "") : b) + "iz"); e = im ? [[3, 1, "x^2y", "x^2*y"], [-1, 1, "y^3", "y^3"], [b, 1, "x", "x"]] : [[1, 1, "x^3", "x^3"], [-3, 1, "xy^2", "x*y^2"], [-b, 1, "y", "y"]]; f = function (z) { return K.add(K.pw(z, 3), K.mul(K.c(0, b), z)); }; }
    return Q("$z = x + yi$ とする。$f(z) = " + t + "$ の" + (im ? "虚部 $v(x, y)$" : "実部 $u(x, y)$") + "を求めよ。", S(e), "$z = x + yi$ を代入して展開し、$i$ を含む項と含まない項に分ける。",
      function (v) { return [[0.7, -1.2], [2, 0.3]].every(function (p) { const w = f(K.c(p[0], p[1])); return Math.abs(v[0]({ x: p[0], y: p[1] }).re - (im ? w.im : w.re)) < 1e-9; }); });
  });
  A(C4, "微分係数", function (r) {
    const a = nz(r, -2, 2), b = nz(r, -2, 2), z = K.c(a, b), k = r.int(0, 2); let t, f, d, e;
    if (k === 0) { const p = nz(r, -4, 4), q = nz(r, -3, 3); t = "z^3" + sg((Math.abs(p) === 1 ? (p < 0 ? "-" : "") : p) + "z^2") + sg((Math.abs(q) === 1 ? (q < 0 ? "-" : "") : q) + "iz"); f = function (z) { return K.add(K.add(K.pw(z, 3), K.k(p, K.mul(z, z))), K.mul(K.c(0, q), z)); }; d = G(3 * (a * a - b * b) + 2 * p * a, 6 * a * b + 2 * p * b + q); e = "$f'(z) = 3z^2 " + sg(2 * p + "z") + sg(G(0, q).tex) + "$。"; }
    else if (k === 1) { const c = r.int(1, 3); t = "(z^2 + " + c + ")^2"; f = function (z) { return K.pw(K.add(K.mul(z, z), K.c(c)), 2); }; const w = K.k(4, K.mul(z, K.add(K.mul(z, z), K.c(c)))); d = G(w.re, w.im); e = "合成関数の微分より $f'(z) = 4z(z^2 + " + c + ")$。"; }
    else { const c = r.pick([3, 4, 5]); t = "\\dfrac{z}{z + " + c + "}"; f = function (z) { return K.div(z, K.add(z, K.c(c))); }; const w = K.pw(K.c(a + c, b), 2), m = w.re * w.re + w.im * w.im; d = G(c * w.re, -c * w.im, m); e = "商の微分より $f'(z) = \\dfrac{" + c + "}{(z + " + c + ")^2}$。"; }
    return Q("$f(z) = " + t + "$ の $z = " + G(a, b).tex + "$ における微分係数 $f'(" + G(a, b).tex + ")$ を求めよ。", d, e + "実数の関数と同じ公式で微分し、値を代入する。",
      function (v) { return [K.c(1e-5), K.c(0, 1e-5)].every(function (h) { return eq(v[0](), K.div(K.sub(f(K.add(z, h)), f(K.sub(z, h))), K.k(2, h)), 1e-6); }); });
  });
  A(C4, "正則になるように定数を決める", function (r) {
    const p = nz(r, -4, 4), k = r.int(1, 3), w = r.int(0, 2);
    // f = (k + m i) z²：u = kx² − 2mxy − ky², v = mx² + 2kxy − my²
    const m = p, u = [[k, "x^2"], [-2 * m, "xy"], [-k, "y^2"]], v0 = [[m, "x^2"], [2 * k, "xy"], [-m, "y^2"]], cf = function (l, h) { return l.map(function (t, i) { return i === h ? (i ? "+" : "") + "a" + t[1] : ((Math.abs(t[0]) === 1 ? (t[0] < 0 ? "-" : (i ? "+" : "")) : (t[0] > 0 && i ? "+" : "") + t[0]) + t[1]); }).join(""); };
    return Q("$f(z) = (" + cf(u, -1) + ") + i(" + cf(v0, w) + ")$ が複素平面全体で正則になるように、実数の定数 $a$ を定めよ。", { tex: String(v0[w][0]), str: String(v0[w][0]) }, "コーシー・リーマンの方程式 $u_x = v_y$、$u_y = -v_x$ の両辺を比べる。",
      function (v) { const a = v[0]().re, c = v0.map(function (t, i) { return i === w ? a : t[0]; }); return holo(function (x, y) { return k * x * x - 2 * m * x * y - k * y * y; }, function (x, y) { return c[0] * x * x + c[1] * x * y + c[2] * y * y; }); });
  });
  A(C4, "調和関数", function (r) {
    const k = r.int(1, 4);
    if (r.int(0, 1)) return Q("$F(x, y) = " + (k === 1 ? "" : k) + "x^3 + axy^2$ が調和関数になるように、定数 $a$ を定めよ。", { tex: String(-3 * k), str: String(-3 * k) }, "$F_{xx} + F_{yy} = " + 6 * k + "x + 2ax = 0$。",
      function (v) { const a = v[0]().re, F = function (x, y) { return k * x * x * x + a * x * y * y; }, h = 1e-3; return Math.abs(F(0.7 + h, 0.4) + F(0.7 - h, 0.4) + F(0.7, 0.4 + h) + F(0.7, 0.4 - h) - 4 * F(0.7, 0.4)) / (h * h) < 1e-5; });
    return Q("$F(x, y) = e^{" + (k === 1 ? "" : k) + "x}\\sin ay$ が調和関数になるような正の定数 $a$ を求めよ。", { tex: String(k), str: String(k) }, "$F_{xx} = " + k * k + "F$、$F_{yy} = -a^2F$ なので $a^2 = " + k * k + "$。$e^{" + k + "z}$ の虚部にあたる。",
      function (v) { const a = v[0]().re; return Math.abs(a * a - k * k) < 1e-12 && a > 0; });
  });
  A(C4, "共役な調和関数を求める", function (r) {
    const a = nz(r, -3, 3), b = r.int(-3, 3), c = r.int(-3, 3), d = nz(r, -3, 3); // f = (a+bi)z² + (c+di)z
    const u = S([[a, 1, "x^2", ""], [-2 * b, 1, "xy", ""], [-a, 1, "y^2", ""], [c, 1, "x", ""], [-d, 1, "y", ""]]);
    return Q("正則関数 $f(z) = u + iv$ の実部が $u(x, y) = " + u.tex + "$ で、$v(0, 0) = 0$ である。虚部 $v(x, y)$ を求めよ。", S([[b, 1, "x^2", "x^2"], [2 * a, 1, "xy", "x*y"], [-b, 1, "y^2", "y^2"], [d, 1, "x", "x"], [c, 1, "y", "y"]]),
      "$v_y = u_x = " + S([[2 * a, 1, "x", ""], [-2 * b, 1, "y", ""], [c, 1, "", ""]]).tex + "$ を $y$ で積分し、残った $x$ の関数を $v_x = -u_y$ から決める。",
      function (v) { const V = function (x, y) { return v[0]({ x: x, y: y }).re; }; return Math.abs(V(0, 0)) < 1e-12 && holo(function (x, y) { return a * (x * x - y * y) - 2 * b * x * y + c * x - d * y; }, V); });
  });
  A(C4, "正則かどうか（選択）", function (r) {
    return r.pick([
      function () { const ok = r.pick(["f(z) = z²e^z", "f(z) = cos z + z³", "f(z) = sinh z"]); return choice(r, "複素平面全体で正則な関数はどれか。", [ok, "f(z) = z̄（z の共役）", "f(z) = |z|²", "f(z) = Re(z)", "f(z) = 1/z"], "多項式・指数関数・三角関数・双曲線関数は全平面で正則。$\\bar{z}$、$|z|^2$、$\\mathrm{Re}(z)$ はコーシー・リーマンの方程式を満たさず、$1/z$ は $z = 0$ で正則でない。"); },
      function () { const k = r.int(2, 4); return choice(r, "f(x + iy) = " + k + "x + iy について正しいものはどれか。", ["全平面で連続だが、どの点でも複素微分できない", "全平面で正則である", "実軸の上でだけ微分できる", "連続ではない"], "$u_x = " + k + "$、$v_y = 1$ で一致しない。実軸方向と虚軸方向で差商の極限が違う。"); },
      function () { return choice(r, "コーシー・リーマンの方程式として正しいものはどれか。", ["u_x = v_y かつ u_y = −v_x", "u_x = −v_y かつ u_y = v_x", "u_x = v_x かつ u_y = v_y", "u_x = v_y かつ u_y = v_x"], "実軸方向の微分 $u_x + iv_x$ と虚軸方向の微分 $v_y - iu_y$ が等しいという条件。"); },
      function () { return choice(r, "極形式 z = re^{iθ} でのコーシー・リーマンの方程式はどれか。", ["u_r = (1/r) v_θ かつ v_r = −(1/r) u_θ", "u_r = v_θ かつ v_r = −u_θ", "u_r = r v_θ かつ v_r = −r u_θ", "u_r = −(1/r) v_θ かつ v_r = (1/r) u_θ"], "例えば $f(z) = z$ なら $u = r\\cos\\theta$、$v = r\\sin\\theta$ で、$u_r = \\cos\\theta = \\dfrac{1}{r}v_\\theta$ と確かめられる。"); },
      function () { return choice(r, "f = u + iv が正則のとき、f′(z) を表す式として正しいものはどれか。", ["u_x + i v_x", "u_x + i u_y", "v_x + i v_y", "u_y + i v_y"], "$f'(z) = u_x + iv_x = v_y - iu_y$。どの方向から近づいても同じ値になるので、実軸方向で計算すればよい。"); }
    ])();
  });

  // ===================== 初等関数 =====================
  const C5 = "指数・三角・双曲線・対数関数";
  A(C5, "指数関数の値", function (r) {
    const k = r.int(1, 5), d = r.pick([30, 45, 60, 90, 120, 135, 150, 180, 210, 270, 300]), z = K.c(Math.log(k), d * Math.PI / 180);
    return Q("$e^{" + (k > 1 ? "\\log " + k + " + " : "") + (pi(d).tex.replace("\\pi", "\\pi i")) + "}$ を $a + bi$ の形で表せ。", cis(d, k), "$e^{x + yi} = e^x(\\cos y + i\\sin y)$。" + (k > 1 ? "$e^{\\log " + k + "} = " + k + "$。" : "絶対値は 1。"), function (v) { return eq(v[0](), K.exp(z)); });
  });
  A(C5, "複素数の三角関数・双曲線関数の値", function (r) {
    const fn = r.pick(["cos", "sin", "cosh", "sinh"]), k = r.int(2, 5), d = r.pick([0, 30, 45, 60, 90, 180]), hyp = fn.length > 3, L = Math.log(k), R0 = d * Math.PI / 180;
    const ch = [k * k + 1, 2 * k], sh = [k * k - 1, 2 * k], c = cosd(d), s = sind(d);
    const e = { cos: [T(c, ch[0], ch[1], "", ""), T(s, -sh[0], sh[1], "i", "i")], sin: [T(s, ch[0], ch[1], "", ""), T(c, sh[0], sh[1], "i", "i")], cosh: [T(c, ch[0], ch[1], "", ""), T(s, sh[0], sh[1], "i", "i")], sinh: [T(c, sh[0], sh[1], "", ""), T(s, ch[0], ch[1], "i", "i")] }[fn];
    const pt = d ? pi(d).tex : "", arg = hyp ? "\\log " + k + (d ? " + " + pt.replace("\\pi", "\\pi i") : "") : (d ? pt + " + " : "") + "i\\log " + k;
    const F = { cos: "\\cos z = \\cos x\\cosh y - i\\sin x\\sinh y", sin: "\\sin z = \\sin x\\cosh y + i\\cos x\\sinh y", cosh: "\\cosh z = \\cosh x\\cos y + i\\sinh x\\sin y", sinh: "\\sinh z = \\sinh x\\cos y + i\\cosh x\\sin y" }[fn];
    return Q("$\\" + fn + "\\left(" + arg + "\\right)$ の値を求めよ。", S(e), "$" + F + "$。$\\cosh(\\log " + k + ") = \\dfrac{1}{2}\\left(" + k + " + \\dfrac{1}{" + k + "}\\right)$、$\\sinh(\\log " + k + ") = \\dfrac{1}{2}\\left(" + k + " - \\dfrac{1}{" + k + "}\\right)$。",
      function (v) { return eq(v[0](), K[fn](hyp ? K.c(L, R0) : K.c(R0, L))); });
  });
  function logAbs(z) { return z.r2 === 1 ? null : Math.sqrt(z.r2) % 1 === 0 ? [1, 1, "\\log " + Math.sqrt(z.r2), "log(" + Math.sqrt(z.r2) + ")"] : [1, 2, "\\log " + z.r2, "log(" + z.r2 + ")"]; }
  function anyZ(r) { if (r.int(0, 2)) return pol(r.pick(POL), r.int(1, 3)); const d = r.pick([0, 90, 180, -90]), k = r.int(1, 5); return { tex: cis(d, k).tex, v: K.k(k, K.exp(K.c(0, d * Math.PI / 180))), d: d, r2: k * k }; }
  A(C5, "対数関数の主値", function (r) {
    const z = anyZ(r), t = logAbs(z), l = t ? [t] : []; if (z.d) l.push([z.d, 180, "\\pi i", "pi*i"]);
    return Q("対数関数の主値 $\\mathrm{Log}\\,(" + z.tex + ")$ を求めよ（偏角は $-\\pi < \\arg z \\le \\pi$、実数の自然対数は $\\log$ で書く）。", S(l), "$\\mathrm{Log}\\,z = \\log|z| + i\\arg z$。$|z| = " + (Math.sqrt(z.r2) % 1 ? "\\sqrt{" + z.r2 + "}" : Math.sqrt(z.r2)) + "$、$\\arg z = " + pi(z.d).tex + "$。",
      function (v) { const w = v[0](); return eq(K.exp(w), z.v) && w.im > -Math.PI - 1e-9 && w.im <= Math.PI + 1e-9; });
  });
  A(C5, "対数関数のすべての値・e^z = α の解", function (r) {
    const z = anyZ(r), t = logAbs(z), L = t ? S([t]) : { tex: "", str: "0" }, a = z.d ? S([[z.d, 180, "\\pi", "pi"]]) : { tex: "", str: "0" };
    const ans = withN(L.tex + (L.tex ? " + " : "") + (a.tex ? "i\\left(" + a.tex + " + 2n\\pi\\right)" : "2n\\pi i"), function (n) { return L.str + "+i*(" + a.str + "+2*pi*" + n + ")"; });
    return Q((r.int(0, 1) ? "多価関数としての $\\log(" + z.tex + ")$ のすべての値を" : "方程式 $e^z = " + z.tex + "$ のすべての解を") + "、整数 $n$ を使って表せ（実数の自然対数は $\\log$ で書く）。", ans, "$\\log z = \\log|z| + i(\\arg z + 2n\\pi)$。指数関数の周期が $2\\pi i$ なので、値は無限個ある。",
      function (v) { return [0, 1, -2].every(function (n) { return eq(K.exp(v[0]({ n: n })), z.v); }) && eq(K.sub(v[0]({ n: 1 }), v[0]({ n: 0 })), K.c(0, 2 * Math.PI)); });
  });
  A(C5, "導関数", function (r) {
    const a = r.int(2, 5), k = r.int(0, 4);
    const D = [["e^{" + a + "iz}", a + "ie^{" + a + "iz}", a + "*i*e^(" + a + "*i*z)", function (z) { return K.exp(K.mul(K.c(0, a), z)); }], ["\\sin(z^2 + " + a + "i)", "2z\\cos(z^2 + " + a + "i)", "2*z*cos(z^2+" + a + "*i)", function (z) { return K.sin(K.add(K.mul(z, z), K.c(0, a))); }],
      ["z^" + a + "e^z", "(z^" + a + " + " + a + "z^{" + (a - 1) + "})e^z", "(z^" + a + "+" + a + "*z^" + (a - 1) + ")*e^z", function (z) { return K.mul(K.pw(z, a), K.exp(z)); }], ["\\cosh(" + a + "iz)", a + "i\\sinh(" + a + "iz)", a + "*i*sinh(" + a + "*i*z)", function (z) { return K.cosh(K.mul(K.c(0, a), z)); }],
      ["\\cos(iz) + z^" + a, "-i\\sin(iz) + " + a + "z^{" + (a - 1) + "}", "-i*sin(i*z)+" + a + "*z^" + (a - 1), function (z) { return K.add(K.cos(K.mul(I1, z)), K.pw(z, a)); }]][k];
    return Q("$f(z) = " + D[0] + "$ の導関数 $f'(z)$ を求めよ。", { tex: D[1], str: D[2] }, "実数のときと同じ公式（合成関数・積の微分）が使える。$i$ は定数として扱う。",
      function (v) { return [0.4, 1.1].every(function (x) { return eq(v[0]({ z: x }), K.k(1 / 2e-5, K.sub(D[3](K.c(x + 1e-5)), D[3](K.c(x - 1e-5)))), 1e-6); }); });
  });
  A(C5, "初等関数の性質（選択）", function (r) {
    return r.pick([
      function () { return choice(r, "z を複素数とするとき、必ず成り立つとは限らないものはどれか。", ["|cos z| ≤ 1", "sin²z + cos²z = 1", "e^z ≠ 0", "cos(z + 2π) = cos z"], "例えば $\\cos(iy) = \\cosh y$ はいくらでも大きくなる。ほかの性質は複素数でも成り立つ。"); },
      function () { return choice(r, "指数関数 e^z の周期はどれか。", ["2πi", "2π", "πi", "周期をもたない"], "$e^{z + 2\\pi i} = e^z(\\cos 2\\pi + i\\sin 2\\pi) = e^z$。このため逆関数の対数は無限個の値をもつ。"); },
      function () { return choice(r, "z = x + yi のとき、e^z の絶対値と偏角の組として正しいものはどれか。", ["絶対値 e^x、偏角 y", "絶対値 e^y、偏角 x", "絶対値 √(x² + y²)、偏角 y", "絶対値 e^x、偏角 y/x"], "$e^z = e^x(\\cos y + i\\sin y)$ がそのまま極形式になっている。"); },
      function () { return choice(r, "三角関数と双曲線関数の関係として正しいものはどれか。", ["sin(iz) = i sinh z", "sin(iz) = sinh z", "cos(iz) = i cosh z", "sinh(iz) = sin z"], "定義に代入すると $\\sin(iz) = \\dfrac{e^{-z} - e^{z}}{2i} = i\\sinh z$、$\\cos(iz) = \\cosh z$、$\\sinh(iz) = i\\sin z$。"); },
      function () { return choice(r, "対数関数 log z、Log z について正しいものはどれか。", ["log z は無限個の値をもち、Log z は 1 つの値に決まる", "log z も Log z も 1 つの値に決まる", "log z は実数だけ、Log z は複素数だけに定義される", "Log z は z = 0 でも定義される"], "$\\log z = \\mathrm{Log}\\,z + 2n\\pi i$。$\\mathrm{Log}$ は虚部が $-\\pi$ より大きく $\\pi$ 以下のもの（主値）。どちらも $z = 0$ では定義されない。"); }
    ])();
  });

  // ===================== 三角・双曲線関数の方程式（重点） =====================
  const C6 = "cos z = b 型の方程式";
  // b = p/q > 1 と √(b²−1) がきれいな組：log の中身
  const BIG = [[2, 1, "2+\\sqrt{3}", "2+sqrt(3)"], [3, 1, "3+2\\sqrt{2}", "3+2*sqrt(2)"], [5, 3, "3", "3"], [5, 4, "2", "2"], [13, 5, "5", "5"], [17, 8, "4", "4"], [4, 1, "4+\\sqrt{15}", "4+sqrt(15)"]];
  const ASH = [[1, 1, "1+\\sqrt{2}", "1+sqrt(2)"], [3, 4, "2", "2"], [4, 3, "3", "3"], [2, 1, "2+\\sqrt{5}", "2+sqrt(5)"], [12, 5, "5", "5"], [15, 8, "4", "4"]];
  function logT(b) { return { tex: /\+/.test(b[2]) ? "\\log(" + b[2] + ")" : "\\log " + b[2], str: "log(" + b[3] + ")" }; }
  function bt(p, q) { return S([[p, q, "", ""]]).tex; }
  function solve(fn, bTex, b, sols, n, expl, imRange) {
    return Q("方程式 $\\" + fn + " z = " + bTex + "$ の解のうち、$0 \\le \\mathrm{" + (imRange ? "Im" : "Re") + "}\\,z < 2\\pi$ を満たすものをすべて求めよ（カンマで区切る。実数の自然対数は $\\log$ で書く）。", list(sols), expl,
      function (v) { return roots(v, n, function (z) { const t = imRange ? z.im : z.re; return eq(K[fn](z), b) && t > -1e-9 && t < 2 * Math.PI - 1e-9; }); });
  }
  const FAM = [["\\frac{1}{2}", 1, 2, 1, 60], ["-\\frac{1}{2}", -1, 2, 1, 120], ["\\frac{\\sqrt{3}}{2}", 1, 2, 3, 30], ["-\\frac{\\sqrt{2}}{2}", -1, 2, 2, 135], ["0", 0, 1, 1, 90], ["\\frac{\\sqrt{2}}{2}", 1, 2, 2, 45]];
  A(C6, "cos z = b（実数 b）", function (r) {
    if (r.int(0, 3) === 0) { const f = r.pick(FAM); return solve("cos", f[0], K.c(f[1] / f[2] * Math.sqrt(f[3])), [pi(f[4]), pi(360 - f[4])], 2, "$|b| < 1$ のとき $e^{iz} = b \\pm i\\sqrt{1 - b^2}$ の絶対値は 1 なので、解は実数だけ。"); }
    const b = r.pick(BIG), s = r.pick([1, -1]), L = logT(b), c = s > 0 ? ["", ""] : ["\\pi", "pi"];
    return solve("cos", bt(s * b[0], b[1]), K.c(s * b[0] / b[1]), [{ tex: c[0] + (c[0] ? "+" : "") + "i" + L.tex, str: (c[1] || "0") + "+i*" + L.str }, { tex: c[0] + "-i" + L.tex, str: (c[1] || "0") + "-i*" + L.str }], 2,
      "$a = e^{iz}$ とおくと $a^2 - 2ba + 1 = 0$ より $e^{iz} = b \\pm\\sqrt{b^2 - 1}$。" + (s > 0 ? "どちらも正の実数（偏角 0）" : "どちらも負の実数（偏角 $\\pi$）") + "で、積は 1（互いに逆数）なので $z = " + c[0] + "\\pm i\\log(|b| + \\sqrt{b^2 - 1}) + 2n\\pi$。");
  });
  A(C6, "sin z = b（実数 b）", function (r) {
    const b = r.pick(BIG), s = r.pick([1, -1]), L = logT(b), c = s > 0 ? ["\\frac{\\pi}{2}", "pi/2"] : ["\\frac{3\\pi}{2}", "3*pi/2"];
    return solve("sin", bt(s * b[0], b[1]), K.c(s * b[0] / b[1]), [{ tex: c[0] + "+i" + L.tex, str: c[1] + "+i*" + L.str }, { tex: c[0] + "-i" + L.tex, str: c[1] + "-i*" + L.str }], 2,
      "$\\sin z = \\dfrac{e^{iz} - e^{-iz}}{2i} = b$ より $e^{iz} = i\\left(b \\pm\\sqrt{b^2 - 1}\\right)$。純虚数なので偏角は $" + c[0] + "$ で、$z = " + c[0] + " \\pm i\\log(|b| + \\sqrt{b^2 - 1}) + 2n\\pi$。");
  });
  A(C6, "sin z・cos z が純虚数になる方程式", function (r) {
    const b = r.pick(ASH), s = r.pick([1, -1]), L = logT(b), cosf = r.int(0, 1) === 1, x = cosf ? [["\\frac{\\pi}{2}", "pi/2", -s], ["\\frac{3\\pi}{2}", "3*pi/2", s]] : [["", "0", s], ["\\pi", "pi", -s]];
    return solve(cosf ? "cos" : "sin", S([[s * b[0], b[1], "i", ""]]).tex, K.c(0, s * b[0] / b[1]), x.map(function (e) { return { tex: e[0] + (e[2] > 0 ? (e[0] ? "+" : "") : "-") + "i" + L.tex, str: e[1] + (e[2] > 0 ? "+" : "-") + "i*" + L.str }; }), 2,
      "$z = x + yi$ とおくと $" + (cosf ? "\\cos z = \\cos x\\cosh y - i\\sin x\\sinh y" : "\\sin z = \\sin x\\cosh y + i\\cos x\\sinh y") + "$。実部が 0 なので $" + (cosf ? "\\cos x = 0" : "\\sin x = 0") + "$。残りの式から $\\sinh y = \\pm" + bt(b[0], b[1]) + "$、つまり $y = \\pm" + L.tex + "$（$\\sinh y = c$ の解は $y = \\log(c + \\sqrt{c^2 + 1})$）。");
  });
  A(C6, "cosh z = b・sinh z = b", function (r) {
    const k = r.int(0, 2), s = r.pick([1, -1]);
    if (k === 0) { const f = r.pick(FAM); return solve("cosh", f[0], K.c(f[1] / f[2] * Math.sqrt(f[3])), [f[4], 360 - f[4]].map(function (d) { return S([[d, 180, "\\pi i", "pi*i"]]); }), 2, "$\\cosh z = \\cos(iz)$ なので、$\\cos w = b$ の解 $w$ から $z = -iw$。$|b| < 1$ では解は虚軸上に並ぶ。", true); }
    if (k === 1) { const b = r.pick(BIG), L = logT(b), c = s > 0 ? ["", ""] : [" + \\pi i", "+pi*i"];
      return solve("cosh", bt(s * b[0], b[1]), K.c(s * b[0] / b[1]), [{ tex: L.tex + c[0], str: L.str + c[1] }, { tex: "-" + L.tex + c[0], str: "-" + L.str + c[1] }], 2, "$a = e^z$ とおくと $a^2 - 2ba + 1 = 0$ より $e^z = b \\pm\\sqrt{b^2 - 1}$。" + (s > 0 ? "正の実数なので虚部は $2n\\pi$。" : "負の実数なので虚部は $\\pi + 2n\\pi$。"), true); }
    const b = r.pick(ASH), L = logT(b), a = s > 0 ? ["", ""] : ["-", "-"], o = s > 0 ? ["-", "-"] : ["", ""];
    return solve("sinh", bt(s * b[0], b[1]), K.c(s * b[0] / b[1]), [{ tex: a[0] + L.tex, str: a[1] + L.str }, { tex: o[0] + L.tex + " + \\pi i", str: o[1] + L.str + "+pi*i" }], 2, "$a = e^z$ とおくと $a^2 - 2ba - 1 = 0$ より $e^z = b \\pm\\sqrt{b^2 + 1}$。一方は正、もう一方は負の実数なので、虚部はそれぞれ $0$ と $\\pi$（$+2n\\pi$）。", true);
  });

  // ===================== 複素積分 =====================
  const C7 = "複素積分";
  A(C7, "曲線に沿った積分（定義どおり）", function (r) {
    const k = r.int(0, 2), a = r.int(1, 3), b = r.int(1, 3), bent = r.int(0, 1) === 1, up = r.int(0, 1) === 1;
    const pts = bent ? [[0, 0], up ? [0, b] : [a, 0], [a, b]] : [[0, 0], [a, b]]; let re = 0, im = 0; // 2 倍した値を足す
    for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], sx = p[0] + q[0], sy = p[1] + q[1]; const A0 = k === 0 ? [sx, -sy] : k === 1 ? [sx, 0] : [sy, 0]; re += A0[0] * dx - A0[1] * dy; im += A0[0] * dy + A0[1] * dx; }
    const f = [function (z) { return K.conj(z); }, function (z) { return K.c(z.re); }, function (z) { return K.c(z.im); }][k], P = pts.map(function (p) { return G(p[0], p[1]).tex; });
    return Q("曲線 $C$ を、" + (bent ? "$" + P[0] + "$ から $" + P[1] + "$ を通って $" + P[2] + "$ まで進む折れ線" : "$0$ から $" + P[1] + "$ までの線分") + "とする。$\\displaystyle\\int_C " + ["\\bar{z}", "\\mathrm{Re}(z)", "\\mathrm{Im}(z)"][k] + "\\,dz$ を求めよ。", G(re, im, 2),
      (bent ? "2 つの線分に分け、それぞれ" : "$z = (" + P[1] + ")t$（$0 \\le t \\le 1$）と") + "パラメータ $t$ で表して $\\int_C f(z)\\,dz = \\int f(z(t))z'(t)\\,dt$ を計算する。正則でない関数なので、同じ始点と終点でも積分路によって値が変わる。",
      function (v) { let s = K.c(0); for (let i = 1; i < pts.length; i++) s = K.add(s, integ(f, seg(K.c(pts[i - 1][0], pts[i - 1][1]), K.c(pts[i][0], pts[i][1])))); return eq(v[0](), s, 1e-6); });
  });
  A(C7, "不定積分を使う積分", function (r) {
    const n = r.pick([1, 2, -2]), rnd = function () { return [r.int(-2, 2), r.int(-2, 2)]; }; let a, b, c;
    do { a = rnd(); b = rnd(); c = rnd(); } while (a.join() === b.join() || c.join() === a.join() || c.join() === b.join() || Math.abs(cross([b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]])) < 1);
    const F = function (z) { return n > 0 ? K.pw(K.sub(z, K.c(c[0], c[1])), n + 1) : null; }; let ans;
    if (n > 0) { const w = K.sub(F(K.c(b[0], b[1])), F(K.c(a[0], a[1]))); ans = G(Math.round(w.re), Math.round(w.im), n + 1); }
    else { const u = [a[0] - c[0], a[1] - c[1]], w = [b[0] - c[0], b[1] - c[1]], U = u[0] * u[0] + u[1] * u[1], W = w[0] * w[0] + w[1] * w[1]; ans = G(u[0] * W - w[0] * U, -u[1] * W + w[1] * U, U * W); }
    const base = c[0] || c[1] ? "(" + zm(c[0], c[1]) + ")" : "z";
    return Q((n < 0 ? "点 $" + G(c[0], c[1]).tex + "$ を通らない曲線に沿う積分 " : "") + "$\\displaystyle\\int_{" + G(a[0], a[1]).tex + "}^{" + G(b[0], b[1]).tex + "} " + (n < 0 ? "\\frac{1}{" + base + "^2}" : base + (n > 1 ? "^" + n : "")) + "\\,dz$ を求めよ。", ans,
      "不定積分 $" + (n > 0 ? "\\dfrac{1}{" + (n + 1) + "}" + base + "^" + (n + 1) : "-\\dfrac{1}{" + (c[0] || c[1] ? zm(c[0], c[1]) : "z") + "}") + "$ が 1 つの値に決まるので、積分は経路によらず始点と終点だけで決まる。",
      function (v) { return eq(v[0](), integ(function (z) { return K.pw(K.sub(z, K.c(c[0], c[1])), n); }, seg(K.c(a[0], a[1]), K.c(b[0], b[1])), 20000), 1e-5); });
  });
  A(C7, "指数関数・三角関数の積分", function (r) {
    const k = r.int(1, 3), d = r.pick([60, 90, 120, 180, 270]);
    if (r.int(0, 1)) { const e = [T(cosd(d), 1, k, "", ""), T(sind(d), 1, k, "i", "i")], c = cosd(d); const re = c.r > 1 ? [e[0], [-1, k, "", ""]] : [[c.p - c.q, c.q * k, "", ""]];
      return Q("$\\displaystyle\\int_0^{" + S([[d, 180 * k, "\\pi i", ""]]).tex + "} e^{" + (k > 1 ? k : "") + "z}\\,dz$ を求めよ。", S(re.concat([e[1]])), "不定積分は $" + (k > 1 ? "\\dfrac{1}{" + k + "}" : "") + "e^{" + (k > 1 ? k : "") + "z}$。端点で $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$ を使う。",
        function (v) { return eq(v[0](), integ(function (z) { return K.exp(K.k(k, z)); }, seg(K.c(0), K.c(0, d * Math.PI / 180 / k))), 1e-6); }); }
    const m = r.int(2, 5), sinf = r.int(0, 1) === 1; // cosh(log m), sinh(log m)
    return Q("$\\displaystyle\\int_0^{i\\log " + m + "} \\" + (sinf ? "sin" : "cos") + " z\\,dz$ を求めよ。", sinf ? S([[2 * m - m * m - 1, 2 * m, "", ""]]) : S([[m * m - 1, 2 * m, "i", "i"]]), sinf ? "$[-\\cos z]_0^{i\\log " + m + "} = 1 - \\cosh(\\log " + m + ")$。" : "$[\\sin z]_0^{i\\log " + m + "} = i\\sinh(\\log " + m + ")$。",
      function (v) { return eq(v[0](), integ(K[sinf ? "sin" : "cos"], seg(K.c(0), K.c(0, Math.log(m)))), 1e-6); });
  });
  A(C7, "円周に沿う周回積分", function (r) {
    const n = r.pick([1, 1, 2, 3, -1, -2]), a = r.int(-3, 3), b = nz(r, -3, 3), R = r.int(1, 4), k = r.int(2, 6), cj = r.int(0, 4) === 0;
    if (cj) return Q("$C$ を円 $|z| = " + R + "$（反時計回りに 1 周）とする。$\\displaystyle\\oint_C \\bar{z}\\,dz$ を求めよ。", S([[2 * R * R, 1, "\\pi i", "pi*i"]]), "$z = " + R + "e^{i\\theta}$ とおくと $\\bar{z}\\,dz = " + R + "e^{-i\\theta}\\cdot" + R + "ie^{i\\theta}\\,d\\theta = " + R * R + "i\\,d\\theta$。$\\bar{z}$ は正則でないので 0 にならない。", function (v) { return eq(v[0](), integ(K.conj, circ(0, 0, R)), 1e-5); });
    return Q("$C$ を円 $|" + zm(a, b) + "| = " + R + "$（反時計回りに 1 周）とする。$\\displaystyle\\oint_C " + (n > 0 ? "\\frac{" + k + "}{" + (n > 1 ? "(" + zm(a, b) + ")^" + n : zm(a, b)) + "}" : k + "(" + zm(a, b) + ")" + (n < -1 ? "^" + -n : "")) + "\\,dz$ を求めよ。", n === 1 ? S([[2 * k, 1, "\\pi i", "pi*i"]]) : { tex: "0", str: "0" },
      "$\\oint_C (z - a)^m\\,dz$ は $m = -1$ のときだけ $2\\pi i$、ほかの整数 $m$ では 0。半径にはよらない。", function (v) { return eq(v[0](), integ(function (z) { return K.k(k, K.pw(K.sub(z, K.c(a, b)), -n)); }, circ(a, b, R)), 1e-4); });
  });
  A(C7, "経路で値が変わる積分", function (r) {
    const a = r.int(-2, 2), b = r.int(-2, 2), s = r.pick([0, 45, 90, 180, 225]), e = r.pick([45, 90, 120, 135, 180, 270]), ccw = r.int(0, 1) === 1, d = ccw ? e : e - 360, R = r.int(1, 3), t = zm(a, b);
    const end = (s + e) % 360;
    return Q("円 $|" + t + "| = " + R + "$ の上を、$" + t + "$ の偏角が $" + pi(s).tex + "$ の点から $" + pi(end).tex + "$ の点まで" + (ccw ? "反時計" : "時計") + "回りに進む曲線を $C$ とする（1 周はしない）。$\\displaystyle\\int_C \\frac{dz}{" + t + "}$ を求めよ。", S([[d, 180, "\\pi i", "pi*i"]]),
      "$" + t + " = " + (R > 1 ? R : "") + "e^{i\\theta}$ とおくと、積分は $\\int i\\,d\\theta$、つまり $i\\times$（偏角の変化量）になる。" + (ccw ? "反時計回りなので変化量は $" : "時計回りなので変化量は負で $") + pi(d).tex + "$。逆回りの経路とは $2\\pi i$ だけ値が違う。",
      function (v) { return eq(v[0](), integ(function (z) { return K.div(K.c(1), K.sub(z, K.c(a, b))); }, arc(a, b, R, s, s + d)), 1e-6); });
  });
  A(C7, "積分の上界（ML 不等式）", function (r) {
    const R = r.int(2, 6), a = r.int(1, R - 1), full = r.int(0, 1) === 1;
    return Q("$C$ を" + (full ? "円 $|z| = " + R + "$" : "円 $|z| = " + R + "$ の上半分（$\\mathrm{Im}\\,z \\ge 0$）") + "とする。$\\left|\\displaystyle\\int_C \\frac{dz}{z^2 + " + a * a + "}\\right| \\le ML$ の右辺の値を求めよ。ただし $M$ は $C$ 上での $\\left|\\dfrac{1}{z^2 + " + a * a + "}\\right|$ の最大値、$L$ は $C$ の長さとする。", S([[(full ? 2 : 1) * R, R * R - a * a, "\\pi", "pi"]]),
      "三角不等式より $|z^2 + " + a * a + "| \\ge |z|^2 - " + a * a + " = " + (R * R - a * a) + "$（$z = " + R + "i$ で等号）なので $M = \\dfrac{1}{" + (R * R - a * a) + "}$。長さは $L = " + (full ? 2 * R : R) + "\\pi$。",
      function (v) { let M = 0; for (let i = 0; i <= 3600; i++) { const z = arc(0, 0, R, 0, 180)(i / 3600); M = Math.max(M, 1 / K.abs(K.add(K.mul(z, z), K.c(a * a)))); } return Math.abs(v[0]().re - M * R * Math.PI * (full ? 2 : 1)) < 1e-6; });
  });

  // ===================== コーシーの定理と積分表示 =====================
  const C8 = "コーシーの定理と積分表示";
  // 積分表示に使う関数 [TeX, 複素関数, a での値（π 抜き）を返す関数]
  function pickF(r, a) {
    const k = r.int(0, 2);
    if (k === 0) { const p = nz(r, -4, 4), q = nz(r, -5, 5); return { tex: "z^2" + sg((Math.abs(p) === 1 ? (p < 0 ? "-" : "") : p) + "z") + sg(String(q)), f: function (z) { return K.add(K.add(K.mul(z, z), K.k(p, z)), K.c(q)); }, val: [[a * a + p * a + q, 1, "", ""]] }; }
    if (k === 1) { const m = r.int(1, 3), e = m * a; return { tex: "e^{" + (m > 1 ? m : "") + "z}", f: function (z) { return K.exp(K.k(m, z)); }, val: [[1, 1, e === 0 ? "" : "e" + (e === 1 ? "" : "^{" + e + "}"), e === 0 ? "" : "e^(" + e + ")"]] }; }
    return { tex: "\\cos \\pi z", f: function (z) { return K.cos(K.k(Math.PI, z)); }, val: [[a % 2 ? -1 : 1, 1, "", ""]] };
  }
  function times2pii(t, k, l) { return S(t.map(function (x) { return [2 * x[0] * (k || 1), x[1] * (l || 1), "\\pi " + (x[2] ? x[2] + "\\," : "") + "i", "pi*i" + (x[3] ? "*" + x[3] : "")]; })); }
  A(C8, "コーシーの積分表示", function (r) {
    const a = r.int(-3, 3), F = pickF(r, a), out = Math.abs(a) > 1 && r.int(0, 3) === 0, R = out ? Math.abs(a) - 1 : Math.abs(a) + r.int(1, 2);
    return Q("$C$ を円 $|z| = " + R + "$（反時計回り）とする。$\\displaystyle\\oint_C \\frac{" + F.tex + "}{" + zm(a, 0) + "}\\,dz$ を求めよ" + EX + "。", out ? { tex: "0", str: "0" } : times2pii(F.val),
      out ? "$z = " + a + "$ は $C$ の外側にあり、被積分関数は $C$ とその内部で正則。コーシーの定理より 0。" : "$z = " + a + "$ は $C$ の内側にあるので、$\\oint_C \\dfrac{f(z)}{z - a}\\,dz = 2\\pi i f(a)$ に $f(z) = " + F.tex + "$、$a = " + a + "$ を使う。",
      function (v) { return eq(v[0](), integ(function (z) { return K.div(F.f(z), K.sub(z, K.c(a))); }, circ(0, 0, R), 20000), 1e-4); });
  });
  A(C8, "n 階微分の積分表示", function (r) {
    const n = r.int(1, 3), a = r.int(-2, 2), k = r.int(0, 2), R = Math.abs(a) + 1, fac = [1, 1, 2, 6][n]; let t, f, val;
    if (k === 0) { const m = r.int(1, 3), e = m * a, M = Math.pow(m, n); t = "e^{" + (m > 1 ? m : "") + "z}"; f = function (z) { return K.exp(K.k(m, z)); }; val = [M, 1, e ? "e" + (e === 1 ? "" : "^{" + e + "}") : "", e ? "e^(" + e + ")" : ""]; }
    else if (k === 1) { const p = r.int(4, 5); let c = 1; for (let i = 0; i < n; i++) c *= p - i; t = "z^" + p; f = function (z) { return K.pw(z, p); }; val = [c * Math.pow(a, p - n), 1, "", ""]; }
    else { t = "\\sin z"; if (a) { const cs = ["\\sin", "\\cos", "\\sin", "\\cos"][n], sn = [1, 1, -1, -1][n]; val = [sn, 1, cs + (a < 0 ? "(" + a + ")" : " " + a), cs.slice(1) + "(" + a + ")"]; } else val = [[0, 1, 0, -1][n], 1, "", ""]; f = K.sin; }
    return Q("$C$ を円 $|z| = " + R + "$（反時計回り）とする。$\\displaystyle\\oint_C \\frac{" + t + "}{" + (a ? "(" + zm(a, 0) + ")" : "z") + "^" + (n + 1) + "}\\,dz$ を求めよ" + EX + "。", times2pii([val], 1, fac),
      "$f^{(n)}(a) = \\dfrac{n!}{2\\pi i}\\displaystyle\\oint_C \\frac{f(z)}{(z-a)^{n+1}}\\,dz$ で $n = " + n + "$、$a = " + a + "$、$f(z) = " + t + "$。積分は $\\dfrac{2\\pi i}{" + n + "!}f^{(" + n + ")}(" + a + ")$。",
      function (v) { return eq(v[0](), integ(function (z) { return K.div(f(z), K.pw(K.sub(z, K.c(a)), n + 1)); }, circ(0, 0, R), 20000), 1e-4); });
  });
  A(C8, "2 つの特異点がある周回積分", function (r) {
    const ab = r.distinct(2, -4, 4), a = ab[0], b = ab[1], p = r.int(-3, 3), q = nz(r, -5, 5); let R; do { R = r.int(1, 5); } while (R === Math.abs(a) || R === Math.abs(b));
    const ia = Math.abs(a) < R, ib = Math.abs(b) < R, N = (ia ? p * a + q : 0) - (ib ? p * b + q : 0), nt = S([[p, 1, "z", ""], [q, 1, "", ""]]).tex, br = function (x) { return x ? "(" + zm(x, 0) + ")" : "z"; }, dt = a ? (b ? br(a) + br(b) : "z" + br(a)) : "z" + br(b);
    return Q("$C$ を円 $|z| = " + R + "$（反時計回り）とする。$\\displaystyle\\oint_C \\frac{" + nt + "}{" + dt + "}\\,dz$ を求めよ。", S([[2 * N, a - b, "\\pi i", "pi*i"]]),
      !ia && !ib ? "$z = " + a + "$ も $z = " + b + "$ も $C$ の外側にあるので、コーシーの定理より 0。" : ia && ib ? "2 点とも $C$ の内側にある。それぞれを囲む小さな円の積分の和に直すか、部分分数に分けて $\\oint\\dfrac{dz}{z - a} = 2\\pi i$ を使う。" : "$C$ の内側にあるのは $z = " + (ia ? a : b) + "$ だけ。残りの部分 $f(z) = \\dfrac{" + nt + "}{" + zm(ia ? b : a, 0) + "}$ は内側で正則なので $2\\pi i f(" + (ia ? a : b) + ")$。",
      function (v) { return eq(v[0](), integ(function (z) { return K.div(K.add(K.k(p, z), K.c(q)), K.mul(K.sub(z, K.c(a)), K.sub(z, K.c(b)))); }, circ(0, 0, R), 20000), 1e-4); });
  });
  A(C8, "コーシーの評価式", function (r) {
    const n = r.int(1, 4), R = r.int(2, 4), M = r.int(2, 9), f = [1, 1, 2, 6, 24][n];
    return Q("$f(z)$ は円 $|z| = " + R + "$ とその内側で正則で、円周上で $|f(z)| \\le " + M + "$ である。コーシーの積分表示から得られる $|f^{(" + n + ")}(0)|$ の上界を求めよ。", S([[M * f, Math.pow(R, n), "", ""]]), "$|f^{(n)}(a)| \\le \\dfrac{M\\,n!}{R^n}$。",
      function (v) { return eq(v[0](), K.c(f / (2 * Math.PI) * M / Math.pow(R, n + 1) * 2 * Math.PI * R)); });
  });
  A(C8, "定理の理解（選択）", function (r) {
    return r.pick([
      function () { return choice(r, "単一閉曲線 C に沿う積分 ∮f(z)dz が必ず 0 になるのはどのときか。", ["f(z) が C と C の内部を含む領域で正則なとき", "f(z) が C の上で連続なとき", "f(z) が C の上でだけ正則なとき", "f(z) が C の内部で有限個の点を除いて正則なとき"], "コーシーの定理。$\\dfrac{1}{z}$ のように 1 点でも正則でない点が内部にあると、0 とは限らない。"); },
      function () { return choice(r, "複素平面全体で正則で、かつ有界（|f(z)| ≤ M）な関数について言えることはどれか。", ["定数である（リュービルの定理）", "多項式である（1 次以上）", "周期関数である", "そのような関数は存在しない"], "$|f'(a)| \\le \\dfrac{M}{R}$ で $R \\to \\infty$ とすると $f'(a) = 0$。$a$ は任意なので $f$ は定数。"); },
      function () { return choice(r, "コーシーの定理の証明で使われるものの組はどれか。", ["グリーンの定理とコーシー・リーマンの方程式", "リュービルの定理と三角不等式", "ド・モアブルの定理とオイラーの公式", "代数学の基本定理と部分積分"], "積分を実部と虚部に分けてグリーンの定理で面積分に直すと、被積分関数がコーシー・リーマンの方程式で 0 になる。"); },
      function () { return choice(r, "f(z) = 1/(z − a)² と g(z) = 1/(z − a) の、a を囲む円周に沿う積分について正しいものはどれか。", ["f は 0、g は 2πi", "f は 2πi、g は 0", "どちらも 0", "どちらも 2πi"], "$\\dfrac{1}{(z-a)^2}$ は $z \\ne a$ で 1 つに決まる不定積分 $-\\dfrac{1}{z-a}$ をもつので 0。$\\log(z-a)$ は 1 周すると $2\\pi i$ ずれる。"); },
      function () { return choice(r, "正則関数 f(z) の微分について正しいものはどれか。", ["何回でも微分でき、導関数もすべて正則である", "1 回しか微分できないことがある", "導関数は連続だが正則とは限らない", "2 回微分すると必ず 0 になる"], "積分表示 $f^{(n)}(a) = \\dfrac{n!}{2\\pi i}\\oint\\dfrac{f(z)}{(z-a)^{n+1}}\\,dz$ から、すべての階数の微分係数が存在する。実数の関数とは大きく違う点。"); },
      function () { return choice(r, "代数学の基本定理（n 次多項式は少なくとも 1 つの解をもつ）を、1/f(z) を使って証明するときの考え方はどれか。", ["解がないと仮定すると 1/f(z) が全平面で正則かつ有界になり、定数になってしまう", "解がないと仮定すると 1/f(z) が周期関数になってしまう", "1/f(z) を 1 周積分すると必ず 2πi になる", "1/f(z) がコーシー・リーマンの方程式を満たさないことを示す"], "リュービルの定理より $\\dfrac{1}{f(z)}$ が定数、つまり $f(z)$ も定数になり、1 次以上の多項式であることに矛盾する。"); }
    ])();
  });

  // ===================== 応用問題 =====================
  const X1 = "応用：複素数と図形", X2 = "応用：正則関数と方程式", X3 = "応用：複素積分";
  A(X1, "2 点からの距離の比が一定の点", function (r) {
    const k = r.int(2, 3), m = k * k - 1, s = r.int(1, 2), a = r.int(-3, 3), b = r.int(-3, 3), d = r.pick([[m * s, 0], [0, m * s]]), B = [a + d[0], b + d[1]], rad = r.int(0, 1) === 1, cen = [B[0] + d[0] / m, B[1] + d[1] / m];
    // |z−A| = k|z−B| → 中心 (k²B−A)/(k²−1)、半径 k|A−B|/(k²−1)
    return Q("$|" + zm(a, b) + "| = " + k + "\\,|" + zm(B[0], B[1]) + "|$ を満たす点 $z$ の集合は円になる。この円の" + (rad ? "半径" : "中心を表す複素数") + "を求めよ。", rad ? S([[k * s, 1, "", ""]]) : G(cen[0], cen[1]), "両辺を 2 乗して $z\\bar{z}$ の係数を 1 にそろえると、中心は $\\dfrac{k^2\\beta - \\alpha}{k^2 - 1}$、半径は $\\dfrac{k|\\alpha - \\beta|}{k^2 - 1}$（アポロニウスの円）。",
      function (v) { const c = rad ? K.c(cen[0], cen[1]) : v[0](), R = rad ? v[0]().re : k * s; return [10, 100, 220].every(function (t) { const z = K.add(c, K.k(R, K.exp(K.c(0, t)))); return Math.abs(K.abs(K.sub(z, K.c(a, b))) - k * K.abs(K.sub(z, K.c(B[0], B[1])))) < 1e-9; }); });
  });
  A(X1, "円周上の点の絶対値の最大・最小", function (r) {
    const t = r.pick([[3, 4], [4, 3], [-3, 4], [5, 12], [6, -8], [-4, -3], [8, 6]]), D = Math.hypot(t[0], t[1]), R = r.int(1, 4), p = r.int(-2, 2), q = r.int(-2, 2), mx = r.int(0, 1) === 1, w = [p + t[0], q + t[1]];
    return Q("複素数 $z$ が $|" + zm(w[0], w[1]) + "| = " + R + "$ を満たしながら動くとき、$|" + zm(p, q) + "|$ の" + (mx ? "最大値" : "最小値") + "を求めよ。", S([[mx ? D + R : D - R, 1, "", ""]]), "$|" + zm(p, q) + "|$ は点 $" + G(p, q).tex + "$ と円周上の点の距離。円の中心までの距離 $" + D + "$ に半径を" + (mx ? "足す" : "引く") + "（三角不等式の等号が成り立つとき）。",
      function (v) { let e = mx ? 0 : 1e9; for (let i = 0; i < 36000; i++) { const z = arc(w[0], w[1], R, 0, 360)(i / 36000), x = K.abs(K.sub(z, K.c(p, q))); e = mx ? Math.max(e, x) : Math.min(e, x); } return Math.abs(v[0]().re - e) < 1e-4; });
  });
  A(X1, "w = 1/z による直線の像", function (r) {
    const c = r.pick([1, 2, 3, 4]), im = r.int(0, 1) === 1, rad = r.int(0, 1) === 1;
    return Q("写像 $w = \\dfrac{1}{z}$ によって、直線 $\\mathrm{" + (im ? "Im" : "Re") + "}\\,z = " + c + "$ は円（1 点を除く）に移る。この円の" + (rad ? "半径" : "中心を表す複素数") + "を求めよ。", rad ? S([[1, 2 * c, "", ""]]) : im ? G(0, -1, 2 * c) : G(1, 0, 2 * c),
      "$z = \\dfrac{1}{w}$ を $\\dfrac{" + (im ? "z - \\bar{z}}{2i" : "z + \\bar{z}}{2") + "} = " + c + "$ に代入し、$w\\bar{w}$ をかけて整理すると $\\left|w " + (im ? "+ \\dfrac{i}{" : "- \\dfrac{1}{") + 2 * c + "}\\right| = \\dfrac{1}{" + 2 * c + "}$。",
      function (v) { const C = rad ? (im ? K.c(0, -1 / (2 * c)) : K.c(1 / (2 * c))) : v[0](), R = rad ? v[0]().re : 1 / (2 * c); return [-3, 0.2, 1.7].every(function (t) { return Math.abs(K.abs(K.sub(K.div(K.c(1), im ? K.c(t, c) : K.c(c, t)), C)) - R) < 1e-9; }); });
  });
  A(X1, "1 の n 乗根の和と積", function (r) {
    const n = r.int(5, 9), k = r.int(0, 2), a = r.int(2, 3), w = K.exp(K.c(0, 2 * Math.PI / n));
    const t = ["1 + \\omega + \\omega^2 + \\cdots + \\omega^{" + (n - 2) + "}", "(1 - \\omega)(1 - \\omega^2)\\cdots(1 - \\omega^{" + (n - 1) + "})", "(" + a + " - \\omega)(" + a + " - \\omega^2)\\cdots(" + a + " - \\omega^{" + (n - 1) + "})"][k];
    if (k === 0) return Q("$\\omega = e^{2\\pi i/" + n + "}$ とする。$" + t + "$ を $\\omega$ を使わずに $e$ の式で表せ（$e^{i\\theta}$ の形でよい）。", { tex: "-e^{" + 2 * (n - 1) + "\\pi i/" + n + "}", str: "-e^(" + 2 * (n - 1) + "*pi*i/" + n + ")" }, "$1 + \\omega + \\cdots + \\omega^{" + (n - 1) + "} = \\dfrac{1 - \\omega^{" + n + "}}{1 - \\omega} = 0$ なので、残りの和は $-\\omega^{" + (n - 1) + "}$。",
      function (v) { let s = K.c(0); for (let i = 0; i <= n - 2; i++) s = K.add(s, K.pw(w, i)); return eq(v[0](), s); });
    const N = k === 1 ? n : (Math.pow(a, n) - 1) / (a - 1);
    return Q("$\\omega = e^{2\\pi i/" + n + "}$ とする。$" + t + "$ の値を求めよ。", { tex: String(N), str: String(N) }, "$z^{" + n + "} - 1 = (z - 1)(z - \\omega)\\cdots(z - \\omega^{" + (n - 1) + "})$ より、積は $1 + z + \\cdots + z^{" + (n - 1) + "}$ に $z = " + (k === 1 ? 1 : a) + "$ を代入した値。",
      function (v) { let p = K.c(1); for (let i = 1; i < n; i++) p = K.mul(p, K.sub(K.c(k === 1 ? 1 : a), K.pw(w, i))); return eq(v[0](), p, 1e-8); });
  });
  A(X2, "実部から f(z) を z の式で求める", function (r) {
    const k = r.int(0, 2), a = nz(r, -3, 3), b = nz(r, -3, 3); let u, uf, ans;
    if (k === 0) { u = S([[a, 1, "x^3", ""], [-3 * a, 1, "xy^2", ""], [-b, 1, "y", ""]]).tex; uf = function (x, y) { return a * (x * x * x - 3 * x * y * y) - b * y; }; ans = S([[a, 1, "z^3", "z^3"], [b, 1, "iz", "i*z"]]); }
    else if (k === 1) { const m = r.int(1, 3); u = S([[a, 1, "e^{" + (m > 1 ? m : "") + "x}\\cos " + (m > 1 ? m : "") + "y", ""], [b, 1, "x", ""], [-a, 1, "", ""]]).tex; uf = function (x, y) { return a * Math.exp(m * x) * Math.cos(m * y) + b * x - a; }; ans = S([[a, 1, "e^{" + (m > 1 ? m : "") + "z}", "e^(" + m + "*z)"], [b, 1, "z", "z"], [-a, 1, "", ""]]); }
    else { u = S([[a, 1, "\\sin x\\cosh y", ""], [-2 * b, 1, "xy", ""]]).tex; uf = function (x, y) { return a * Math.sin(x) * Math.cosh(y) - 2 * b * x * y; }; ans = S([[a, 1, "\\sin z", "sin(z)"], [b, 1, "iz^2", "i*z^2"]]); }
    return Q("正則関数 $f(z) = u + iv$ の実部が $u(x, y) = " + u + "$ で、$f(0) = 0$ である。$f(z)$ を $z$ の式で表せ。", ans, "$f'(z) = u_x - iu_y$ を求め、$x = z$、$y = 0$ とおくと $z$ の式になる。積分して $f(0) = 0$ から定数を決める。",
      function (v) { return [0.4, 1.2].every(function (x) { const h = 1e-5, d = K.k(1 / (2 * h), K.sub(v[0]({ z: x + h }), v[0]({ z: x - h }))); return Math.abs(v[0]({ z: x }).re - uf(x, 0)) < 1e-9 && Math.abs(d.im + (uf(x, h) - uf(x, -h)) / (2 * h)) < 1e-5; }) && eq(v[0]({ z: 0 }), K.c(0)); });
  });
  A(X2, "e^z の 2 次方程式", function (r) {
    const p = r.int(1, 4); let q; do { q = nz(r, -5, 5); } while (q === p); const s = p + q, m = p * q, t = function (k) { return k > 0 ? (k === 1 ? { tex: "0", str: "0" } : { tex: "\\log " + k, str: "log(" + k + ")" }) : (k === -1 ? { tex: "\\pi i", str: "pi*i" } : { tex: "\\log " + -k + " + \\pi i", str: "log(" + -k + ")+pi*i" }); };
    return Q("$e^{2z}" + (s ? sg((s === 1 ? "-" : s === -1 ? "" : String(-s)) + "e^z") : "") + sg(String(m)) + " = 0$ の解のうち、$0 \\le \\mathrm{Im}\\,z < 2\\pi$ を満たすものをすべて求めよ（カンマで区切る）。", list([t(p), t(q)]), "$w = e^z$ とおくと $(w - " + p + ")(w " + sg(String(-q)) + ") = 0$。" + (q < 0 ? "$e^z$ が負の実数になるとき、虚部は $\\pi$（$+2n\\pi$）。実数の範囲では捨てる解も、複素数では解になる。" : "それぞれ $z = \\log w$ を求める。"),
      function (v) { return roots(v, 2, function (z) { const w = K.exp(z); return eq(K.add(K.sub(K.mul(w, w), K.k(s, w)), K.c(m)), K.c(0)) && z.im > -1e-9 && z.im < 6.28; }); });
  });
  A(X2, "4 次方程式の複素数解", function (r) {
    const a = r.int(1, 3), b = r.int(1, 3), p = 2 * (a * a - b * b), q = Math.pow(a * a + b * b, 2); // z² = (a±bi)²
    return Q("$z^4 " + (p ? sg((Math.abs(p) === 1 ? (p > 0 ? "-" : "") : String(-p)) + "z^2") : "") + "+" + q + " = 0$ のすべての解を求めよ（4 個。カンマで区切る）。", list([G(a, b), G(a, -b), G(-a, b), G(-a, -b)]), "$z^2 = w$ とおいて解くと $w = " + (a * a - b * b || "") + "\\pm " + 2 * a * b + "i$。それぞれの平方根を求める。係数が実数なので、解は共役どうしで組になる。",
      function (v) { return roots(v, 4, function (z) { return eq(K.add(K.sub(K.pw(z, 4), K.k(p, K.mul(z, z))), K.c(q)), K.c(0), 1e-8); }); });
  });
  A(X2, "三角関数の和の級数", function (r) {
    const m = r.pick([2, 3, 4]), d = r.pick([60, 90, 120, 180]), sn = r.int(0, 1) === 1 && d !== 180, c = cosd(d), s = sind(d); // Σ cos(kθ)/m^k
    // (m² − m cosθ)/(m² − 2m cosθ + 1), m sinθ/(同じ)   cosθ = c.p/c.q は有理数
    const D = (m * m + 1) * c.q - 2 * m * c.p, ans = sn ? S([T(s, m * c.q, D, "", "")]) : S([[m * m * c.q - m * c.p, D, "", ""]]);
    return Q("$\\theta = " + pi(d).tex + "$ のとき、無限級数 $\\displaystyle\\sum_{k=0}^{\\infty}\\frac{\\" + (sn ? "sin" : "cos") + " k\\theta}{" + m + "^k}$ の和を求めよ。", ans, "$z = \\dfrac{1}{" + m + "}e^{i\\theta}$ とおくと、$\\sum z^k = \\dfrac{1}{1 - z}$ の" + (sn ? "虚部" : "実部") + "になる（ド・モアブルの定理）。",
      function (v) { let t = 0; for (let k = 0; k < 80; k++) t += Math[sn ? "sin" : "cos"](k * d * Math.PI / 180) / Math.pow(m, k); return Math.abs(v[0]().re - t) < 1e-9; });
  });
  A(X3, "実数の定積分を複素積分で求める", function (r) {
    const t = r.pick([[5, 3, 4], [5, 4, 3], [13, 5, 12], [13, 12, 5], [2, 1, 0], [3, 1, 0], [3, 2, 0], [10, 6, 8]]), a = t[0], b = t[1], D = a * a - b * b, sn = r.int(0, 1) === 1, rt = D === 8 ? [2, 2] : t[2] ? [t[2], 1] : [1, D];
    return Q("$\\displaystyle\\int_0^{2\\pi}\\frac{d\\theta}{" + a + " + " + (b > 1 ? b : "") + "\\" + (sn ? "sin" : "cos") + "\\theta}$ を求めよ（$z = e^{i\\theta}$ とおき、単位円 $|z| = 1$ に沿う積分に直すとよい）。", { tex: rt[1] === 1 ? S([[2, rt[0], "\\pi", ""]]).tex : "\\frac{" + (rt[0] === 2 ? "" : "2") + "\\pi}{\\sqrt{" + rt[1] + "}}", str: "2*pi/sqrt(" + D + ")" },
      "$\\" + (sn ? "sin\\theta = \\dfrac{z - z^{-1}}{2i}" : "cos\\theta = \\dfrac{z + z^{-1}}{2}") + "$、$d\\theta = \\dfrac{dz}{iz}$ を代入すると、分母が $z$ の 2 次式になる。2 つの零点のうち単位円の内側にある 1 つについてコーシーの積分表示を使う。一般に $\\dfrac{2\\pi}{\\sqrt{a^2 - b^2}}$。",
      function (v) { let s = 0; const N = 20000; for (let i = 0; i < N; i++) s += 2 * Math.PI / N / (a + b * Math[sn ? "sin" : "cos"](2 * Math.PI * i / N)); return Math.abs(v[0]().re - s) < 1e-8; });
  });
  A(X3, "分母が z² + a² の周回積分", function (r) {
    const a = r.int(1, 3), k = r.int(0, 3), both = r.int(0, 1) === 1, c = both ? null : r.pick([1, -1]);
    const N = [["e^{\\pi z/" + 2 * a + "}", function (z) { return K.exp(K.k(Math.PI / (2 * a), z)); }, 0, 1], ["z^2", function (z) { return K.mul(z, z); }, -a * a, 0], ["z + 1", function (z) { return K.add(z, K.c(1)); }, 1, a], ["z^3", function (z) { return K.pw(z, 3); }, 0, -a * a * a]][k];
    // f(±ai) = N[2] ± N[3]i。留数 f(ai)/(2ai), f(−ai)/(−2ai) → 2πi をかけると (π/a)f(ai), −(π/a)f(−ai)
    const re = both ? 0 : c * N[2], im = both ? 2 * N[3] : N[3], cen = both ? "|z| = " + (a + 1) : "|" + zm(0, c * a) + "| = 1";
    return Q("$C$ を円 $" + cen + "$（反時計回り）とする。$\\displaystyle\\oint_C \\frac{" + N[0] + "}{z^2 + " + a * a + "}\\,dz$ を求めよ。", S([[re, a, "\\pi", "pi"], [im, a, "\\pi i", "pi*i"]]),
      "$z^2 + " + a * a + " = (" + zm(0, a) + ")(" + zm(0, -a) + ")$。" + (both ? "2 点とも $C$ の内側にあるので、それぞれを囲む小さな円の積分を足す（部分分数に分けてもよい）。" : "$C$ の内側にあるのは $z = " + G(0, c * a).tex + "$ だけなので、もう一方の因数を分子の側に入れて積分表示を使う。"),
      function (v) { return eq(v[0](), integ(function (z) { return K.div(N[1](z), K.add(K.mul(z, z), K.c(a * a))); }, both ? circ(0, 0, a + 1) : circ(0, c * a, 1), 20000), 1e-4); });
  });
  A(X3, "2 次の特異点と 1 次の特異点", function (r) {
    const b = r.pick([2, 3, -2, -3]), big = r.int(0, 1) === 1, R = big ? Math.abs(b) + 1 : 1, p = r.int(1, 4), q = nz(r, -4, 4);
    // f = (pz+q)/(z²(z−b))：z=0 → d/dz[(pz+q)/(z−b)] = (−pb − q)/b²、z=b → (pb+q)/b²
    return Q("$C$ を円 $|z| = " + R + "$（反時計回り）とする。$\\displaystyle\\oint_C \\frac{" + S([[p, 1, "z", ""], [q, 1, "", ""]]).tex + "}{z^2(" + zm(b, 0) + ")}\\,dz$ を求めよ。", big ? { tex: "0", str: "0" } : S([[-2 * (p * b + q), b * b, "\\pi i", "pi*i"]]),
      "$z = 0$ の分は $f(z) = \\dfrac{" + S([[p, 1, "z", ""], [q, 1, "", ""]]).tex + "}{" + zm(b, 0) + "}$ として $2\\pi i f'(0)$。" + (big ? "$z = " + b + "$ の分は $2\\pi i\\cdot\\dfrac{" + (p * b + q) + "}{" + b * b + "}$ で、足すとちょうど打ち消し合う（分母の次数が分子より 2 以上大きいとき、すべての特異点を囲む積分は 0 になる）。" : "$z = " + b + "$ は $C$ の外側にあるので関係しない。"),
      function (v) { return eq(v[0](), integ(function (z) { return K.div(K.add(K.k(p, z), K.c(q)), K.mul(K.mul(z, z), K.sub(z, K.c(b)))); }, circ(0, 0, R), 20000), 1e-4); });
  });
  A(X3, "部分積分・置換を使う複素積分", function (r) {
    const m = r.int(1, 4), k = r.int(0, 1), s = m % 2 ? -1 : 1;
    if (k) return Q("$\\displaystyle\\int_0^{" + (m > 1 ? m : "") + "\\pi i} ze^z\\,dz$ を求めよ。", S([[1 - s, 1, "", ""], [s * m, 1, "\\pi i", "pi*i"]]), "部分積分より不定積分は $(z - 1)e^z$。$e^{" + (m > 1 ? m : "") + "\\pi i} = " + s + "$ を使う。全平面で正則なので経路によらない。",
      function (v) { return eq(v[0](), integ(function (z) { return K.mul(z, K.exp(z)); }, seg(K.c(0), K.c(0, m * Math.PI))), 1e-5); });
    const a = r.int(1, 3), b = r.int(1, 3), re = a * a - b * b, im = 2 * a * b; // ∫0^{a+bi} 2z e^{z²}... は大きいので z cos は使わず z(z²+c)
    const c = nz(r, -3, 3), w = K.sub(K.pw(K.c(re + c, im), 2), K.c(c * c));
    return Q("$\\displaystyle\\int_0^{" + G(a, b).tex + "} z(z^2 " + sg(String(c)) + ")\\,dz$ を求めよ。", G(w.re, w.im, 4), "$w = z^2 " + sg(String(c)) + "$ と置換すると不定積分は $\\dfrac{1}{4}(z^2 " + sg(String(c)) + ")^2$。$(" + G(a, b).tex + ")^2 = " + G(re, im).tex + "$。",
      function (v) { return eq(v[0](), integ(function (z) { return K.mul(z, K.add(K.mul(z, z), K.c(c))); }, seg(K.c(0), K.c(a, b))), 1e-5); });
  });
  A(X3, "積分で表された関数の値", function (r) {
    const p = r.int(1, 3), q = nz(r, -4, 4), a = r.pick([[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]]), R = r.int(2, 4), d = r.int(0, 1) === 1, A0 = K.c(a[0], a[1]);
    const f2 = K.add(K.mul(K.k(p, A0), A0), K.k(q, A0)), f1 = K.add(K.k(2 * p, A0), K.c(q)), x = d ? f1 : f2;
    return Q("$|w| < " + R + "$ を満たす $w$ に対して $g(w) = \\displaystyle\\oint_{|z| = " + R + "}\\frac{" + S([[p, 1, "z^2", ""], [q, 1, "z", ""]]).tex + "}{z - w}\\,dz$ とおく（反時計回り）。$" + (d ? "g'" : "g") + "(" + G(a[0], a[1]).tex + ")$ を求めよ。", S([[-2 * x.im, 1, "\\pi", "pi"], [2 * x.re, 1, "\\pi i", "pi*i"]]),
      "コーシーの積分表示より $g(w) = 2\\pi i(" + S([[p, 1, "w^2", ""], [q, 1, "w", ""]]).tex + ")$。" + (d ? "これを $w$ で微分する。" : "") + "$w = " + G(a[0], a[1]).tex + "$ を代入する。",
      function (v) { return eq(v[0](), integ(function (z) { return K.div(K.add(K.mul(K.k(p, z), z), K.k(q, z)), K.pw(K.sub(z, A0), d ? 2 : 1)); }, circ(0, 0, R), 20000), 1e-4); });
  });

  registerExam({
    format: "answer",
    title: "複素解析学",
    testCount: 10,
    practiceCount: 5,
    extraKeys: [["$z$", "z"], ["$n$", "n"], ["$v$", "v"], ["$\\pi i$", "pi*i"], ["$e^{i\\square}$", "e^(i*(|))"]],
    questions: questions,
    _complex: true
  });
})();

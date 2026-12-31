// 物理学 ／ 電磁気学（静磁場）
// 講義「物理学Ⅱ 静磁場①〜③」（電流と抵抗・直線電流の磁場・アンペール力とローレンツ力・ビオ・サバールの法則・
// アンペールの法則とその応用）をもとに作った練習問題。過去問ではなくオリジナルの類題で、解くたびに数値や条件が変わる。
// 提出するレポートの課題そのものは入れず、同じ考え方を使う別の問題にしている。
// 文字式の答えは「同じ式かどうか」で判定する（μ0 は μ0・μ₀ のどちらで書いてもよい）。
// 数値の答えは相対誤差 5% まで正解にする（有効数字 2 桁を想定）。
// _verify は検算用（電流を細かく分けて足し合わせるなど、別の方法で答えを確かめる）。画面には出ない。
//   数値の答え → _verify(数値)、文字式の答え → _verify(文字に値を入れて計算する関数)
(function () {
  "use strict";

  // ---------- 道具 ----------
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function frac(p, q) {
    const g = gcd(p, q); p /= g; q /= g;
    if (q === 1) return { tex: String(p), str: String(p) };
    return { tex: "\\frac{" + p + "}{" + q + "}", str: "(" + p + "/" + q + ")" };
  }
  // 係数 p/q（約分する）× 文字の分数。例: sf(2, 4, "\\mu_0 I", "\\pi R", "μ0*I", "pi*R") → μ0 I / (2πR)
  function sf(p, q, nt, dt, ns, ds) {
    if (p === 0) return { tex: "0", str: "0" };
    const neg = p < 0, g = gcd(p, q); p = Math.abs(p) / g; q /= g;
    const num = (p === 1 ? "" : p) + nt, den = (q === 1 ? "" : q) + (dt || "");
    return {
      tex: (neg ? "-" : "") + (den ? "\\frac{" + num + "}{" + den + "}" : num),
      str: (neg ? "-" : "") + p + "*" + ns + "/(" + q + (ds ? "*" + ds : "") + ")"
    };
  }
  function sci(x) {
    if (x === 0) return { tex: "0", str: "0" };
    let n = Math.floor(Math.log10(Math.abs(x)));
    let m = Math.round(x / Math.pow(10, n) * 10) / 10;
    if (Math.abs(m) >= 10) { m /= 10; n++; }
    const ms = m.toFixed(1);
    if (n === 0) return { tex: ms, str: ms };
    return { tex: ms + "\\times 10^{" + n + "}", str: ms + "e" + n };
  }
  function q(text, ans, expl, extra) {
    return Object.assign({ text: text, answer: ans.str, answerDisplay: "$" + ans.tex + "$", explanation: expl }, extra || {});
  }
  function num(verify) { return { tolerance: 0.05, relative: true, _verify: verify }; }
  function sym(verify) { return { _verify: verify }; }
  // 選択式（opts[0] が正解）
  function choice(r, text, opts, expl, extra) {
    const order = opts.map(function (_, i) { return i; });
    for (let i = order.length - 1; i > 0; i--) { const j = r.int(0, i); const t = order[i]; order[i] = order[j]; order[j] = t; }
    const labels = ["a", "b", "c", "d", "e", "f"], k = order.indexOf(0);
    return Object.assign({
      text: text, choices: order.map(function (i) { return opts[i]; }), match: "set",
      answer: labels[k], answerDisplay: labels[k] + "（" + opts[0] + "）", explanation: expl
    }, extra || {});
  }
  function c1(n) { return n === 1 ? "" : String(n); }          // 係数 1 は書かない
  function root3(n) { return n === 2 ? "2\\sqrt{2}" : n === 4 ? "8" : n === 9 ? "27" : n + "\\sqrt{" + n + "}"; } // n^{3/2}
  const MU = "$\\mu_0 = 4\\pi\\times 10^{-7}\\ \\mathrm{N/A^2}$ とする。";
  const SYM = "（答えは文字式で。$\\mu_0$ はそのまま使ってよい）";
  const N2 = "を有効数字 2 桁で求めよ。";

  // ---------- 検算の道具 ----------
  const M0 = 4e-7 * Math.PI;
  const V = { I: 3.7, R: 0.13, a: 0.07, b: 0.19, d: 0.11, r: 0.05, j: 41, k: 530, m: 2.3e-3, q: 1.7e-4, v: 61, B: 0.29, V: 83, N: 240, z: 0.17, L: 0.6 };
  function rel(a, b, t) { return Math.abs(a - b) <= (t || 1e-6) * Math.max(Math.abs(a), Math.abs(b)) + 1e-18; }
  function simpson(f, a, b) { const n = 2000, h = (b - a) / n; let s = f(a) + f(b); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h); return s * h / 3; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  // 点 (x0,y0) を通る +z 向きの直線電流 I が (x,y) につくる磁場
  function wire(I, x0, y0, x, y) { const dx = x - x0, dy = y - y0, c = M0 * I / (2 * Math.PI * (dx * dx + dy * dy)); return [-c * dy, c * dx]; }
  function sumV(list) { return list.reduce(function (s, v) { return s.map(function (x, i) { return x + v[i]; }); }); }
  function norm(v) { return Math.sqrt(v.reduce(function (s, x) { return s + x * x; }, 0)); }
  // ビオ・サバールの法則を曲線 path(t)（t: 0→1）に沿って数値で足し合わせる
  function biot(I, path, P, n) {
    n = n || 4000; let B = [0, 0, 0], p = path(0);
    for (let i = 1; i <= n; i++) {
      const u = path(i / n), m = path((i - 0.5) / n), dl = [u[0] - p[0], u[1] - p[1], u[2] - p[2]];
      const s = [P[0] - m[0], P[1] - m[1], P[2] - m[2]], d = norm(s), x = cross(dl, s), c = M0 * I / (4 * Math.PI * d * d * d);
      B = [B[0] + c * x[0], B[1] + c * x[1], B[2] + c * x[2]]; p = u;
    }
    return B;
  }
  function ring(R, z0) { return function (t) { return [R * Math.cos(2 * Math.PI * t), R * Math.sin(2 * Math.PI * t), z0 || 0]; }; }

  const questions = [];
  function A(cat, type, gen) { questions.push({ category: cat, type: type, generate: gen }); }

  // ===================== 電流と抵抗 =====================
  const C1 = "電流と抵抗";
  A(C1, "電流の定義", function (r) {
    const a = r.int(1, 5), b = r.int(1, 9), t = r.int(1, 5), I = 2 * a * t + b;
    if (r.int(0, 1)) return q("導線の断面を時刻 $t$ [s] までに通過した電気量が $Q(t) = " + c1(a) + "t^2 + " + c1(b) + "t$ [C] で表される。$t = " + t + "\\ \\mathrm{s}$ での電流 [A] を求めよ。",
      { tex: String(I), str: String(I) }, "電流は $I(t) = \\dfrac{dQ}{dt} = " + 2 * a + "t + " + b + "$。",
      sym(function (g) { const Q = function (s) { return a * s * s + b * s; }; return rel(g(), (Q(t + 1e-4) - Q(t - 1e-4)) / 2e-4); }));
    const q0 = a * t * t + b * t;
    return q("導線に流れる電流が $I(t) = " + 2 * a + "t + " + b + "$ [A]（$t$ は秒）で変化する。$t = 0$ から $t = " + t + "\\ \\mathrm{s}$ までに断面を通過する電気量 [C] を求めよ。",
      { tex: String(q0), str: String(q0) }, "$I = \\dfrac{dQ}{dt}$ なので $Q = \\int_0^{" + t + "} I\\,dt = \\left[" + c1(a) + "t^2 + " + c1(b) + "t\\right]_0^{" + t + "}$。",
      sym(function (g) { return rel(g(), simpson(function (s) { return 2 * a * s + b; }, 0, t)); }));
  });
  A(C1, "電子の平均の速さ", function (r) {
    const I = r.int(1, 9), S = r.pick([0.5, 1, 2, 3]), v = I / (1.6e-19 * 8.5e28 * S * 1e-6);
    return q("断面積 $" + S + "\\ \\mathrm{mm^2}$ の銅線に $" + I + "\\ \\mathrm{A}$ の電流が流れている。自由電子の数密度を $n = 8.5\\times 10^{28}\\ \\mathrm{m^{-3}}$、電気素量を $1.6\\times 10^{-19}\\ \\mathrm{C}$ として、電子の平均の速さ [m/s] " + N2,
      sci(v), "電流の大きさは $I = en\\bar{v}S$ なので $\\bar{v} = \\dfrac{I}{enS}$。$1\\ \\mathrm{mm^2} = 10^{-6}\\ \\mathrm{m^2}$。電子の流れは意外なほど遅い。",
      num(function (x) { return rel(8.5e28 * S * 1e-6 * x * 1.6e-19, I, 0.05); }));
  });
  A(C1, "斜めの面を貫く電流", function (r) {
    const j = r.pick([2, 4, 6, 8, 10]), S = r.int(1, 5), th = r.pick([0, 30, 45, 60, 90]);
    const co = { 0: [j * S, ""], 30: [j * S / 2, "\\sqrt{3}"], 45: [j * S / 2, "\\sqrt{2}"], 60: [j * S / 2, ""], 90: [0, ""] }[th];
    const rt = co[1] ? "*sqrt(" + (th === 30 ? 3 : 2) + ")" : "";
    return q("大きさ $j = " + j + "\\ \\mathrm{A/m^2}$ の一様な電流密度の中に、面積 $" + S + "\\ \\mathrm{m^2}$ の平面がある。平面の法線と電流密度のなす角が $" + th + "^\\circ$ のとき、平面を貫く電流 [A] を求めよ（根号はそのままでよい）。",
      { tex: co[1] && co[0] === 1 ? co[1] : co[0] + co[1], str: co[0] + rt }, "$I = \\int \\boldsymbol{j}\\cdot\\boldsymbol{n}\\,dS = jS\\cos\\theta$。" + (th === 90 ? "電流が面に平行なので、面を貫かない。" : "電場の中の面を貫く電気力線と同じ計算。"),
      sym(function (g) { return Math.abs(g() - j * S * Math.cos(th * Math.PI / 180)) < 1e-9; }));
  });
  A(C1, "抵抗は何倍になるか", function (r) {
    const n = r.int(2, 5), m = r.int(2, 4);
    if (r.int(0, 1)) return q("一様な導線を、体積を変えずに引きのばして長さを $" + n + "$ 倍にした。抵抗はもとの何倍になるか。",
      frac(n * n, 1), "体積が一定なので断面積は $\\dfrac{1}{" + n + "}$ 倍。$R = \\rho\\dfrac{L}{S}$ より $" + n + "\\times " + n + "$ 倍。",
      sym(function (g) { return rel(g(), (n / (1 / n))); }));
    return q("同じ材質で、長さが $" + n + "$ 倍、直径が $" + m + "$ 倍の導線の抵抗は、もとの導線の何倍か。",
      frac(n, m * m), "断面積は直径の 2 乗に比例して $" + m * m + "$ 倍。$R = \\rho\\dfrac{L}{S}$ より $\\dfrac{" + n + "}{" + m * m + "}$ 倍。抵抗率 $\\rho$ は形によらない。",
      sym(function (g) { return rel(g(), n / (Math.PI * m * m / 4) * (Math.PI / 4)); }));
  });
  A(C1, "抵抗率・電力量の計算", function (r) {
    if (r.int(0, 1)) {
      const L = r.pick([10, 20, 50, 100]), S = r.pick([0.5, 1, 2, 4]), R = 1.7e-8 * L / (S * 1e-6);
      return q("抵抗率 $1.7\\times10^{-8}\\ \\mathrm{\\Omega\\,m}$ の銅でできた、長さ $" + L + "\\ \\mathrm{m}$、断面積 $" + S + "\\ \\mathrm{mm^2}$ の導線の抵抗 [Ω] " + N2,
        sci(R), "$\\rho = R\\dfrac{S}{L}$ より $R = \\rho\\dfrac{L}{S}$。$1\\ \\mathrm{mm^2} = 10^{-6}\\ \\mathrm{m^2}$。", num(function (x) { return rel(x * S * 1e-6 / L, 1.7e-8, 0.05); }));
    }
    const R = r.pick([5, 10, 20, 50]), V0 = r.pick([10, 20, 50, 100]), t = r.pick([1, 2, 5, 10]), W = V0 * V0 / R * t * 60;
    return q("$" + R + "\\ \\mathrm{\\Omega}$ の抵抗に $" + V0 + "\\ \\mathrm{V}$ の電圧を $" + t + "$ 分間かけた。この間に発生する熱 [J] を求めよ。",
      { tex: String(W), str: String(W) }, "オームの法則より $I = \\dfrac{V}{R}$。電力量は $W = VIt$ で、$t$ は秒に直す（$" + t * 60 + "\\ \\mathrm{s}$）。",
      sym(function (g) { const I = V0 / R; return rel(g(), I * I * R * t * 60); }));
  });

  // ===================== 直線電流がつくる磁場 =====================
  const C2 = "直線電流と磁場";
  A(C2, "直線電流の磁束密度", function (r) {
    const I = r.pick([1, 2, 3, 5, 10, 20]), d = r.pick([1, 2, 4, 5, 10, 20]);
    return q("十分長い直線導線に $" + I + "\\ \\mathrm{A}$ の電流が流れている。導線から $" + d + "\\ \\mathrm{cm}$ 離れた点の磁束密度の大きさ [T] " + N2 + MU,
      sci(M0 * I / (2 * Math.PI * d / 100)), "$B = \\dfrac{\\mu_0 I}{2\\pi r} = \\dfrac{2\\times10^{-7}\\times " + I + "}{" + d / 100 + "}$。",
      num(function (x) { const D = d / 100, L = 400 * D; return rel(x, norm(biot(I, function (t) { return [0, 0, D * Math.tan((t - 0.5) * 2 * Math.atan(L / D))]; }, [D, 0, 0])), 0.05); }));
  });
  A(C2, "平行な直線電流の間の力", function (r) {
    const a = r.pick([1, 2, 5, 10, 20, 50]), b = r.pick([1, 2, 5, 10, 20, 50]), d = r.pick([2, 5, 10, 20]);
    return q("$" + d + "\\ \\mathrm{cm}$ 離れた 2 本の平行な長い導線に、$" + a + "\\ \\mathrm{A}$ と $" + b + "\\ \\mathrm{A}$ の電流が流れている。導線 $1\\ \\mathrm{m}$ あたりにはたらく力の大きさ [N] " + N2 + MU,
      sci(M0 * a * b / (2 * Math.PI * d / 100)), "$F = \\dfrac{\\mu_0}{2\\pi}\\dfrac{I_1 I_2}{r}$。一方がつくる磁場 $B_1 = \\dfrac{\\mu_0 I_1}{2\\pi r}$ の中で、もう一方が $I_2 B_1$ の力を受けると考えればよい。",
      num(function (x) { return rel(x, b * norm(wire(a, 0, 0, d / 100, 0)), 0.05); }));
  });
  A(C2, "引力か斥力か", function (r) {
    const same = r.int(0, 1) === 1, n = r.int(2, 4), m = r.int(2, 4), u = r.int(0, 1) === 1, k = u ? [n * m, 1] : [1, n];
    const kt = k[1] === 1 ? k[0] + " 倍" : k[1] + " 分の 1", kind = same ? "引力" : "斥力", anti = same ? "斥力" : "引力";
    const wrong = u ? (n * m === n + m ? n * m * 2 : n + m) + " 倍" : n * n + " 分の 1";
    return choice(r, "2 本の平行な長い導線に、" + (same ? "同じ向き" : "互いに逆向き") + "の電流が流れている。" + (u ? "電流をそれぞれ " + n + " 倍、" + m + " 倍にした" : "間隔を " + n + " 倍にした") + "とき、単位長さあたりの力の種類と大きさはどうなるか。",
      [kind + "で、大きさは " + kt, anti + "で、大きさは " + kt, kind + "で、大きさは " + wrong, anti + "で、大きさは " + wrong],
      "$F = \\dfrac{\\mu_0 I_1 I_2}{2\\pi r}$。電流の積に比例し、距離に反比例する。電流が同じ向きなら引力、逆向きなら斥力（電荷とは逆の関係に見えるので注意）。",
      { _verify: function () { const f = function (i1, i2, d) { return i2 * wire(i1, 0, 0, d, 0)[1]; }; // +z 向き電流 i2 が受ける力の x 成分は -i2 By
        const s = same ? 1 : -1, F0 = -f(1, s, 1), F1 = u ? -f(n, s * m, 1) : -f(1, s, n); return (F0 < 0) === same && rel(F1 / F0, k[0] / k[1]); } });
  });
  A(C2, "磁場の向き（右ねじの法則）", function (r) {
    const D = [["+x", [1, 0, 0]], ["-x", [-1, 0, 0]], ["+y", [0, 1, 0]], ["-y", [0, -1, 0]], ["+z", [0, 0, 1]], ["-z", [0, 0, -1]]];
    const i = r.pick(D); let p; do { p = r.pick(D); } while (cross(i[1], p[1]).every(function (x) { return x === 0; }));
    const b = cross(i[1], p[1]), ok = D.filter(function (d) { return d[1].join() === b.map(function (x) { return x + 0; }).join(); })[0][0];
    const names = [ok].concat(D.map(function (d) { return d[0]; }).filter(function (x) { return x !== ok; }));
    return choice(r, "右手系の座標で、原点を通る長い直線導線に $" + i[0] + "$ 向きの電流が流れている。$" + p[0][1] + "$ 軸の" + (p[0][0] === "+" ? "正" : "負") + "の部分にある点での磁場の向きはどれか。",
      names.map(function (x) { return x + " 向き"; }),
      "右ねじを電流の向き（$" + i[0] + "$）に進めるときに回す向きが磁場の向き。式では $\\boldsymbol{I}\\times\\boldsymbol{r}$ の向きになる。",
      { _verify: function () { const B = biot(1, function (t) { const s = (t - 0.5) * 40; return i[1].map(function (x) { return x * s; }); }, p[1]); const k = B.map(function (x) { return Math.abs(x) < 1e-12 ? 0 : Math.sign(x); });
        return D.filter(function (d) { return d[1].join() === k.join(); })[0][0] === ok; } });
  });
  A(C2, "2 本の直線電流の中点の磁場", function (r) {
    const m = r.int(1, 4), n = r.int(1, 4), same = r.int(0, 1) === 1, c = same ? Math.abs(m - n) : m + n;
    return q("距離 $d$ 離れた 2 本の平行な長い導線に、大きさ $" + c1(m) + "I$ と $" + c1(n) + "I$ の電流が" + (same ? "同じ" : "逆") + "向きに流れている。2 本のちょうど中間の点での磁束密度の大きさを求めよ。" + SYM,
      sf(c, 1, "\\mu_0 I", "\\pi d", "μ0*I", "pi*d"), "中間の点では、同じ向きの電流がつくる磁場は互いに逆向き、逆向きの電流なら同じ向き。それぞれ $\\dfrac{\\mu_0 I_i}{2\\pi (d/2)} = \\dfrac{\\mu_0 I_i}{\\pi d}$ を" + (same ? "引く。" : "足す。"),
      sym(function (g) { return rel(g(), norm(sumV([wire(m * V.I, 0, 0, V.d / 2, 0), wire((same ? n : -n) * V.I, V.d, 0, V.d / 2, 0)]))); }));
  });
  A(C2, "磁場が 0 になる位置", function (r) {
    const n = r.int(2, 5), same = r.int(0, 1) === 1, f = same ? frac(1, n + 1) : frac(1, n - 1);
    return q("$z$ 軸に平行な 2 本の長い導線が $x = 0$ と $x = d$ を通り、それぞれ $I$ と $" + n + "I$ の電流が" + (same ? "同じ" : "逆") + "向きに流れている（$d > 0$）。$x$ 軸上で磁場が 0 になる位置 $x$ を $d$ で表せ。",
      { tex: (same ? "" : "-") + (f.tex === "1" ? "" : f.tex) + "d", str: (same ? "" : "-") + f.str + "*d" },
      same ? "同じ向きの電流では、2 本の間で磁場が逆向きになる。$\\dfrac{I}{x} = \\dfrac{" + n + "I}{d - x}$ を解く。" : "逆向きの電流では、2 本の外側で磁場が逆向きになる。弱い電流の側（$x < 0$）で $\\dfrac{I}{|x|} = \\dfrac{" + n + "I}{d + |x|}$ を解く。",
      sym(function (g) { const x = g(), a = wire(1, 0, 0, x, 0), b = wire(same ? n : -n, V.d, 0, x, 0); return norm(sumV([a, b])) < 1e-9 * norm(a); }));
  });
  A(C2, "直角に合成する磁場", function (r) {
    const p = r.pick([[1, 1], [3, 4], [4, 3], [1, 2], [2, 1], [5, 12], [1, 3]]), s = p[0] * p[0] + p[1] * p[1], h = Math.sqrt(s), whole = h === Math.round(h);
    const ct = whole ? String(h) : "\\sqrt{" + s + "}", cs = whole ? String(h) : "sqrt(" + s + ")";
    return q("$z$ 軸に平行な 2 本の長い導線が、$xy$ 平面の点 $(a, 0)$ と $(0, a)$ を通り、それぞれ $" + c1(p[0]) + "I$ と $" + c1(p[1]) + "I$ の電流が $+z$ 向きに流れている。原点での磁束密度の大きさを求めよ。" + SYM,
      { tex: "\\frac{" + ct + "\\,\\mu_0 I}{2\\pi a}", str: cs + "*μ0*I/(2*pi*a)" },
      "$(a,0)$ の電流は原点に $y$ 方向、$(0,a)$ の電流は $x$ 方向の磁場をつくる。直角なので $\\sqrt{" + p[0] + "^2 + " + p[1] + "^2}\\times\\dfrac{\\mu_0 I}{2\\pi a}$。",
      sym(function (g) { return rel(g(), norm(sumV([wire(p[0] * V.I, V.a, 0, 0, 0), wire(p[1] * V.I, 0, V.a, 0, 0)]))); }));
  });

  // ===================== アンペール力とローレンツ力 =====================
  const C3 = "アンペール力とローレンツ力";
  A(C3, "電流が磁場から受ける力", function (r) {
    const I = r.int(1, 9), l = r.pick([10, 20, 30, 50]), B = r.pick([0.1, 0.2, 0.4, 0.5]), th = r.pick([30, 45, 60, 90]);
    return q("磁束密度 $" + B + "\\ \\mathrm{T}$ の一様な磁場中に、長さ $" + l + "\\ \\mathrm{cm}$ の直線導線を磁場と $" + th + "^\\circ$ の角をなすように置き、$" + I + "\\ \\mathrm{A}$ の電流を流した。導線が受ける力の大きさ [N] " + N2,
      sci(I * l / 100 * B * Math.sin(th * Math.PI / 180)), "アンペール力 $\\boldsymbol{F} = I\\boldsymbol{l}\\times\\boldsymbol{B}$ の大きさは $F = IlB\\sin\\theta$。",
      num(function (x) { const t = th * Math.PI / 180; return rel(x, norm(cross([I * l / 100 * Math.cos(t), I * l / 100 * Math.sin(t), 0], [B, 0, 0])), 0.05); }));
  });
  A(C3, "ローレンツ力の向き", function (r) {
    const D = [["右", [1, 0, 0]], ["左", [-1, 0, 0]], ["上", [0, 1, 0]], ["下", [0, -1, 0]], ["紙面の裏から表", [0, 0, 1]], ["紙面の表から裏", [0, 0, -1]]];
    const pos = r.int(0, 1) === 1, v = r.pick(D); let b; do { b = r.pick(D); } while (cross(v[1], b[1]).every(function (x) { return x === 0; }));
    const F = cross(v[1], b[1]).map(function (x) { return (pos ? x : -x) + 0; });
    const ok = D.filter(function (d) { return d[1].join() === F.join(); })[0][0];
    return choice(r, (pos ? "陽子（正の電荷）" : "電子（負の電荷）") + "が一様な磁場中を運動している。紙面を正面から見て、速度は「" + v[0] + "」向き、磁場は「" + b[0] + "」向きである。粒子が受けるローレンツ力の向きはどれか。",
      [ok].concat(D.map(function (d) { return d[0]; }).filter(function (x) { return x !== ok; })),
      "$\\boldsymbol{F} = q\\boldsymbol{v}\\times\\boldsymbol{B}$。まず $\\boldsymbol{v}\\times\\boldsymbol{B}$ の向きを求め" + (pos ? "る。電荷が正なので、そのままの向き。" : "、電荷が負なので逆向きにする。"),
      { _verify: function () { const o = D.filter(function (d) { return d[0] === ok; })[0][1], dot = function (a, c) { return a[0] * c[0] + a[1] * c[1] + a[2] * c[2]; };
        // 力は v, B に垂直で、(v, B, F/q) が右手系になる（行列式が正）
        const w = o.map(function (x) { return pos ? x : -x; }); return dot(o, v[1]) === 0 && dot(o, b[1]) === 0 && dot(v[1], cross(b[1], w)) === 1; } });
  });
  A(C3, "ローレンツ力の成分", function (r) {
    const v = [r.int(-4, 4), r.int(-4, 4), r.int(-4, 4)], B = [r.int(-3, 3), r.int(-3, 3), r.int(-3, 3)], qv = r.pick([-2, -1, 1, 2, 3]), i = r.int(0, 2);
    const F = qv * cross(v, B)[i] + 0, ax = ["x", "y", "z"], j = (i + 1) % 3, k = (i + 2) % 3;
    return q("電荷 $q = " + qv + "\\ \\mathrm{C}$ の粒子が、速度 $\\boldsymbol{v} = (" + v.join(", ") + ")\\ \\mathrm{m/s}$ で磁束密度 $\\boldsymbol{B} = (" + B.join(", ") + ")\\ \\mathrm{T}$ の磁場中を運動している。ローレンツ力の $" + ax[i] + "$ 成分 [N] を求めよ。",
      { tex: String(F), str: String(F) }, "$\\boldsymbol{F} = q\\boldsymbol{v}\\times\\boldsymbol{B}$ より $F_" + ax[i] + " = q(v_" + ax[j] + "B_" + ax[k] + " - v_" + ax[k] + "B_" + ax[j] + ")$。",
      sym(function (g) { return g() === qv * (v[j] * B[k] - v[k] * B[j]); }));
  });
  A(C3, "サイクロトロン運動（文字式）", function (r) {
    const m = r.int(1, 4), n = r.int(1, 3), k = r.int(0, 2), Mt = c1(m) + "m", Qt = c1(n) + "q";
    const what = ["円運動の半径（ラーモア半径）", "円運動の周期", "角振動数（サイクロトロン角振動数）"][k];
    const ans = [sf(m, n, "mv", "qB", "m*v", "q*B"), sf(2 * m, n, "\\pi m", "qB", "pi*m", "q*B"), sf(n, m, "qB", "m", "q*B", "m")][k];
    return q("質量 $" + Mt + "$、電荷 $" + Qt + "$（$q > 0$）の粒子が、磁束密度 $B$ の一様な磁場に垂直に速さ $v$ で入射した。" + what + "を求めよ。答えに使う文字は $m, q, v, B$ とする。",
      ans, "ローレンツ力が向心力になる。質量 $M$、電荷 $Q$ なら $M\\dfrac{v^2}{r} = QvB$ より $r = \\dfrac{Mv}{QB}$、$\\omega = \\dfrac{QB}{M}$、$T = \\dfrac{2\\pi M}{QB}$。周期は速さによらない。",
      sym(function (g) { const M = m * V.m, Q = n * V.q, rr = M * V.v * V.v / (Q * V.v * V.B); return rel(g(), [rr, 2 * Math.PI * rr / V.v, V.v / rr][k]); }));
  });
  A(C3, "サイクロトロン運動（数値）", function (r) {
    const e = r.int(0, 1) === 1, m = e ? 9.1e-31 : 1.7e-27, B = r.pick([0.01, 0.02, 0.05, 0.1, 0.5]), a = r.int(1, 9), v = a * (e ? 1e6 : 1e5);
    return q((e ? "電子（質量 $9.1\\times10^{-31}\\ \\mathrm{kg}$）" : "陽子（質量 $1.7\\times10^{-27}\\ \\mathrm{kg}$）") + "が、磁束密度 $" + B + "\\ \\mathrm{T}$ の一様な磁場に垂直に、速さ $" + a + "\\times10^{" + (e ? 6 : 5) + "}\\ \\mathrm{m/s}$ で入射した。円運動の半径 [m] " + N2 + "電気素量は $1.6\\times10^{-19}\\ \\mathrm{C}$ とする。",
      sci(m * v / (1.6e-19 * B)), "$m\\dfrac{v^2}{r} = evB$ より $r = \\dfrac{mv}{eB}$。", num(function (x) { return rel(m * v * v / x, 1.6e-19 * v * B, 0.05); }));
  });
  A(C3, "サイクロトロン運動の位置", function (r) {
    const k = r.pick([1, 2, 3]), comp = r.int(0, 1), x = [0, 1, 0, -1][k], y = [0, -1, -2, -1][k], c = comp ? y : x;
    return q("質量 $m$、電荷 $q$（$q > 0$）の粒子が、$+z$ 向きの一様な磁場（磁束密度 $B$）の中で、時刻 0 に原点から $+x$ 向きに速さ $v$ で動きはじめた。円運動の周期の $" + ["", "\\dfrac{1}{4}", "\\dfrac{1}{2}", "\\dfrac{3}{4}"][k] + "$ だけ時間がたったときの $" + (comp ? "y" : "x") + "$ 座標を求めよ。",
      sf(c, 1, "mv", "qB", "m*v", "q*B"), "$\\omega_0 = \\dfrac{qB}{m}$ として $x = \\dfrac{v}{\\omega_0}\\sin\\omega_0 t$、$y = \\dfrac{v}{\\omega_0}(\\cos\\omega_0 t - 1)$。中心 $\\left(0, -\\dfrac{mv}{qB}\\right)$ のまわりを時計回りに回る。",
      sym(function (g) { // 運動方程式を細かい時間で解く（ルンゲ・クッタ）
        const w = V.q * V.B / V.m, N = 4000, h = 2 * Math.PI / w * k / 4 / N; let s = [0, 0, V.v, 0];
        const f = function (u) { return [u[2], u[3], w * u[3], -w * u[2]]; }, add = function (u, d, c0) { return u.map(function (e, i) { return e + c0 * d[i]; }); };
        for (let i = 0; i < N; i++) { const a = f(s), b = f(add(s, a, h / 2)), c0 = f(add(s, b, h / 2)), d = f(add(s, c0, h)); s = s.map(function (e, i2) { return e + h / 6 * (a[i2] + 2 * b[i2] + 2 * c0[i2] + d[i2]); }); }
        return Math.abs(g() - s[comp]) < 1e-6 * V.v / w; }));
  });
  A(C3, "速度選別器", function (r) {
    const E = r.int(1, 9), B = r.pick([0.1, 0.2, 0.3, 0.5]);
    return q("互いに垂直な一様な電場（$" + E + "\\times10^{4}\\ \\mathrm{V/m}$）と磁場（$" + B + "\\ \\mathrm{T}$）がある。両方に垂直に入射した荷電粒子が、曲がらずに直進した。粒子の速さ [m/s] " + N2,
      sci(E * 1e4 / B), "$\\boldsymbol{F} = q(\\boldsymbol{E} + \\boldsymbol{v}\\times\\boldsymbol{B}) = 0$ なので $qE = qvB$、$v = \\dfrac{E}{B}$。電荷や質量にはよらない。",
      num(function (x) { return rel(x * B, E * 1e4, 0.05); }));
  });

  // ===================== ビオ・サバールの法則 =====================
  const C4 = "ビオ・サバールの法則";
  A(C4, "円弧の電流が中心につくる磁場", function (r) {
    const f = r.pick([[1, 1, "円", 360], [1, 2, "半円", 180], [1, 4, "四分円", 90], [3, 4, "中心角 $270^\\circ$ の円弧", 270], [1, 3, "中心角 $120^\\circ$ の円弧", 120], [1, 6, "中心角 $60^\\circ$ の円弧", 60]]);
    return q("半径 $R$ の" + f[2] + "の形をした導線に電流 $I$ が流れている。この導線が円の中心につくる磁束密度の大きさを求めよ" + (f[1] === 1 ? "。" : "（円弧の部分だけを考える）。") + SYM,
      sf(f[0], 2 * f[1], "\\mu_0 I", "R", "μ0*I", "R"), "どの電流素片も中心までの距離が $R$ で、$d\\boldsymbol{l}$ と垂直。$B = \\dfrac{\\mu_0 I}{4\\pi R^2}\\times(\\text{弧の長さ})$ で、弧の長さは $2\\pi R\\times\\dfrac{" + f[3] + "}{360}$。",
      sym(function (g) { return rel(g(), norm(biot(V.I, function (t) { return ring(V.R)(t * f[0] / f[1]); }, [0, 0, 0])), 1e-5); }));
  });
  A(C4, "円電流の中心軸上の磁場", function (r) {
    const z = r.pick([["R", 1, 2], ["2R", 2, 5], ["3R", 3, 10], ["\\sqrt{3}R", Math.sqrt(3), 4], ["2\\sqrt{2}R", Math.sqrt(8), 9]]);
    const c = z[2] === 4 ? "16" : z[2] === 9 ? "54" : z[2] === 2 ? "4\\sqrt{2}" : 2 * z[2] + "\\sqrt{" + z[2] + "}";
    return q("半径 $R$ の円形導線に電流 $I$ が流れている。中心軸上で、円の中心から $" + z[0] + "$ 離れた点の磁束密度の大きさを $I, R$ で表せ。" + SYM,
      { tex: "\\frac{\\mu_0 I}{" + c + "\\,R}", str: "μ0*I/(2*R*" + z[2] + "^(3/2))" }, "$B(z) = \\dfrac{\\mu_0 I R^2}{2(R^2 + z^2)^{3/2}}$ に $z = " + z[0] + "$ を代入。軸に垂直な成分は、向かい合う電流素片どうしで打ち消し合う。",
      sym(function (g) { return rel(g(), norm(biot(V.I, ring(V.R), [0, 0, z[1] * V.R])), 1e-5); }));
  });
  A(C4, "N 回巻き円形コイル（数値）", function (r) {
    const N = r.pick([10, 20, 50, 100]), I = r.pick([0.5, 1, 2, 3]), R = r.pick([2, 5, 10, 20]);
    return q("半径 $" + R + "\\ \\mathrm{cm}$、$" + N + "$ 回巻きの薄い円形コイルに $" + I + "\\ \\mathrm{A}$ の電流を流した。コイルの中心での磁束密度の大きさ [T] " + N2 + MU,
      sci(M0 * N * I / (2 * R / 100)), "1 回巻きの円電流の中心では $\\dfrac{\\mu_0 I}{2R}$。$N$ 回巻きなら $N$ 倍。", num(function (x) { return rel(x, N * norm(biot(I, ring(R / 100), [0, 0, 0])), 0.05); }));
  });
  A(C4, "正多角形の回路の中心の磁場", function (r) {
    const k = r.pick([3, 4, 6]), nm = { 3: "正三角形", 4: "正方形", 6: "正六角形" }[k];
    const ans = { 3: { tex: "\\frac{9\\mu_0 I}{2\\pi a}", str: "9*μ0*I/(2*pi*a)" }, 4: { tex: "\\frac{2\\sqrt{2}\\,\\mu_0 I}{\\pi a}", str: "2*sqrt(2)*μ0*I/(pi*a)" }, 6: { tex: "\\frac{\\sqrt{3}\\,\\mu_0 I}{\\pi a}", str: "sqrt(3)*μ0*I/(pi*a)" } }[k];
    const h = { 3: "\\dfrac{a}{2\\sqrt{3}}", 4: "\\dfrac{a}{2}", 6: "\\dfrac{\\sqrt{3}a}{2}" }[k];
    return q("1 辺の長さ $a$ の" + nm + "の回路に電流 $I$ が流れている。中心での磁束密度の大きさを求めよ。必要なら、直線部分から距離 $h$ の点につくる磁場が $\\dfrac{\\mu_0 I}{4\\pi h}(\\sin\\theta_1 + \\sin\\theta_2)$（$\\theta_1, \\theta_2$ は垂線から両端を見込む角）であることを使ってよい。" + SYM,
      ans, "中心から辺までの距離は $h = " + h + "$、両端を見込む角はどちらも $" + 180 / k + "^\\circ$。1 辺の分 $\\dfrac{\\mu_0 I}{4\\pi h}\\cdot 2\\sin " + 180 / k + "^\\circ$ を $" + k + "$ 倍する（どの辺の磁場も同じ向き）。",
      sym(function (g) { const Rc = V.a / (2 * Math.sin(Math.PI / k)), P = function (i) { return [Rc * Math.cos(2 * Math.PI * i / k), Rc * Math.sin(2 * Math.PI * i / k), 0]; };
        return rel(g(), norm(biot(V.I, function (t) { const s = t * k, i = Math.min(Math.floor(s), k - 1), u = s - i, p = P(i), w = P(i + 1); return p.map(function (x, n) { return x + (w[n] - x) * u; }); }, [0, 0, 0], 1000 * k)), 1e-5); }));
  });
  A(C4, "磁気双極子（小さな円電流）", function (r) {
    const kind = r.int(0, 2), n = r.int(2, 5);
    if (kind === 0) { const N = r.pick([1, 10, 20]), I = r.int(1, 5), a = r.pick([1, 2, 5]);
      return q("半径 $" + a + "\\ \\mathrm{cm}$、$" + N + "$ 回巻きの円形コイルに $" + I + "\\ \\mathrm{A}$ の電流が流れている。磁気双極子モーメントの大きさ $m$ [A·m²] " + N2,
        sci(N * I * Math.PI * a * a * 1e-4), "$m = NIS$（$S = \\pi R^2$ は円の面積）。向きは円の面に垂直で、電流に対して右ねじの向き。",
        num(function (x) { return rel(x, N * I * simpson(function (s) { return 2 * Math.PI * s; }, 0, a / 100), 0.05); })); }
    if (kind === 1) return q("半径 $R$ の円電流 $I$ の中心軸上で、中心から $z$ だけ離れた点を考える。$z$ が $R$ より十分大きいとき（$z \\gg R$）、磁束密度の大きさを $I, R, z$ で表せ。" + SYM,
      { tex: "\\frac{\\mu_0 I R^2}{2z^3}", str: "μ0*I*R^2/(2*z^3)" }, "$B = \\dfrac{\\mu_0 I R^2}{2(R^2 + z^2)^{3/2}}$ で $R^2$ を無視すると分母は $2z^3$。$m = I\\pi R^2$ を使えば $\\dfrac{\\mu_0 m}{2\\pi z^3}$ で、電気双極子の軸上の電場 $\\dfrac{p}{2\\pi\\varepsilon_0 z^3}$ とよく似た形になる。",
      sym(function (g) { const z = V.R * 300; return rel(g({ z: z }), norm(biot(V.I, ring(V.R), [0, 0, z])), 1e-4); }));
    return q("小さな円電流から十分離れた中心軸上の点で、円電流からの距離を $" + n + "$ 倍にすると、磁束密度の大きさは何倍になるか。",
      frac(1, n * n * n), "十分離れた点では $B \\propto \\dfrac{1}{z^3}$（磁気双極子の磁場）。直線電流の $\\dfrac{1}{r}$ や電流素片の $\\dfrac{1}{r^2}$ より速く弱まる。",
      sym(function (g) { const f = function (z) { return norm(biot(1, ring(0.01), [0, 0, z])); }; return rel(g(), f(10 * n) / f(10), 1e-4); }));
  });

  // ===================== ガウスの法則・アンペールの法則 =====================
  const C5 = "磁場のガウスの法則・アンペールの法則";
  A(C5, "磁場に対するガウスの法則", function (r) {
    const th = r.pick([0, 60]);
    return q("磁束密度 $B$ の一様な磁場の中に、半径 $R$ の半球面を置いた。" + (th ? "底面の円の法線と磁場のなす角は $60^\\circ$ である。" : "底面の円は磁場に垂直である。") + "半球面（曲面の部分だけ）を貫く磁束の大きさを求めよ。",
      th ? { tex: "\\frac{\\pi R^2 B}{2}", str: "pi*R^2*B/2" } : { tex: "\\pi R^2 B", str: "pi*R^2*B" },
      "磁場に対するガウスの法則より、半球面と底面を合わせた閉曲面を貫く磁束は 0。入った磁束はすべて出ていくので、曲面を貫く磁束の大きさは底面の円を貫く磁束 $\\pi R^2 B" + (th ? "\\cos 60^\\circ" : "") + "$ に等しい。",
      sym(function (g) { // 半球面を細かく分けて B・n を足す（底面の法線が z、磁場は xz 平面内）
        const t0 = th * Math.PI / 180, b = [Math.sin(t0) * V.B, 0, Math.cos(t0) * V.B]; let s = 0; const N = 400;
        for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const t = (i + 0.5) * Math.PI / 2 / N, p = (k + 0.5) * 2 * Math.PI / N; s += (b[0] * Math.sin(t) * Math.cos(p) + b[2] * Math.cos(t)) * V.R * V.R * Math.sin(t) * (Math.PI / 2 / N) * (2 * Math.PI / N); }
        return rel(g(), s, 1e-4); }));
  });
  A(C5, "アンペールの法則（貫く電流の数え方）", function (r) {
    const n = r.int(3, 4), it = [], inside = []; let sum = 0;
    for (let i = 0; i < n; i++) { const m = r.int(1, 5), up = r.int(0, 1) === 1, ins = i === 0 ? true : i === n - 1 ? false : r.int(0, 1) === 1; if (ins) sum += up ? m : -m; it.push([m, up, ins]); if (ins) inside.push((up ? "+" : "-") + c1(m) + "I"); }
    return q("紙面上の閉曲線 $C$ を反時計回りに 1 周する。紙面に垂直な直線電流が次のように流れている。\n" + it.map(function (x, i) { return "・$" + c1(x[0]) + "I$：" + (x[1] ? "裏から表" : "表から裏") + "の向き、$C$ の" + (x[2] ? "内側" : "外側"); }).join("\n") +
      "\n$\\displaystyle\\oint_C \\boldsymbol{B}\\cdot d\\boldsymbol{s}$ を求めよ。" + SYM,
      sf(sum, 1, "\\mu_0 I", "", "μ0*I", ""), "反時計回りに対して右ねじの向き（裏から表）を正とし、$C$ の内側を貫く電流だけを足す：$" + inside.join("").replace(/^\+/, "") + "$。外側の電流は積分に寄与しない。",
      sym(function (g) { // 円周に沿って B・ds を数値で足す（内側・外側の適当な位置に電流を置く）
        let s = 0; const N = 6000;
        for (let i = 0; i < N; i++) { const t = 2 * Math.PI * (i + 0.5) / N, x = Math.cos(t), y = Math.sin(t); it.forEach(function (w, k) { const a = k * 1.7, d = w[2] ? 0.5 : 1.8, B = wire((w[1] ? 1 : -1) * w[0] * V.I, d * Math.cos(a), d * Math.sin(a), x, y); s += (-B[0] * y + B[1] * x) * 2 * Math.PI / N; }); }
        return Math.abs(g() - s) < 1e-9; }));
  });
  A(C5, "磁場の性質（選択）", function (r) {
    return r.pick([
      function () { return choice(r, "任意の閉曲面について、磁束密度の面積分 ∮B・n dS が必ず 0 になるのはなぜか。",
        ["N 極と S 極を切り離せず、磁荷が単独で存在しないから", "磁場がいつも面に平行だから", "閉曲面の中に電流が流れないから", "磁場の大きさがどこでも等しいから"], "磁石をどれだけ小さく分けても N 極と S 極は対で現れる（磁気モノポールは見つかっていない）。磁束線には始点も終点もなく、閉曲面に入った分だけ必ず出ていく。"); },
      function () { return choice(r, "静電場 E と静磁場 B を、閉曲線に沿って 1 周積分した値について正しいものはどれか。",
        ["E は必ず 0、B は貫く電流に比例する", "E も B も必ず 0", "E は貫く電荷に比例し、B は必ず 0", "E も B も貫く電流に比例する"], "静電場は渦なし $\\oint\\boldsymbol{E}\\cdot d\\boldsymbol{s} = 0$、静磁場は $\\oint\\boldsymbol{B}\\cdot d\\boldsymbol{s} = \\mu_0 I$。磁場は電流のまわりに渦をつくる。"); },
      function () { return choice(r, "アンペールの法則 ∮B・ds = μ₀I で、閉曲線 C を回る向きを逆にすると右辺はどうなるか。",
        ["符号が逆になる（−μ₀I）", "変わらない（μ₀I）", "0 になる", "2 倍になる（2μ₀I）"], "貫く電流の正の向きは「$C$ の向きに対して右ねじの向き」と決めるので、$C$ を逆に回ると電流の符号が変わる。左辺も $d\\boldsymbol{s}$ が逆向きになる。"); },
      function () { return choice(r, "閉曲線 C を貫く電流を求めるための曲面 S について正しいものはどれか。",
        ["C を縁とする曲面なら、どんな形でもよい", "必ず平面でなければならない", "必ず閉じた曲面でなければならない", "必ず円でなければならない"], "定常電流では、縁が同じならどの曲面でも貫く電流は同じ。計算では最も簡単な平面をとることが多い。"); },
      function () { return choice(r, "電流素片 I dl がつくる磁場について正しいものはどれか。",
        ["大きさは距離の 2 乗に反比例し、向きは dl と、素片から見た点の方向の両方に垂直", "大きさは距離に反比例し、向きは dl に平行", "大きさは距離の 2 乗に反比例し、向きは素片から遠ざかる向き", "大きさは距離の 3 乗に反比例し、向きは dl に平行"], "ビオ・サバールの法則 $d\\boldsymbol{B} = \\dfrac{\\mu_0}{4\\pi}\\dfrac{I\\,d\\boldsymbol{l}\\times(\\boldsymbol{r}-\\boldsymbol{r}')}{|\\boldsymbol{r}-\\boldsymbol{r}'|^3}$。分母は 3 乗だが分子に距離が 1 つあるので、大きさは 2 乗に反比例する。"); },
      function () { return choice(r, "静止している荷電粒子を、一様な磁場だけがある場所にそっと置いた。粒子はどうなるか。",
        ["力を受けず、静止したままである", "磁場の向きに加速される", "磁場に垂直な向きに加速される", "円運動を始める"], "ローレンツ力は $q\\boldsymbol{v}\\times\\boldsymbol{B}$ なので、$\\boldsymbol{v} = 0$ なら 0。また速度に垂直なので、磁場は粒子に仕事をしない。"); }
    ])();
  });

  // ===================== アンペールの法則の応用 =====================
  const C6 = "アンペールの法則の応用";
  A(C6, "円柱・円筒を流れる電流", function (r) {
    const n = r.int(2, 4), k = r.int(0, 3), pipe = k >= 2, ins = k % 2 === 0, at = ins ? "\\dfrac{R}{" + n + "}" : n + "R";
    const ans = ins ? (pipe ? { tex: "0", str: "0" } : sf(1, 2 * n, "\\mu_0 I", "\\pi R", "μ0*I", "pi*R")) : sf(1, 2 * n, "\\mu_0 I", "\\pi R", "μ0*I", "pi*R");
    return q("半径 $R$ の無限に長い" + (pipe ? "薄い円筒の表面" : "円柱の内部") + "を、全電流 $I$ が軸方向に一様に流れている。中心軸から距離 $" + at + "$ の点での磁束密度の大きさを $I, R$ で表せ。" + SYM,
      ans, "中心軸を中心とする半径 $r$ の円周を $C$ にとると $2\\pi r B = \\mu_0\\times(\\text{円の内側を貫く電流})$。" +
        (ins ? (pipe ? "円筒の内側には電流が流れていないので $B = 0$。" : "内側では貫く電流が $I\\dfrac{r^2}{R^2}$ なので $B = \\dfrac{\\mu_0 I r}{2\\pi R^2}$。") : "外側では全電流 $I$ が貫くので $B = \\dfrac{\\mu_0 I}{2\\pi r}$（直線電流と同じ）。"),
      sym(function (g) { // 断面を細い直線電流に分けて足し合わせる
        const P = ins ? V.R / n : n * V.R; let B = [0, 0]; const N = 720;
        if (pipe) { for (let i = 0; i < N; i++) { const t = 2 * Math.PI * (i + 0.5) / N; B = sumV([B, wire(V.I / N, V.R * Math.cos(t), V.R * Math.sin(t), P, 0)]); } }
        else { const M = 720; for (let u = 0; u < M; u++) { const s = V.R * (u + 0.5) / M, dI = V.I * 2 * s / (V.R * M) / N; if (Math.abs(s - P) < 1e-9) continue; for (let i = 0; i < N; i++) { const t = 2 * Math.PI * (i + 0.5) / N; B = sumV([B, wire(dI, s * Math.cos(t), s * Math.sin(t), P, 0)]); } } }
        return Math.abs(g() - norm(B)) < 4e-3 * M0 * V.I / (2 * Math.PI * V.R); }));
  });
  A(C6, "同軸ケーブルの磁場", function (r) {
    const k = r.int(0, 2), m = r.int(1, 3), n = r.int(1, 3), out = k === 2;
    const where = ["2 つの円筒の間（$a < r < b$）", "2 つの円筒の間（$a < r < b$）", "外側の円筒の外（$r > b$）"][k], c = out ? Math.abs(m - n) : m;
    return q("半径 $a$ の薄い円筒と、それを囲む半径 $b$ の同軸の薄い円筒に、それぞれ $" + c1(m) + "I$ と $" + c1(n) + "I$ の電流が互いに逆向きに一様に流れている（無限に長い）。" + where + "で、中心軸から距離 $r$ の点の磁束密度の大きさを求めよ。" + SYM,
      sf(c, 2, "\\mu_0 I", "\\pi r", "μ0*I", "pi*r"), "半径 $r$ の円周で $2\\pi r B = \\mu_0 I_{\\text{内}}$。" + (out ? "内側を貫く電流は両方の差になる" + (c === 0 ? "ので 0。同軸ケーブルが外に磁場をもらさない理由。" : "。") : "外側の円筒の電流は円周の内側を貫かないので、関係しない。"),
      sym(function (g) { const N = 720, P = out ? 0.4 : 0.12; let B = [0, 0]; for (let i = 0; i < N; i++) { const t = 2 * Math.PI * (i + 0.5) / N; B = sumV([B, wire(m * V.I / N, V.a * Math.cos(t), V.a * Math.sin(t), P, 0), wire(-n * V.I / N, V.b * Math.cos(t), V.b * Math.sin(t), P, 0)]); }
        return Math.abs(g({ r: P }) - norm(B)) < 1e-6 * M0 * V.I / P; }));
  });
  A(C6, "ソレノイドの磁場", function (r) {
    const N = r.pick([100, 200, 500, 1000]), L = r.pick([10, 20, 25, 50]), I = r.pick([0.5, 1, 2, 3]), k = r.int(0, 3);
    if (k === 0) { const a = r.int(2, 4), b = r.int(2, 4), c = r.int(2, 4);
      return q("十分長いソレノイドがある。全体の巻き数を $" + a + "$ 倍、長さを $" + b + "$ 倍、電流を $" + c + "$ 倍にすると、内部の磁束密度は何倍になるか（変えたあとも十分長いとする）。",
        frac(a * c, b), "$B = \\mu_0 n I$ で、$n = \\dfrac{N}{L}$ は単位長さあたりの巻き数。半径にはよらない。", sym(function (g) { return rel(g(), (a / b) * c); })); }
    return q("長さ $" + L + "\\ \\mathrm{cm}$、巻き数 $" + N + "$ 回の細長いソレノイドに $" + I + "\\ \\mathrm{A}$ の電流を流した。内部の磁束密度の大きさ [T] " + N2 + "（十分長いとみなす）" + MU,
      sci(M0 * N / (L / 100) * I), "単位長さあたりの巻き数は $n = \\dfrac{N}{L} = " + N / (L / 100) + "\\ \\mathrm{m^{-1}}$、$B = \\mu_0 nI$。",
      num(function (x) { // 円電流を軸に沿って並べて足す（長さに比べて細いソレノイド）
        const l = L / 100, R = l / 100; return rel(x, simpson(function (z) { return M0 * I * R * R / (2 * Math.pow(R * R + z * z, 1.5)) * N / l; }, -l / 2, l / 2), 0.05); }));
  });
  A(C6, "ソレノイドの性質（選択）", function (r) {
    return r.pick([
      function () { return choice(r, "無限に長いソレノイドの内部の磁場について正しいものはどれか。",
        ["中心軸に平行で、どこでも同じ大きさ", "中心軸に平行で、中心軸上がもっとも強い", "中心軸のまわりに渦を巻く", "中心軸から離れるほど強い"], "中心軸に平行な辺をもつ長方形をソレノイドの内部にとると、貫く電流が 0 なので、2 本の平行な辺での $B$ が等しい。したがって内部は一様で $B = \\mu_0 nI$。"); },
      function () { return choice(r, "無限に長いソレノイドの外側の磁場はどうなるか。",
        ["どこでも 0", "内部と同じ大きさで逆向き", "中心軸からの距離に反比例する", "中心軸からの距離の 2 乗に反比例する"], "外側だけに長方形をとると外の磁場も一様だとわかる。十分遠くでは 0 になるはずなので、外側はどこでも 0。"); },
      function () { return choice(r, "ソレノイドの内部の磁場 B = μ₀nI を導くとき、閉曲線 C として長方形をとる理由はどれか。",
        ["磁場に平行な辺と垂直な辺だけになり、積分が簡単になるから", "磁束線が長方形になっているから", "円では貫く電流が必ず 0 になるから", "アンペールの法則は長方形でしか成り立たないから"], "磁場に垂直な辺では $\\boldsymbol{B}\\cdot d\\boldsymbol{s} = 0$、平行な辺では $B$ が一定なので $B\\times$（長さ）になる。法則自体はどんな形の閉曲線でも成り立つ。"); }
    ])();
  });
  A(C6, "トロイドコイル", function (r) {
    if (r.int(0, 1)) { const n = r.int(2, 4);
      return q("全部で $N$ 回巻いたトロイド（ドーナツ形）コイルに電流 $I$ が流れている。ドーナツの中心軸から距離 $" + n + "R$ の、コイル内部の点での磁束密度の大きさを求めよ。" + SYM,
        sf(1, 2 * n, "\\mu_0 NI", "\\pi R", "μ0*N*I", "pi*R"), "中心軸のまわりの半径 $r$ の円周を $C$ にとると、導線が $N$ 本貫くので $2\\pi rB = \\mu_0 NI$。ソレノイドと違い、内部でも $r$ によって強さが変わる。",
        sym(function (g) { // 内側の穴を通る N 本の電流（半径 0.5nR）と外側を戻る N 本（半径 2nR）で近似
          const P = n * V.R, N = 720; let B = [0, 0]; for (let i = 0; i < N; i++) { const t = 2 * Math.PI * (i + 0.5) / N; B = sumV([B, wire(V.N * V.I / N, P / 2 * Math.cos(t), P / 2 * Math.sin(t), P, 0), wire(-V.N * V.I / N, 2 * P * Math.cos(t), 2 * P * Math.sin(t), P, 0)]); } return rel(g(), norm(B), 1e-6); })); }
    const N = r.pick([200, 400, 500, 1000]), I = r.pick([0.5, 1, 2]), R = r.pick([5, 10, 20]);
    return q("平均半径 $" + R + "\\ \\mathrm{cm}$、巻き数 $" + N + "$ 回のトロイドコイルに $" + I + "\\ \\mathrm{A}$ の電流を流した。平均半径の位置でのコイル内部の磁束密度の大きさ [T] " + N2 + MU,
      sci(M0 * N * I / (2 * Math.PI * R / 100)), "$2\\pi rB = \\mu_0 NI$ より $B = \\dfrac{\\mu_0 NI}{2\\pi r}$。", num(function (x) { return rel(x * 2 * Math.PI * R / 100, M0 * N * I, 0.05); }));
  });
  A(C6, "平行な 2 枚の平面電流", function (r) {
    const m = r.int(1, 3), n = r.int(1, 3), same = r.int(0, 1) === 1, ins = r.int(0, 1) === 1, c = ins === same ? Math.abs(m - n) : m + n;
    return q("平行な 2 枚の無限に広い薄い導体板に、単位幅あたり $" + c1(m) + "j$ と $" + c1(n) + "j$ の電流が" + (same ? "同じ" : "逆") + "向きに一様に流れている。" + (ins ? "2 枚の板の間" : "2 枚の板の外側") + "での磁束密度の大きさを求めよ。1 枚の板（単位幅あたり $j$）がつくる磁場は、板に平行で電流に垂直、大きさは板からの距離によらず $\\dfrac{\\mu_0 j}{2}$、向きは板の両側で逆である。" + SYM,
      sf(c, 2, "\\mu_0 j", "", "μ0*j", ""), "それぞれの板の磁場を向きに注意して重ね合わせる。電流が" + (same ? "同じ" : "逆") + "向きのとき、" + (ins ? "板の間" : "外側") + "では 2 つの磁場が" + (ins === same ? "逆向きなので引く。" : "同じ向きなので足す。"),
      sym(function (g) { // 板を細い直線電流に分ける（x = h tanθ と置いて無限の幅を積分）
        const sheet = function (j, z) { return simpson(function (t) { const x = z * Math.tan(t), c0 = Math.cos(t); return (t <= -Math.PI / 2 || t >= Math.PI / 2 || c0 < 1e-9) ? M0 * j / (2 * Math.PI) * Math.sign(z) : -wire(j, x, 0, 0, z)[0] * Math.abs(z) / (c0 * c0); }, -Math.PI / 2, Math.PI / 2); };
        const z = ins ? 0.03 : 0.3; return Math.abs(g() - Math.abs(sheet(m * V.j, z) + sheet((same ? n : -n) * V.j, z - 0.1))) < 1e-6 * M0 * V.j; }));
  });

  // ===================== 応用問題 =====================
  const A1 = "応用：力と運動", A2 = "応用：いろいろな電流の磁場";
  A(A1, "電圧で加速した粒子の円運動", function (r) {
    const m = r.int(1, 4), n = r.int(1, 2), s = r.pick([[1, "R"], [2, "D"]]), f = [s[0] * s[0] * 2 * m, n], g0 = gcd(f[0], f[1]), p = f[0] / g0, u = f[1] / g0;
    return q("質量 $" + c1(m) + "m$、電荷 $" + c1(n) + "q$（$q > 0$）の静止していた粒子を電圧 $V$ で加速し、磁束密度 $B$ の一様な磁場に垂直に入射させた。粒子は半円を描いて、磁場の境界にもどってきた。" + (s[0] === 1 ? "円軌道の半径" : "入射点から、もどってきた点までの距離") + "を $m, q, V, B$ で表せ。",
      { tex: "\\frac{1}{B}\\sqrt{\\frac{" + c1(p) + "mV}{" + c1(u) + "q}}", str: "sqrt(" + p + "*m*V/(" + u + "*q))/B" },
      "加速：$\\dfrac12 Mv^2 = QV$ より $v = \\sqrt{\\dfrac{2QV}{M}}$。円運動の半径は $\\dfrac{Mv}{QB} = \\dfrac{1}{B}\\sqrt{\\dfrac{2MV}{Q}}$（$M = " + c1(m) + "m$, $Q = " + c1(n) + "q$）。" + (s[0] === 2 ? "距離は直径なので、その 2 倍。" : "") + "質量分析器の原理。",
      sym(function (g) { const M = m * V.m, Q = n * V.q, v = Math.sqrt(2 * Q * V.V / M), R = g() / s[0]; return rel(M * v * v / R, Q * v * V.B); }));
  });
  A(A1, "直線電流のそばの長方形回路", function (r) {
    const n = r.int(2, 5);
    return q("長い直線導線に電流 $I$ が流れている。同じ平面内に、直線に平行な辺の長さが $b$ の長方形回路があり、同じ大きさの電流 $I$ が流れている。直線に平行な 2 辺は、直線から距離 $a$ と $" + n + "a$ の位置にある。回路全体が受ける力の大きさを求めよ。" + SYM,
      sf(n - 1, 2 * n, "\\mu_0 I^2 b", "\\pi a", "μ0*I^2*b", "pi*a"), "直線に垂直な 2 辺が受ける力は打ち消し合う。平行な 2 辺は電流が逆向きなので、力も逆向き：$\\dfrac{\\mu_0 I^2 b}{2\\pi}\\left(\\dfrac{1}{a} - \\dfrac{1}{" + n + "a}\\right)$。",
      sym(function (g) { // 回路の 4 辺について I dl×B を足す（直線電流は z 軸、回路は xz 平面）
        const x1 = V.a, x2 = n * V.a, By = function (x) { return wire(V.I, 0, 0, x, 0)[1]; }; let F = [0, 0, 0]; const N = 2000;
        const add = function (p, u) { for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, x = p[0] + (u[0] - p[0]) * t, dl = [(u[0] - p[0]) / N * V.I, 0, (u[1] - p[1]) / N * V.I]; F = sumV([F, cross(dl, [0, By(x), 0])]); } };
        add([x1, 0], [x1, V.b]); add([x1, V.b], [x2, V.b]); add([x2, V.b], [x2, 0]); add([x2, 0], [x1, 0]); return rel(g(), norm(F), 1e-6); }));
  });
  A(A1, "磁場中で浮く導線", function (r) {
    const m = r.pick([2, 5, 10, 20]), l = r.pick([10, 20, 50]), B = r.pick([0.1, 0.2, 0.5]);
    return q("質量 $" + m + "\\ \\mathrm{g}$、長さ $" + l + "\\ \\mathrm{cm}$ のまっすぐな導線を水平に置き、導線に垂直で水平な一様磁場（$" + B + "\\ \\mathrm{T}$）をかけた。導線が磁場から受ける力で重力とつり合って浮くために必要な電流 [A] " + N2 + "重力加速度は $9.8\\ \\mathrm{m/s^2}$ とする。",
      sci(m * 1e-3 * 9.8 / (B * l / 100)), "アンペール力 $IlB$ が重力 $mg$ とつり合う：$I = \\dfrac{mg}{lB}$。質量は kg、長さは m に直す。", num(function (x) { return rel(x * l / 100 * B, m * 1e-3 * 9.8, 0.05); }));
  });
  A(A2, "直線と円を組み合わせた導線", function (r) {
    const k = r.int(0, 2);
    if (k < 2) return q("無限に長い直線導線の途中を、半径 $R$ の円形に 1 回巻いた（直線部分は円の接線になっていて、交わるところは絶縁されている）。電流は $I$ で、円の中心に直線部分がつくる磁場と円がつくる磁場は" + (k ? "同じ" : "逆") + "向きである。円の中心での磁束密度の大きさを求めよ。" + SYM,
      { tex: "\\frac{\\mu_0 I}{2R}\\left(1 " + (k ? "+" : "-") + " \\frac{1}{\\pi}\\right)", str: "μ0*I/(2*R)*(1" + (k ? "+" : "-") + "1/pi)" }, "円の部分 $\\dfrac{\\mu_0 I}{2R}$ と、距離 $R$ の直線電流 $\\dfrac{\\mu_0 I}{2\\pi R}$ を" + (k ? "足す。" : "引く。"),
      sym(function (g) { const c = biot(V.I, ring(V.R), [0, 0, 0])[2], w = wire(V.I, 0, 0, V.R, 0)[1]; return rel(g(), k ? c + w : c - w, 1e-5); }));
    return q("U 字形の導線がある。半径 $R$ の半円の両端から、半円に接する向きに、平行な 2 本の直線がどこまでものびている。電流 $I$ が流れているとき、半円の中心での磁束密度の大きさを求めよ。" + SYM,
      { tex: "\\frac{\\mu_0 I}{4R}\\left(1 + \\frac{2}{\\pi}\\right)", str: "μ0*I/(4*R)*(1+2/pi)" }, "半円の分は $\\dfrac{\\mu_0 I}{4R}$。中心の真横から始まる半無限の直線は、無限に長い直線の半分 $\\dfrac{\\mu_0 I}{4\\pi R}$ で、2 本とも半円と同じ向きの磁場をつくる。",
      sym(function (g) { const R = V.R, T = Math.atan(2000); const L1 = biot(V.I, function (t) { return [-R * Math.tan(T * (1 - t)), -R, 0]; }, [0, 0, 0], 8000), H = biot(V.I, function (t) { const a = -Math.PI / 2 + Math.PI * t; return [R * Math.cos(a), R * Math.sin(a), 0]; }, [0, 0, 0]), L2 = biot(V.I, function (t) { return [-R * Math.tan(T * t), R, 0]; }, [0, 0, 0], 8000);
        return rel(g(), norm(sumV([L1, H, L2])), 1e-3); }));
  });
  A(A2, "向かい合う 2 つの円形コイル", function (r) {
    const same = r.int(0, 3) > 0, d = r.pick([["R", 0.5, 5, 4], ["2R", 1, 2, 1], ["4R", 2, 5, 1]]); // [間隔, 中点までの z/R, 1+z² の分子, 分母]
    const ans = !same ? { tex: "0", str: "0" } : { tex: { "R": "\\frac{8\\mu_0 I}{5\\sqrt{5}\\,R}", "2R": "\\frac{\\mu_0 I}{2\\sqrt{2}\\,R}", "4R": "\\frac{\\mu_0 I}{5\\sqrt{5}\\,R}" }[d[0]], str: "μ0*I/(R*(" + d[2] + "/" + d[3] + ")^(3/2))" };
    return q("半径 $R$ の 2 つの円形コイル（1 回巻き）を、中心軸をそろえて $" + d[0] + "$ 離して平行に置き、" + (same ? "同じ" : "逆") + "向きに電流 $I$ を流した。2 つのコイルの中心どうしを結ぶ線分の中点での磁束密度の大きさを求めよ。" + SYM,
      ans, (same ? "中点は、それぞれのコイルの中心から $z = " + (d[0] === "R" ? "\\dfrac{R}{2}" : d[1] === 1 ? "R" : "2R") + "$ の位置。$\\dfrac{\\mu_0 IR^2}{2(R^2 + z^2)^{3/2}}$ を 2 つ分足す。" + (d[0] === "R" ? "間隔が半径と等しいこの配置はヘルムホルツコイルとよばれ、中点付近の磁場がほぼ一様になる。" : "") : "2 つのコイルの磁場は大きさが同じで逆向きなので、中点では打ち消し合う。"),
      sym(function (g) { const z = d[1] * V.R; return Math.abs(g() - norm(sumV([biot(V.I, ring(V.R, z), [0, 0, 0]), biot(same ? V.I : -V.I, ring(V.R, -z), [0, 0, 0])]))) < 1e-5 * M0 * V.I / V.R; }));
  });
  A(A2, "電流密度が一様でない円柱", function (r) {
    const n = r.int(1, 3), p = function (e) { return e === 1 ? "r" : "r^" + e; }, out = r.int(0, 2) === 0;
    return q("半径 $R$ の無限に長い円柱の内部を、中心軸からの距離 $r$ によって変わる電流密度 $j(r) = k" + p(n) + "$（$k$ は正の定数）の電流が軸方向に流れている。" + (out ? "円柱の外側（$r > R$）" : "円柱の内側（$r < R$）") + "での磁束密度の大きさを求めよ。" + SYM,
      out ? { tex: "\\frac{\\mu_0 k R^" + (n + 2) + "}{" + (n + 2) + "r}", str: "μ0*k*R^" + (n + 2) + "/(" + (n + 2) + "*r)" } : { tex: "\\frac{\\mu_0 k r^" + (n + 1) + "}{" + (n + 2) + "}", str: "μ0*k*r^" + (n + 1) + "/" + (n + 2) },
      "$2\\pi rB = \\mu_0\\int_0^{" + (out ? "R" : "r") + "} j(s)\\,2\\pi s\\,ds = \\dfrac{2\\pi\\mu_0 k\\," + (out ? "R" : "r") + "^" + (n + 2) + "}{" + (n + 2) + "}$。電流密度が一様でないときは、薄い円環に分けて積分する。",
      sym(function (g) { const x = out ? 0.2 : V.r, I = simpson(function (s) { return V.k * Math.pow(s, n) * 2 * Math.PI * s; }, 0, out ? V.R : x); return rel(g({ r: x }), wire(I, 0, 0, x, 0)[1], 1e-6); }));
  });
  A(A2, "厚みのある平板を流れる電流", function (r) {
    const ins = r.int(0, 1) === 1, n = r.int(2, 4);
    return q("$-d \\le z \\le d$ の無限に広い平板の内部を、電流密度（単位面積あたり）$j$ の電流が一様に $y$ 方向へ流れている。$z = " + (ins ? "\\dfrac{d}{" + n + "}" : n + "d") + "$ の点での磁束密度の大きさを求めよ。" + SYM,
      ins ? sf(1, n, "\\mu_0 jd", "", "μ0*j*d", "") : { tex: "\\mu_0 jd", str: "μ0*j*d" },
      "磁場は板に平行で、$z = 0$ の上下で逆向き。$z = 0$ について対称な長方形（幅 $l$、高さ $2z$）を $C$ にとると $2Bl = \\mu_0 j\\times(\\text{貫く面積})$。" + (ins ? "内側では面積 $2zl$ なので $B = \\mu_0 jz$。" : "外側では面積 $2dl$ なので $B = \\mu_0 jd$（距離によらない）。"),
      sym(function (g) { const z = ins ? V.d / n : n * V.d, up = Math.max(V.d - z, 0), lo = Math.min(z, V.d) + V.d; return rel(g(), M0 * V.j / 2 * (lo - up)); }));
  });
  A(A2, "幅のある帯を流れる電流", function (r) {
    const k = r.pick([["", 1, 4], ["\\sqrt{3}", Math.sqrt(3), 3], ["\\dfrac{1}{\\sqrt{3}}", 1 / Math.sqrt(3), 6]]);
    return q("$xy$ 平面上の $-w \\le x \\le w$ の部分にある、薄くて無限に長い帯状の導体に、$y$ 方向へ単位幅あたり $j$ の電流が一様に流れている。帯の中央の真上、高さ $a$ の点での磁束密度の大きさを、$w = " + k[0] + "a$ のときに求めよ。" + SYM,
      sf(1, k[2], "\\mu_0 j", "", "μ0*j", ""), "幅 $dx$ の直線電流 $j\\,dx$ がつくる磁場の、板に平行な成分だけが残る：$B = \\dfrac{\\mu_0 j}{2\\pi}\\int_{-w}^{w}\\dfrac{a\\,dx}{x^2 + a^2} = \\dfrac{\\mu_0 j}{\\pi}\\arctan\\dfrac{w}{a}$。$w \\to \\infty$ とすると、無限に広い板の $\\dfrac{\\mu_0 j}{2}$ になる。",
      sym(function (g) { const N = 4000, w = k[1] * V.a; let B = [0, 0]; for (let i = 0; i < N; i++) { const x = -w + 2 * w * (i + 0.5) / N; B = sumV([B, wire(V.j * 2 * w / N, x, 0, 0, V.a)]); } return rel(g(), norm(B), 1e-5); }));
  });
  A(A2, "空洞のある円柱を流れる電流", function (r) {
    const n = r.int(2, 4), k = r.int(0, 1);
    return q("半径 $R$ の無限に長い円柱の内部に、中心軸を $d$ だけ平行にずらした半径 $\\dfrac{R}{" + (n + 1) + "}$ の円柱形の空洞がある（空洞は円柱の内部におさまっている）。空洞以外の部分を、電流密度 $j$ の電流が軸方向に一様に流れている。" + (k ? "空洞の中心軸上" : "空洞の内部の点") + "での磁束密度の大きさを $j, d$ で表せ。" + SYM,
      { tex: "\\frac{\\mu_0 jd}{2}", str: "μ0*j*d/2" }, "空洞を「$+j$ のつまった円柱」と「$-j$ の細い円柱」の重ね合わせと考える。円柱の内部では $\\boldsymbol{B} = \\dfrac{\\mu_0}{2}\\boldsymbol{j}\\times\\boldsymbol{r}$ なので、2 つを足すと $\\dfrac{\\mu_0}{2}\\boldsymbol{j}\\times(\\boldsymbol{r} - \\boldsymbol{r}') = \\dfrac{\\mu_0}{2}\\boldsymbol{j}\\times\\boldsymbol{d}$。空洞の中はどこでも同じ磁場になる。",
      sym(function (g) { // つまった円柱の内部の磁場はアンペールの法則（貫く電流 jπs²）から
        const solid = function (j, x0, x, y) { const s2 = (x - x0) * (x - x0) + y * y; return s2 < 1e-18 ? [0, 0] : wire(j * Math.PI * s2, x0, 0, x, y); };
        return [[0, 0], [0.004, 0.006], [-0.005, 0.002]].every(function (o) { const x = V.d + o[0], y = o[1]; return rel(g(), norm(sumV([solid(V.j, 0, x, y), solid(-V.j, V.d, x, y)]))); }); }));
  });

  registerExam({
    format: "answer",
    title: "電磁気学（静磁場）",
    testCount: 10,
    practiceCount: 5,
    // 磁場の問題でよく使う文字のキー
    physKeys: [
      ["$\\times 10^{\\square}$", "*10^(|)"], ["$\\mu_0$", "μ0"], ["$I$", "I"], ["$B$", "B"], ["$j$", "j"],
      ["$R$", "R"], ["$r$", "r"], ["$a$", "a"], ["$b$", "b"], ["$d$", "d"],
      ["$q$", "q"], ["$m$", "m"], ["$v$", "v"], ["$V$", "V"], ["$N$", "N"],
      ["$z$", "z"], ["$k$", "k"]
    ],
    questions: questions,
    _env: V
  });
})();

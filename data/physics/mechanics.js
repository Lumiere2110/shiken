// 物理学 ／ 力学
// 大学初年級の力学（運動学・運動方程式・仕事とエネルギー・運動量と衝突・円運動と単振動・万有引力・剛体）の練習問題。
// 過去問ではなくオリジナルの類題で、解くたびに数値や条件が変わる。各分野に「応用：…」の問題もある。
// 数値の答えは有効数字 2 桁を想定し、相対誤差 5% まで正解。文字式の答えは「同じ式かどうか」で判定する。
// 各問の _verify は検算用（運動を少しずつ数値計算するなど、答えとは別の方法で確かめる。画面には出ない）。
(function () {
  "use strict";

  // ---------- 道具 ----------
  const G = 9.8;
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function frac(p, q) {
    if (q < 0) { p = -p; q = -q; }
    const g = gcd(p, q); p /= g; q /= g;
    if (q === 1) return { tex: String(p), str: String(p), v: p };
    return { tex: (p < 0 ? "-" : "") + "\\frac{" + Math.abs(p) + "}{" + q + "}", str: "(" + p + "/" + q + ")", v: p / q };
  }
  function sci(x) { // 有効数字 2 桁
    if (x === 0) return { tex: "0", str: "0", v: 0 };
    let n = Math.floor(Math.log10(Math.abs(x)));
    let m = Math.round(x / Math.pow(10, n) * 10) / 10;
    if (Math.abs(m) >= 10) { m /= 10; n++; }
    const ms = m.toFixed(1);
    if (n === 0) return { tex: ms, str: ms, v: m };
    if (n === 1) { const s = String(Math.round(m * 10)); return { tex: s, str: s, v: m * 10 }; }
    return { tex: ms + "\\times 10^{" + n + "}", str: ms + "e" + n, v: m * Math.pow(10, n) };
  }
  function q(text, ans, expl, extra) { return Object.assign({ text: text, answer: ans.str, answerDisplay: "$" + ans.tex + "$", explanation: expl }, extra || {}); }
  function shuffle(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r.int(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function choice(r, text, opts, expl, extra) {
    const order = shuffle(r, opts.map(function (_, i) { return i; }));
    const labels = ["a", "b", "c", "d", "e"], k = order.indexOf(0);
    return Object.assign({ text: text, choices: order.map(function (i) { return opts[i]; }), match: "set", answer: labels[k], answerDisplay: labels[k] + "（" + opts[0] + "）", explanation: expl }, extra || {});
  }
  const NUM = { tolerance: 0.05, relative: true };
  const GN = "重力加速度の大きさは $g = 9.8\\ \\mathrm{m/s^2}$ とする。";
  const DIG = "有効数字 2 桁で答えよ。";
  const SYM = "（答えは文字式で。$\\sqrt{\\ }$ は sqrt( ) と書ける）";

  // 検算用：運動方程式 dx/dt = v, dv/dt = acc(x, v, t) を細かく数値積分（ルンゲ・クッタ法）
  function rk4(acc, x0, v0, dt, stop) {
    let x = x0.slice(), v = v0.slice(), t = 0;
    const add = function (a, b, s) { return a.map(function (ai, i) { return ai + s * b[i]; }); };
    for (let k = 0; k < 5e6; k++) {
      const a1 = acc(x, v, t), k1x = v, k1v = a1;
      const a2 = acc(add(x, k1x, dt / 2), add(v, k1v, dt / 2), t + dt / 2), k2x = add(v, k1v, dt / 2), k2v = a2;
      const a3 = acc(add(x, k2x, dt / 2), add(v, k2v, dt / 2), t + dt / 2), k3x = add(v, k2v, dt / 2), k3v = a3;
      const a4 = acc(add(x, k3x, dt), add(v, k3v, dt), t + dt), k4x = add(v, k3v, dt), k4v = a4;
      const nx = x.map(function (xi, i) { return xi + dt / 6 * (k1x[i] + 2 * k2x[i] + 2 * k3x[i] + k4x[i]); });
      const nv = v.map(function (vi, i) { return vi + dt / 6 * (k1v[i] + 2 * k2v[i] + 2 * k3v[i] + k4v[i]); });
      if (stop(nx, nv, t + dt, x, v)) return { x: nx, v: nv, t: t + dt, px: x, pv: v };
      x = nx; v = nv; t += dt;
    }
    return { x: x, v: v, t: t };
  }
  function near(a, b, tol) { return Math.abs(a - b) <= (tol || 0.05) * Math.max(Math.abs(a), Math.abs(b), 1e-300); }
  const ENV = { m: 1.7, M: 3.1, g: 9.8, h: 2.3, v: 4.1, k: 55, R: 0.8, L: 1.3, a: 0.6, t: 1.9 };
  function env(o) { const e = {}; Object.keys(ENV).forEach(function (k) { e[k] = { re: ENV[k], im: 0 }; }); Object.keys(o || {}).forEach(function (k) { e[k] = { re: o[k], im: 0 }; }); return e; }
  const DEG = Math.PI / 180;
  const ANG = { 30: ["\\frac{1}{2}", "\\frac{\\sqrt{3}}{2}"], 45: ["\\frac{\\sqrt{2}}{2}", "\\frac{\\sqrt{2}}{2}"], 60: ["\\frac{\\sqrt{3}}{2}", "\\frac{1}{2}"] }; // sin, cos

  const questions = [];
  function Qd(cat, type, gen) { questions.push({ category: cat, type: type, generate: gen }); }

  // =====================================================================
  // 運動学
  // =====================================================================
  Qd("運動学", "等加速度直線運動", function (r) {
    const v0 = r.int(0, 10), a = r.pick([0.5, 1.5, 2, 2.5, 3, -2]), t = r.int(2, 8);
    const kind = r.int(0, 1);
    const x = v0 * t + 0.5 * a * t * t, v = v0 + a * t;
    if (kind === 0) return q("初速度 $" + v0 + "\\ \\mathrm{m/s}$、加速度 $" + a + "\\ \\mathrm{m/s^2}$ で直線上を運動する物体が、$" + t + "\\ \\mathrm{s}$ 間に進む変位 [m] を求めよ。" + DIG,
      sci(x), "$x = v_0 t + \\frac12 a t^2$。", Object.assign({ _verify: function (ans) { const s = rk4(function () { return [a]; }, [0], [v0], 1e-3, function (nx, nv, tt) { return tt >= t - 1e-9; }); return near(ans, s.x[0]); } }, NUM));
    return q("初速度 $" + v0 + "\\ \\mathrm{m/s}$、加速度 $" + a + "\\ \\mathrm{m/s^2}$ で直線上を運動する物体の、$" + t + "\\ \\mathrm{s}$ 後の速度 [m/s] を求めよ。" + DIG,
      sci(v), "$v = v_0 + at$。", Object.assign({ _verify: function (ans) { return near(ans, v0 + a * t); } }, NUM));
  });
  Qd("運動学", "鉛直投げ上げ", function (r) {
    const v0 = r.int(5, 30), kind = r.int(0, 1);
    if (kind === 0) return q("地面から速さ $" + v0 + "\\ \\mathrm{m/s}$ で真上に投げ上げた小球が達する最高点の高さ [m] を求めよ。" + GN + DIG,
      sci(v0 * v0 / (2 * G)), "最高点では速度 0：$0 = v_0^2 - 2gh$ より $h = \\dfrac{v_0^2}{2g}$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function () { return [-G]; }, [0], [v0], 1e-4, function (nx, nv) { return nv[0] <= 0; }); return near(ans, s.x[0]); } }, NUM));
    return q("地面から速さ $" + v0 + "\\ \\mathrm{m/s}$ で真上に投げ上げた小球が、地面に戻ってくるまでの時間 [s] を求めよ。" + GN + DIG,
      sci(2 * v0 / G), "$y = v_0 t - \\frac12 g t^2 = 0$ より $t = \\dfrac{2v_0}{g}$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function () { return [-G]; }, [0], [v0], 1e-4, function (nx) { return nx[0] < 0; }); return near(ans, s.t); } }, NUM));
  });
  Qd("運動学", "斜方投射", function (r) {
    const v0 = r.int(10, 30), th = r.pick([30, 45, 60]), kind = r.int(0, 1);
    const rng = v0 * v0 * Math.sin(2 * th * DEG) / G, H = Math.pow(v0 * Math.sin(th * DEG), 2) / (2 * G);
    const sim = function (stop) { return rk4(function () { return [0, -G]; }, [0, 0], [v0 * Math.cos(th * DEG), v0 * Math.sin(th * DEG)], 1e-4, stop); };
    if (kind === 0) return q("水平な地面から、水平と $" + th + "^\\circ$ の向きに速さ $" + v0 + "\\ \\mathrm{m/s}$ で小球を投げた。地面に落ちるまでの水平到達距離 [m] を求めよ。" + GN + DIG,
      sci(rng), "滞空時間 $T = \\dfrac{2v_0\\sin\\theta}{g}$、到達距離 $v_0\\cos\\theta \\cdot T = \\dfrac{v_0^2 \\sin 2\\theta}{g}$。",
      Object.assign({ _verify: function (ans) { const s = sim(function (nx) { return nx[1] < 0; }); return near(ans, s.x[0]); } }, NUM));
    return q("水平な地面から、水平と $" + th + "^\\circ$ の向きに速さ $" + v0 + "\\ \\mathrm{m/s}$ で小球を投げた。最高点の高さ [m] を求めよ。" + GN + DIG,
      sci(H), "鉛直方向の初速度は $v_0\\sin\\theta$。$H = \\dfrac{(v_0\\sin\\theta)^2}{2g}$。",
      Object.assign({ _verify: function (ans) { const s = sim(function (nx, nv) { return nv[1] <= 0; }); return near(ans, s.x[1]); } }, NUM));
  });
  Qd("応用：運動学", "高い所からの斜方投射", function (r) {
    const v0 = r.int(5, 15), th = r.pick([30, 45, 60]), h = r.int(5, 30);
    const vy = v0 * Math.sin(th * DEG), T = (vy + Math.sqrt(vy * vy + 2 * G * h)) / G, X = v0 * Math.cos(th * DEG) * T;
    return q("高さ $" + h + "\\ \\mathrm{m}$ の崖の上から、水平と $" + th + "^\\circ$ 上向きに速さ $" + v0 + "\\ \\mathrm{m/s}$ で小球を投げた。地面に落ちる地点までの水平距離 [m] を求めよ。" + GN + DIG,
      sci(X), "$y = h + v_0\\sin\\theta\\, t - \\frac12 g t^2 = 0$ の正の解 $t$ を求め、$x = v_0\\cos\\theta\\, t$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function () { return [0, -G]; }, [0, h], [v0 * Math.cos(th * DEG), vy], 1e-4, function (nx) { return nx[1] < 0; }); return near(ans, s.x[0]); } }, NUM));
  });
  Qd("応用：運動学", "空気抵抗と終端速度", function (r) {
    const m = r.pick([0.5, 1, 2, 5]), k = r.pick([0.1, 0.2, 0.5, 1]);
    return q("質量 $" + m + "\\ \\mathrm{kg}$ の物体が、速さに比例する空気抵抗 $kv$（$k = " + k + "\\ \\mathrm{kg/s}$）を受けながら落下する。十分時間がたったときの速さ（終端速度）[m/s] を求めよ。" + GN + DIG,
      sci(m * G / k), "運動方程式 $m\\dfrac{dv}{dt} = mg - kv$。加速度が 0 になる速さ $v = \\dfrac{mg}{k}$ に近づく。",
      Object.assign({ _verify: function (ans) { const s = rk4(function (x, v) { return [G - k / m * v[0]]; }, [0], [0], 1e-3, function (nx, nv, tt) { return tt > 30 * m / k; }); return near(ans, s.v[0]); } }, NUM));
  });

  // =====================================================================
  // 運動方程式
  // =====================================================================
  Qd("運動方程式", "摩擦のある斜面", function (r) {
    const th = r.pick([30, 45, 60]), mu = r.pick([0.1, 0.2, 0.3, 0.4]);
    const a = G * (Math.sin(th * DEG) - mu * Math.cos(th * DEG));
    return q("傾き $" + th + "^\\circ$ の粗い斜面を物体がすべり下りる。動摩擦係数を $" + mu + "$ として、加速度の大きさ [m/s²] を求めよ。" + GN + DIG,
      sci(a), "斜面方向：$ma = mg\\sin\\theta - \\mu' mg\\cos\\theta$。",
      Object.assign({ _verify: function (ans) { // 斜面方向の力を成分ごとに足して加速度を出す
        const N = G * Math.cos(th * DEG), fx = G * Math.sin(th * DEG) - mu * N; return near(ans, fx); } }, NUM));
  });
  Qd("運動方程式", "アトウッドの機械", function (r) {
    let m1, m2; do { m1 = r.int(1, 6); m2 = r.int(1, 6); } while (m1 === m2);
    const kind = r.int(0, 1), M1 = Math.max(m1, m2), M2 = Math.min(m1, m2);
    if (kind === 0) return q("軽い滑車にかけた軽い糸の両端に、質量 $" + M1 + "\\ \\mathrm{kg}$ と $" + M2 + "\\ \\mathrm{kg}$ のおもりをつるして静かにはなした。加速度の大きさ [m/s²] を求めよ。" + GN + DIG,
      sci((M1 - M2) * G / (M1 + M2)), "2 つのおもりの運動方程式 $M_1 a = M_1 g - T$、$M_2 a = T - M_2 g$ を足して $a = \\dfrac{M_1 - M_2}{M_1 + M_2}g$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function () { return [(M1 * G - M2 * G) / (M1 + M2)]; }, [0], [0], 1e-3, function (nx, nv, tt) { return tt >= 1; }); return near(ans, s.v[0]); } }, NUM));
    return q("軽い滑車にかけた軽い糸の両端に、質量 $" + M1 + "\\ \\mathrm{kg}$ と $" + M2 + "\\ \\mathrm{kg}$ のおもりをつるして静かにはなした。糸の張力 [N] を求めよ。" + GN + DIG,
      sci(2 * M1 * M2 * G / (M1 + M2)), "$T = M_2(g + a) = \\dfrac{2M_1M_2}{M_1 + M_2}g$。",
      Object.assign({ _verify: function (ans) { const a = (M1 - M2) * G / (M1 + M2); return near(ans, M1 * (G - a)) && near(ans, M2 * (G + a)); } }, NUM));
  });
  Qd("運動方程式", "接触している 2 物体", function (r) {
    const m1 = r.int(1, 5), m2 = r.int(1, 5), F = r.int(5, 30);
    return q("なめらかな水平面上で、質量 $" + m1 + "\\ \\mathrm{kg}$ の物体 A と $" + m2 + "\\ \\mathrm{kg}$ の物体 B が接して並んでいる。A を水平に $" + F + "\\ \\mathrm{N}$ で押すとき、A が B を押す力 [N] を求めよ。" + DIG,
      sci(F * m2 / (m1 + m2)), "全体の加速度 $a = \\dfrac{F}{m_A + m_B}$。B だけの運動方程式 $m_B a = N$。",
      Object.assign({ _verify: function (ans) { const a = F / (m1 + m2); return near(ans, m2 * a) && near(ans, F - m1 * a); } }, NUM)); // A の式 F − N = m_A a からも同じ値
  });
  Qd("応用：運動方程式", "動く台の上の物体（摩擦）", function (r) {
    const mu = r.pick([0.2, 0.3, 0.4, 0.5]), m = r.int(1, 3), M = r.int(2, 6);
    const Fmax = mu * m * G * (m + M) / m; // 物体がすべり出さない最大の力（台を引く）
    return q("なめらかな床の上に質量 $" + M + "\\ \\mathrm{kg}$ の台があり、その上に質量 $" + m + "\\ \\mathrm{kg}$ の物体がのっている（物体と台の静止摩擦係数 $" + mu + "$）。台を水平に引く力を大きくしていくとき、物体が台の上ですべり出さない最大の力 [N] を求めよ。" + GN + DIG,
      sci(Fmax), "一体で動くとき $a = \\dfrac{F}{m + M}$。物体を動かすのは静止摩擦力で $ma \\le \\mu mg$。よって $F \\le \\mu (m + M) g$。",
      Object.assign({ _verify: function (ans) { const a = ans / (m + M); return near(m * a, mu * m * G); } }, NUM));
  });

  // =====================================================================
  // 仕事とエネルギー
  // =====================================================================
  Qd("仕事とエネルギー", "力学的エネルギー保存", function (r) {
    const h = r.pick([1, 2, 5, 10, 20]);
    return q("高さ $" + h + "\\ \\mathrm{m}$ のなめらかな斜面（曲面）の上から、物体を静かにすべらせた。下端での速さ [m/s] を求めよ。" + GN + DIG,
      sci(Math.sqrt(2 * G * h)), "$mgh = \\dfrac12 mv^2$ より $v = \\sqrt{2gh}$（斜面の形によらない）。",
      Object.assign({ _verify: function (ans) { // 30° の斜面として運動を計算
        const s = rk4(function () { return [G * Math.sin(30 * DEG)]; }, [0], [0], 1e-4, function (nx) { return nx[0] >= h / Math.sin(30 * DEG); }); return near(ans, s.v[0]); } }, NUM));
  });
  Qd("仕事とエネルギー", "ばねによる打ち出し", function (r) {
    const k = r.pick([50, 100, 200, 400]), x = r.pick([0.05, 0.1, 0.2]), m = r.pick([0.1, 0.2, 0.5, 1]);
    return q("ばね定数 $" + k + "\\ \\mathrm{N/m}$ のばねを $" + x + "\\ \\mathrm{m}$ 縮め、質量 $" + m + "\\ \\mathrm{kg}$ の物体を押し当ててはなした。なめらかな水平面上で、ばねを離れたあとの物体の速さ [m/s] を求めよ。" + DIG,
      sci(x * Math.sqrt(k / m)), "$\\dfrac12 kx^2 = \\dfrac12 mv^2$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function (p) { return [-k / m * p[0]]; }, [-x], [0], 1e-5, function (nx) { return nx[0] >= 0; }); return near(ans, s.v[0]); } }, NUM));
  });
  Qd("仕事とエネルギー", "摩擦で止まるまでの距離", function (r) {
    const v0 = r.int(3, 20), mu = r.pick([0.2, 0.3, 0.4, 0.5]);
    return q("粗い水平面上を速さ $" + v0 + "\\ \\mathrm{m/s}$ ですべり始めた物体が止まるまでに進む距離 [m] を求めよ。動摩擦係数は $" + mu + "$。" + GN + DIG,
      sci(v0 * v0 / (2 * mu * G)), "運動エネルギーが摩擦力の仕事で失われる：$\\dfrac12 mv_0^2 = \\mu' mg\\,x$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function () { return [-mu * G]; }, [0], [v0], 1e-4, function (nx, nv) { return nv[0] <= 0; }); return near(ans, s.x[0]); } }, NUM));
  });
  Qd("応用：仕事とエネルギー", "ばねと摩擦", function (r) {
    const k = r.pick([100, 200, 400]), m = r.pick([0.5, 1, 2]), x = r.pick([0.1, 0.2, 0.3]), mu = r.pick([0.1, 0.2]);
    // ばねを x 縮めてはなす。ばねから離れた後、粗い面を何 m すべるか（ばねの区間はなめらか）
    const d = k * x * x / (2 * mu * m * G);
    return q("なめらかな水平面上で、ばね定数 $" + k + "\\ \\mathrm{N/m}$ のばねを $" + x + "\\ \\mathrm{m}$ 縮めて質量 $" + m + "\\ \\mathrm{kg}$ の物体を打ち出した。物体はその先の粗い面（動摩擦係数 $" + mu + "$）に入って止まった。粗い面を進んだ距離 [m] を求めよ。" + GN + DIG,
      sci(d), "ばねの弾性エネルギー $\\dfrac12 kx^2$ がすべて摩擦の仕事 $\\mu' mg\\,d$ になる。",
      Object.assign({ _verify: function (ans) { const s1 = rk4(function (p) { return [-k / m * p[0]]; }, [-x], [0], 1e-5, function (nx) { return nx[0] >= 0; });
        const s2 = rk4(function () { return [-mu * G]; }, [0], [s1.v[0]], 1e-4, function (nx, nv) { return nv[0] <= 0; }); return near(ans, s2.x[0]); } }, NUM));
  });

  // =====================================================================
  // 運動量と衝突
  // =====================================================================
  Qd("運動量と衝突", "一体となる衝突", function (r) {
    const m1 = r.int(1, 5), m2 = r.int(1, 5), v1 = r.int(2, 10), kind = r.int(0, 1);
    const V = m1 * v1 / (m1 + m2);
    if (kind === 0) return q("なめらかな水平面上で、質量 $" + m1 + "\\ \\mathrm{kg}$、速さ $" + v1 + "\\ \\mathrm{m/s}$ の物体が、静止している質量 $" + m2 + "\\ \\mathrm{kg}$ の物体に衝突して一体となった。衝突後の速さ [m/s] を求めよ。" + DIG,
      sci(V), "運動量保存：$m_1v_1 = (m_1 + m_2)V$。", Object.assign({ _verify: function (ans) { return near(ans * (m1 + m2), m1 * v1); } }, NUM));
    const f = frac(m2, m1 + m2);
    return q("なめらかな水平面上で、質量 $" + m1 + "\\ \\mathrm{kg}$ の物体が、静止している質量 $" + m2 + "\\ \\mathrm{kg}$ の物体に衝突して一体となった。衝突で失われた運動エネルギーは、衝突前の運動エネルギーの何倍か（分数で）。",
      f, "衝突後の速さ $V = \\dfrac{m_1}{m_1 + m_2}v_1$。$1 - \\dfrac{(m_1 + m_2)V^2}{m_1v_1^2} = \\dfrac{m_2}{m_1 + m_2}$。",
      { _verify: function (ans) { const v = 3, Vf = m1 * v / (m1 + m2); const K0 = 0.5 * m1 * v * v, K1 = 0.5 * (m1 + m2) * Vf * Vf; return near(ans, (K0 - K1) / K0, 1e-9); } });
  });
  Qd("運動量と衝突", "反発係数と衝突後の速度", function (r) {
    const m1 = r.int(1, 5), m2 = r.int(1, 5), v1 = r.int(2, 10), e = r.pick([0, 0.5, 1, 0.2, 0.8]);
    const u1 = (m1 * v1 - e * m2 * v1) / (m1 + m2), u2 = (m1 * v1 + e * m1 * v1) / (m1 + m2);
    const kind = r.int(0, 1);
    const val = kind === 0 ? u1 : u2;
    return q("なめらかな直線上で、質量 $" + m1 + "\\ \\mathrm{kg}$、速度 $" + v1 + "\\ \\mathrm{m/s}$ の物体 A が、静止している質量 $" + m2 + "\\ \\mathrm{kg}$ の物体 B に正面衝突した。反発係数を $" + e + "$ として、衝突後の" + (kind === 0 ? "A" : "B") + "の速度 [m/s] を求めよ（はじめの A の向きを正とする）。" + DIG,
      Math.abs(val) < 1e-12 ? { tex: "0", str: "0", v: 0 } : sci(val), "運動量保存 $m_Av_A = m_Au_A + m_Bu_B$ と反発係数の式 $u_B - u_A = e\\,v_A$ を連立する。",
      Object.assign({ _verify: function (ans) { const x = kind === 0 ? ans : u1, y = kind === 1 ? ans : u2; return Math.abs(m1 * x + m2 * y - m1 * v1) < 0.06 * m1 * v1 + 1e-9 && Math.abs((y - x) - e * v1) < 0.06 * v1 + 1e-9; } },
        Math.abs(val) < 1e-12 ? {} : NUM));
  });
  Qd("運動量と衝突", "力積と運動量の変化", function (r) {
    const m = r.pick([0.1, 0.15, 0.2, 0.5]), v1 = r.int(10, 40), v2 = r.int(10, 40), dt = r.pick([0.01, 0.02, 0.05]);
    return q("質量 $" + m + "\\ \\mathrm{kg}$ のボールが速さ $" + v1 + "\\ \\mathrm{m/s}$ で飛んできて、バットで逆向きに速さ $" + v2 + "\\ \\mathrm{m/s}$ ではね返された。接触時間を $" + dt + "\\ \\mathrm{s}$ として、ボールが受けた平均の力の大きさ [N] を求めよ。" + DIG,
      sci(m * (v1 + v2) / dt), "力積 = 運動量の変化：$F\\Delta t = m v_2 - m(-v_1) = m(v_1 + v_2)$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function () { return [ans / m]; }, [0], [-v1], dt / 1000, function (nx, nv, tt) { return tt >= dt - 1e-12; }); return Math.abs(s.v[0] - v2) < 0.06 * (v1 + v2); } }, NUM));
  });
  Qd("応用：運動量と衝突", "弾丸と振り子（衝突と力学的エネルギー）", function (r) {
    const m = r.pick([0.01, 0.02, 0.05]), M = r.pick([1, 2, 4]), h = r.pick([0.05, 0.1, 0.2]);
    const v = (m + M) / m * Math.sqrt(2 * G * h);
    return q("糸でつるした質量 $" + M + "\\ \\mathrm{kg}$ の木片に、質量 $" + m + "\\ \\mathrm{kg}$ の弾丸が水平に打ち込まれて一体となり、木片は $" + h + "\\ \\mathrm{m}$ の高さまで上がった。弾丸の速さ [m/s] を求めよ。" + GN + DIG,
      sci(v), "衝突直後の速さ $V$ は $\\frac12(m+M)V^2 = (m+M)gh$ から $V = \\sqrt{2gh}$。衝突では運動量保存 $mv = (m+M)V$。",
      Object.assign({ _verify: function (ans) { // 高さ h まで上がる速さを数値計算で求め、運動量保存で弾丸の速さに戻して比べる（高さは速さの 2 乗なので速さで比べる）
        let lo = 0, hi = 20; for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; const s = rk4(function () { return [-G]; }, [0], [mid], 1e-4, function (nx, nv) { return nv[0] <= 0; }); if (s.x[0] < h) lo = mid; else hi = mid; }
        return near(ans, (m + M) / m * lo); } }, NUM));
  });
  Qd("応用：運動量と衝突", "反発係数と床ではね返る高さ", function (r) {
    const H = r.pick([1, 2, 5]), e = r.pick([0.5, 0.6, 0.8, 0.9]), n = r.int(1, 3);
    return q("高さ $" + H + "\\ \\mathrm{m}$ から静かに落としたボールが、なめらかな床と反発係数 $" + e + "$ で衝突をくり返す。" + n + " 回目にはね返ったあとに達する最高点の高さ [m] を求めよ。" + DIG,
      sci(H * Math.pow(e, 2 * n)), "はね返る速さは毎回 $e$ 倍、高さは速さの 2 乗に比例するので毎回 $e^2$ 倍。",
      Object.assign({ _verify: function (ans) { let v = Math.sqrt(2 * G * H); for (let k = 0; k < n; k++) v *= e; const s = rk4(function () { return [-G]; }, [0], [v], 1e-5, function (nx, nv) { return nv[0] <= 0; }); return near(ans, s.x[0]); } }, NUM));
  });

  // =====================================================================
  // 円運動と単振動
  // =====================================================================
  Qd("円運動と単振動", "等速円運動の向心力", function (r) {
    const m = r.pick([0.2, 0.5, 1, 2]), rr = r.pick([0.5, 1, 2]), v = r.int(2, 10);
    return q("質量 $" + m + "\\ \\mathrm{kg}$ の物体が半径 $" + rr + "\\ \\mathrm{m}$ の円周上を速さ $" + v + "\\ \\mathrm{m/s}$ で等速円運動している。向心力の大きさ [N] を求めよ。" + DIG,
      sci(m * v * v / rr), "$F = m\\dfrac{v^2}{r} = mr\\omega^2$。",
      Object.assign({ _verify: function (ans) { // 中心向きの力 ans で円軌道を数値計算し、半径が保たれるか
        const s = rk4(function (p) { const d = Math.hypot(p[0], p[1]); return [-ans / m * p[0] / d, -ans / m * p[1] / d]; }, [rr, 0], [0, v], 1e-4, function (nx, nv, tt) { return tt >= 2 * Math.PI * rr / v; });
        return Math.abs(Math.hypot(s.x[0], s.x[1]) - rr) < 0.1 * rr; } }, NUM));
  });
  Qd("円運動と単振動", "単振動の周期", function (r) {
    const kind = r.int(0, 1);
    if (kind === 0) { const m = r.pick([0.1, 0.2, 0.5, 1, 2]), k = r.pick([10, 20, 50, 100]);
      return q("ばね定数 $" + k + "\\ \\mathrm{N/m}$ のばねに質量 $" + m + "\\ \\mathrm{kg}$ のおもりをつけて単振動させた。周期 [s] を求めよ。" + DIG,
        sci(2 * Math.PI * Math.sqrt(m / k)), "$T = 2\\pi\\sqrt{\\dfrac{m}{k}}$。",
        Object.assign({ _verify: function (ans) { const s = rk4(function (p) { return [-k / m * p[0]]; }, [0], [1], 1e-4, function (nx, nv, tt, px) { return tt > 0.01 && px[0] < 0 && nx[0] >= 0; }); return near(ans, s.t); } }, NUM)); }
    const L = r.pick([0.25, 0.5, 1, 2]);
    return q("長さ $" + L + "\\ \\mathrm{m}$ の単振り子を小さな振幅で振らせた。周期 [s] を求めよ。" + GN + DIG,
      sci(2 * Math.PI * Math.sqrt(L / G)), "振れが小さいとき $T = 2\\pi\\sqrt{\\dfrac{L}{g}}$（おもりの質量によらない）。",
      Object.assign({ _verify: function (ans) { const s = rk4(function (p) { return [-G / L * Math.sin(p[0])]; }, [0], [0.01], 1e-4, function (nx, nv, tt, px) { return tt > 0.01 && px[0] < 0 && nx[0] >= 0; }); return near(ans, s.t); } }, NUM));
  });
  Qd("円運動と単振動", "単振動の最大の速さ", function (r) {
    const A = r.pick([0.05, 0.1, 0.2]), m = r.pick([0.5, 1, 2]), k = r.pick([20, 50, 200]);
    return q("ばね定数 $" + k + "\\ \\mathrm{N/m}$ のばねにつけた質量 $" + m + "\\ \\mathrm{kg}$ のおもりが、なめらかな水平面上で振幅 $" + A + "\\ \\mathrm{m}$ の単振動をしている。速さの最大値 [m/s] を求めよ。" + DIG,
      sci(A * Math.sqrt(k / m)), "$v_{\\max} = A\\omega$、$\\omega = \\sqrt{k/m}$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function (p) { return [-k / m * p[0]]; }, [-A], [0], 1e-5, function (nx) { return nx[0] >= 0; }); return near(ans, s.v[0]); } }, NUM));
  });
  Qd("応用：円運動と単振動", "鉛直面内の円運動", function (r) {
    const kind = r.int(0, 1);
    if (kind === 0) return q("長さ $L$ の糸につけたおもりを、最下点で水平に打ち出して鉛直面内で 1 回転させたい。糸がたるまずに 1 回転するために最下点で必要な最小の速さを求めよ。" + SYM,
      { tex: "\\sqrt{5gL}", str: "sqrt(5*g*L)" }, "最高点で張力 $\\ge 0$：$m\\dfrac{v_{\\text{上}}^2}{L} \\ge mg$。エネルギー保存 $\\frac12 mv^2 = \\frac12 mv_{\\text{上}}^2 + 2mgL$ より $v \\ge \\sqrt{5gL}$。",
      { _verify: function (f) { // 最小の速さで打ち出したとき、最高点で張力が 0（向心加速度 = g）になるか
        const L = ENV.L, v0 = f(env()); const s = rk4(function (p, v) { return [-G / L * Math.sin(p[0])]; }, [0], [v0 / L], 1e-5, function (nx) { return nx[0] >= Math.PI; });
        const vt = s.v[0] * L; return Math.abs(vt * vt / L - G) < 0.02 * G; } });
    const v0 = r.int(5, 9), L = r.pick([0.5, 0.8, 1]), m = r.pick([0.1, 0.2, 0.5]);
    const vt2 = v0 * v0 - 4 * G * L, T = m * vt2 / L - m * G;
    if (T < 0) return q("長さ $L$ の糸につけたおもりを、最下点で水平に打ち出して鉛直面内で 1 回転させたい。糸がたるまずに 1 回転するために最下点で必要な最小の速さを求めよ。" + SYM,
      { tex: "\\sqrt{5gL}", str: "sqrt(5*g*L)" }, "最高点で張力 $\\ge 0$ の条件とエネルギー保存から $v \\ge \\sqrt{5gL}$。",
      { _verify: function (f) { const Lx = ENV.L, vv = f(env()); const s = rk4(function (p) { return [-G / Lx * Math.sin(p[0])]; }, [0], [vv / Lx], 1e-5, function (nx) { return nx[0] >= Math.PI; }); const vt = s.v[0] * Lx; return Math.abs(vt * vt / Lx - G) < 0.02 * G; } });
    return q("長さ $" + L + "\\ \\mathrm{m}$ の糸につけた質量 $" + m + "\\ \\mathrm{kg}$ のおもりを、最下点で水平に速さ $" + v0 + "\\ \\mathrm{m/s}$ で打ち出した。最高点での糸の張力 [N] を求めよ。" + GN + DIG,
      sci(T), "エネルギー保存で最高点の速さ $v_{\\text{上}}^2 = v_0^2 - 4gL$。最高点の運動方程式 $m\\dfrac{v_{\\text{上}}^2}{L} = T + mg$。",
      Object.assign({ _verify: function (ans) { const s = rk4(function (p) { return [-G / L * Math.sin(p[0])]; }, [0], [v0 / L], 1e-5, function (nx) { return nx[0] >= Math.PI; }); const vt = s.v[0] * L; return near(ans, m * vt * vt / L - m * G); } }, NUM));
  });
  Qd("応用：円運動と単振動", "円錐振り子", function (r) {
    const L = r.pick([0.5, 1, 2]), th = r.pick([30, 45, 60]);
    return q("長さ $" + L + "\\ \\mathrm{m}$ の糸につけたおもりが、糸と鉛直線のなす角 $" + th + "^\\circ$ を保って水平面内で等速円運動している（円錐振り子）。周期 [s] を求めよ。" + GN + DIG,
      sci(2 * Math.PI * Math.sqrt(L * Math.cos(th * DEG) / G)), "半径 $r = L\\sin\\theta$。$T\\cos\\theta = mg$、$T\\sin\\theta = mr\\omega^2$ より $\\omega^2 = \\dfrac{g}{L\\cos\\theta}$、周期 $2\\pi\\sqrt{\\dfrac{L\\cos\\theta}{g}}$。",
      Object.assign({ _verify: function (ans) { // 3 次元で糸の拘束の代わりに求めた角速度の円運動が力のつり合いを満たすか
        const w = 2 * Math.PI / ans, rr = L * Math.sin(th * DEG), Ttens = rr * w * w / Math.sin(th * DEG); return Math.abs(Ttens * Math.cos(th * DEG) - G) < 0.11 * G; } }, NUM));
  });

  // =====================================================================
  // 万有引力
  // =====================================================================
  Qd("万有引力", "第一宇宙速度", function (r) {
    const kind = r.int(0, 1);
    if (kind === 0) return q("地球の半径を $R$、地表での重力加速度の大きさを $g$ とする。地表すれすれを回る人工衛星の速さ（第一宇宙速度）を求めよ。" + SYM,
      { tex: "\\sqrt{gR}", str: "sqrt(g*R)" }, "万有引力が向心力：$\\dfrac{GMm}{R^2} = m\\dfrac{v^2}{R}$、地表で $\\dfrac{GM}{R^2} = g$ より $v = \\sqrt{gR}$。",
      { _verify: function (f) { const v = f(env()); const s = rk4(function (p) { const d = Math.hypot(p[0], p[1]); const gm = ENV.g * ENV.R * ENV.R; return [-gm * p[0] / (d * d * d), -gm * p[1] / (d * d * d)]; }, [ENV.R, 0], [0, v], 1e-4, function (nx, nv, tt) { return tt > 2 * Math.PI * ENV.R / v; }); return Math.abs(Math.hypot(s.x[0], s.x[1]) - ENV.R) < 0.01 * ENV.R; } });
    return q("地球の半径を $6.4\\times10^{6}\\ \\mathrm{m}$ として、第一宇宙速度 [m/s] を求めよ。" + GN + DIG,
      sci(Math.sqrt(G * 6.4e6)), "$v = \\sqrt{gR}$。", Object.assign({ _verify: function (ans) { return near(ans * ans / 6.4e6, G); } }, NUM));
  });
  Qd("万有引力", "ケプラーの第 3 法則", function (r) {
    const n = r.pick([4, 9, 16]);
    return q("惑星 A の公転軌道の半径（楕円なら半長軸）は惑星 B の $" + n + "$ 倍である。A の公転周期は B の何倍か。",
      { tex: String(Math.round(Math.pow(n, 1.5))), str: String(Math.round(Math.pow(n, 1.5))) }, "$T^2 \\propto a^3$ より $T \\propto a^{3/2}$。$" + n + "^{3/2} = " + Math.round(Math.pow(n, 1.5)) + "$。",
      { _verify: function (ans) { // 円軌道を数値計算して周期を比べる
        const per = function (a) { const v = Math.sqrt(1 / a); const s = rk4(function (p) { const d = Math.hypot(p[0], p[1]); return [-p[0] / (d * d * d), -p[1] / (d * d * d)]; }, [a, 0], [0, v], 1e-3 * a, function (nx, nv, tt, px) { return tt > 0.1 && px[1] < 0 && nx[1] >= 0; }); return s.t; };
        return near(ans, per(n) / per(1), 0.02); } });
  });

  // =====================================================================
  // 剛体
  // =====================================================================
  Qd("剛体", "慣性モーメント", function (r) {
    const items = [["質量 $M$、長さ $L$ の一様な細い棒の、端を通り棒に垂直な軸のまわり", "\\frac{ML^2}{3}", "M*L^2/3", function () { return integ(function (x) { return x * x; }, 0, ENV.L) * ENV.M / ENV.L; }],
      ["質量 $M$、長さ $L$ の一様な細い棒の、中心を通り棒に垂直な軸のまわり", "\\frac{ML^2}{12}", "M*L^2/12", function () { return integ(function (x) { return x * x; }, -ENV.L / 2, ENV.L / 2) * ENV.M / ENV.L; }],
      ["質量 $M$、半径 $R$ の一様な円板の、中心を通り円板に垂直な軸のまわり", "\\frac{MR^2}{2}", "M*R^2/2", function () { return integ(function (s) { return s * s * 2 * Math.PI * s; }, 0, ENV.R) * ENV.M / (Math.PI * ENV.R * ENV.R); }],
      ["質量 $M$、半径 $R$ の薄い円環の、中心を通り円環に垂直な軸のまわり", "MR^2", "M*R^2", function () { return ENV.M * ENV.R * ENV.R; }]];
    const it = r.pick(items);
    return q(it[0] + "の慣性モーメントを求めよ。" + SYM, { tex: it[1], str: it[2] }, "$I = \\int r^2\\,dm$ を計算する。",
      { _verify: function (f) { return near(f(env()), it[3](), 1e-4); } });
  });
  Qd("剛体", "棒のつり合い（力のモーメント）", function (r) {
    const L = r.pick([2, 4, 6]), W = r.pick([10, 20, 40]), w = r.pick([5, 10, 20]), xw = r.int(1, L - 1);
    const kind = r.int(0, 1);
    // 両端を支える長さ L、重さ W の一様な棒の、左端から xw の位置に重さ w のおもり
    const RB = (W * L / 2 + w * xw) / L, RA = W + w - RB;
    return q("長さ $" + L + "\\ \\mathrm{m}$、重さ $" + W + "\\ \\mathrm{N}$ の一様な棒の両端 A, B を台で支え、A から $" + xw + "\\ \\mathrm{m}$ の位置に重さ $" + w + "\\ \\mathrm{N}$ のおもりをつるした。" + (kind === 0 ? "A" : "B") + " が棒を支える力 [N] を求めよ。" + DIG,
      sci(kind === 0 ? RA : RB), "力のつり合い $R_A + R_B = W + w$ と、A のまわりの力のモーメントのつり合い $R_B L = W\\cdot\\frac{L}{2} + w\\,x$。",
      Object.assign({ _verify: function (ans) { const ra = kind === 0 ? ans : W + w - ans, rb = W + w - ra; return Math.abs(rb * L - W * L / 2 - w * xw) < 0.06 * W * L && Math.abs(ra * 0 + rb * L - (W * L / 2 + w * xw)) < 0.06 * W * L; } }, NUM));
  });
  Qd("応用：剛体", "斜面を転がる物体", function (r) {
    const items = [["一様な円柱", "\\sqrt{\\frac{4gh}{3}}", "sqrt(4*g*h/3)", 0.5], ["一様な球", "\\sqrt{\\frac{10gh}{7}}", "sqrt(10*g*h/7)", 0.4], ["薄い円筒（パイプ）", "\\sqrt{gh}", "sqrt(g*h)", 1]];
    const it = r.pick(items);
    return q(it[0] + "が、高さ $h$ の斜面をすべらずに転がり下りた。静止から転がり始めたとき、下端での重心の速さを求めよ。" + SYM,
      { tex: it[1], str: it[2] }, "$mgh = \\frac12 mv^2 + \\frac12 I\\omega^2$、すべらないので $v = R\\omega$。" + it[0] + "は $I = " + (it[3] === 1 ? "" : it[3] === 0.5 ? "\\frac12 " : "\\frac25 ") + "mR^2$。",
      { _verify: function (f) { // 斜面方向の運動方程式 (m + I/R²) a = mg sinθ を数値計算
        const th = 30 * DEG, a = G * Math.sin(th) / (1 + it[3]), dist = ENV.h / Math.sin(th);
        const s = rk4(function () { return [a]; }, [0], [0], 1e-4, function (nx) { return nx[0] >= dist; }); return near(f(env({ g: G })), s.v[0], 0.01); } });
  });
  Qd("応用：剛体", "角運動量の保存", function (r) {
    const n = r.pick([2, 3, 4]);
    return q("回転いすに座った人が腕を広げて回転している。腕を縮めて慣性モーメントを $\\frac{1}{" + n + "}$ にしたとき、回転の角速度は何倍になるか。また回転の運動エネルギーは何倍になるか。答えは角速度の倍率だけを書け。",
      { tex: String(n), str: String(n) }, "外からのトルクがないので角運動量 $I\\omega$ が保存：$\\omega' = " + n + "\\omega$。運動エネルギー $\\frac12 I\\omega^2$ は $" + n + "$ 倍になる（腕を縮める仕事の分）。",
      { _verify: function (ans) { const I = 2, w = 3; return near((I / n) * ans * w, I * w, 1e-9); } });
  });

  function integ(f, a, b) { const n = 2000, h = (b - a) / n; let s = f(a) + f(b); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h); return s * h / 3; }

  registerExam({
    format: "answer",
    title: "力学",
    testCount: 10,
    practiceCount: 5,
    extraKeys: [["$h$", "h"], ["$L$", "L"], ["$M$", "M"], ["$\\sqrt{\\square}$", "sqrt(|)"], ["$\\pi$", "pi"]],
    help: [
      "数値の答えは有効数字 2 桁を目安に書きます（相対誤差 5% まで正解）。<code>9.8</code>、<code>1.2e3</code>、<code>1.2*10^3</code> のどれでもかまいません。単位は書きません。",
      "文字式の答えは、問題文の文字（m, M, g, h, L, R など）で書きます。√ は <code>sqrt(2*g*h)</code> や √ キーで書けます。",
      "向きのある量（速度など）は、問題で決めた向きを正として符号も書きます。"
    ],
    questions: questions
  });
})();

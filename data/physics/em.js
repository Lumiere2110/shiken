// 物理学 ／ 電磁気学（静電場）
// 講義「物理学Ⅱ 静電場①〜⑤」の内容（クーロンの法則・電場・ガウスの法則・電位・静電容量とエネルギー）
// をもとに作った練習問題。過去問ではなくオリジナルの類題で、解くたびに数値や条件が変わる。
// 文字式の答えは「同じ式かどうか」で判定する（ε0 は ε0・ε₀ のどちらで書いてもよい）。
// 数値の答えは相対誤差 5% まで正解にする（有効数字 2 桁を想定）。
(function () {
  "use strict";

  // ---------- 道具 ----------
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  // 分数 p/q を {tex, str} に（既約・符号は分子）
  function frac(p, q) {
    if (q < 0) { p = -p; q = -q; }
    const g = gcd(p, q); p /= g; q /= g;
    if (q === 1) return { tex: String(p), str: String(p), v: p };
    return { tex: (p < 0 ? "-" : "") + "\\frac{" + Math.abs(p) + "}{" + q + "}", str: "(" + p + "/" + q + ")", v: p / q };
  }
  // 数値を有効数字 2 桁の a×10^n に
  function sci(x) {
    if (x === 0) return { tex: "0", str: "0" };
    let n = Math.floor(Math.log10(Math.abs(x)));
    let m = Math.round(x / Math.pow(10, n) * 10) / 10;
    if (Math.abs(m) >= 10) { m /= 10; n++; }
    const ms = m.toFixed(1);
    if (n === 0) return { tex: ms, str: ms };
    return { tex: ms + "\\times 10^{" + n + "}", str: ms + "e" + n };
  }
  // 問題を組み立てる（ans は {tex, str}）
  function q(text, ans, expl, extra) {
    return Object.assign({ text: text, answer: ans.str, answerDisplay: "$" + ans.tex + "$", explanation: expl }, extra || {});
  }
  function shuffle(r, a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = r.int(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // 選択式（choices[0] が正解）
  function choice(r, text, opts, expl) {
    const order = shuffle(r, opts.map(function (_, i) { return i; }));
    const labels = ["a", "b", "c", "d", "e", "f"], k = order.indexOf(0);
    return {
      text: text, choices: order.map(function (i) { return opts[i]; }), match: "set",
      answer: labels[k], answerDisplay: labels[k] + "（" + opts[0] + "）", explanation: expl
    };
  }
  const NUM = { tolerance: 0.05, relative: true };
  const K = "$k_0 = \\dfrac{1}{4\\pi\\varepsilon_0} = 9.0\\times 10^{9}\\ \\mathrm{N\\,m^2/C^2}$";
  const SYM = "（答えは文字式で。$\\varepsilon_0$ はそのまま使ってよい）";

  const questions = [
    // ===================== クーロンの法則 =====================
    { category: "クーロンの法則", type: "クーロン力の大きさ", generate: function (r) {
        const a = r.int(1, 9), b = r.int(1, 9), d = r.pick([10, 20, 30, 50]);
        const F = 9.0e9 * a * 1e-6 * b * 1e-6 / Math.pow(d / 100, 2);
        return q("真空中で、$" + a + "\\ \\mathrm{\\mu C}$ と $" + b + "\\ \\mathrm{\\mu C}$ の点電荷が $" + d +
          "\\ \\mathrm{cm}$ 離れて置かれている。2 つの電荷の間にはたらくクーロン力の大きさ $F$ [N] を有効数字 2 桁で求めよ。" + K + " とする。",
          sci(F), "$F = k_0\\dfrac{q_1 q_2}{r^2}$ に $q_1 = " + a + "\\times10^{-6}$, $q_2 = " + b + "\\times10^{-6}$, $r = " + (d / 100) + "$ を代入する。", NUM);
    } },
    { category: "クーロンの法則", type: "クーロン力は何倍になるか", generate: function (r) {
        const a = r.int(1, 4), b = r.int(1, 4), c = r.int(2, 4);
        const f = frac(a * b, c * c);
        return q("2 つの点電荷の間にクーロン力 $F$ がはたらいている。一方の電荷を $" + a + "$ 倍、もう一方を $" + b +
          "$ 倍にし、距離を $" + c + "$ 倍にすると、クーロン力は $F$ の何倍になるか。",
          f, "$F \\propto \\dfrac{q_1 q_2}{r^2}$ なので $\\dfrac{" + a + "\\times" + b + "}{" + c + "^2} = " + f.tex + "$ 倍。");
    } },
    { category: "クーロンの法則", type: "力がつり合う位置", generate: function (r) {
        const n = r.int(2, 4);
        const ans = frac(1, 1 + n);
        return q("$x$ 軸上の原点に正の点電荷 $q$、$x = d$ に正の点電荷 $" + (n * n) +
          "q$ を置いた。2 つの電荷の間（$0 < x < d$）で、第 3 の電荷が受ける力が 0 になる位置 $x$ を $d$ で表せ。",
          { tex: ans.tex + "d", str: ans.str + "*d" },
          "$\\dfrac{q}{x^2} = \\dfrac{" + (n * n) + "q}{(d-x)^2}$ より $d - x = " + n + "x$、よって $x = " + ans.tex + "d$。第 3 の電荷の符号や大きさにはよらない。");
    } },
    { category: "クーロンの法則", type: "重ね合わせ（双極子の近くの電荷）", generate: function (r) {
        const n = r.int(1, 3);
        const den = (1 + n * n), tex = den === 2 ? "2\\sqrt{2}" : den + "\\sqrt{" + den + "}";
        return q("$xy$ 平面上の $(a, 0)$ に $+q$、$(-a, 0)$ に $-q$ の点電荷がある。$(0, " + (n === 1 ? "" : n) +
          "a)$ に置いた点電荷 $Q$（$q, Q > 0$）が受ける力の大きさを求めよ。" + SYM,
          { tex: "\\frac{qQ}{2\\pi\\varepsilon_0 a^2 \\cdot " + tex + "}", str: "q*Q/(2*pi*ε0*a^2*" + den + "^(3/2))" },
          "2 つの力の $y$ 成分は打ち消し合い、$x$ 成分（$-x$ 向き）だけが残る。距離 $\\sqrt{" + den + "}\\,a$、" +
          "それぞれの $x$ 成分は $\\dfrac{qQ}{4\\pi\\varepsilon_0 (" + den + "a^2)}\\cdot\\dfrac{a}{\\sqrt{" + den + "}\\,a}$ で、2 つ分を足す。");
    } },

    // ===================== 電場 =====================
    { category: "電場", type: "点電荷のつくる電場", generate: function (r) {
        const a = r.int(1, 9), d = r.pick([10, 20, 30, 50]);
        const E = 9.0e9 * a * 1e-9 / Math.pow(d / 100, 2);
        return q("真空中の点電荷 $" + a + "\\ \\mathrm{nC}$ から $" + d + "\\ \\mathrm{cm}$ 離れた点の電場の大きさ $E$ [N/C] を有効数字 2 桁で求めよ。" + K + " とする。",
          sci(E), "$E = k_0\\dfrac{Q}{r^2}$。$1\\ \\mathrm{nC} = 10^{-9}\\ \\mathrm{C}$。", NUM);
    } },
    { category: "電場", type: "2 つの点電荷の中点の電場", generate: function (r) {
        const m = r.nonzero(-3, 3), n = r.nonzero(-3, 3);
        const c = m - n;
        const tx = function (v) { return v === 1 ? "" : v === -1 ? "-" : String(v); };
        const ans = c === 0 ? { tex: "0", str: "0" } :
          { tex: (c < 0 ? "-" : "") + "\\frac{" + (Math.abs(c) === 1 ? "" : Math.abs(c)) + "Q}{\\pi\\varepsilon_0 d^2}", str: c + "*Q/(pi*ε0*d^2)" };
        return q("$x$ 軸上の原点に $" + tx(m) + "Q$、$x = d$ に $" + tx(n) + "Q$ の点電荷がある（$Q > 0$）。中点 $x = \\dfrac{d}{2}$ での電場の $x$ 成分 $E_x$ を求めよ（$+x$ 向きを正とする）。" + SYM,
          ans, "距離はどちらも $d/2$。原点の電荷がつくる $E_x$ は $\\dfrac{" + tx(m) + "Q}{4\\pi\\varepsilon_0 (d/2)^2}$、$x=d$ の電荷は向きが逆なので $-\\dfrac{" + tx(n) + "Q}{4\\pi\\varepsilon_0 (d/2)^2}$。足すと $\\dfrac{(" + m + ")-(" + n + ")}{\\pi\\varepsilon_0 d^2}Q$。");
    } },
    { category: "電場", type: "平行な 2 本の直線電荷", generate: function (r) {
        const same = r.int(0, 1) === 1;
        return q("距離 $d$ 離れた平行な 2 本の無限に長い直線に、線電荷密度 $\\lambda$ と $" + (same ? "" : "-") +
          "\\lambda$ の電荷が一様に分布している（$\\lambda > 0$）。2 本の直線のちょうど中間の位置での電場の大きさを求めよ。" + SYM,
          same ? { tex: "0", str: "0" } : { tex: "\\frac{2\\lambda}{\\pi\\varepsilon_0 d}", str: "2*λ/(pi*ε0*d)" },
          "1 本の直線電荷がつくる電場は $E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}$（直線から垂直に外向き）。中点では $r = d/2$。" +
          (same ? "同符号なので向きが逆になり打ち消し合う。" : "異符号なので向きがそろい、$2\\times\\dfrac{\\lambda}{2\\pi\\varepsilon_0 (d/2)}$。"));
    } },
    { category: "電場", type: "平行な 2 枚の平面電荷", generate: function (r) {
        const same = r.int(0, 1) === 1, inside = r.int(0, 1) === 1;
        const zero = same === inside;
        return q("平行に置いた 2 枚の無限に広い平面に、面電荷密度 $\\sigma$ と $" + (same ? "" : "-") +
          "\\sigma$ の電荷が一様に分布している（$\\sigma > 0$）。2 枚の平面の" + (inside ? "間" : "外側") + "の電場の大きさを求めよ。" + SYM,
          zero ? { tex: "0", str: "0" } : { tex: "\\frac{\\sigma}{\\varepsilon_0}", str: "σ/ε0" },
          "1 枚の平面がつくる電場は距離によらず $\\dfrac{\\sigma}{2\\varepsilon_0}$ で、面に垂直。2 枚分を向きに注意して重ね合わせる。" +
          (zero ? "この領域では向きが逆で打ち消し合う。" : "この領域では向きがそろい $\\dfrac{\\sigma}{\\varepsilon_0}$。"));
    } },
    { category: "電場", type: "円環電荷の中心軸上の電場", generate: function (r) {
        const kind = r.int(0, 2);
        if (kind === 2) {
          return q("半径 $a$ の円環に全電荷 $Q$ が一様に分布している。中心軸上で電場の大きさが最大になる位置の、中心からの距離 $z$（$z > 0$）を求めよ。",
            { tex: "\\frac{a}{\\sqrt{2}}", str: "a/sqrt(2)" },
            "$E_z = \\dfrac{Qz}{4\\pi\\varepsilon_0 (a^2+z^2)^{3/2}}$ を $z$ で微分して 0 とおくと $a^2 - 2z^2 = 0$。");
        }
        const n = kind === 0 ? 1 : r.int(2, 3);
        const den = 1 + n * n, tex = den === 2 ? "2\\sqrt{2}" : den + "\\sqrt{" + den + "}";
        return q("半径 $a$ の円環に全電荷 $Q$ が一様に分布している。中心軸上で、中心から距離 $z = " + (n === 1 ? "" : n) + "a$ の点の電場の大きさを求めよ。" + SYM,
          { tex: "\\frac{" + (n === 1 ? "" : n) + "Q}{4\\pi\\varepsilon_0 a^2\\cdot " + tex + "}", str: n + "*Q/(4*pi*ε0*a^2*" + den + "^(3/2))" },
          "中心軸上の電場は $E_z = \\dfrac{Qz}{4\\pi\\varepsilon_0 (a^2+z^2)^{3/2}}$（軸に垂直な成分は対称性で打ち消す）。$z = " + n + "a$ を代入。");
    } },
    { category: "電場", type: "電気双極子の電場", generate: function (r) {
        const axis = r.int(0, 1) === 1;
        return q("電気双極子モーメント $p = qd$ の電気双極子から十分遠い距離 $r$（$r \\gg d$）の点の電場の大きさを求めよ。点は双極子の" +
          (axis ? "軸の延長線上" : "軸の垂直二等分面上") + "にある。答えは $p$ を使わず $q, d$ で表せ。" + SYM,
          axis ? { tex: "\\frac{qd}{2\\pi\\varepsilon_0 r^3}", str: "q*d/(2*pi*ε0*r^3)" } : { tex: "\\frac{qd}{4\\pi\\varepsilon_0 r^3}", str: "q*d/(4*pi*ε0*r^3)" },
          "双極子の電場は $r^3$ に反比例する。" + (axis ? "軸上では $E = \\dfrac{2p}{4\\pi\\varepsilon_0 r^3}$。" : "垂直二等分面上では $E = \\dfrac{p}{4\\pi\\varepsilon_0 r^3}$（向きは $-p$ 方向）。"));
    } },

    // ===================== ガウスの法則 =====================
    { category: "ガウスの法則", type: "閉曲面を貫く電気力線の数（電束）", generate: function (r) {
        const cs = [r.nonzero(-4, 4), r.nonzero(-4, 4), r.nonzero(-4, 4), r.nonzero(-4, 4)];
        const ins = [true, r.int(0, 1) === 1, r.int(0, 1) === 1, false];
        let sumIn = 0;
        const list = cs.map(function (c, i) { if (ins[i]) sumIn += c; return "$" + (c === 1 ? "" : c === -1 ? "-" : c) + "q$（" + (ins[i] ? "内側" : "外側") + "）"; });
        return q("閉曲面のまわりに点電荷 " + list.join("、") + " がある。閉曲面から外向きに出る電場の面積分（電束） $\\displaystyle\\oint \\boldsymbol{E}\\cdot d\\boldsymbol{S}$ を求めよ。" + SYM,
          sumIn === 0 ? { tex: "0", str: "0" } : { tex: (sumIn === 1 ? "" : sumIn === -1 ? "-" : sumIn) + "\\frac{q}{\\varepsilon_0}", str: sumIn + "*q/ε0" },
          "ガウスの法則 $\\oint \\boldsymbol{E}\\cdot d\\boldsymbol{S} = \\dfrac{Q_{\\text{内}}}{\\varepsilon_0}$。外側の電荷は関係しない。内側の合計は $" + sumIn + "q$。");
    } },
    { category: "ガウスの法則", type: "一様に帯電した球の電場", generate: function (r) {
        const inside = r.int(0, 1) === 1, n = r.int(2, 3);
        const rTex = inside ? "\\frac{R}{" + n + "}" : n + "R";
        return q("半径 $R$ の球の内部に全電荷 $Q$ が一様に分布している。中心から距離 $r = " + rTex + "$ の点の電場の大きさを $Q, R$ で表せ。" + SYM,
          inside ? { tex: "\\frac{Q}{" + (4 * n) + "\\pi\\varepsilon_0 R^2}", str: "Q/(" + (4 * n) + "*pi*ε0*R^2)" }
                 : { tex: "\\frac{Q}{" + (4 * n * n) + "\\pi\\varepsilon_0 R^2}", str: "Q/(" + (4 * n * n) + "*pi*ε0*R^2)" },
          "半径 $r$ の同心球面をガウス面にとると $4\\pi r^2 E = \\dfrac{Q_{\\text{内}}}{\\varepsilon_0}$。" +
          (inside ? "内側では $Q_{\\text{内}} = Q\\dfrac{r^3}{R^3}$ なので $E = \\dfrac{Qr}{4\\pi\\varepsilon_0 R^3}$。" : "外側では $Q_{\\text{内}} = Q$ なので $E = \\dfrac{Q}{4\\pi\\varepsilon_0 r^2}$（点電荷と同じ）。"));
    } },
    { category: "ガウスの法則", type: "厚みのある平板の電場", generate: function (r) {
        const inside = r.int(0, 1) === 1, n = r.int(2, 4);
        return q("$-d \\le x \\le d$ の無限に広い平板の中に、電荷が一様な体積密度 $\\rho$ で分布している。" +
          (inside ? "$x = \\dfrac{d}{" + n + "}$" : "$x = " + n + "d$") + " での電場の大きさを求めよ。" + SYM,
          inside ? { tex: "\\frac{\\rho d}{" + n + "\\varepsilon_0}", str: "ρ*d/(" + n + "*ε0)" } : { tex: "\\frac{\\rho d}{\\varepsilon_0}", str: "ρ*d/ε0" },
          "対称性から電場は $x$ 方向で $E(-x) = -E(x)$。$x = 0$ を挟む底面積 $S$ の円筒をガウス面にとると $2SE = \\dfrac{Q_{\\text{内}}}{\\varepsilon_0}$。" +
          (inside ? "内側は $Q_{\\text{内}} = 2Sx\\rho$ より $E = \\dfrac{\\rho x}{\\varepsilon_0}$。" : "外側は $Q_{\\text{内}} = 2Sd\\rho$ より $E = \\dfrac{\\rho d}{\\varepsilon_0}$（距離によらない）。"));
    } },
    { category: "ガウスの法則", type: "同軸円筒の電場", generate: function (r) {
        const region = r.int(0, 2);
        const where = ["内側の円筒の内部（$r < a$）", "2 つの円筒の間（$a < r < b$）", "外側の円筒の外（$r > b$）"][region];
        return q("半径 $a$ の細い円筒面に単位長さあたり $\\lambda$、それを囲む半径 $b$（$b > a$）の同軸円筒面に単位長さあたり $-\\lambda$ の電荷が一様に分布している（無限に長い）。" +
          where + "で、中心軸から距離 $r$ の点の電場の大きさを求めよ。" + SYM,
          region === 1 ? { tex: "\\frac{\\lambda}{2\\pi\\varepsilon_0 r}", str: "λ/(2*pi*ε0*r)" } : { tex: "0", str: "0" },
          "半径 $r$・長さ $l$ の同軸円筒をガウス面にとると $2\\pi r l E = \\dfrac{Q_{\\text{内}}}{\\varepsilon_0}$。" +
          ["内側には電荷がないので 0。", "内側の電荷は $\\lambda l$ なので $E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}$。", "内側の電荷の合計は $\\lambda l - \\lambda l = 0$ なので 0。"][region]);
    } },
    { category: "ガウスの法則", type: "電場の性質（選択）", generate: function (r) {
        const k = r.int(0, 3);
        if (k === 0) return choice(r, "一様に帯電した薄い球殻（半径 $a$）の内部の電場はどうなるか。",
          ["どこでも 0", "中心からの距離に比例する", "中心からの距離の 2 乗に反比例する", "どこでも一定（0 ではない）"],
          "球殻の内部に同心球面のガウス面をとると、内側の電荷は 0 なので $E = 0$。");
        if (k === 1) return choice(r, "一様に帯電した無限に広い平面がつくる電場の大きさは、平面からの距離とどのような関係にあるか。",
          ["距離によらず一定", "距離に反比例する", "距離の 2 乗に反比例する", "距離に比例する"],
          "$E = \\dfrac{\\sigma}{2\\varepsilon_0}$ で、距離 $r$ を含まない。向きは平面に垂直。");
        if (k === 2) return choice(r, "無限に長い直線電荷がつくる電場の大きさは、直線からの距離 $r$ とどのような関係にあるか。",
          ["r に反比例する", "r の 2 乗に反比例する", "r によらず一定", "r の 3 乗に反比例する"],
          "$E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}$。このため電位は $\\log r$ を含み、無限遠を基準にできない。");
        return choice(r, "一様に帯電した球（半径 $R$）の外側の電場について正しいものはどれか。",
          ["全電荷が中心に集まった点電荷の電場と同じ", "距離によらず一定", "球の表面で最小になる", "0 になる"],
          "外側に同心球面のガウス面をとると $4\\pi r^2 E = Q/\\varepsilon_0$ で、点電荷の電場と同じ形になる。");
    } },

    // ===================== 電位 =====================
    { category: "電位", type: "点電荷の電位", generate: function (r) {
        const a = r.nonzero(-9, 9), d = r.pick([10, 20, 30, 50]);
        const V = 9.0e9 * a * 1e-9 / (d / 100);
        return q("点電荷 $" + a + "\\ \\mathrm{nC}$ から $" + d + "\\ \\mathrm{cm}$ 離れた点の電位 $\\phi$ [V] を有効数字 2 桁で求めよ（無限遠を基準とする）。" + K + " とする。",
          sci(V), "$\\phi = k_0\\dfrac{Q}{r}$。電位はスカラーなので符号もそのまま残る。", NUM);
    } },
    { category: "電位", type: "正方形の中心の電位", generate: function (r) {
        const cs = [r.nonzero(-3, 3), r.nonzero(-3, 3), r.nonzero(-3, 3), r.nonzero(-3, 3)];
        const s = cs[0] + cs[1] + cs[2] + cs[3];
        const t = function (c) { return c === 1 ? "" : c === -1 ? "-" : String(c); };
        return q("1 辺 $a$ の正方形の 4 つの頂点に、点電荷 $" + cs.map(function (c) { return t(c) + "q"; }).join(",\\ ") +
          "$ を置いた。正方形の中心の電位を求めよ（無限遠を基準とする）。" + SYM,
          s === 0 ? { tex: "0", str: "0" } : { tex: "\\frac{" + (s === 1 ? "" : s === -1 ? "-" : s) + "\\sqrt{2}\\,q}{4\\pi\\varepsilon_0 a}", str: s + "*sqrt(2)*q/(4*pi*ε0*a)" },
          "中心から各頂点までの距離は $\\dfrac{a}{\\sqrt{2}}$。電位はスカラーの和なので $\\dfrac{(" + s + ")q}{4\\pi\\varepsilon_0 (a/\\sqrt{2})}$。");
    } },
    { category: "電位", type: "電荷を運ぶ仕事", generate: function (r) {
        const n = r.int(2, 4);
        return q("原点に固定した点電荷 $Q$（$Q > 0$）から距離 $" + n + "a$ の点にある点電荷 $q$（$q > 0$）を、距離 $a$ の点までゆっくり運ぶ。外力のする仕事 $W$ を求めよ。" + SYM,
          { tex: "\\frac{" + (n - 1) + "qQ}{" + (4 * n) + "\\pi\\varepsilon_0 a}", str: (n - 1) + "*q*Q/(" + (4 * n) + "*pi*ε0*a)" },
          "$W = q\\{\\phi(a) - \\phi(" + n + "a)\\} = \\dfrac{qQ}{4\\pi\\varepsilon_0}\\left(\\dfrac{1}{a} - \\dfrac{1}{" + n + "a}\\right)$。");
    } },
    { category: "電位", type: "一様に帯電した球の電位", generate: function (r) {
        const kind = r.int(0, 2);
        if (kind === 0) return q("半径 $R$ の球の内部に全電荷 $Q$ が一様に分布している。球の中心の電位を $Q, R$ で表せ（無限遠を基準とする）。" + SYM,
          { tex: "\\frac{3Q}{8\\pi\\varepsilon_0 R}", str: "3*Q/(8*pi*ε0*R)" },
          "$\\phi(r) = -\\int_\\infty^r E\\,dr$。外側の寄与 $\\dfrac{Q}{4\\pi\\varepsilon_0 R}$ に、内側 $\\int_0^R \\dfrac{Qr}{4\\pi\\varepsilon_0 R^3}dr = \\dfrac{Q}{8\\pi\\varepsilon_0 R}$ を足す。");
        if (kind === 1) return q("半径 $R$ の球の内部に全電荷 $Q$ が一様に分布している。中心から距離 $\\dfrac{R}{2}$ の点の電位を $Q, R$ で表せ（無限遠を基準とする）。" + SYM,
          { tex: "\\frac{11Q}{32\\pi\\varepsilon_0 R}", str: "11*Q/(32*pi*ε0*R)" },
          "内部の電位は $\\phi(r) = \\dfrac{Q(3R^2 - r^2)}{8\\pi\\varepsilon_0 R^3}$。$r = R/2$ を代入して $\\dfrac{Q}{8\\pi\\varepsilon_0 R}\\left(3 - \\dfrac14\\right)$。");
        const n = r.int(2, 4);
        return q("半径 $R$ の球の内部に全電荷 $Q$ が一様に分布している。中心から距離 $" + n + "R$ の点の電位を $Q, R$ で表せ（無限遠を基準とする）。" + SYM,
          { tex: "\\frac{Q}{" + (4 * n) + "\\pi\\varepsilon_0 R}", str: "Q/(" + (4 * n) + "*pi*ε0*R)" },
          "外側の電場は点電荷と同じなので、電位も $\\phi = \\dfrac{Q}{4\\pi\\varepsilon_0 r}$。");
    } },
    { category: "電位", type: "直線電荷の電位差", generate: function (r) {
        const n = r.int(2, 5);
        return q("無限に長い直線に線電荷密度 $\\lambda$（$\\lambda > 0$）の電荷が一様に分布している。直線から距離 $a$ の点と距離 $" + n +
          "a$ の点の電位差 $\\phi(a) - \\phi(" + n + "a)$ を求めよ。対数は自然対数 $\\log$ で書くこと。" + SYM,
          { tex: "\\frac{\\lambda}{2\\pi\\varepsilon_0}\\log " + n, str: "λ/(2*pi*ε0)*log(" + n + ")" },
          "$E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}$ より $\\phi(a) - \\phi(" + n + "a) = \\int_a^{" + n + "a} E\\,dr = \\dfrac{\\lambda}{2\\pi\\varepsilon_0}\\log\\dfrac{" + n + "a}{a}$。");
    } },
    { category: "電位", type: "電位から電場を求める", generate: function (r) {
        const A = r.nonzero(-4, 4), x0 = r.nonzero(-3, 3), y0 = r.nonzero(-3, 3), comp = r.int(0, 1);
        const Ex = -2 * A * x0 * y0, Ey = -A * x0 * x0;
        return q("電位が $\\phi(x, y) = " + (A === 1 ? "" : A === -1 ? "-" : A) + "x^2 y$ で表される（単位は省略）。点 $(" + x0 + ", " + y0 + ")$ での電場の " +
          (comp ? "$y$" : "$x$") + " 成分を求めよ。",
          { tex: String(comp ? Ey : Ex), str: String(comp ? Ey : Ex) },
          "$\\boldsymbol{E} = -\\nabla\\phi$。$E_x = -\\dfrac{\\partial\\phi}{\\partial x} = " + (-2 * A) + "xy$、$E_y = -\\dfrac{\\partial\\phi}{\\partial y} = " + (-A) + "x^2$。");
    } },

    // ===================== 静電容量とエネルギー =====================
    { category: "静電容量とエネルギー", type: "平行板コンデンサーの静電容量", generate: function (r) {
        const S = r.pick([10, 20, 50, 100]), d = r.pick([0.5, 1, 2]);
        const C = 8.85e-12 * S * 1e-4 / (d * 1e-3);
        return q("面積 $" + S + "\\ \\mathrm{cm^2}$ の 2 枚の極板を $" + d + "\\ \\mathrm{mm}$ 離した平行板コンデンサー（真空）の静電容量 $C$ [F] を有効数字 2 桁で求めよ。$\\varepsilon_0 = 8.85\\times10^{-12}\\ \\mathrm{F/m}$ とする。",
          sci(C), "$C = \\dfrac{\\varepsilon_0 S}{d}$。$1\\ \\mathrm{cm^2} = 10^{-4}\\ \\mathrm{m^2}$、$1\\ \\mathrm{mm} = 10^{-3}\\ \\mathrm{m}$。", NUM);
    } },
    { category: "静電容量とエネルギー", type: "極板を変えたときのエネルギー", generate: function (r) {
        const n = r.int(2, 4), fixQ = r.int(0, 1) === 1;
        const f = fixQ ? frac(n, 1) : frac(1, n);
        return q("平行板コンデンサーを充電したあと、" + (fixQ ? "電源から切り離してから" : "電源（電圧 $V$）につないだまま") +
          "極板間隔を $" + n + "$ 倍に広げた。コンデンサーに蓄えられた静電エネルギーは何倍になるか。",
          f, "$C = \\varepsilon_0 S/d$ は $\\dfrac{1}{" + n + "}$ 倍。" +
          (fixQ ? "電荷 $Q$ が一定なので $U = \\dfrac{Q^2}{2C}$ は $" + n + "$ 倍（広げる外力の仕事のぶん増える）。" : "電圧 $V$ が一定なので $U = \\dfrac12 CV^2$ は $\\dfrac{1}{" + n + "}$ 倍。"));
    } },
    { category: "静電容量とエネルギー", type: "コンデンサーの接続", generate: function (r) {
        const a = r.int(1, 6), b = r.int(1, 6), c = r.int(1, 6), kind = r.int(0, 1);
        const ans = kind === 0 ? frac(a * b + c * (a + b), a + b) : frac((a + b) * c, a + b + c);
        return q("静電容量 $C_1 = " + a + "\\ \\mathrm{\\mu F}$, $C_2 = " + b + "\\ \\mathrm{\\mu F}$, $C_3 = " + c + "\\ \\mathrm{\\mu F}$ のコンデンサーがある。" +
          (kind === 0 ? "$C_1$ と $C_2$ を直列につなぎ、それに $C_3$ を並列につないだ" : "$C_1$ と $C_2$ を並列につなぎ、それに $C_3$ を直列につないだ") +
          "ときの合成容量 [μF] を求めよ。",
          ans, "並列は $C = C_1 + C_2$、直列は $\\dfrac1C = \\dfrac1{C_1} + \\dfrac1{C_2}$。" +
          (kind === 0 ? "$\\dfrac{C_1C_2}{C_1+C_2} + C_3$。" : "$\\dfrac{(C_1+C_2)C_3}{C_1+C_2+C_3}$。"));
    } },
    { category: "静電容量とエネルギー", type: "静電エネルギーの計算", generate: function (r) {
        const C = r.pick([1, 2, 4, 5, 10]), V = r.pick([10, 20, 50, 100]);
        const U = 0.5 * C * 1e-6 * V * V;
        return q("静電容量 $" + C + "\\ \\mathrm{\\mu F}$ のコンデンサーを $" + V + "\\ \\mathrm{V}$ で充電した。蓄えられる静電エネルギー $U$ [J] を有効数字 2 桁で求めよ。",
          sci(U), "$U = \\dfrac12 CV^2 = \\dfrac{Q^2}{2C} = \\dfrac12 QV$。", NUM);
    } },
    { category: "静電容量とエネルギー", type: "電場のエネルギー密度", generate: function (r) {
        const a = r.int(1, 5);
        const u = 0.5 * 8.85e-12 * Math.pow(a * 1e6, 2);
        return q("真空中で大きさ $" + a + "\\times10^{6}\\ \\mathrm{V/m}$ の電場がある。この場所の電場のエネルギー密度 $u$ [J/m³] を有効数字 2 桁で求めよ。$\\varepsilon_0 = 8.85\\times10^{-12}\\ \\mathrm{F/m}$ とする。",
          sci(u), "$u = \\dfrac12 \\varepsilon_0 E^2$。平行板コンデンサーでは $u \\times Sd = \\dfrac12 CV^2$ となり、静電エネルギーと一致する。", NUM);
    } },
    { category: "静電容量とエネルギー", type: "孤立導体球・極板間の力", generate: function (r) {
        const kind = r.int(0, 2);
        if (kind === 0) return q("真空中に置いた半径 $R$ の孤立した導体球の静電容量を求めよ。" + SYM,
          { tex: "4\\pi\\varepsilon_0 R", str: "4*pi*ε0*R" },
          "電荷 $Q$ を与えると表面の電位は $\\dfrac{Q}{4\\pi\\varepsilon_0 R}$。$C = Q/\\phi$。");
        if (kind === 1) return q("真空中に置いた半径 $R$ の孤立した導体球に電荷 $Q$ を与えた。蓄えられる静電エネルギーを求めよ。" + SYM,
          { tex: "\\frac{Q^2}{8\\pi\\varepsilon_0 R}", str: "Q^2/(8*pi*ε0*R)" },
          "$C = 4\\pi\\varepsilon_0 R$ なので $U = \\dfrac{Q^2}{2C}$。");
        return q("面積 $S$ の極板に $\\pm Q$ の電荷を蓄えた平行板コンデンサー（真空）がある。極板どうしが引き合う力の大きさを求めよ。" + SYM,
          { tex: "\\frac{Q^2}{2\\varepsilon_0 S}", str: "Q^2/(2*ε0*S)" },
          "$Q$ 一定で間隔を $\\Delta d$ 広げると $U = \\dfrac{Q^2 d}{2\\varepsilon_0 S}$ が $\\dfrac{Q^2}{2\\varepsilon_0 S}\\Delta d$ 増える。これが外力の仕事 $F\\Delta d$ に等しい。" +
          "（片方の極板がつくる電場 $\\dfrac{\\sigma}{2\\varepsilon_0}$ が他方の電荷 $Q$ に及ぼす力と考えてもよい。）");
    } }
  ];

  registerExam({
    format: "answer",
    title: "電磁気学（静電場）",
    testCount: 10,
    practiceCount: 5,
    questions: questions
  });
})();

// 数学 ／ 微分・積分
// 関数を微分する・積分するだけの計算問題。どの問題も解くたびに係数や指数が変わる（類題）。
// 正解は「同じ関数かどうか」で判定するので、展開・因数分解・項の順番などの書き方は自由。
// 不定積分は積分定数の差を無視する（+C は書いても書かなくてもよい）。
(function () {
  "use strict";

  // ---------- 式を組み立てる道具 ----------
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  // 分数 p/q（既約・分母は正）
  function F(p, q) {
    q = q || 1;
    if (q < 0) { p = -p; q = -q; }
    const g = gcd(p, q);
    return { p: p / g, q: q / g };
  }
  function fmul(a, b) { return F(a.p * b.p, a.q * b.q); }
  function fadd(a, b) { return F(a.p * b.q + b.p * a.q, a.q * b.q); }
  function fTex(f) { return f.q === 1 ? String(f.p) : (f.p < 0 ? "-" : "") + "\\frac{" + Math.abs(f.p) + "}{" + f.q + "}"; }
  function fStr(f) { return f.q === 1 ? String(f.p) : "(" + f.p + "/" + f.q + ")"; }

  // 係数 c（整数か分数）× 本体 の項。first なら先頭の + を付けない
  function term(c, bodyTex, bodyStr, first) {
    if (typeof c === "number") c = F(c);
    if (c.p === 0) return { tex: "", str: "" };
    const neg = c.p < 0, a = F(Math.abs(c.p), c.q);
    const sign = neg ? "-" : first ? "" : "+";
    if (!bodyTex) return { tex: sign + fTex(a), str: sign + fStr(a) };
    const one = a.p === 1 && a.q === 1;
    return {
      tex: sign + (one ? "" : fTex(a)) + bodyTex,
      str: sign + (one ? "" : fStr(a) + "*") + "(" + bodyStr + ")"
    };
  }
  // 項の配列 [{c, tex, str}] を足し合わせる（0 の項は飛ばす）
  function sum(terms) {
    let tex = "", str = "", first = true;
    terms.forEach(function (t) {
      const r = term(t.c, t.tex, t.str, first);
      if (r.tex) { tex += r.tex; str += r.str; first = false; }
    });
    return { tex: tex || "0", str: str || "0" };
  }
  // 係数 c ÷ 分母 の分数（例: c=-3, 分母 x^2 → -\frac{3}{x^{2}}）
  function fr(c, denTex, denStr) {
    if (typeof c === "number") c = F(c);
    const neg = c.p < 0, p = Math.abs(c.p);
    return {
      tex: (neg ? "-" : "") + "\\frac{" + p + "}{" + (c.q === 1 ? "" : c.q) + denTex + "}",
      str: (neg ? "-" : "") + p + "/(" + (c.q === 1 ? "" : c.q + "*") + "(" + denStr + "))"
    };
  }
  function xp(n) { // x^n の本体
    if (n === 0) return { tex: "", str: "" };
    if (n === 1) return { tex: "x", str: "x" };
    return { tex: "x^{" + n + "}", str: "x^" + n };
  }
  function poly(coefs) { // coefs[n] = x^n の係数（高次から並べる）
    const ts = [];
    for (let n = coefs.length - 1; n >= 0; n--) { const b = xp(n); ts.push({ c: coefs[n], tex: b.tex, str: b.str }); }
    return sum(ts);
  }
  function lin(b, c) { // bx + c
    return sum([{ c: b, tex: "x", str: "x" }, { c: c }]);
  }
  function kx(k) { return k === 1 ? { tex: "x", str: "x" } : { tex: k + "x", str: k + "x" }; }
  function q(text, f, ans, expl, extra) {
    return Object.assign({
      text: text + "$$" + f + "$$",
      answer: ans.str,
      answerDisplay: "$" + ans.tex + "$",
      explanation: expl
    }, extra || {});
  }
  const D = "次の関数を $x$ で微分せよ。";
  const I = "次の不定積分を求めよ（積分定数は省略してよい）。";
  const DEF = "次の定積分を求めよ。";
  const LOGNOTE = "（$\\log$ は自然対数）";
  const UPC = { upToConstant: true };

  const questions = [
    // ===================== 微分 =====================
    { category: "微分", type: "多項式の微分", generate: function (r) {
        const deg = r.int(3, 5), c = [];
        for (let n = 0; n <= deg; n++) c.push(n === deg ? r.nonzero(-6, 6) : r.pick([0, r.int(-9, 9)]));
        const d = c.slice(1).map(function (v, n) { return v * (n + 1); });
        return q(D, "f(x) = " + poly(c).tex, poly(d), "$(x^n)' = nx^{n-1}$ を項ごとに使う。");
    } },
    { category: "微分", type: "分数・根号の微分", generate: function (r) {
        const a = r.nonzero(-6, 6);
        if (r.int(0, 1)) {
          const n = r.int(1, 4);
          const f = fr(a, xp(n).tex, xp(n).str);
          const ans = fr(-a * n, xp(n + 1).tex, xp(n + 1).str);
          return q(D, "f(x) = " + f.tex, ans, "$\\frac{1}{x^n} = x^{-n}$ と考えて $(x^{-n})' = -nx^{-n-1}$。");
        }
        const f = sum([{ c: a, tex: "\\sqrt{x}", str: "sqrt(x)" }]);
        const ans = fr(F(a, 2), "\\sqrt{x}", "sqrt(x)");
        return q(D, "f(x) = " + f.tex, ans, "$\\sqrt{x} = x^{1/2}$ なので $(\\sqrt{x})' = \\frac{1}{2\\sqrt{x}}$。");
    } },
    { category: "微分", type: "三角関数の微分", generate: function (r) {
        const a = r.nonzero(-5, 5), b = r.int(1, 4), u = kx(b), kind = r.int(0, 2);
        if (kind === 0) return q(D, "f(x) = " + sum([{ c: a, tex: "\\sin " + u.tex, str: "sin(" + u.str + ")" }]).tex,
          sum([{ c: a * b, tex: "\\cos " + u.tex, str: "cos(" + u.str + ")" }]), "$(\\sin kx)' = k\\cos kx$。");
        if (kind === 1) return q(D, "f(x) = " + sum([{ c: a, tex: "\\cos " + u.tex, str: "cos(" + u.str + ")" }]).tex,
          sum([{ c: -a * b, tex: "\\sin " + u.tex, str: "sin(" + u.str + ")" }]), "$(\\cos kx)' = -k\\sin kx$。");
        return q(D, "f(x) = " + sum([{ c: a, tex: "\\tan " + u.tex, str: "tan(" + u.str + ")" }]).tex,
          fr(a * b, "\\cos^2 " + u.tex, "cos(" + u.str + ")^2"), "$(\\tan kx)' = \\frac{k}{\\cos^2 kx}$。");
    } },
    { category: "微分", type: "指数・対数関数の微分", generate: function (r) {
        const a = r.nonzero(-5, 5), kind = r.int(0, 2);
        if (kind === 0) {
          const b = r.nonzero(-4, 4), u = b === 1 ? "x" : b === -1 ? "-x" : b + "x";
          return q(D, "f(x) = " + sum([{ c: a, tex: "e^{" + u + "}", str: "e^(" + u + ")" }]).tex,
            sum([{ c: a * b, tex: "e^{" + u + "}", str: "e^(" + u + ")" }]), "$(e^{kx})' = ke^{kx}$。");
        }
        if (kind === 1) {
          const b = r.int(2, 5);
          return q(D + LOGNOTE, "f(x) = " + sum([{ c: a, tex: "\\log " + b + "x", str: "log(" + b + "x)" }]).tex,
            fr(a, "x", "x"), "$\\log kx = \\log k + \\log x$ なので、微分すると $\\frac{1}{x}$。");
        }
        const b = r.int(1, 5), c = r.int(1, 6), L = lin(b, c);
        return q(D + LOGNOTE, "f(x) = " + sum([{ c: a, tex: "\\log(" + L.tex + ")", str: "log(" + L.str + ")" }]).tex,
          fr(a * b, L.tex, L.str),"$\\{\\log(bx+c)\\}' = \\frac{b}{bx+c}$。");
    } },
    { category: "微分", type: "積の微分", generate: function (r) {
        const n = r.int(1, 3), a = r.int(1, 3), X = xp(n), dX = sum([{ c: n, tex: xp(n - 1).tex, str: xp(n - 1).str }]);
        const kind = r.int(0, 2);
        if (kind === 0) {
          const E = a === 1 ? "e^{x}" : "e^{" + a + "x}", Es = "e^(" + a + "x)";
          return q(D, "f(x) = " + X.tex + E, {
            tex: "(" + sum([{ c: a, tex: X.tex, str: X.str }, { c: n, tex: xp(n - 1).tex, str: xp(n - 1).str }]).tex + ")" + E,
            str: "(" + sum([{ c: a, tex: X.tex, str: X.str }, { c: n, tex: xp(n - 1).tex, str: xp(n - 1).str }]).str + ")*" + Es
          }, "積の微分 $(uv)' = u'v + uv'$。$u = " + X.tex + "$, $v = " + E + "$。");
        }
        if (kind === 1) {
          const u = kx(a);
          return q(D, "f(x) = " + X.tex + "\\sin " + u.tex, sum([
            { c: n, tex: xp(n - 1).tex + "\\sin " + u.tex, str: (n > 1 ? xp(n - 1).str + "*" : "") + "sin(" + u.str + ")" },
            { c: a, tex: X.tex + "\\cos " + u.tex, str: X.str + "*cos(" + u.str + ")" }
          ]), "積の微分 $(uv)' = u'v + uv'$。$u = " + X.tex + "$, $v = \\sin " + u.tex + "$。");
        }
        // x^n log x
        return q(D + LOGNOTE, "f(x) = " + X.tex + "\\log x", sum([
          { c: n, tex: xp(n - 1).tex + "\\log x", str: (n > 1 ? xp(n - 1).str + "*" : "") + "log(x)" },
          { c: 1, tex: xp(n - 1).tex || "1", str: xp(n - 1).str || "1" }
        ]), "積の微分 $(uv)' = u'v + uv'$。$(\\log x)' = \\frac{1}{x}$ なので $x^n \\cdot \\frac{1}{x} = x^{n-1}$。" + (dX ? "" : ""));
    } },
    { category: "微分", type: "商の微分", generate: function (r) {
        if (r.int(0, 1)) {
          let a, b, c, d;
          do { a = r.nonzero(-5, 5); b = r.int(-5, 5); c = r.int(1, 4); d = r.int(1, 5); } while (a * d - b * c === 0);
          const N = lin(a, b), Dn = lin(c, d);
          return q(D, "f(x) = \\frac{" + N.tex + "}{" + Dn.tex + "}",
            fr(a * d - b * c, "(" + Dn.tex + ")^2", "(" + Dn.str + ")^2"),
            "商の微分 $\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}$。分子は $" + a + "(" + Dn.tex + ") - " + c + "(" + N.tex + ")$ を整理する。");
        }
        const k = r.int(1, 6);
        return q(D, "f(x) = \\frac{x}{x^2 + " + k + "}",
          { tex: "\\frac{" + k + " - x^2}{(x^2 + " + k + ")^2}", str: "(" + k + "-x^2)/(x^2+" + k + ")^2" },
          "商の微分 $\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}$。分子は $(x^2+" + k + ") - x \\cdot 2x$。");
    } },
    { category: "微分", type: "合成関数の微分", generate: function (r) {
        const kind = r.int(0, 3);
        if (kind === 0) {
          const a = r.int(2, 5), b = r.nonzero(-5, 5), n = r.int(3, 6), L = lin(a, b);
          return q(D, "f(x) = (" + L.tex + ")^{" + n + "}",
            { tex: (n * a) + "(" + L.tex + ")^{" + (n - 1) + "}", str: (n * a) + "*(" + L.str + ")^" + (n - 1) },
            "合成関数の微分：$\\{(ax+b)^n\\}' = na(ax+b)^{n-1}$。");
        }
        if (kind === 1) {
          const a = r.int(1, 4), b = r.int(1, 5), A = (a === 1 ? "" : a) + "x^2+" + b;
          return q(D, "f(x) = \\sin(" + A + ")",
            sum([{ c: 2 * a, tex: "x\\cos(" + A + ")", str: "x*cos(" + A + ")" }]),
            "合成関数の微分：中身 $" + A + "$ の微分 $" + (2 * a) + "x$ を掛ける。");
        }
        if (kind === 2) {
          const a = r.nonzero(-3, 3), E = "e^{" + (a === 1 ? "" : a === -1 ? "-" : a) + "x^2}", Es = "e^(" + a + "x^2)";
          return q(D, "f(x) = " + E, sum([{ c: 2 * a, tex: "x" + E, str: "x*" + Es }]),
            "合成関数の微分：$(e^{g(x)})' = g'(x)e^{g(x)}$。");
        }
        const a = r.int(1, 5), b = r.int(1, 9), A = (a === 1 ? "" : a) + "x^2+" + b;
        return q(D, "f(x) = \\sqrt{" + A + "}",
          { tex: "\\frac{" + (a === 1 ? "" : a) + "x}{\\sqrt{" + A + "}}", str: a + "x/sqrt(" + A + ")" },
          "合成関数の微分：$(\\sqrt{g})' = \\frac{g'}{2\\sqrt{g}}$。");
    } },

    // ===================== 積分 =====================
    { category: "積分", type: "多項式の不定積分", generate: function (r) {
        const deg = r.int(2, 4), c = [];
        for (let n = 0; n <= deg; n++) c.push(n === deg ? r.nonzero(-6, 6) : r.pick([0, r.int(-9, 9)]));
        const ts = [];
        for (let n = deg; n >= 0; n--) { const b = xp(n + 1); ts.push({ c: F(c[n], n + 1), tex: b.tex, str: b.str }); }
        return q(I, "\\int (" + poly(c).tex + ")\\,dx", sum(ts), "$\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C$ を項ごとに使う。", UPC);
    } },
    { category: "積分", type: "三角関数の不定積分", generate: function (r) {
        const a = r.nonzero(-6, 6), b = r.int(1, 4), u = kx(b), kind = r.int(0, 2);
        if (kind === 0) return q(I, "\\int " + sum([{ c: a, tex: "\\sin " + u.tex, str: "" }]).tex + "\\,dx",
          sum([{ c: F(-a, b), tex: "\\cos " + u.tex, str: "cos(" + u.str + ")" }]), "$\\int \\sin kx\\,dx = -\\frac{1}{k}\\cos kx + C$。", UPC);
        if (kind === 1) return q(I, "\\int " + sum([{ c: a, tex: "\\cos " + u.tex, str: "" }]).tex + "\\,dx",
          sum([{ c: F(a, b), tex: "\\sin " + u.tex, str: "sin(" + u.str + ")" }]), "$\\int \\cos kx\\,dx = \\frac{1}{k}\\sin kx + C$。", UPC);
        return q(I, "\\int " + fr(a, "\\cos^2 x", "").tex + "\\,dx",
          sum([{ c: a, tex: "\\tan x", str: "tan(x)" }]), "$(\\tan x)' = \\frac{1}{\\cos^2 x}$ なので $\\int \\frac{dx}{\\cos^2 x} = \\tan x + C$。", UPC);
    } },
    { category: "積分", type: "指数関数・分数関数の不定積分", generate: function (r) {
        const a = r.nonzero(-6, 6), kind = r.int(0, 2);
        if (kind === 0) {
          const b = r.nonzero(-4, 4), u = b === 1 ? "x" : b === -1 ? "-x" : b + "x";
          return q(I, "\\int " + sum([{ c: a, tex: "e^{" + u + "}", str: "" }]).tex + "\\,dx",
            sum([{ c: F(a, b), tex: "e^{" + u + "}", str: "e^(" + u + ")" }]), "$\\int e^{kx}\\,dx = \\frac{1}{k}e^{kx} + C$。", UPC);
        }
        if (kind === 1) {
          return q(I + LOGNOTE, "\\int " + fr(a, "x", "").tex + "\\,dx",
            sum([{ c: a, tex: "\\log|x|", str: "log(abs(x))" }]), "$\\int \\frac{dx}{x} = \\log|x| + C$。", UPC);
        }
        const b = r.int(2, 5), c = r.int(1, 6), L = lin(b, c);
        return q(I + LOGNOTE, "\\int " + fr(a, L.tex, "").tex + "\\,dx",
          sum([{ c: F(a, b), tex: "\\log|" + L.tex + "|", str: "log(abs(" + L.str + "))" }]), "$\\int \\frac{dx}{bx+c} = \\frac{1}{b}\\log|bx+c| + C$。", UPC);
    } },
    { category: "積分", type: "置換積分", generate: function (r) {
        const kind = r.int(0, 2);
        if (kind === 0) {
          const a = r.int(1, 4), A = (a === 1 ? "" : a) + "x^2";
          return q(I, "\\int x e^{" + A + "}\\,dx",
            sum([{ c: F(1, 2 * a), tex: "e^{" + A + "}", str: "e^(" + a + "x^2)" }]),
            "$t = " + A + "$ とおくと $dt = " + (2 * a) + "x\\,dx$。", UPC);
        }
        if (kind === 1) {
          const a = r.int(1, 3), b = r.int(1, 5), n = r.int(2, 4), A = (a === 1 ? "" : a) + "x^2+" + b;
          return q(I, "\\int x(" + A + ")^{" + n + "}\\,dx",
            sum([{ c: F(1, 2 * a * (n + 1)), tex: "(" + A + ")^{" + (n + 1) + "}", str: "(" + A + ")^" + (n + 1) }]),
            "$t = " + A + "$ とおくと $dt = " + (2 * a) + "x\\,dx$。$\\int t^{" + n + "}\\,\\frac{dt}{" + (2 * a) + "}$ を計算する。", UPC);
        }
        const k = r.int(1, 9), c = r.int(1, 4);
        return q(I + LOGNOTE, "\\int \\frac{" + (2 * c === 1 ? "" : 2 * c) + "x}{x^2+" + k + "}\\,dx",
          sum([{ c: c, tex: "\\log(x^2+" + k + ")", str: "log(x^2+" + k + ")" }]),
          "分子が分母の微分 $2x$ の定数倍なので $\\int \\frac{g'}{g}\\,dx = \\log|g| + C$。", UPC);
    } },
    { category: "積分", type: "部分積分", generate: function (r) {
        const a = r.int(1, 4), kind = r.int(0, 3), u = kx(a);
        if (kind === 0) {
          const E = a === 1 ? "e^{x}" : "e^{" + a + "x}", Es = "e^(" + a + "x)";
          return q(I, "\\int x" + E + "\\,dx",
            { tex: "\\left(" + sum([{ c: F(1, a), tex: "x", str: "x" }, { c: F(-1, a * a) }]).tex + "\\right)" + E,
              str: "(" + sum([{ c: F(1, a), tex: "x", str: "x" }, { c: F(-1, a * a) }]).str + ")*" + Es },
            "部分積分 $\\int f g'\\,dx = fg - \\int f' g\\,dx$ で $f = x$, $g' = " + E + "$。", UPC);
        }
        if (kind === 1) return q(I, "\\int x\\sin " + u.tex + "\\,dx", sum([
            { c: F(-1, a), tex: "x\\cos " + u.tex, str: "x*cos(" + u.str + ")" },
            { c: F(1, a * a), tex: "\\sin " + u.tex, str: "sin(" + u.str + ")" }
          ]), "部分積分で $f = x$, $g' = \\sin " + u.tex + "$。", UPC);
        if (kind === 2) return q(I, "\\int x\\cos " + u.tex + "\\,dx", sum([
            { c: F(1, a), tex: "x\\sin " + u.tex, str: "x*sin(" + u.str + ")" },
            { c: F(1, a * a), tex: "\\cos " + u.tex, str: "cos(" + u.str + ")" }
          ]), "部分積分で $f = x$, $g' = \\cos " + u.tex + "$。", UPC);
        const n = r.int(0, 2), X = xp(n + 1);
        return q(I + LOGNOTE, "\\int " + (xp(n).tex) + "\\log x\\,dx", sum([
            { c: F(1, n + 1), tex: X.tex + "\\log x", str: X.str + "*log(x)" },
            { c: F(-1, (n + 1) * (n + 1)), tex: X.tex, str: X.str }
          ]), "部分積分で $f = \\log x$, $g' = " + (xp(n).tex || "1") + "$。", UPC);
    } },
    { category: "積分", type: "定積分（多項式）", generate: function (r) {
        const deg = r.int(1, 3), c = [];
        for (let n = 0; n <= deg; n++) c.push(n === deg ? r.nonzero(-5, 5) : r.int(-6, 6));
        const lo = r.int(-2, 1), hi = lo + r.int(1, 3);
        const P = function (x) { let s = F(0); for (let n = 0; n <= deg; n++) s = fadd(s, F(c[n] * Math.pow(x, n + 1), n + 1)); return s; };
        const v = fadd(P(hi), fmul(F(-1), P(lo)));
        return q(DEF, "\\int_{" + lo + "}^{" + hi + "} (" + poly(c).tex + ")\\,dx", { tex: fTex(v), str: fStr(v) },
          "原始関数 $F(x)$ を求めて $F(" + hi + ") - F(" + lo + ")$。");
    } },
    { category: "積分", type: "定積分（三角・指数・対数）", generate: function (r) {
        const a = r.nonzero(-5, 5), kind = r.int(0, 3);
        const A = function (body) { return sum([{ c: a, tex: body, str: "" }]).tex; };
        if (kind === 0) return q(DEF, "\\int_0^{\\pi} " + A("\\sin x") + "\\,dx", { tex: String(2 * a), str: String(2 * a) },
          "$\\left[-\\cos x\\right]_0^{\\pi} = 2$。");
        if (kind === 1) return q(DEF, "\\int_0^{\\frac{\\pi}{2}} " + A("\\cos x") + "\\,dx", { tex: String(a), str: String(a) },
          "$\\left[\\sin x\\right]_0^{\\pi/2} = 1$。");
        if (kind === 2) {
          const k = r.int(1, 3);
          return q(DEF + LOGNOTE, "\\int_1^{e^{" + k + "}} " + fr(a, "x", "").tex + "\\,dx", { tex: String(a * k), str: String(a * k) },
            "$\\left[\\log x\\right]_1^{e^{" + k + "}} = " + k + "$。");
        }
        const b = r.int(1, 3);
        return q(DEF, "\\int_0^1 e^{" + (b === 1 ? "" : b) + "x}\\,dx",
          b === 1 ? { tex: "e - 1", str: "e-1" } : { tex: "\\frac{e^{" + b + "} - 1}{" + b + "}", str: "(e^" + b + "-1)/" + b },
          "$\\left[\\frac{1}{" + b + "}e^{" + b + "x}\\right]_0^1$。");
    } }
  ];

  // =====================================================================
  // 応用問題
  // _verify は検算用（数値微分・数値積分で正解を確かめる。画面には出ない）
  // =====================================================================
  function nd(f, x) { const h = 1e-5; return (f(x + h) - f(x - h)) / (2 * h); }
  function simpson(f, a, b, n) { n = n || 2000; const h = (b - a) / n; let s = f(a) + f(b); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h); return s * h / 3; }
  function near(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-4) * Math.max(1, Math.abs(b)); }
  function chkDeriv(f) { return function (g) { return [0.7, 1.3, 1.9].every(function (x) { return near(g(x), nd(f, x)); }); }; }
  function chkAnti(f) { return function (G) { return [0.7, 1.3, 1.9].every(function (x) { return near(nd(G, x), f(x)); }); }; }
  function chkVal(v) { return function (x) { return near(x, v, 1e-6); }; }
  function A(cat, type, gen) { questions.push({ category: cat, type: type, generate: gen }); }
  const AD = "応用：微分", AI = "応用：積分", AL = "応用：極限・面積・体積";

  A(AD, "指数関数と三角関数の積の微分", function (r) {
    const a = r.nonzero(-3, 3), b = r.int(1, 4), u = kx(b), E = "e^{" + (a === 1 ? "" : a === -1 ? "-" : a) + "x}", Es = "e^(" + a + "x)";
    const sc = r.int(0, 1);
    const f = sc ? function (x) { return Math.exp(a * x) * Math.sin(b * x); } : function (x) { return Math.exp(a * x) * Math.cos(b * x); };
    const inner = sc ? sum([{ c: a, tex: "\\sin " + u.tex, str: "sin(" + u.str + ")" }, { c: b, tex: "\\cos " + u.tex, str: "cos(" + u.str + ")" }])
      : sum([{ c: a, tex: "\\cos " + u.tex, str: "cos(" + u.str + ")" }, { c: -b, tex: "\\sin " + u.tex, str: "sin(" + u.str + ")" }]);
    return Object.assign(q(D, "f(x) = " + E + (sc ? "\\sin " : "\\cos ") + u.tex, { tex: E + "(" + inner.tex + ")", str: Es + "*(" + inner.str + ")" },
      "積の微分と合成関数の微分を組み合わせる。$(e^{ax})' = ae^{ax}$、$(" + (sc ? "\\sin" : "\\cos") + " bx)' = " + (sc ? "b\\cos bx" : "-b\\sin bx") + "$。"), { _verify: chkDeriv(f) });
  });
  A(AD, "対数微分法", function (r) {
    const k = r.int(1, 3), K = k === 1 ? "" : String(k);
    const f = function (x) { return Math.pow(x, k * x); };
    return Object.assign(q(D + "（$x > 0$）" + LOGNOTE, "f(x) = x^{" + K + "x}", { tex: (k === 1 ? "" : k) + "x^{" + K + "x}(\\log x + 1)", str: k + "*x^(" + k + "x)*(log(x)+1)" },
      "両辺の対数をとると $\\log f = " + K + "x\\log x$。微分して $\\frac{f'}{f} = " + K + "(\\log x + 1)$。"), { _verify: chkDeriv(f) });
  });
  A(AD, "逆三角関数の微分", function (r) {
    if (r.int(0, 1)) {
      const a = r.int(2, 5), f = function (x) { return Math.atan(a * x); };
      return Object.assign(q(D, "f(x) = \\tan^{-1} " + a + "x", { tex: "\\frac{" + a + "}{1 + " + (a * a) + "x^2}", str: a + "/(1+" + a * a + "x^2)" },
        "$(\\tan^{-1} t)' = \\frac{1}{1 + t^2}$ と合成関数の微分。"), { _verify: chkDeriv(f) });
    }
    const a = r.int(3, 6), f = function (x) { return Math.asin(x / a); };
    return Object.assign(q(D + "（$|x| < " + a + "$）", "f(x) = \\sin^{-1}\\frac{x}{" + a + "}", { tex: "\\frac{1}{\\sqrt{" + a * a + " - x^2}}", str: "1/sqrt(" + a * a + "-x^2)" },
      "$(\\sin^{-1} t)' = \\frac{1}{\\sqrt{1 - t^2}}$。$t = x/" + a + "$ とすると $\\frac{1}{" + a + "}\\cdot\\frac{1}{\\sqrt{1 - x^2/" + a * a + "}} = \\frac{1}{\\sqrt{" + a * a + " - x^2}}$。"), { _verify: chkDeriv(f) });
  });
  A(AD, "高次導関数", function (r) {
    const a = r.nonzero(-2, 3), n = r.int(3, 5), E = "e^{" + (a === 1 ? "" : a === -1 ? "-" : a) + "x}";
    const c = Math.pow(a, n - 1);
    const g = function (x) { return c * (a * x + n) * Math.exp(a * x); };
    return Object.assign(q("次の関数の第 " + n + " 次導関数 $f^{(" + n + ")}(x)$ を求めよ。", "f(x) = x" + E,
      { tex: sum([{ c: c * a, tex: "x", str: "x" }, { c: c * n }]).tex.replace(/^(.*)$/, "($1)") + E, str: "(" + sum([{ c: c * a, tex: "x", str: "x" }, { c: c * n }]).str + ")*e^(" + a + "x)" },
      "1 回ごとに $f^{(k)}(x) = a^{k-1}(ax + k)e^{ax}$ となる（ライプニッツの公式でも求まる）。"), { _verify: function (G) { return [0.4, 0.9].every(function (x) { return near(G(x), g(x)); }); } });
  });
  A(AI, "部分分数分解による積分", function (r) {
    let a, b; do { a = r.int(1, 6); b = r.int(1, 6); } while (a === b);
    const c = r.nonzero(-4, 4) * (b - a);
    const f = function (x) { return c / ((x + a) * (x + b)); };
    const k = F(c, b - a); // c/((x+a)(x+b)) = k(1/(x+a) - 1/(x+b))
    return Object.assign(q(I + LOGNOTE, "\\int \\frac{" + c + "}{(x + " + a + ")(x + " + b + ")}\\,dx",
      sum([{ c: k, tex: "\\log|x + " + a + "|", str: "log(abs(x+" + a + "))" }, { c: fmul(k, F(-1)), tex: "\\log|x + " + b + "|", str: "log(abs(x+" + b + "))" }]),
      "$\\frac{" + c + "}{(x+" + a + ")(x+" + b + ")} = " + fTex(k) + "\\left(\\frac{1}{x+" + a + "} - \\frac{1}{x+" + b + "}\\right)$ と部分分数に分けてから積分する。", UPC), { _verify: chkAnti(f) });
  });
  A(AI, "1/(x²+a²) 型の積分", function (r) {
    const a = r.int(1, 5), c = r.int(1, 4) * a;
    const f = function (x) { return c / (x * x + a * a); };
    return Object.assign(q(I, "\\int \\frac{" + c + "}{x^2 + " + a * a + "}\\,dx", sum([{ c: F(c, a), tex: "\\tan^{-1}" + (a === 1 ? "x" : "\\frac{x}{" + a + "}"), str: "arctan(x/" + a + ")" }]),
      "$\\int \\frac{dx}{x^2 + a^2} = \\frac{1}{a}\\tan^{-1}\\frac{x}{a} + C$（$x = a\\tan\\theta$ と置換する）。", UPC), { _verify: chkAnti(f) });
  });
  A(AI, "部分積分を 2 回使う積分", function (r) {
    if (r.int(0, 1)) {
      const a = r.nonzero(-2, 3), E = "e^{" + (a === 1 ? "" : a === -1 ? "-" : a) + "x}";
      const f = function (x) { return x * x * Math.exp(a * x); };
      const inner = sum([{ c: F(1, a), tex: "x^2", str: "x^2" }, { c: F(-2, a * a), tex: "x", str: "x" }, { c: F(2, a * a * a) }]);
      return Object.assign(q(I, "\\int x^2 " + E + "\\,dx", { tex: "\\left(" + inner.tex + "\\right)" + E, str: "(" + inner.str + ")*e^(" + a + "x)" },
        "部分積分を 2 回：$\\int x^2e^{ax}dx = \\frac{x^2}{a}e^{ax} - \\frac{2}{a}\\int xe^{ax}dx$。", UPC), { _verify: chkAnti(f) });
    }
    const a = r.nonzero(-2, 3), b = r.int(1, 3), E = "e^{" + (a === 1 ? "" : a === -1 ? "-" : a) + "x}", u = kx(b), n = a * a + b * b;
    const f = function (x) { return Math.exp(a * x) * Math.sin(b * x); };
    const inner = sum([{ c: F(a, n), tex: "\\sin " + u.tex, str: "sin(" + u.str + ")" }, { c: F(-b, n), tex: "\\cos " + u.tex, str: "cos(" + u.str + ")" }]);
    return Object.assign(q(I, "\\int " + E + "\\sin " + u.tex + "\\,dx", { tex: E + "\\left(" + inner.tex + "\\right)", str: "e^(" + a + "x)*(" + inner.str + ")" },
      "部分積分を 2 回すると元の積分 $I$ がもう一度現れるので、$I$ についての方程式として解く。", UPC), { _verify: chkAnti(f) });
  });
  A(AL, "放物線と直線で囲まれた面積", function (r) {
    let al, be; do { al = r.int(-3, 2); be = r.int(-2, 4); } while (be <= al);
    const s = al + be, t = -al * be; // y = x^2 と y = sx + t の交点が α, β
    const v = F(Math.pow(be - al, 3), 6);
    const line = sum([{ c: s, tex: "x", str: "x" }, { c: t }]).tex;
    return Object.assign({ text: "放物線 $y = x^2$ と直線 $y = " + line + "$ で囲まれた部分の面積を求めよ。", answer: fStr(v), answerDisplay: "$" + fTex(v) + "$",
      explanation: "交点は $x = " + al + ",\\ " + be + "$。面積 $= \\int_{" + al + "}^{" + be + "} \\{(" + line + ") - x^2\\}dx = \\frac{(\\beta - \\alpha)^3}{6}$。" },
      { _verify: function (x) { return near(x, simpson(function (z) { return s * z + t - z * z; }, al, be), 1e-6); } });
  });
  A(AL, "ロピタルの定理と極限", function (r) {
    const k = r.int(0, 3), a = r.int(1, 5), b = r.int(1, 4);
    if (k === 0) { const v = F(a, b); return Object.assign({ text: "次の極限を求めよ。$$\\lim_{x \\to 0} \\frac{e^{" + a + "x} - 1}{\\sin " + kx(b).tex + "}$$", answer: fStr(v), answerDisplay: "$" + fTex(v) + "$",
      explanation: "$\\frac{0}{0}$ 型なのでロピタルの定理：分子・分母を微分して $\\frac{" + a + "e^{" + a + "x}}{" + b + "\\cos " + b + "x} \\to \\frac{" + a + "}{" + b + "}$。" }, { _verify: chkVal(a / b), _lim: function (x) { return (Math.exp(a * x) - 1) / Math.sin(b * x); } }); }
    if (k === 1) { const v = F(a * a, 2); return Object.assign({ text: "次の極限を求めよ。$$\\lim_{x \\to 0} \\frac{1 - \\cos " + kx(a).tex + "}{x^2}$$", answer: fStr(v), answerDisplay: "$" + fTex(v) + "$",
      explanation: "ロピタルの定理を 2 回使うか、$1 - \\cos\\theta \\approx \\frac{\\theta^2}{2}$ を使う。" }, { _verify: chkVal(a * a / 2), _lim: function (x) { return (1 - Math.cos(a * x)) / (x * x); } }); }
    if (k === 2) return Object.assign({ text: "次の極限を求めよ" + LOGNOTE + "。$$\\lim_{x \\to 0} \\frac{\\log(1 + " + kx(a).tex + ")}{x}$$", answer: String(a), answerDisplay: "$" + a + "$",
      explanation: "ロピタルの定理：$\\frac{" + a + "/(1 + " + a + "x)}{1} \\to " + a + "$。" }, { _verify: chkVal(a), _lim: function (x) { return Math.log(1 + a * x) / x; } });
    return Object.assign({ text: "次の極限を求めよ。$$\\lim_{x \\to \\infty} \\left(1 + \\frac{" + a + "}{x}\\right)^{x}$$", answer: "e^" + a, answerDisplay: "$e^{" + a + "}$",
      explanation: "対数をとると $x\\log(1 + " + a + "/x) \\to " + a + "$（ロピタルの定理）なので、極限は $e^{" + a + "}$。" }, { _verify: chkVal(Math.exp(a)), _limInf: function (x) { return Math.pow(1 + a / x, x); } });
  });
  A(AL, "広義積分", function (r) {
    const k = r.int(0, 2), a = r.int(1, 5);
    if (k === 0) { const v = F(1, a); return Object.assign({ text: "次の広義積分を求めよ。$$\\int_0^{\\infty} e^{-" + (a === 1 ? "" : a) + "x}\\,dx$$", answer: fStr(v), answerDisplay: "$" + fTex(v) + "$",
      explanation: "$\\lim_{R \\to \\infty}\\left[-\\frac{1}{" + a + "}e^{-" + a + "x}\\right]_0^R = \\frac{1}{" + a + "}$。" }, { _verify: function (x) { return near(x, simpson(function (z) { return Math.exp(-a * z); }, 0, 60 / a, 6000), 1e-6); } }); }
    if (k === 1) { const p = a + 1, v = F(1, p - 1); return Object.assign({ text: "次の広義積分を求めよ。$$\\int_1^{\\infty} \\frac{dx}{x^{" + p + "}}$$", answer: fStr(v), answerDisplay: "$" + fTex(v) + "$",
      explanation: "$\\left[\\frac{x^{1-p}}{1-p}\\right]_1^{\\infty} = \\frac{1}{p - 1}$（$p > 1$ のとき収束）。" }, { _verify: chkVal(1 / (p - 1)) }); }
    const v = F(1, a * a);
    return Object.assign({ text: "次の広義積分を求めよ。$$\\int_0^{\\infty} x e^{-" + (a === 1 ? "" : a) + "x}\\,dx$$", answer: fStr(v), answerDisplay: "$" + fTex(v) + "$",
      explanation: "部分積分で $\\left[-\\frac{x}{" + a + "}e^{-" + a + "x}\\right]_0^{\\infty} + \\frac{1}{" + a + "}\\int_0^{\\infty} e^{-" + a + "x}dx = \\frac{1}{" + a * a + "}$。" },
      { _verify: function (x) { return near(x, simpson(function (z) { return z * Math.exp(-a * z); }, 0, 80 / a, 8000), 1e-6); } });
  });
  A(AL, "回転体の体積", function (r) {
    const a = r.int(1, 3), k = r.int(0, 1);
    if (k === 0) { const v = F(Math.pow(a, 5), 5); return Object.assign({ text: "曲線 $y = x^2$（$0 \\le x \\le " + a + "$）と $x$ 軸、直線 $x = " + a + "$ で囲まれた部分を $x$ 軸のまわりに 1 回転させてできる立体の体積を求めよ（$\\pi$ は pi と書ける）。",
      answer: "pi*" + fStr(v), answerDisplay: "$" + fTex(v) + "\\pi$", explanation: "$V = \\pi\\int_0^{" + a + "} (x^2)^2 dx = \\pi\\left[\\frac{x^5}{5}\\right]_0^{" + a + "}$。" },
      { _verify: function (x) { return near(x, Math.PI * simpson(function (z) { return Math.pow(z, 4); }, 0, a), 1e-6); } }); }
    const b = a + 1, v = F(b * b, 2);
    return Object.assign({ text: "曲線 $y = \\sqrt{x}$（$0 \\le x \\le " + b + "$）と $x$ 軸、直線 $x = " + b + "$ で囲まれた部分を $x$ 軸のまわりに 1 回転させてできる立体の体積を求めよ（$\\pi$ は pi と書ける）。",
      answer: "pi*" + fStr(v), answerDisplay: "$" + fTex(v) + "\\pi$", explanation: "$V = \\pi\\int_0^{" + b + "} x\\,dx = \\frac{" + b * b + "}{2}\\pi$。" },
      { _verify: function (x) { return near(x, Math.PI * simpson(function (z) { return z; }, 0, b), 1e-6); } });
  });

  registerExam({
    format: "answer",
    title: "微分・積分",
    testCount: 10,
    practiceCount: 5,
    questions: questions
  });
})();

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

  registerExam({
    format: "answer",
    title: "微分・積分",
    testCount: 10,
    practiceCount: 5,
    questions: questions
  });
})();

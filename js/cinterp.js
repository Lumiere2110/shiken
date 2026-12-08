/* C 言語インタプリタ（ブラウザ内でプログラムを実際に実行する）
 *
 *   CInterp.run(source, stdin, options) → { stdout, exitCode, error, steps, ms }
 *     error … null か { kind: "compile" | "runtime" | "limit", message, line }
 *
 * 授業（プログラミング演習）で使う範囲の C を実行できます。
 *   #include / #define（引数つきも可）、int・double・char などの型、unsigned、配列（多次元）、文字列、ポインタ、
 *   if・switch・for・while・do-while・break・continue、関数（再帰も可）、static 変数、
 *   printf・scanf・scanf_s・getchar・putchar・puts、string.h・math.h・ctype.h・stdlib.h の主な関数
 * 構造体（struct）・typedef・malloc などには対応していません（使うとエラーで知らせます）。
 *
 * 文字列は実際の C と同じく UTF-8 のバイト列として扱います（日本語 1 文字は 3 バイト）。
 * 無限ループで止まらないように、実行する文の数と時間に上限があります。
 */
(function () {
  "use strict";

  // ======================================================================
  // エラー
  // ======================================================================
  function CError(kind, message, line) {
    this.kind = kind; this.message = message; this.line = line || 0;
  }
  function cerr(msg, line) { return new CError("compile", msg, line); }
  function rerr(msg, line) { return new CError("runtime", msg, line); }

  const enc = new TextEncoder();
  const dec = new TextDecoder("utf-8");
  function utf8(s) { return Array.from(enc.encode(s)); }
  function sbyte(b) { return b > 127 ? b - 256 : b; } // char は符号付き

  // ======================================================================
  // 字句解析
  // ======================================================================
  const KEYWORDS = new Set(("auto break case char const continue default do double else enum extern float for goto if inline int long register " +
    "restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Bool bool").split(" "));
  const TYPE_WORDS = new Set("void char short int long float double signed unsigned _Bool bool const volatile static extern register auto inline".split(" "));
  const PUNCT = ["<<=", ">>=", "...", "->", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||", "+=", "-=", "*=", "/=", "%=", "&=", "^=", "|=", "##",
    "+", "-", "*", "/", "%", "<", ">", "=", "!", "~", "&", "|", "^", "?", ":", ";", ",", ".", "(", ")", "[", "]", "{", "}", "#"];
  const ZENKAKU = { "；": ";", "（": "(", "）": ")", "｛": "{", "｝": "}", "＝": "=", "＋": "+", "－": "-", "＊": "*", "／": "/", "＜": "<", "＞": ">",
    "，": ",", "”": "\"", "“": "\"", "’": "'", "＆": "&", "％": "%", "［": "[", "］": "]", "＃": "#", "！": "!", "｜": "|", "　": "空白" };

  // コメントを空白にする（改行は残して行番号を保つ）
  function stripComments(src) {
    let out = "", i = 0;
    const n = src.length;
    while (i < n) {
      const c = src[i], d = src[i + 1];
      if (c === "/" && d === "/") { while (i < n && src[i] !== "\n") i++; out += " "; continue; }
      if (c === "/" && d === "*") {
        const start = i; i += 2;
        while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { out += src[i] === "\n" ? "\n" : ""; i++; }
        if (i >= n) throw cerr("コメント /* が */ で閉じられていません", src.slice(0, start).split("\n").length);
        i += 2; out += " "; continue;
      }
      if (c === "\"" || c === "'") {
        out += c; i++;
        while (i < n && src[i] !== c && src[i] !== "\n") { if (src[i] === "\\" && i + 1 < n) { out += src[i]; i++; } out += src[i]; i++; }
        if (i < n && src[i] === c) { out += c; i++; }
        continue;
      }
      out += c; i++;
    }
    return out;
  }

  // 文字列・文字定数のエスケープを解いて UTF-8 のバイト列にする
  function decodeLiteral(body, line) {
    const bytes = [];
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c !== "\\") { utf8(c).forEach(function (b) { bytes.push(b); }); continue; }
      const e = body[++i];
      const simple = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, "\\": 92, "'": 39, "\"": 34, "?": 63 };
      if (e in simple) { bytes.push(simple[e]); continue; }
      if (e === "x") {
        let h = ""; while (/[0-9a-fA-F]/.test(body[i + 1] || "")) h += body[++i];
        if (!h) throw cerr("\\x の後に 16 進数がありません", line);
        bytes.push(parseInt(h, 16) & 255); continue;
      }
      if (/[0-7]/.test(e)) {
        let o = e; while (o.length < 3 && /[0-7]/.test(body[i + 1] || "")) o += body[++i];
        bytes.push(parseInt(o, 8) & 255); continue;
      }
      throw cerr("「\\" + (e || "") + "」というエスケープシーケンスはありません（\\n や \\t の書き間違い？）", line);
    }
    return bytes;
  }

  function tokenizeLine(text, line, out) {
    let i = 0;
    const n = text.length;
    while (i < n) {
      const c = text[i];
      if (c === " " || c === "\t" || c === "\r" || c === "\f" || c === "\v") { i++; continue; }
      if (/[A-Za-z_]/.test(c)) {
        let j = i + 1; while (j < n && /[A-Za-z0-9_]/.test(text[j])) j++;
        const w = text.slice(i, j);
        out.push({ t: KEYWORDS.has(w) ? "kw" : "id", v: w, line: line });
        i = j; continue;
      }
      if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(text[i + 1] || ""))) {
        const m = text.slice(i).match(/^(0[xX][0-9a-fA-F]+|(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)([uUlLfF]*)/);
        let s = m[1];
        const suf = m[2].toLowerCase();
        if (/[A-Za-z_0-9.]/.test(text[i + m[0].length] || "")) throw cerr("数「" + text.slice(i, i + m[0].length + 1) + "」の書き方が正しくありません", line);
        const isFloat = !/^0[xX]/.test(s) && /[.eE]/.test(s) || (suf.indexOf("f") >= 0 && !/^0[xX]/.test(s));
        let v, t;
        if (isFloat) {
          v = parseFloat(s);
          t = suf.indexOf("f") >= 0 ? T.float : T.double;
        } else {
          if (suf.indexOf("f") >= 0) throw cerr("整数に f は付けられません", line);
          v = /^0[xX]/.test(s) ? parseInt(s, 16) : /^0[0-7]+$/.test(s) ? parseInt(s, 8) : parseInt(s, 10);
          if (/^0[0-9]+$/.test(s) && /[89]/.test(s)) throw cerr("0 で始まる数は 8 進数なので 8・9 は使えません（" + s + "）", line);
          const uns = suf.indexOf("u") >= 0, ll = (suf.match(/l/g) || []).length >= 2;
          t = ll || v > 4294967295 ? (uns ? T.ullong : T.llong) : uns ? (v > 4294967295 ? T.ullong : T.uint) : v > 2147483647 ? T.llong : T.int;
        }
        out.push({ t: "num", v: v, ty: t, line: line });
        i += m[0].length; continue;
      }
      if (c === "\"" || c === "'") {
        let j = i + 1, body = "";
        while (j < n && text[j] !== c) { if (text[j] === "\\") { body += text[j]; j++; } body += text[j] || ""; j++; }
        if (j >= n) throw cerr((c === "\"" ? "文字列の \" " : "文字定数の ' ") + "が閉じられていません", line);
        const bytes = decodeLiteral(body, line);
        if (c === "\"") out.push({ t: "str", v: bytes, line: line });
        else {
          if (!bytes.length) throw cerr("'' の中に文字がありません", line);
          if (bytes.length > 1 && bytes[0] >= 0x80) throw cerr("'" + body + "' のように全角文字を char には入れられません（文字列 \"" + body + "\" にします）", line);
          if (bytes.length > 4) throw cerr("文字定数 '" + body + "' が長すぎます（1 文字だけ書きます）", line);
          let v = 0; bytes.forEach(function (b) { v = (v << 8) | b; });
          out.push({ t: "num", v: bytes.length === 1 ? sbyte(bytes[0]) : v, ty: T.int, line: line, ch: true });
        }
        i = j + 1; continue;
      }
      const p = PUNCT.find(function (x) { return text.startsWith(x, i); });
      if (p) { out.push({ t: "op", v: p, line: line }); i += p.length; continue; }
      if (ZENKAKU[c]) throw cerr("全角の「" + c + "」が使われています" + (c === "　" ? "（全角の空白は半角の空白にします）" : "（半角の「" + ZENKAKU[c] + "」にします）"), line);
      throw cerr("「" + c + "」はプログラムには使えない文字です（文字列 \" \" の外に書かれています）", line);
    }
  }

  // ======================================================================
  // プリプロセッサ（#include は無視、#define は置きかえ）
  // ======================================================================
  function preprocess(src) {
    const lines = stripComments(src.replace(/\r\n?/g, "\n")).split("\n");
    const macros = Object.create(null);
    const pre = { EOF: "(-1)", NULL: "0", RAND_MAX: "32767", true: "1", false: "0", INT_MAX: "2147483647", INT_MIN: "(-2147483647-1)",
      UINT_MAX: "4294967295u", CHAR_MAX: "127", CHAR_MIN: "(-128)", LONG_MAX: "2147483647", LONG_MIN: "(-2147483647-1)",
      SHRT_MAX: "32767", SHRT_MIN: "(-32768)", LLONG_MAX: "9223372036854775807ll", M_PI: "3.14159265358979323846", M_E: "2.71828182845904523536",
      EXIT_SUCCESS: "0", EXIT_FAILURE: "1", DBL_MAX: "1.7976931348623157e308", FLT_MAX: "3.402823466e38" };
    Object.keys(pre).forEach(function (k) { const tk = []; tokenizeLine(pre[k], 0, tk); macros[k] = { body: tk }; });
    const out = [];
    const cond = []; // #if の状態 { active, done }
    function active() { return cond.every(function (c) { return c.active; }); }
    for (let li = 0; li < lines.length; li++) {
      let text = lines[li];
      const lineNo = li + 1;
      while (/\\\s*$/.test(text) && li + 1 < lines.length) { text = text.replace(/\\\s*$/, "") + " " + lines[++li]; out.push(null); }
      const m = text.match(/^\s*#\s*(\w*)\s*(.*)$/);
      if (m) {
        const dir = m[1], rest = m[2];
        if (dir === "ifdef" || dir === "ifndef") {
          const name = rest.trim().split(/\s+/)[0];
          const on = (name in macros) === (dir === "ifdef");
          cond.push({ active: on, done: on });
        } else if (dir === "if") {
          const tk = []; tokenizeLine(rest.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, function (_, nm) { return nm in macros ? "1" : "0"; }), lineNo, tk);
          const ex = expandTokens(tk, macros, []);
          let on = false;
          try { on = constEval(ex, lineNo) !== 0; } catch (e) { throw cerr("#if の条件を計算できません", lineNo); }
          cond.push({ active: on, done: on });
        } else if (dir === "elif") {
          const c = cond[cond.length - 1];
          if (!c) throw cerr("#elif に対応する #if がありません", lineNo);
          if (c.done) c.active = false;
          else { const tk = []; tokenizeLine(rest, lineNo, tk); c.active = constEval(expandTokens(tk, macros, []), lineNo) !== 0; c.done = c.active; }
        } else if (dir === "else") {
          const c = cond[cond.length - 1];
          if (!c) throw cerr("#else に対応する #if がありません", lineNo);
          c.active = !c.done; c.done = true;
        } else if (dir === "endif") {
          if (!cond.length) throw cerr("#endif に対応する #if がありません", lineNo);
          cond.pop();
        } else if (!active()) {
          /* 読み飛ばす */
        } else if (dir === "include") {
          if (!/^[<"][^>"]+[>"]\s*$/.test(rest)) throw cerr("#include の書き方が正しくありません（#include <stdio.h> のように書きます）", lineNo);
        } else if (dir === "define") {
          const dm = rest.match(/^([A-Za-z_]\w*)(\(([^)]*)\))?\s*(.*)$/);
          if (!dm) throw cerr("#define の後に名前がありません", lineNo);
          const body = []; tokenizeLine(dm[4], lineNo, body);
          if (body.length && body[body.length - 1].v === ";" ) {
            macros[dm[1]] = { body: body, semi: true };
          } else macros[dm[1]] = { body: body };
          if (dm[2] !== undefined) macros[dm[1]].params = dm[3].split(",").map(function (s) { return s.trim(); }).filter(Boolean);
        } else if (dir === "undef") {
          delete macros[rest.trim()];
        } else if (dir === "pragma" || dir === "error" || dir === "warning" || dir === "line" || dir === "") {
          if (dir === "error") throw cerr("#error " + rest, lineNo);
        } else throw cerr("#" + dir + " には対応していません", lineNo);
        out.push(null);
        continue;
      }
      if (!active()) { out.push(null); continue; }
      const tk = [];
      tokenizeLine(text, lineNo, tk);
      out.push(tk);
    }
    if (cond.length) throw cerr("#if / #ifdef が #endif で閉じられていません", lines.length);
    // 関数形式マクロの引数が複数行にまたがってもよいように、全体をつないでから展開する
    const all = [];
    out.forEach(function (tk) { if (tk) tk.forEach(function (t) { all.push(t); }); });
    return expandTokens(all, macros, []);
  }

  function expandTokens(tokens, macros, hide) {
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (tk.t !== "id" || !(tk.v in macros) || hide.indexOf(tk.v) >= 0) { out.push(tk); continue; }
      const m = macros[tk.v];
      const fix = function (t) { return Object.assign({}, t, { line: tk.line }); };
      if (!m.params) {
        expandTokens(m.body.map(fix), macros, hide.concat(tk.v)).forEach(function (t) { out.push(t); });
        continue;
      }
      if (!tokens[i + 1] || tokens[i + 1].v !== "(") { out.push(tk); continue; }
      // 引数を集める
      const args = [[]];
      let depth = 0, j = i + 2;
      for (; j < tokens.length; j++) {
        const v = tokens[j].v;
        if (tokens[j].t === "op" && (v === "(" || v === "[" || v === "{")) depth++;
        if (tokens[j].t === "op" && (v === ")" || v === "]" || v === "}")) { if (depth === 0 && v === ")") break; depth--; }
        if (tokens[j].t === "op" && v === "," && depth === 0) { args.push([]); continue; }
        args[args.length - 1].push(tokens[j]);
      }
      if (j >= tokens.length) throw cerr("マクロ " + tk.v + " の ( が閉じられていません", tk.line);
      if (args.length === 1 && !args[0].length && !m.params.length) args.length = 0;
      if (args.length !== m.params.length) throw cerr("マクロ " + tk.v + " の引数の数が違います", tk.line);
      const exArgs = args.map(function (a) { return expandTokens(a, macros, hide); });
      const body = [];
      m.body.forEach(function (b) {
        const k = b.t === "id" ? m.params.indexOf(b.v) : -1;
        if (k >= 0) exArgs[k].forEach(function (a) { body.push(fix(a)); }); else body.push(fix(b));
      });
      expandTokens(body, macros, hide.concat(tk.v)).forEach(function (t) { out.push(t); });
      i = j;
    }
    return out;
  }

  // #if 用の簡単な整数式の計算
  function constEval(tokens, line) {
    const p = new Parser(tokens.concat([{ t: "eof", v: "", line: line }]), true);
    const e = p.expr();
    const it = new Interp({ funcs: {}, globals: [], strings: [] }, "", {});
    return it.rv(e, it.globalEnv).v;
  }

  // ======================================================================
  // 型
  // ======================================================================
  function P(n, u) { return { k: "p", n: n, u: !!u }; }
  const T = {
    void: { k: "void" }, bool: P("bool", true), char: P("char"), uchar: P("char", true), short: P("short"), ushort: P("short", true),
    int: P("int"), uint: P("int", true), long: P("long"), ulong: P("long", true), llong: P("llong"), ullong: P("llong", true),
    float: P("float"), double: P("double")
  };
  function ptr(t) { return { k: "ptr", to: t }; }
  function arr(t, n) { return { k: "arr", of: t, n: n }; }
  const RANK = { bool: 0, char: 1, short: 2, int: 3, long: 4, llong: 5 };
  const BYTES = { bool: 1, char: 1, short: 2, int: 4, long: 4, llong: 8, float: 4, double: 8 };
  function isFloatT(t) { return t.k === "p" && (t.n === "float" || t.n === "double"); }
  function isIntT(t) { return t.k === "p" && !isFloatT(t); }
  function isArith(t) { return t.k === "p"; }
  function isPtrT(t) { return t.k === "ptr"; }
  function slots(t) { return t.k === "arr" ? (t.n || 0) * slots(t.of) : 1; } // メモリ上の要素数
  function sizeOf(t, line) {
    if (t.k === "p") return BYTES[t.n];
    if (t.k === "ptr") return 8;
    if (t.k === "arr") return (t.n || 0) * sizeOf(t.of, line);
    throw cerr("この型の大きさは求められません", line);
  }
  function typeName(t) {
    if (t.k === "p") return (t.u && t.n !== "bool" ? "unsigned " : "") + ({ llong: "long long", bool: "bool" }[t.n] || t.n);
    if (t.k === "ptr") return typeName(t.to) + " *";
    if (t.k === "arr") return typeName(t.of) + " [" + (t.n == null ? "" : t.n) + "]";
    return "void";
  }
  function promote(t) { return t.k === "p" && !isFloatT(t) && RANK[t.n] < RANK.int ? T.int : t; }
  function usual(a, b) {
    if (a.n === "double" || b.n === "double") return T.double;
    if (a.n === "float" || b.n === "float") return T.float;
    a = promote(a); b = promote(b);
    if (a.n === "llong" || b.n === "llong") return (a.n === "llong" && a.u) || (b.n === "llong" && b.u) ? T.ullong : T.llong;
    if (a.u || b.u) return T.uint;
    if (a.n === "long" || b.n === "long") return T.long;
    return T.int;
  }
  function wrapInt(x, t) {
    switch (t.n) {
      case "bool": return x ? 1 : 0;
      case "char": return t.u ? x & 255 : (x << 24) >> 24;
      case "short": return t.u ? x & 65535 : (x << 16) >> 16;
      case "int": case "long": return t.u ? x >>> 0 : x | 0;
      default:
        if (Math.abs(x) < 9007199254740992) return t.u && x < 0 ? Number(BigInt.asUintN(64, BigInt(x))) : x;
        return Number(t.u ? BigInt.asUintN(64, BigInt(x)) : BigInt.asIntN(64, BigInt(x)));
    }
  }

  // ======================================================================
  // 構文解析
  // ======================================================================
  function Parser(tokens, exprOnly) {
    this.tk = tokens; this.p = 0; this.exprOnly = exprOnly;
    this.scopes = [new Map()]; // 宣言済みの名前（使う前に宣言されているか調べる）
    this.funcs = Object.create(null); this.calls = []; this.strings = [];
    this.loop = 0; this.sw = 0;
  }
  Parser.prototype = {
    peek: function (o) { return this.tk[this.p + (o || 0)]; },
    next: function () { return this.tk[this.p++]; },
    is: function (v, o) { const t = this.peek(o); return t && (t.t === "op" || t.t === "kw") && t.v === v; },
    accept: function (v) { if (this.is(v)) { this.p++; return true; } return false; },
    lastLine: function () { const t = this.tk[this.p - 1] || this.peek(); return t.line; },
    expect: function (v, what) {
      if (this.accept(v)) return;
      const t = this.peek();
      if (v === ";") throw cerr("文の終わりに「;」がありません", this.lastLine());
      throw cerr("「" + v + "」がありません" + (what ? "（" + what + "）" : "") + (t.t === "eof" ? "" : "。「" + tokText(t) + "」の前を確認してください"), t.t === "eof" ? this.lastLine() : t.line);
    },
    declare: function (name, info, line) {
      const sc = this.scopes[this.scopes.length - 1];
      if (sc.has(name) && !(sc.get(name).fn)) throw cerr("「" + name + "」が 2 回宣言されています", line);
      sc.set(name, info);
    },
    lookup: function (name) {
      for (let i = this.scopes.length - 1; i >= 0; i--) if (this.scopes[i].has(name)) return this.scopes[i].get(name);
      return null;
    },
    isTypeStart: function (o) {
      const t = this.peek(o);
      return t && t.t === "kw" && (TYPE_WORDS.has(t.v) || t.v === "struct" || t.v === "union" || t.v === "enum" || t.v === "typedef");
    },

    // ---------- 全体 ----------
    program: function () {
      const globals = [];
      while (this.peek().t !== "eof") {
        if (this.accept(";")) continue;
        const line = this.peek().line;
        const spec = this.specifiers();
        if (this.accept(";")) continue;
        const d = this.declarator(spec.t);
        if (d.t.k === "func") {
          if (this.is("{")) { this.funcDef(d, line); continue; }
          this.declareFunc(d, false);
          while (this.accept(",")) this.declareFunc(this.declarator(spec.t), false);
          this.expect(";");
          continue;
        }
        const decls = [this.initDecl(d, spec, true)];
        while (this.accept(",")) decls.push(this.initDecl(this.declarator(spec.t), spec, true));
        this.expect(";");
        globals.push({ k: "decl", decls: decls, line: line });
      }
      const self = this;
      this.calls.forEach(function (c) {
        if (!self.funcs[c.name] && !BUILTINS[c.name]) throw cerr("関数「" + c.name + "」が見つかりません（名前の書き間違い？" + (/^scanf|^printf|^put|^get/.test(c.name) ? "" : "必要なら #include を確認") + "）", c.line);
        const f = self.funcs[c.name];
        if (f && f.params && !f.varargs && f.params.length !== c.n && !(f.params.length === 0 && !f.hasProto))
          throw cerr("関数「" + c.name + "」の引数の数が違います（" + f.params.length + " 個必要なところに " + c.n + " 個）", c.line);
      });
      if (!this.funcs.main || !this.funcs.main.body) throw cerr("main 関数がありません（int main(void) { … } を書きます）", this.lastLine());
      return { funcs: this.funcs, globals: globals, strings: this.strings };
    },
    declareFunc: function (d, isDef) {
      const old = this.funcs[d.name];
      if (old && old.body && isDef) throw cerr("関数「" + d.name + "」が 2 回定義されています", d.line);
      if (BUILTINS[d.name] && isDef) throw cerr("「" + d.name + "」は標準ライブラリの関数と同じ名前なので使えません", d.line);
      const f = old || { name: d.name };
      f.ret = d.t.ret; f.params = d.t.params; f.varargs = d.t.varargs; f.hasProto = d.t.hasProto; f.line = d.line;
      this.funcs[d.name] = f;
      this.scopes[0].set(d.name, { fn: true });
      return f;
    },
    funcDef: function (d, line) {
      const f = this.declareFunc(d, true);
      this.scopes.push(new Map());
      const self = this;
      d.t.params.forEach(function (p) {
        if (!p.name) throw cerr("関数「" + d.name + "」の引数に名前がありません", line);
        self.declare(p.name, { t: p.t }, line);
      });
      this.curFunc = f;
      f.body = this.block(true);
      this.scopes.pop();
    },

    // ---------- 型 ----------
    specifiers: function () {
      const line = this.peek().line;
      const w = { signed: 0, unsigned: 0, short: 0, long: 0, base: null, isStatic: false, isConst: false };
      let any = false;
      for (;;) {
        const t = this.peek();
        if (!t || t.t !== "kw") break;
        if (t.v === "struct" || t.v === "union") throw cerr("構造体（" + t.v + "）にはこのアプリでは対応していません", t.line);
        if (t.v === "enum") throw cerr("列挙型（enum）にはこのアプリでは対応していません", t.line);
        if (t.v === "typedef") throw cerr("typedef にはこのアプリでは対応していません", t.line);
        if (!TYPE_WORDS.has(t.v)) break;
        this.p++; any = true;
        if (t.v === "static") w.isStatic = true;
        else if (t.v === "const") w.isConst = true;
        else if (t.v === "volatile" || t.v === "extern" || t.v === "register" || t.v === "auto" || t.v === "inline") { /* 無視 */ }
        else if (t.v === "signed" || t.v === "unsigned" || t.v === "short" || t.v === "long") w[t.v]++;
        else {
          if (w.base) throw cerr("型「" + w.base + "」と「" + t.v + "」が並んでいます", t.line);
          w.base = t.v;
        }
      }
      if (!any) {
        const t = this.peek();
        throw cerr("「" + tokText(t) + "」の前に型（int など）が必要です", t.line);
      }
      let ty;
      const b = w.base;
      if (b === "void") ty = T.void;
      else if (b === "_Bool" || b === "bool") ty = T.bool;
      else if (b === "float") ty = T.float;
      else if (b === "double") ty = T.double; // long double も double として扱う
      else if (b === "char") ty = w.unsigned ? T.uchar : T.char;
      else if (w.short) ty = w.unsigned ? T.ushort : T.short;
      else if (w.long >= 2) ty = w.unsigned ? T.ullong : T.llong;
      else if (w.long) ty = w.unsigned ? T.ulong : T.long;
      else ty = w.unsigned ? T.uint : T.int;
      if (!b && !w.signed && !w.unsigned && !w.short && !w.long) throw cerr("型がありません", line);
      return { t: ty, isStatic: w.isStatic, isConst: w.isConst };
    },
    declarator: function (base, abstract) {
      let t = base;
      while (this.accept("*")) { t = ptr(t); while (this.accept("const") || this.accept("volatile") || this.accept("restrict")) { /* 無視 */ } }
      let name = null, line = this.peek().line;
      if (this.is("(") && this.peek(1).v === "*") throw cerr("関数ポインタにはこのアプリでは対応していません", line);
      if (this.peek().t === "id") { name = this.next().v; }
      else if (!abstract) {
        const tk = this.peek();
        throw cerr(tk.t === "kw" ? "「" + tk.v + "」は予約語なので変数名には使えません" : "変数名がありません（「" + tokText(tk) + "」の前）", tk.line);
      }
      // 配列・関数
      if (this.accept("(")) {
        const params = [];
        let varargs = false, hasProto = true;
        if (this.is(")")) hasProto = false;
        else if (this.is("void") && this.peek(1).v === ")") this.p++;
        else {
          do {
            if (this.accept("...")) { varargs = true; break; }
            const sp = this.specifiers();
            const pd = this.declarator(sp.t, true);
            let pt = pd.t;
            if (pt.k === "arr") pt = ptr(pt.of); // 配列の引数はポインタ
            params.push({ name: pd.name, t: pt });
          } while (this.accept(","));
        }
        this.expect(")", "関数の引数の終わり");
        return { name: name, t: { k: "func", ret: t, params: params, varargs: varargs, hasProto: hasProto }, line: line };
      }
      const dims = [];
      while (this.accept("[")) {
        if (this.accept("]")) { dims.push(null); continue; }
        dims.push(this.assign());
        this.expect("]", "配列の大きさ");
      }
      return { name: name, t: t, dims: dims, line: line };
    },
    initDecl: function (d, spec, isGlobal) {
      if (d.t.k === "void") throw cerr("void 型の変数「" + d.name + "」は作れません", d.line);
      if (d.t.k === "func") throw cerr("関数「" + d.name + "」の宣言はここには書けません", d.line);
      this.declare(d.name, { t: d.t }, d.line);
      let init = null;
      if (this.accept("=")) init = this.initializer();
      if (d.dims && d.dims.some(function (x, k) { return x === null && k > 0; })) throw cerr("配列「" + d.name + "」の 2 つ目以降の大きさは省略できません", d.line);
      if (d.dims && d.dims[0] === null && !init) throw cerr("配列「" + d.name + "」の大きさがありません", d.line);
      return { name: d.name, base: d.t, dims: d.dims || [], init: init, line: d.line, isStatic: spec.isStatic || isGlobal, isConst: spec.isConst, global: isGlobal };
    },
    initializer: function () {
      if (this.accept("{")) {
        const items = [];
        const line = this.lastLine();
        while (!this.is("}")) {
          items.push(this.initializer());
          if (!this.accept(",")) break;
        }
        this.expect("}", "初期化の { } の終わり");
        return { k: "list", items: items, line: line };
      }
      return this.assign();
    },

    // ---------- 文 ----------
    block: function (isFuncBody) {
      this.expect("{");
      if (!isFuncBody) this.scopes.push(new Map());
      const items = [];
      while (!this.is("}")) {
        if (this.peek().t === "eof") throw cerr("「{」に対応する「}」がありません", this.lastLine());
        items.push(this.statement());
      }
      this.p++;
      if (!isFuncBody) this.scopes.pop();
      return { k: "block", items: items };
    },
    declaration: function () {
      const line = this.peek().line;
      const spec = this.specifiers();
      if (this.accept(";")) return { k: "empty" };
      const decls = [];
      do {
        const d = this.declarator(spec.t);
        if (d.t.k === "func") { this.declareFunc(d, false); continue; }
        decls.push(this.initDecl(d, spec, false));
      } while (this.accept(","));
      this.expect(";");
      return { k: "decl", decls: decls, line: line };
    },
    statement: function () {
      const t = this.peek(), line = t.line;
      if (this.isTypeStart()) return this.declaration();
      if (t.t === "op" && t.v === "{") return this.block(false);
      if (t.t === "op" && t.v === ";") { this.p++; return { k: "empty" }; }
      if (t.t === "kw") {
        switch (t.v) {
          case "if": {
            this.p++; this.expect("(", "if の条件"); const c = this.expr(); this.expect(")", "if の条件の終わり");
            const a = this.sub();
            const b = this.accept("else") ? this.sub() : null;
            return { k: "if", c: c, a: a, b: b, line: line };
          }
          case "while": {
            this.p++; this.expect("(", "while の条件"); const c = this.expr(); this.expect(")", "while の条件の終わり");
            this.loop++; const body = this.sub(); this.loop--;
            return { k: "while", c: c, body: body, line: line };
          }
          case "do": {
            this.p++; this.loop++; const body = this.sub(); this.loop--;
            if (!this.accept("while")) throw cerr("do { … } の後に while (条件); がありません", this.lastLine());
            this.expect("(", "while の条件"); const c = this.expr(); this.expect(")", "while の条件の終わり");
            if (!this.accept(";")) throw cerr("do-while 文の最後の「;」がありません（while (…); ）", this.lastLine());
            return { k: "do", c: c, body: body, line: line };
          }
          case "for": {
            this.p++; this.expect("(", "for の ( ");
            this.scopes.push(new Map());
            let init = null;
            if (this.isTypeStart()) init = this.declaration();
            else { if (!this.is(";")) init = { k: "expr", e: this.expr(), line: line }; this.expectForSemi(); }
            const c = this.is(";") ? null : this.expr(); this.expectForSemi();
            const step = this.is(")") ? null : this.expr();
            this.expect(")", "for の ( ) の終わり");
            this.loop++; const body = this.sub(); this.loop--;
            this.scopes.pop();
            return { k: "for", init: init, c: c, step: step, body: body, line: line };
          }
          case "switch": {
            this.p++; this.expect("(", "switch の ( "); const e = this.expr(); this.expect(")", "switch の ( ) の終わり");
            if (!this.is("{")) throw cerr("switch の後には { } が必要です", this.lastLine());
            this.sw++; const body = this.block(false); this.sw--;
            return { k: "switch", e: e, body: body, line: line };
          }
          case "case": {
            this.p++;
            if (!this.sw) throw cerr("case が switch の外にあります", line);
            const e = this.cond();
            if (!this.accept(":")) throw cerr("case " + "… の後に「:」がありません", this.lastLine());
            return { k: "case", e: e, line: line };
          }
          case "default":
            this.p++;
            if (!this.sw) throw cerr("default が switch の外にあります", line);
            if (!this.accept(":")) throw cerr("default の後に「:」がありません", line);
            return { k: "default", line: line };
          case "break":
            this.p++;
            if (!this.loop && !this.sw) throw cerr("break がループや switch の外にあります", line);
            this.expect(";"); return { k: "break", line: line };
          case "continue":
            this.p++;
            if (!this.loop) throw cerr("continue がループの外にあります", line);
            this.expect(";"); return { k: "continue", line: line };
          case "return": {
            this.p++;
            const e = this.is(";") ? null : this.expr();
            this.expect(";");
            return { k: "return", e: e, line: line };
          }
          case "goto": throw cerr("goto にはこのアプリでは対応していません", line);
          case "else": throw cerr("else に対応する if がありません（if の { } や ; の位置を確認）", line);
        }
      }
      if (t.t === "id" && this.is(":", 1)) throw cerr("ラベル（" + t.v + ":）にはこのアプリでは対応していません", line);
      const e = this.expr();
      this.expect(";");
      return { k: "expr", e: e, line: line };
    },
    expectForSemi: function () { if (!this.accept(";")) throw cerr("for ( ; ; ) の「;」がありません（for 文の区切りは ; です）", this.peek().line); },
    sub: function () {
      // if / for などの本体（{ } なしの 1 文でもよい）
      if (this.isTypeStart()) throw cerr("ここに変数の宣言は書けません（{ } で囲みます）", this.peek().line);
      return this.statement();
    },

    // ---------- 式 ----------
    expr: function () {
      let e = this.assign();
      while (this.accept(",")) { const line = this.lastLine(); e = { k: "comma", a: e, b: this.assign(), line: line }; }
      return e;
    },
    assign: function () {
      const lhs = this.cond();
      const t = this.peek();
      if (t.t === "op" && ["=", "+=", "-=", "*=", "/=", "%=", "<<=", ">>=", "&=", "^=", "|="].indexOf(t.v) >= 0) {
        this.p++;
        checkLvalue(lhs, t.line, "代入");
        return { k: "asg", op: t.v, a: lhs, b: this.assign(), line: t.line };
      }
      return lhs;
    },
    cond: function () {
      const c = this.binary(0);
      if (this.accept("?")) {
        const line = this.lastLine();
        const a = this.expr();
        if (!this.accept(":")) throw cerr("条件演算子 ? : の「:」がありません", this.lastLine());
        const b = this.cond();
        return { k: "cond", c: c, a: a, b: b, line: line };
      }
      return c;
    },
    binary: function (lv) {
      const LEVELS = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
      if (lv >= LEVELS.length) return this.unary();
      let e = this.binary(lv + 1);
      for (;;) {
        const t = this.peek();
        if (t.t !== "op" || LEVELS[lv].indexOf(t.v) < 0) return e;
        this.p++;
        const b = this.binary(lv + 1);
        e = { k: lv <= 1 ? "log" : "bin", op: t.v, a: e, b: b, line: t.line };
      }
    },
    unary: function () {
      const t = this.peek(), line = t.line;
      if (t.t === "op") {
        if (t.v === "++" || t.v === "--") { this.p++; const a = this.unary(); checkLvalue(a, line, t.v); return { k: "pre", op: t.v, a: a, line: line }; }
        if (t.v === "-" || t.v === "+" || t.v === "!" || t.v === "~") { this.p++; return { k: "un", op: t.v, a: this.unary(), line: line }; }
        if (t.v === "&") { this.p++; const a = this.unary(); checkLvalue(a, line, "&"); return { k: "addr", a: a, line: line }; }
        if (t.v === "*") { this.p++; return { k: "deref", a: this.unary(), line: line }; }
        if (t.v === "(" && this.isTypeStart(1)) {
          this.p++;
          const ty = this.typeName();
          this.expect(")", "キャストの ( ) の終わり");
          if (this.is("{")) throw cerr("複合リテラルにはこのアプリでは対応していません", line);
          return { k: "cast", t: ty, a: this.unary(), line: line };
        }
      }
      if (t.t === "kw" && t.v === "sizeof") {
        this.p++;
        if (this.is("(") && this.isTypeStart(1)) {
          this.p++; const ty = this.typeName(); this.expect(")", "sizeof の ( ) の終わり");
          return { k: "sizeofT", t: ty, line: line };
        }
        return { k: "sizeofE", a: this.unary(), line: line };
      }
      return this.postfix();
    },
    typeName: function () {
      const sp = this.specifiers();
      const d = this.declarator(sp.t, true);
      if (d.name) throw cerr("ここに変数名「" + d.name + "」は書けません", d.line);
      return applyDims(d.t, (d.dims || []).map(function (x) { return x && x.k === "num" ? x.v : null; }));
    },
    postfix: function () {
      let e = this.primary();
      for (;;) {
        const t = this.peek();
        if (t.t !== "op") return e;
        if (t.v === "[") {
          this.p++; const i = this.expr(); this.expect("]", "配列の添字の終わり");
          e = { k: "idx", a: e, i: i, line: t.line };
        } else if (t.v === "(") {
          if (e.k !== "id") throw cerr("関数ではないものを ( ) で呼び出しています", t.line);
          this.p++;
          const args = [];
          if (!this.is(")")) { do { args.push(this.assign()); } while (this.accept(",")); }
          this.expect(")", "関数の引数の終わり");
          const info = this.lookup(e.name);
          if (info && !info.fn) throw cerr("「" + e.name + "」は変数なので ( ) を付けて呼び出せません", t.line);
          this.calls.push({ name: e.name, line: t.line, n: args.length });
          e = { k: "call", name: e.name, args: args, line: t.line };
        } else if (t.v === "++" || t.v === "--") {
          this.p++; checkLvalue(e, t.line, t.v); e = { k: "post", op: t.v, a: e, line: t.line };
        } else if (t.v === "." || t.v === "->") {
          throw cerr("構造体（" + t.v + "）にはこのアプリでは対応していません", t.line);
        } else return e;
      }
    },
    primary: function () {
      const t = this.next();
      if (!t || t.t === "eof") throw cerr("式の途中でプログラムが終わっています", this.lastLine());
      if (t.t === "num") return { k: "num", v: t.v, t: t.ty, line: t.line };
      if (t.t === "str") {
        let bytes = t.v.slice();
        while (this.peek().t === "str") bytes = bytes.concat(this.next().v); // "abc" "def" はつながる
        bytes.push(0);
        const s = { k: "str", bytes: bytes, line: t.line, id: this.strings.length };
        this.strings.push(s);
        return s;
      }
      if (t.t === "id") {
        if (this.is("(")) return { k: "id", name: t.v, line: t.line }; // 関数呼び出し（後で調べる）
        if (!this.exprOnly && !this.lookup(t.v)) {
          if (BUILTINS[t.v] || this.funcs[t.v]) throw cerr("関数「" + t.v + "」の後に ( ) がありません", t.line);
          throw cerr("「" + t.v + "」が宣言されていません（変数の宣言や名前の書き間違いを確認）", t.line);
        }
        return { k: "id", name: t.v, line: t.line };
      }
      if (t.t === "op" && t.v === "(") {
        const e = this.expr();
        this.expect(")", "( ) の終わり");
        return e;
      }
      if (t.t === "kw") throw cerr("「" + t.v + "」をここには書けません", t.line);
      throw cerr("「" + tokText(t) + "」をここには書けません", t.line);
    }
  };
  function tokText(t) {
    if (!t) return "";
    if (t.t === "str") return "\"" + dec.decode(new Uint8Array(t.v)) + "\"";
    if (t.t === "eof") return "プログラムの終わり";
    return String(t.v);
  }
  function checkLvalue(e, line, what) {
    if (e.k === "id" || e.k === "idx" || e.k === "deref") return;
    throw cerr(what + " の対象が変数ではありません", line);
  }
  function applyDims(t, dims) {
    for (let k = dims.length - 1; k >= 0; k--) t = arr(t, dims[k]);
    return t;
  }

  // ======================================================================
  // 実行
  // ======================================================================
  // メモリ: ブロック { data: [...], name, ro } に要素を平らに並べる。ポインタは { b: ブロック, o: 位置 }
  function Block(n, name, init) {
    this.data = new Array(n);
    if (init !== undefined) this.data.fill(init);
    this.name = name;
  }

  const LIMIT_STEPS = 3000000, LIMIT_MS = 4000, LIMIT_OUT = 200000, LIMIT_DEPTH = 2000;
  const BRK = { s: "break" }, CNT = { s: "continue" };

  function Interp(prog, stdin, opts) {
    this.prog = prog;
    this.input = utf8(stdin || ""); this.ip = 0;
    this.out = []; this.steps = 0; this.depth = 0;
    this.t0 = Date.now();
    this.maxSteps = opts.maxSteps || LIMIT_STEPS; this.maxMs = opts.maxMs || LIMIT_MS;
    this.globalEnv = { vars: new Map(), parent: null };
    this.strBlocks = [];
    this.statics = new Map();
    this.seed = 1;
  }
  Interp.prototype = {
    step: function (line) {
      if (++this.steps > this.maxSteps || ((this.steps & 16383) === 0 && Date.now() - this.t0 > this.maxMs))
        throw new CError("limit", "実行に時間がかかりすぎたので止めました（無限ループになっていませんか？　入力が足りない可能性もあります）", line);
    },
    write: function (bytes, line) {
      for (let i = 0; i < bytes.length; i++) this.out.push(bytes[i] & 255);
      if (this.out.length > LIMIT_OUT) throw new CError("limit", "表示が多すぎるので止めました（無限ループになっていませんか？）", line);
    },
    lookup: function (env, name, line) {
      for (let e = env; e; e = e.parent) { const v = e.vars.get(name); if (v) return v; }
      throw rerr("「" + name + "」が見つかりません", line);
    },
    strBlock: function (s) {
      let b = this.strBlocks[s.id];
      if (!b) { b = new Block(s.bytes.length, "文字列リテラル"); s.bytes.forEach(function (x, k) { b.data[k] = sbyte(x); }); b.ro = true; this.strBlocks[s.id] = b; }
      return b;
    },

    run: function () {
      const self = this, g = this.globalEnv;
      this.prog.globals.forEach(function (d) { self.declare(d, g); });
      const main = this.prog.funcs.main;
      const r = this.call(main, [], main.line);
      return r === undefined ? 0 : r.v;
    },

    // ---------- 宣言 ----------
    declare: function (st, env) {
      const self = this;
      st.decls.forEach(function (d) {
        if (d.isStatic && !d.global) {
          const old = self.statics.get(d);
          if (old) { env.vars.set(d.name, old); return; }
        }
        const v = self.makeVar(d, env);
        env.vars.set(d.name, v);
        if (d.isStatic && !d.global) self.statics.set(d, v);
      });
    },
    makeVar: function (d, env) {
      const self = this;
      // 配列の大きさ
      const dims = d.dims.map(function (x, k) {
        if (x === null) return null;
        const v = self.rv(x, env);
        if (!isIntT(v.t)) throw rerr("配列「" + d.name + "」の大きさが整数ではありません", d.line);
        if (v.v <= 0) throw rerr("配列「" + d.name + "」の大きさが 0 以下です（" + v.v + "）", d.line);
        if (v.v > 10000000) throw rerr("配列「" + d.name + "」が大きすぎます", d.line);
        return v.v;
      });
      if (dims[0] === null) { // int a[] = {…} / char s[] = "…"
        const init = d.init;
        if (init.k === "str") dims[0] = init.bytes.length;
        else if (init.k === "list") {
          const inner = applyDims(d.base, dims.slice(1));
          dims[0] = Math.ceil(countInit(init, slots(inner)) / slots(inner)) || 1;
        } else throw rerr("配列「" + d.name + "」の大きさがありません", d.line);
      }
      const t = applyDims(d.base, dims);
      const zero = d.global || d.isStatic || (d.init && t.k === "arr") ? (isPtrT(scalarOf(t)) ? null : 0) : undefined;
      const blk = new Block(slots(t), d.name, zero);
      blk.t = t;
      const v = { b: blk, o: 0, t: t };
      if (d.init) this.initVar(v, t, d.init, env, d);
      if (d.isConst) blk.ro = "const";
      return v;
    },
    initVar: function (loc, t, init, env, d) {
      const self = this;
      if (t.k === "arr") {
        if (init.k === "str" && t.of.k === "p" && t.of.n === "char") {
          if (init.bytes.length - 1 > t.n) throw rerr("文字列 \"" + dec.decode(new Uint8Array(init.bytes.slice(0, -1))) + "\" が配列「" + d.name + "」に入りきりません", d.line);
          for (let k = 0; k < t.n; k++) loc.b.data[loc.o + k] = k < init.bytes.length ? sbyte(init.bytes[k]) : 0;
          return;
        }
        if (init.k !== "list") throw rerr("配列「" + d.name + "」の初期化は { } で書きます", d.line);
        // { } の中を順に詰める（入れ子の { } は 1 段下の配列に対応）
        let pos = 0;
        const sub = slots(t.of);
        init.items.forEach(function (it) {
          if (pos >= t.n * sub) throw rerr("配列「" + d.name + "」の初期化の値が多すぎます", d.line);
          if (it.k === "list" || (it.k === "str" && t.of.k === "arr")) {
            if (t.of.k !== "arr") throw rerr("配列「" + d.name + "」の初期化の { } が多すぎます", d.line);
            pos = Math.ceil(pos / sub) * sub;
            self.initVar({ b: loc.b, o: loc.o + pos, t: t.of }, t.of, it, env, d);
            pos += sub;
          } else {
            const scalarT = scalarOf(t);
            const v = self.rv(it, env);
            loc.b.data[loc.o + pos] = self.conv(v, scalarT, it.line);
            pos++;
          }
        });
        return;
      }
      if (init.k === "list") {
        if (init.items.length !== 1) throw rerr("変数「" + d.name + "」の初期化の値が多すぎます", d.line);
        init = init.items[0];
      }
      loc.b.data[loc.o] = this.conv(this.rv(init, env), t, init.line);
    },

    // ---------- 文 ----------
    exec: function (st, env) {
      switch (st.k) {
        case "block": {
          const e2 = { vars: new Map(), parent: env };
          const items = st.items;
          for (let i = 0; i < items.length; i++) {
            const r = this.exec(items[i], e2);
            if (r !== undefined) return r;
          }
          return undefined;
        }
        case "decl": this.step(st.line); this.declare(st, env); return undefined;
        case "expr": this.step(st.line); this.rv(st.e, env); return undefined;
        case "empty": case "case": case "default": return undefined;
        case "if": this.step(st.line); return this.truth(st.c, env) ? this.exec(st.a, env) : st.b ? this.exec(st.b, env) : undefined;
        case "while":
          for (;;) {
            this.step(st.line);
            if (!this.truth(st.c, env)) return undefined;
            const r = this.exec(st.body, env);
            if (r === BRK) return undefined;
            if (r !== undefined && r !== CNT) return r;
          }
        case "do":
          for (;;) {
            this.step(st.line);
            const r = this.exec(st.body, env);
            if (r === BRK) return undefined;
            if (r !== undefined && r !== CNT) return r;
            if (!this.truth(st.c, env)) return undefined;
          }
        case "for": {
          const e2 = { vars: new Map(), parent: env };
          if (st.init) this.exec(st.init, e2);
          for (;;) {
            this.step(st.line);
            if (st.c && !this.truth(st.c, e2)) return undefined;
            const r = this.exec(st.body, e2);
            if (r === BRK) return undefined;
            if (r !== undefined && r !== CNT) return r;
            if (st.step) this.rv(st.step, e2);
          }
        }
        case "switch": {
          this.step(st.line);
          const v = this.rv(st.e, env);
          if (!isIntT(v.t)) throw rerr("switch の ( ) の中は整数でなければなりません", st.line);
          const items = st.body.items;
          let start = -1, def = -1;
          for (let i = 0; i < items.length; i++) {
            if (items[i].k === "case") { if (start < 0 && this.rv(items[i].e, env).v === v.v) start = i; }
            else if (items[i].k === "default") def = i;
          }
          if (start < 0) start = def;
          if (start < 0) return undefined;
          const e2 = { vars: new Map(), parent: env };
          for (let i = 0; i < items.length; i++) { // 宣言だけは先に済ませる
            if (i < start && items[i].k === "decl") this.declare(items[i], e2);
          }
          for (let i = start; i < items.length; i++) {
            const r = this.exec(items[i], e2);
            if (r === BRK) return undefined;
            if (r !== undefined) return r;
          }
          return undefined;
        }
        case "break": return BRK;
        case "continue": return CNT;
        case "return": {
          this.step(st.line);
          return { s: "return", v: st.e ? this.rv(st.e, env) : undefined, line: st.line };
        }
      }
      throw rerr("実行できない文です", st.line);
    },
    truth: function (e, env) {
      const v = this.rv(e, env);
      if (isPtrT(v.t)) return v.v !== null;
      if (v.v === undefined) throw rerr("値の決まっていないものを条件に使っています", e.line);
      return v.v !== 0;
    },

    // ---------- 関数呼び出し ----------
    call: function (f, args, line) {
      if (++this.depth > LIMIT_DEPTH) throw rerr("関数の呼び出しが深すぎます（再帰が止まっていない可能性があります）", line);
      const env = { vars: new Map(), parent: this.globalEnv };
      const self = this;
      f.params.forEach(function (p, k) {
        const blk = new Block(1, p.name);
        blk.t = p.t;
        blk.data[0] = self.conv(args[k], p.t, line);
        env.vars.set(p.name, { b: blk, o: 0, t: p.t });
      });
      const r = this.exec(f.body, env);
      this.depth--;
      if (r && r.s === "return") {
        if (f.ret.k === "void") return undefined;
        if (r.v === undefined) return { t: f.ret, v: undefined };
        return { t: f.ret, v: this.conv(r.v, f.ret, r.line) };
      }
      if (f.name === "main") return { t: T.int, v: 0 };
      return f.ret.k === "void" ? undefined : { t: f.ret, v: undefined, noret: f.name };
    },

    // ---------- 値の変換 ----------
    conv: function (val, to, line) {
      if (!val) throw rerr("値を返さない関数（void）の結果を使っています", line);
      if (val.v === undefined) throw rerr(val.noret ? "関数「" + val.noret + "」が値を返していません（return を確認）" : "値が入っていない変数を使っています", line);
      const from = val.t;
      if (to.k === "p") {
        if (isPtrT(from)) throw rerr("ポインタ（アドレス）を " + typeName(to) + " 型として使っています", line);
        let x = val.v;
        if (isFloatT(to)) return to.n === "float" ? Math.fround(x) : x;
        if (isFloatT(from)) { if (!isFinite(x)) x = 0; x = Math.trunc(x); }
        return wrapInt(x, to);
      }
      if (to.k === "ptr") {
        if (isPtrT(from)) return val.v;
        if (isIntT(from) && val.v === 0) return null;
        throw rerr(typeName(from) + " 型の値をポインタ（アドレス）として使っています（& の付け忘れ？）", line);
      }
      throw rerr("この型には変換できません", line);
    },

    // ---------- メモリの読み書き ----------
    load: function (loc, line) {
      const t = loc.t;
      if (t.k === "arr") return { t: ptr(t.of), v: { b: loc.b, o: loc.o } }; // 配列は先頭のアドレスになる
      const b = loc.b;
      if (loc.o < 0 || loc.o >= b.data.length) throw rerr(rangeMsg(loc), line);
      const v = b.data[loc.o];
      if (v === undefined) {
        throw rerr(b.data.length === 1 && !b.t ? "変数に値が入っていません" : b.data.length === 1 && b.t.k !== "arr"
          ? "変数「" + b.name + "」に値を入れる前に使っています（初期化を忘れていませんか？）"
          : "配列「" + b.name + "」の " + elemName(b, loc.o) + " に値を入れる前に使っています", line);
      }
      return { t: t, v: v };
    },
    store: function (loc, val, line) {
      if (loc.t.k === "arr") throw rerr("配列「" + loc.b.name + "」にまとめて代入はできません（文字列なら strcpy を使います）", line);
      const b = loc.b;
      if (b.ro === true) throw rerr("文字列リテラル（\"…\"）の中身は書きかえられません", line);
      if (b.ro === "const") throw rerr("const の「" + b.name + "」は書きかえられません", line);
      if (loc.o < 0 || loc.o >= b.data.length) throw rerr(rangeMsg(loc), line);
      const v = this.conv(val, loc.t, line);
      b.data[loc.o] = v;
      return { t: loc.t, v: v };
    },

    // 左辺値（場所）を求める
    lv: function (e, env) {
      switch (e.k) {
        case "id": {
          const v = this.lookup(env, e.name, e.line);
          if (v.fn) throw rerr("関数「" + e.name + "」を変数として使っています", e.line);
          return v;
        }
        case "idx": {
          const a = this.rv(e.a, env), i = this.rv(e.i, env);
          let p = a, n = i;
          if (!isPtrT(a.t) && isPtrT(i.t)) { p = i; n = a; }
          if (!isPtrT(p.t)) throw rerr("配列ではないものに [ ] を使っています", e.line);
          if (!isIntT(n.t)) throw rerr("配列の添字 [ ] が整数ではありません", e.line);
          if (p.v === null) throw rerr("NULL ポインタに [ ] を使っています", e.line);
          if (n.v === undefined) throw rerr("値の入っていない変数を添字に使っています", e.line);
          const to = p.t.to;
          const loc = { b: p.v.b, o: p.v.o + n.v * slots(to), t: to };
          if (loc.o < 0 || loc.o + slots(to) > loc.b.data.length) throw rerr(rangeMsg(loc, n.v), e.line);
          return loc;
        }
        case "deref": {
          const p = this.rv(e.a, env);
          if (!isPtrT(p.t)) throw rerr("ポインタではないものに * を使っています", e.line);
          if (p.v === null) throw rerr("NULL ポインタの指す先を使っています", e.line);
          return { b: p.v.b, o: p.v.o, t: p.t.to };
        }
      }
      throw rerr("代入できない式です", e.line);
    },

    // 値を求める → { t: 型, v: 値 }
    rv: function (e, env) {
      switch (e.k) {
        case "num": return { t: e.t, v: e.v };
        case "str": return { t: ptr(T.char), v: { b: this.strBlock(e), o: 0 } };
        case "id": case "idx": case "deref": return this.load(this.lv(e, env), e.line);
        case "addr": {
          const loc = this.lv(e.a, env);
          return { t: ptr(loc.t), v: { b: loc.b, o: loc.o } };
        }
        case "asg": {
          const loc = this.lv(e.a, env);
          if (e.op === "=") return this.store(loc, this.rv(e.b, env), e.line);
          const cur = this.load(loc, e.line);
          return this.store(loc, this.arith(e.op.slice(0, -1), cur, this.rv(e.b, env), e.line), e.line);
        }
        case "pre": case "post": {
          const loc = this.lv(e.a, env);
          const cur = this.load(loc, e.line);
          const nv = this.store(loc, this.arith(e.op === "++" ? "+" : "-", cur, { t: T.int, v: 1 }, e.line), e.line);
          return e.k === "pre" ? nv : cur;
        }
        case "bin": return this.arith(e.op, this.rv(e.a, env), this.rv(e.b, env), e.line);
        case "log": {
          const a = this.truth(e.a, env);
          if (e.op === "&&") return { t: T.int, v: a && this.truth(e.b, env) ? 1 : 0 };
          return { t: T.int, v: a || this.truth(e.b, env) ? 1 : 0 };
        }
        case "un": {
          const a = this.rv(e.a, env);
          if (e.op === "!") return { t: T.int, v: (isPtrT(a.t) ? a.v === null : this.num(a, e.line) === 0) ? 1 : 0 };
          if (!isArith(a.t)) throw rerr("ポインタに " + e.op + " は使えません", e.line);
          const t = promote(a.t), x = this.num(a, e.line);
          if (e.op === "-") return { t: t, v: isFloatT(t) ? -x : wrapInt(-x, t) };
          if (e.op === "+") return { t: t, v: x };
          if (isFloatT(t)) throw rerr("~ は整数にしか使えません", e.line);
          return { t: t, v: wrapInt(~x, t) };
        }
        case "cond": {
          const c = this.truth(e.c, env);
          const v = this.rv(c ? e.a : e.b, env);
          return v;
        }
        case "comma": this.rv(e.a, env); return this.rv(e.b, env);
        case "cast": {
          const v = this.rv(e.a, env);
          if (e.t.k === "void") return { t: T.void, v: 0 };
          if (e.t.k === "ptr" && isPtrT(v.t)) return { t: e.t, v: v.v };
          return { t: e.t, v: this.conv(v, e.t, e.line) };
        }
        case "sizeofT": return { t: T.ulong, v: sizeOf(e.t, e.line) };
        case "sizeofE": {
          // 中身は実行しない（配列なら配列全体の大きさ）
          return { t: T.ulong, v: sizeOf(this.typeOf(e.a, env), e.line) };
        }
        case "call": {
          this.step(e.line);
          const self = this;
          const b = BUILTINS[e.name];
          const f = this.prog.funcs[e.name];
          if (f && f.body) {
            const args = e.args.map(function (a) { return self.rv(a, env); });
            if (f.params.length !== args.length) throw rerr("関数「" + e.name + "」の引数の数が違います", e.line);
            return this.call(f, args, e.line) || { t: T.void, v: undefined, noret: e.name };
          }
          if (b) {
            if (e.name === "scanf" || e.name === "scanf_s") { // & の付け忘れは値を読む前に知らせる
              e.args.slice(1).forEach(function (a) {
                if ((a.k === "id" || a.k === "idx") && self.typeOf(a, env).k === "p")
                  throw rerr(e.name + " に変数の値を渡しています。読み込む変数には & を付けます（&" + (a.k === "id" ? a.name : "…") + "）", e.line);
              });
            }
            return b.call(this, e.args.map(function (a) { return self.rv(a, env); }), e.line, env, e) || { t: T.void, v: 0 };
          }
          throw rerr("関数「" + e.name + "」の中身（定義）がありません", e.line);
        }
      }
      throw rerr("計算できない式です", e.line);
    },
    typeOf: function (e, env) {
      if (e.k === "id") return this.lookup(env, e.name, e.line).t;
      if (e.k === "str") return arr(T.char, e.bytes.length);
      if (e.k === "idx") { const t = this.typeOf(e.a, env); return t.k === "arr" ? t.of : t.k === "ptr" ? t.to : T.int; }
      if (e.k === "deref") { const t = this.typeOf(e.a, env); return t.k === "arr" ? t.of : t.k === "ptr" ? t.to : T.int; }
      // そのほかの式は値の型（副作用があっても 1 回だけ計算してよい簡単な式に限る）
      return this.rv(e, env).t;
    },
    num: function (a, line) {
      if (a.v === undefined) throw rerr(a.noret ? "関数「" + a.noret + "」が値を返していません（return を確認）" : "値の決まっていないものを計算に使っています", line);
      return a.v;
    },
    arith: function (op, a, b, line) {
      const pa = isPtrT(a.t), pb = isPtrT(b.t);
      if (pa || pb) {
        if (op === "+" && pa && isIntT(b.t)) return movePtr(a, this.num(b, line), line);
        if (op === "+" && pb && isIntT(a.t)) return movePtr(b, this.num(a, line), line);
        if (op === "-" && pa && isIntT(b.t)) return movePtr(a, -this.num(b, line), line);
        if (op === "-" && pa && pb) {
          if (a.v === null || b.v === null || a.v.b !== b.v.b) throw rerr("違う配列を指すポインタどうしの引き算です", line);
          return { t: T.llong, v: (a.v.o - b.v.o) / slots(a.t.to) };
        }
        if (["==", "!=", "<", ">", "<=", ">="].indexOf(op) >= 0) {
          if (!pa || !pb) {
            const other = pa ? b : a;
            if (!(isIntT(other.t) && other.v === 0)) throw rerr("ポインタと数を比べています", line);
          }
          const x = pa && a.v ? a.v : null, y = pb && b.v ? b.v : null;
          if (op === "==") return { t: T.int, v: x === y || (x && y && x.b === y.b && x.o === y.o) ? 1 : 0 };
          if (op === "!=") return { t: T.int, v: x === y || (x && y && x.b === y.b && x.o === y.o) ? 0 : 1 };
          if (!x || !y || x.b !== y.b) throw rerr("違う配列を指すポインタどうしを比べています", line);
          return { t: T.int, v: cmp(op, x.o, y.o) ? 1 : 0 };
        }
        throw rerr("ポインタ（アドレス）に " + op + " は使えません", line);
      }
      const t = usual(a.t, b.t);
      let x = this.num(a, line), y = this.num(b, line);
      if (["==", "!=", "<", ">", "<=", ">="].indexOf(op) >= 0) {
        if (!isFloatT(t)) { x = wrapInt(x, t); y = wrapInt(y, t); }
        return { t: T.int, v: cmp(op, x, y) ? 1 : 0 };
      }
      if (isFloatT(t)) {
        let r;
        switch (op) {
          case "+": r = x + y; break;
          case "-": r = x - y; break;
          case "*": r = x * y; break;
          case "/": r = x / y; break;
          case "%": throw rerr("% は整数どうしでしか使えません（小数の余りは fmod を使います）", line);
          default: throw rerr(op + " は整数どうしでしか使えません", line);
        }
        return { t: t, v: t.n === "float" ? Math.fround(r) : r };
      }
      x = wrapInt(x, t); y = wrapInt(y, t);
      let r;
      switch (op) {
        case "+": r = x + y; break;
        case "-": r = x - y; break;
        case "*": r = t.n === "llong" ? (Math.abs(x * y) < 9007199254740992 ? x * y : Number(BigInt(x) * BigInt(y))) : Math.imul(x, y); break;
        case "/": if (y === 0) throw rerr("0 で割り算をしました", line); r = t.n === "llong" && Math.abs(x) >= 9007199254740992 ? Number(BigInt(x) / BigInt(y)) : Math.trunc(x / y); break;
        case "%": if (y === 0) throw rerr("0 で割った余りを求めています", line); r = x % y; break;
        case "<<": r = t.n === "llong" ? x * Math.pow(2, y) : x << y; break;
        case ">>": r = t.n === "llong" ? Math.floor(x / Math.pow(2, y)) : t.u ? x >>> y : x >> y; break;
        case "&": r = t.n === "llong" ? Number(BigInt(x) & BigInt(y)) : x & y; break;
        case "|": r = t.n === "llong" ? Number(BigInt(x) | BigInt(y)) : x | y; break;
        case "^": r = t.n === "llong" ? Number(BigInt(x) ^ BigInt(y)) : x ^ y; break;
        default: throw rerr("演算子 " + op + " は使えません", line);
      }
      return { t: t, v: wrapInt(r, t) };
    },

    // ---------- 入力 ----------
    getc: function () { return this.ip < this.input.length ? this.input[this.ip++] : -1; },
    peekc: function () { return this.ip < this.input.length ? this.input[this.ip] : -1; },
    skipWs: function () { while (this.ip < this.input.length && isSpace(this.input[this.ip])) this.ip++; }
  };
  function cmp(op, x, y) {
    switch (op) { case "==": return x === y; case "!=": return x !== y; case "<": return x < y; case ">": return x > y; case "<=": return x <= y; default: return x >= y; }
  }
  function movePtr(p, n, line) {
    if (p.v === null) throw rerr("NULL ポインタを動かしています", line);
    return { t: p.t, v: { b: p.v.b, o: p.v.o + n * slots(p.t.to) } };
  }
  function scalarOf(t) { while (t.k === "arr") t = t.of; return t; }
  function countInit(init, sub) {
    let n = 0;
    init.items.forEach(function (it) { if (it.k === "list") { n = Math.ceil(n / sub) * sub + sub; } else n++; });
    return n;
  }
  function elemName(b, o) {
    const t = b.t;
    if (!t || t.k !== "arr") return "要素";
    const idx = [];
    let ty = t, rest = o;
    while (ty.k === "arr") { const s = slots(ty.of); idx.push(Math.floor(rest / s)); rest %= s; ty = ty.of; }
    return b.name + "[" + idx.join("][") + "]";
  }
  function rangeMsg(loc, idx) {
    const b = loc.b;
    if (b.ro === true) return "文字列リテラルの範囲の外を使っています";
    const n = b.t && b.t.k === "arr" ? b.t.n : 1;
    if (b.t && b.t.k === "arr" && b.t.of.k !== "arr") {
      const i = idx != null && loc.o === idx ? idx : loc.o;
      return "配列「" + b.name + "」の範囲の外（" + b.name + "[" + i + "]）を使っています。添字は 0〜" + (n - 1) + " です";
    }
    return "「" + b.name + "」の範囲の外を使っています（配列の添字やポインタを確認）";
  }
  function isSpace(c) { return c === 32 || (c >= 9 && c <= 13); }
  function isDigit(c) { return c >= 48 && c <= 57; }

  // 文字列（char * が指すバイト列）を読む
  function readStr(it, p, line, what) {
    if (!isPtrT(p.t)) throw rerr((what || "文字列") + " の所に文字列（char の配列）ではないものを渡しています", line);
    if (p.v === null) throw rerr((what || "文字列") + " に NULL を渡しています", line);
    const b = p.v.b, out = [];
    for (let o = p.v.o; ; o++) {
      if (o >= b.data.length) throw rerr("文字列の終わり（'\\0'）が見つかりません（配列「" + b.name + "」の範囲の外まで読んでいます）", line);
      const v = b.data[o];
      if (v === undefined) throw rerr("配列「" + b.name + "」の値を入れていない所を文字列として読んでいます（'\\0' の入れ忘れ？）", line);
      if (v === 0) return out;
      out.push(v & 255);
    }
  }
  function writeStr(it, p, bytes, line, cap) {
    if (!isPtrT(p.t) || p.v === null) throw rerr("文字列を書きこむ先が char の配列ではありません", line);
    const b = p.v.b;
    if (b.ro === true) throw rerr("文字列リテラル（\"…\"）には書きこめません", line);
    if (p.v.o + bytes.length + 1 > b.data.length) throw rerr("配列「" + b.name + "」に文字列が入りきりません（" + (bytes.length + 1) + " バイト必要、配列の大きさを確認）", line);
    if (cap != null && bytes.length + 1 > cap) throw rerr("文字列が大きさ " + cap + " を超えました", line);
    for (let k = 0; k < bytes.length; k++) b.data[p.v.o + k] = sbyte(bytes[k]);
    b.data[p.v.o + bytes.length] = 0;
  }

  // ======================================================================
  // printf の書式
  // ======================================================================
  function pad(s, width, left, zero) {
    // s はバイト数で幅を数える（日本語も C と同じくバイト単位）
    const len = utf8(s).length;
    if (len >= width) return s;
    if (left) return s + " ".repeat(width - len);
    if (zero) {
      const m = s.match(/^([+\- ]|0[xX])?(.*)$/);
      return (m[1] || "") + "0".repeat(width - len) + m[2];
    }
    return " ".repeat(width - len) + s;
  }
  function fmtFixed(x, prec) {
    if (!isFinite(x)) return isNaN(x) ? "nan" : x < 0 ? "-inf" : "inf";
    if (Math.abs(x) < 1e21) {
      let s = x.toFixed(prec);
      // 0.125 → "0.12" のように、ちょうど真ん中は偶数に丸める（C と同じ）
      const scaled = Math.abs(x) * Math.pow(10, prec);
      if (prec <= 15 && Number.isInteger(scaled * 2) && !Number.isInteger(scaled) && Math.abs(x) * Math.pow(10, prec) < 9e15) {
        let n = Math.floor(scaled);
        if (n % 2 === 1) n++;
        const str = String(n).padStart(prec + 1, "0");
        s = (x < 0 ? "-" : "") + (prec ? str.slice(0, -prec) + "." + str.slice(-prec) : str);
      }
      if (Object.is(x, -0)) s = "-" + s;
      return s;
    }
    return BigInt(Math.trunc(x)).toString() + (prec ? "." + "0".repeat(prec) : "");
  }
  function fmtExp(x, prec, upper) {
    if (!isFinite(x)) return isNaN(x) ? "nan" : x < 0 ? "-inf" : "inf";
    let s = x.toExponential(prec);
    s = s.replace(/e([+-])(\d)$/, "e$10$2");
    return upper ? s.toUpperCase() : s;
  }
  function fmtG(x, prec, upper, alt) {
    if (!isFinite(x)) return isNaN(x) ? "nan" : x < 0 ? "-inf" : "inf";
    const P = prec === 0 ? 1 : prec;
    const X = x === 0 ? 0 : Number(x.toExponential(P - 1).split("e")[1]);
    let s = P > X && X >= -4 ? fmtFixed(x, P - 1 - X) : fmtExp(x, P - 1, upper);
    if (!alt) {
      if (s.indexOf("e") >= 0 || s.indexOf("E") >= 0) s = s.replace(/\.?0+([eE])/, "$1");
      else if (s.indexOf(".") >= 0) s = s.replace(/\.?0+$/, "");
    }
    return s;
  }
  function printfFormat(it, fmtBytes, args, line, fname) {
    const out = [];
    let ai = 0;
    const fmt = fmtBytes;
    function nextArg(conv) {
      if (ai >= args.length) throw rerr(fname + " の %" + conv + " に対応する値がありません（書式指定子の数と値の数を確認）", line);
      return args[ai++];
    }
    for (let i = 0; i < fmt.length; i++) {
      const c = fmt[i];
      if (c !== 37) { out.push(c); continue; } // '%'
      let j = i + 1;
      let flags = "";
      while (j < fmt.length && "-+ #0".indexOf(String.fromCharCode(fmt[j])) >= 0) flags += String.fromCharCode(fmt[j++]);
      let width = 0, prec = -1;
      if (fmt[j] === 42) { const a = nextArg("*"); width = a.v; if (width < 0) { flags += "-"; width = -width; } j++; }
      else while (isDigit(fmt[j])) width = width * 10 + fmt[j++] - 48;
      if (fmt[j] === 46) {
        j++; prec = 0;
        if (fmt[j] === 42) { prec = nextArg("*").v; j++; }
        else while (isDigit(fmt[j])) prec = prec * 10 + fmt[j++] - 48;
      }
      let len = "";
      while (j < fmt.length && "hlLqjzt".indexOf(String.fromCharCode(fmt[j])) >= 0) len += String.fromCharCode(fmt[j++]);
      if (j >= fmt.length) throw rerr(fname + " の書式の最後の % の後に文字がありません（% を表示するには %% と書きます）", line);
      const conv = String.fromCharCode(fmt[j]);
      i = j;
      const left = flags.indexOf("-") >= 0, zero = flags.indexOf("0") >= 0 && !left;
      const sign = flags.indexOf("+") >= 0 ? "+" : flags.indexOf(" ") >= 0 ? " " : "";
      let s;
      switch (conv) {
        case "%": out.push(37); continue;
        case "d": case "i": case "u": case "x": case "X": case "o": {
          const a = nextArg(conv);
          if (!isIntT(a.t)) throw rerr(fname + " の %" + conv + " に" + (isFloatT(a.t) ? "小数（" + typeName(a.t) + "）を渡しています。小数は %f で表示します" : "整数ではないもの（" + typeName(a.t) + "）を渡しています"), line);
          let v = it.num(a, line);
          if (len.indexOf("ll") < 0 && a.t.n !== "llong") v = conv === "d" || conv === "i" ? wrapInt(v, T.int) : wrapInt(v, T.uint);
          if (len === "h") v = conv === "d" || conv === "i" ? wrapInt(v, T.short) : wrapInt(v, T.ushort);
          if (len === "hh") v = conv === "d" || conv === "i" ? wrapInt(v, T.char) : wrapInt(v, T.uchar);
          if ((conv === "u" || conv === "x" || conv === "X" || conv === "o") && v < 0) v = len.indexOf("ll") >= 0 || a.t.n === "llong" ? Number(BigInt.asUintN(64, BigInt(v))) : v >>> 0;
          let digits = conv === "x" ? v.toString(16) : conv === "X" ? v.toString(16).toUpperCase() : conv === "o" ? v.toString(8) : String(Math.abs(v));
          if (prec >= 0) { digits = prec === 0 && v === 0 ? "" : digits.padStart(prec, "0"); }
          if (flags.indexOf("#") >= 0 && v !== 0) digits = (conv === "x" ? "0x" : conv === "X" ? "0X" : conv === "o" ? "0" : "") + digits;
          s = (v < 0 && (conv === "d" || conv === "i") ? "-" : (conv === "d" || conv === "i") ? sign : "") + digits;
          s = pad(s, width, left, zero && prec < 0);
          break;
        }
        case "f": case "F": case "e": case "E": case "g": case "G": case "a": case "A": {
          const a = nextArg(conv);
          if (!isArith(a.t)) throw rerr(fname + " の %" + conv + " に数ではないものを渡しています", line);
          if (isIntT(a.t)) throw rerr(fname + " の %" + conv + " に整数（" + typeName(a.t) + "）を渡しています。整数は %d で表示するか、(double) で小数にします", line);
          const v = it.num(a, line), p = prec < 0 ? 6 : prec;
          s = conv === "f" || conv === "F" ? fmtFixed(v, p) : conv === "e" || conv === "E" ? fmtExp(v, p, conv === "E") : fmtG(v, p, conv === "G", flags.indexOf("#") >= 0);
          if (conv === "F") s = s.toUpperCase();
          if (s[0] !== "-" && sign && isFinite(v)) s = sign + s;
          s = pad(s, width, left, zero && isFinite(v));
          break;
        }
        case "c": {
          const a = nextArg(conv);
          if (!isIntT(a.t)) throw rerr(fname + " の %c に文字ではないものを渡しています", line);
          const b = it.num(a, line) & 255;
          const padN = Math.max(0, width - 1);
          if (!left) for (let k = 0; k < padN; k++) out.push(32);
          out.push(b);
          if (left) for (let k = 0; k < padN; k++) out.push(32);
          continue;
        }
        case "s": {
          const a = nextArg(conv);
          if (!isPtrT(a.t)) throw rerr(fname + " の %s に文字列ではないもの（" + typeName(a.t) + "）を渡しています。1 文字なら %c を使います", line);
          let bytes = readStr(it, a, line, fname + " の %s");
          if (prec >= 0) bytes = bytes.slice(0, prec);
          const padN = Math.max(0, width - bytes.length);
          if (!left) for (let k = 0; k < padN; k++) out.push(32);
          bytes.forEach(function (b) { out.push(b); });
          if (left) for (let k = 0; k < padN; k++) out.push(32);
          continue;
        }
        case "p": {
          const a = nextArg(conv);
          s = pad(a.v ? "000000" + (0x1000 + a.v.o * 4).toString(16).toUpperCase().padStart(10, "0") : "0000000000000000", width, left, false);
          break;
        }
        case "n": throw rerr("%n には対応していません", line);
        default:
          throw rerr(fname + " の書式指定子「%" + conv + "」は正しくありません（%d・%f・%c・%s など）", line);
      }
      utf8(s).forEach(function (b) { out.push(b); });
    }
    if (ai < args.length) { /* 余った値は C でも無視される */ }
    return out;
  }

  // ======================================================================
  // scanf
  // ======================================================================
  function scanfImpl(it, args, line, isS, fname) {
    if (!args.length) throw rerr(fname + " に書式がありません", line);
    const fmt = readStr(it, args[0], line, fname + " の書式");
    let ai = 1, assigned = 0;
    function target(conv, need) {
      if (ai >= args.length) throw rerr(fname + " の %" + conv + " に対応する変数がありません", line);
      const a = args[ai++];
      if (!isPtrT(a.t)) throw rerr(fname + " の %" + conv + " に変数のアドレスではなく値を渡しています（変数の前の & を忘れていませんか？）", line);
      if (a.v === null) throw rerr(fname + " に NULL を渡しています", line);
      if (need) need(a.t.to);
      return a;
    }
    function sizeArg(conv) {
      if (!isS) return null;
      if (ai >= args.length) throw rerr("scanf_s で %" + conv + " を使うときは、変数の後に大きさも渡します（例: scanf_s(\"%" + conv + "\", str, 100)）", line);
      const a = args[ai++];
      if (!isIntT(a.t)) throw rerr("scanf_s の %" + conv + " の後には大きさ（整数）を渡します", line);
      return a.v;
    }
    for (let i = 0; i < fmt.length; i++) {
      const c = fmt[i];
      if (isSpace(c)) { it.skipWs(); continue; }
      if (c !== 37) {
        if (it.peekc() === c) { it.getc(); continue; }
        if (it.peekc() === -1 && assigned === 0) return -1;
        return assigned;
      }
      let j = i + 1, suppress = false, width = 0, len = "";
      if (fmt[j] === 42) { suppress = true; j++; }
      while (isDigit(fmt[j])) width = width * 10 + fmt[j++] - 48;
      while (j < fmt.length && "hlLqjzt".indexOf(String.fromCharCode(fmt[j])) >= 0) len += String.fromCharCode(fmt[j++]);
      const conv = String.fromCharCode(fmt[j]);
      i = j;
      if (conv === "%") { it.skipWs(); if (it.peekc() === 37) { it.getc(); continue; } return assigned; }
      if (conv !== "c" && conv !== "[") it.skipWs();
      if (it.peekc() === -1) return assigned === 0 ? -1 : assigned;
      const maxW = width || Infinity;
      if ("diuxXo".indexOf(conv) >= 0) {
        let s = "";
        const base = conv === "x" || conv === "X" ? 16 : conv === "o" ? 8 : 10;
        if (it.peekc() === 43 || it.peekc() === 45) s += String.fromCharCode(it.getc());
        const ok = base === 16 ? function (ch) { return /[0-9a-fA-F]/.test(String.fromCharCode(ch)); } : function (ch) { return ch >= 48 && ch < 48 + Math.min(base, 10); };
        while (s.length < maxW && it.peekc() !== -1 && ok(it.peekc())) s += String.fromCharCode(it.getc());
        if (!/[0-9a-fA-F]/.test(s)) return assigned;
        if (suppress) continue;
        const a = target(conv, function (t) {
          if (t.k !== "p" || isFloatT(t)) throw rerr(fname + " の %" + conv + " で " + typeName(t) + " 型の変数に読み込んでいます（" + (isFloatT(t) ? "double は %lf" : "char の 1 文字は %c、文字列は %s") + " を使います）", line);
          if (t.n === "char" && len !== "hh") throw rerr(fname + " の %" + conv + " で char 型の変数に読み込んでいます（整数は int 型の変数に読み込みます）", line);
        });
        it.store({ b: a.v.b, o: a.v.o, t: a.t.to }, { t: T.llong, v: parseInt(s, base) }, line);
        assigned++;
      } else if ("feEgGaA".indexOf(conv) >= 0) {
        const rest = dec.decode(new Uint8Array(it.input.slice(it.ip, it.ip + Math.min(maxW, 400))));
        const m = rest.match(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
        if (!m) return assigned;
        it.ip += m[0].length;
        if (suppress) continue;
        const a = target(conv, function (t) {
          if (!isFloatT(t)) throw rerr(fname + " の %" + len + conv + " で " + typeName(t) + " 型の変数に読み込んでいます（int は %d を使います）", line);
          if (t.n === "double" && len !== "l" && len !== "L") throw rerr(fname + " で double 型の変数に読み込むときは %f ではなく %lf を使います", line);
          if (t.n === "float" && len === "l") throw rerr(fname + " で float 型の変数に読み込むときは %lf ではなく %f を使います", line);
        });
        it.store({ b: a.v.b, o: a.v.o, t: a.t.to }, { t: T.double, v: parseFloat(m[0]) }, line);
        assigned++;
      } else if (conv === "c") {
        const n = width || 1, bytes = [];
        for (let k = 0; k < n && it.peekc() !== -1; k++) bytes.push(it.getc());
        if (suppress) continue;
        const a = target(conv, function (t) { if (t.k !== "p" || t.n !== "char") throw rerr(fname + " の %c で " + typeName(t) + " 型の変数に読み込んでいます（char 型の変数を使います）", line); });
        const cap = sizeArg("c");
        if (cap != null && cap < n) throw rerr("scanf_s の %c の大きさが足りません", line);
        bytes.forEach(function (b, k) { it.store({ b: a.v.b, o: a.v.o + k, t: T.char }, { t: T.int, v: sbyte(b) }, line); });
        assigned++;
      } else if (conv === "s" || conv === "[") {
        let set = null, neg = false;
        if (conv === "[") {
          j = i + 1;
          if (fmt[j] === 94) { neg = true; j++; }
          set = [];
          if (fmt[j] === 93) { set.push(93); j++; }
          while (j < fmt.length && fmt[j] !== 93) set.push(fmt[j++]);
          i = j;
        }
        const bytes = [];
        while (bytes.length < maxW && it.peekc() !== -1) {
          const ch = it.peekc();
          if (set ? (set.indexOf(ch) >= 0) === neg : isSpace(ch)) break;
          bytes.push(it.getc());
        }
        if (!bytes.length) return assigned;
        if (suppress) continue;
        const a = target(conv === "[" ? "[" : "s", function (t) { if (t.k !== "p" || t.n !== "char") throw rerr(fname + " の %s には char の配列（文字列）を渡します", line); });
        const cap = sizeArg(conv === "[" ? "[" : "s");
        if (cap != null && bytes.length + 1 > cap) throw rerr("入力した文字列が scanf_s に渡した大きさ（" + cap + "）を超えました", line);
        writeStr(it, a, bytes, line);
        assigned++;
      } else throw rerr(fname + " の書式指定子「%" + conv + "」は正しくありません", line);
    }
    return assigned;
  }

  // ======================================================================
  // 標準ライブラリ
  // ======================================================================
  function needArgs(args, n, name, line) { if (args.length !== n) throw rerr(name + " の引数は " + n + " 個です", line); }
  function dnum(it, a, line, name) {
    if (!isArith(a.t)) throw rerr(name + " に数ではないものを渡しています", line);
    return it.num(a, line);
  }
  function mathFn(name, f, n) {
    return function (args, line) {
      needArgs(args, n || 1, name, line);
      const self = this;
      return { t: T.double, v: f.apply(null, args.map(function (a) { return dnum(self, a, line, name); })) };
    };
  }
  function ctypeFn(name, f) {
    return function (args, line) { needArgs(args, 1, name, line); const c = this.num(args[0], line); return { t: T.int, v: f(c) }; };
  }
  const BUILTINS = {
    printf: function (args, line) {
      if (!args.length) throw rerr("printf に表示する内容がありません", line);
      if (!isPtrT(args[0].t)) throw rerr("printf の最初には \"…\" の書式（文字列）を書きます", line);
      const out = printfFormat(this, readStr(this, args[0], line, "printf の書式"), args.slice(1), line, "printf");
      this.write(out, line);
      return { t: T.int, v: out.length };
    },
    scanf: function (args, line) { return { t: T.int, v: scanfImpl(this, args, line, false, "scanf") }; },
    scanf_s: function (args, line) { return { t: T.int, v: scanfImpl(this, args, line, true, "scanf_s") }; },
    sprintf: function (args, line) {
      const out = printfFormat(this, readStr(this, args[1], line, "sprintf の書式"), args.slice(2), line, "sprintf");
      writeStr(this, args[0], out, line);
      return { t: T.int, v: out.length };
    },
    getchar: function (args, line) { needArgs(args, 0, "getchar", line); return { t: T.int, v: this.getc() }; },
    _getch: function () { return { t: T.int, v: this.getc() }; },
    getch: function () { return { t: T.int, v: this.getc() }; },
    putchar: function (args, line) { needArgs(args, 1, "putchar", line); const c = this.num(args[0], line) & 255; this.write([c], line); return { t: T.int, v: c }; },
    puts: function (args, line) { needArgs(args, 1, "puts", line); this.write(readStr(this, args[0], line, "puts").concat([10]), line); return { t: T.int, v: 0 }; },
    gets: function (args, line) { return BUILTINS.gets_s.call(this, args, line); },
    gets_s: function (args, line) {
      if (this.peekc() === -1) return { t: ptr(T.char), v: null };
      const bytes = [];
      while (this.peekc() !== -1 && this.peekc() !== 10) bytes.push(this.getc());
      if (this.peekc() === 10) this.getc();
      if (bytes.length && bytes[bytes.length - 1] === 13) bytes.pop();
      writeStr(this, args[0], bytes, line, args[1] ? this.num(args[1], line) : null);
      return args[0];
    },
    fflush: function () { return { t: T.int, v: 0 }; },
    rewind: function () { return { t: T.void, v: 0 }; },
    system: function () { return { t: T.int, v: 0 }; }, // system("pause") などは何もしない
    exit: function (args, line) { throw { exit: args.length ? this.num(args[0], line) : 0 }; },
    // string.h
    strlen: function (args, line) { needArgs(args, 1, "strlen", line); return { t: T.ulong, v: readStr(this, args[0], line, "strlen").length }; },
    strcpy: function (args, line) { needArgs(args, 2, "strcpy", line); writeStr(this, args[0], readStr(this, args[1], line, "strcpy"), line); return args[0]; },
    strcpy_s: function (args, line) { needArgs(args, 3, "strcpy_s", line); writeStr(this, args[0], readStr(this, args[2], line, "strcpy_s"), line, this.num(args[1], line)); return { t: T.int, v: 0 }; },
    strncpy: function (args, line) {
      const src = readStr(this, args[1], line, "strncpy"), n = this.num(args[2], line);
      const b = args[0].v.b, o = args[0].v.o;
      for (let k = 0; k < n; k++) { if (o + k >= b.data.length) throw rerr("strncpy で配列の範囲の外に書きこんでいます", line); b.data[o + k] = k < src.length ? sbyte(src[k]) : 0; }
      return args[0];
    },
    strcat: function (args, line) { needArgs(args, 2, "strcat", line); writeStr(this, args[0], readStr(this, args[0], line, "strcat").concat(readStr(this, args[1], line, "strcat")), line); return args[0]; },
    strcat_s: function (args, line) { needArgs(args, 3, "strcat_s", line); writeStr(this, args[0], readStr(this, args[0], line, "strcat_s").concat(readStr(this, args[2], line, "strcat_s")), line, this.num(args[1], line)); return { t: T.int, v: 0 }; },
    strcmp: function (args, line) { needArgs(args, 2, "strcmp", line); return { t: T.int, v: cmpBytes(readStr(this, args[0], line, "strcmp"), readStr(this, args[1], line, "strcmp"), Infinity) }; },
    strncmp: function (args, line) { needArgs(args, 3, "strncmp", line); return { t: T.int, v: cmpBytes(readStr(this, args[0], line, "strncmp"), readStr(this, args[1], line, "strncmp"), this.num(args[2], line)) }; },
    // math.h
    sqrt: mathFn("sqrt", Math.sqrt), pow: mathFn("pow", Math.pow, 2), fabs: mathFn("fabs", Math.abs), floor: mathFn("floor", Math.floor), ceil: mathFn("ceil", Math.ceil),
    round: mathFn("round", function (x) { return x < 0 ? -Math.round(-x) : Math.round(x); }), sin: mathFn("sin", Math.sin), cos: mathFn("cos", Math.cos), tan: mathFn("tan", Math.tan),
    asin: mathFn("asin", Math.asin), acos: mathFn("acos", Math.acos), atan: mathFn("atan", Math.atan), atan2: mathFn("atan2", Math.atan2, 2), exp: mathFn("exp", Math.exp),
    log: mathFn("log", Math.log), log10: mathFn("log10", Math.log10), log2: mathFn("log2", Math.log2), fmod: mathFn("fmod", function (a, b) { return a % b; }, 2), hypot: mathFn("hypot", Math.hypot, 2),
    // stdlib.h
    abs: function (args, line) { needArgs(args, 1, "abs", line); return { t: T.int, v: wrapInt(Math.abs(this.num(args[0], line)), T.int) }; },
    labs: function (args, line) { return { t: T.long, v: Math.abs(this.num(args[0], line)) }; },
    rand: function () { this.seed = (Math.imul(this.seed, 214013) + 2531011) >>> 0; return { t: T.int, v: (this.seed >>> 16) & 0x7fff }; }, // Visual Studio と同じ式
    srand: function (args, line) { this.seed = this.num(args[0], line) >>> 0; return { t: T.void, v: 0 }; },
    time: function () { return { t: T.llong, v: Math.floor(Date.now() / 1000) }; },
    atoi: function (args, line) { const s = dec.decode(new Uint8Array(readStr(this, args[0], line, "atoi"))); return { t: T.int, v: wrapInt(parseInt(s, 10) || 0, T.int) }; },
    atof: function (args, line) { const s = dec.decode(new Uint8Array(readStr(this, args[0], line, "atof"))); return { t: T.double, v: parseFloat(s) || 0 }; },
    malloc: function (args, line) { throw rerr("malloc にはこのアプリでは対応していません（配列を使います）", line); },
    // ctype.h
    toupper: ctypeFn("toupper", function (c) { return c >= 97 && c <= 122 ? c - 32 : c; }),
    tolower: ctypeFn("tolower", function (c) { return c >= 65 && c <= 90 ? c + 32 : c; }),
    isdigit: ctypeFn("isdigit", function (c) { return c >= 48 && c <= 57 ? 1 : 0; }),
    isalpha: ctypeFn("isalpha", function (c) { return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1 : 0; }),
    isalnum: ctypeFn("isalnum", function (c) { return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1 : 0; }),
    isupper: ctypeFn("isupper", function (c) { return c >= 65 && c <= 90 ? 1 : 0; }),
    islower: ctypeFn("islower", function (c) { return c >= 97 && c <= 122 ? 1 : 0; }),
    isspace: ctypeFn("isspace", function (c) { return isSpace(c) ? 1 : 0; })
  };
  function cmpBytes(a, b, n) {
    for (let k = 0; k < n; k++) {
      const x = k < a.length ? a[k] : 0, y = k < b.length ? b[k] : 0;
      if (x !== y) return x < y ? -1 : 1;
      if (x === 0) return 0;
    }
    return 0;
  }

  // ======================================================================
  // 公開する関数
  // ======================================================================
  function compile(source) {
    const tokens = preprocess(source);
    tokens.push({ t: "eof", v: "", line: tokens.length ? tokens[tokens.length - 1].line : 1 });
    return new Parser(tokens, false).program();
  }

  function run(source, stdin, options) {
    const t0 = Date.now();
    let prog;
    try { prog = compile(source); } catch (e) {
      if (e instanceof CError) return { stdout: "", exitCode: null, error: { kind: e.kind, message: e.message, line: e.line }, steps: 0, ms: Date.now() - t0 };
      return { stdout: "", exitCode: null, error: { kind: "compile", message: "プログラムを読み取れませんでした（" + (e && e.message) + "）", line: 0 }, steps: 0, ms: Date.now() - t0 };
    }
    const it = new Interp(prog, stdin, options || {});
    let exitCode = 0, error = null;
    try { exitCode = it.run(); } catch (e) {
      if (e && e.exit !== undefined) exitCode = e.exit;
      else if (e instanceof CError) error = { kind: e.kind, message: e.message, line: e.line };
      else if (e instanceof RangeError) error = { kind: "runtime", message: "関数の呼び出しが深すぎます（再帰が止まっていない可能性があります）", line: 0 };
      else error = { kind: "runtime", message: "実行中に問題が起きました（" + (e && e.message) + "）", line: 0 };
    }
    return { stdout: dec.decode(new Uint8Array(it.out)), exitCode: error ? null : exitCode, error: error, steps: it.steps, ms: Date.now() - t0 };
  }

  // 文法チェックだけ（コンパイルエラーがあれば返す）
  function check(source) {
    try { compile(source); return null; } catch (e) { return e instanceof CError ? { kind: e.kind, message: e.message, line: e.line } : { kind: "compile", message: String(e && e.message), line: 0 }; }
  }

  const api = { run: run, check: check };
  if (typeof window !== "undefined") window.CInterp = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();

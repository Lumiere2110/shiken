/* 試験 - 入力欄の括弧の自動補完
 *
 * AutoPair.attach(入力欄, { code: プログラムを書く欄なら true })
 *   ・開き括弧を入力すると閉じ括弧も入り、カーソルが間に来る（文字を選択していれば、選択部分を囲む）
 *   ・自動で入った閉じ括弧の直前で閉じ括弧を入力すると、二重にせず通り過ぎる
 *   ・中身が空のまま Backspace を押すと、両方消える
 *   ・code: true では " と '、#include の < も補完し、Enter と Backspace の字下げも C のエディタに合わせる
 *     （{ の後や if (…) の次の行は 1 段深く、} や case は対応する位置に戻す）
 */
(function () {
  "use strict";

  const PAIR = { "(": ")", "[": "]", "{": "}" };
  const WIDE = { "（": "）", "［": "］", "｛": "｝", "「": "」", "『": "』", "【": "】" };
  const TAB = "    ";

  // 選択部分を text に置き換える（元に戻す Ctrl+Z が効くように execCommand を使う）
  function replaceSel(inp, text) {
    const a = inp.selectionStart, z = inp.selectionEnd, before = inp.value;
    if (a === z && !text) return;
    let done = false;
    try { done = document.execCommand(text ? "insertText" : "delete", false, text); } catch (e) { done = false; }
    if (!done || inp.value === before && before.slice(a, z) !== text) {
      inp.setRangeText(text, a, z, "end");
      inp.dispatchEvent(new Event("input"));
    }
  }

  // その行のカーソルより前が、文字列や文字定数の途中なら、その引用符を返す
  function openQuote(line) {
    let q = "";
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q && c === "\\") i++;
      else if (q) { if (c === q) q = ""; }
      else if (c === '"' || c === "'") q = c;
      else if (c === "/" && line[i + 1] === "/") return "//";
    }
    return q;
  }

  // ---------- 字下げ ----------
  function indentOf(line) { return /^[ \t]*/.exec(line)[0]; }
  // 文字列・文字定数・コメントを除いたコード
  function bare(line) {
    return line.replace(/"(\\.|[^"\\])*"|'(\\.|[^'\\])*'|\/\/.*|\/\*.*?\*\//g, function (m) { return m[0] === "/" ? "" : "0"; }).replace(/\s+$/, "");
  }
  // { のない if (…)・for (…)・while (…)・else・do（次の 1 行だけ深くする）
  function isHeader(line) {
    const b = bare(line);
    if (/^\s*(\}\s*)?(else|do)$/.test(b)) return true;
    const m = /^\s*(\}\s*)?(else\s+)?(if|for|while)\s*(\(.*\))$/.exec(b);
    return !!m && m[4].split("(").length === m[4].split(")").length;
  }
  // { のない if などの後の 1 文が終わったら、その if の深さに戻す。lines の最後が今の行
  function afterStatement(lines) {
    let k = lines.length - 1, ind = indentOf(lines[k]);
    if (!/[;}]$/.test(bare(lines[k]))) return ind;
    while (k > 0 && isHeader(lines[k - 1]) && indentOf(lines[k - 1]).length < ind.length) ind = indentOf(lines[--k]);
    return ind;
  }
  // before の後に来る } と対応する { の行の深さ（なければ null）
  function openerIndent(before) {
    const lines = before.split("\n");
    let n = 1;
    for (let k = lines.length - 1; k >= 0; k--) {
      const b = bare(lines[k]);
      for (let i = b.length - 1; i >= 0; i--) {
        if (b[i] === "}") n++;
        else if (b[i] === "{" && --n === 0) return indentOf(lines[k]);
      }
    }
    return null;
  }

  function attach(inp, opts) {
    const code = !!(opts && opts.code);
    let auto = []; // 自動で入れた閉じ括弧の位置
    let last = inp.value, busy = false;

    // 入力のたびに、自動で入れた閉じ括弧の位置をずらす（消された括弧は外す）
    inp.addEventListener("input", function () {
      const v = inp.value;
      if (v === last) return;
      const tail = Math.min(v.length - inp.selectionStart, last.length);
      const oldEnd = last.length - tail, d = v.length - last.length;
      let p = 0;
      while (p < oldEnd && p < v.length - tail && last[p] === v[p]) p++;
      auto = auto.filter(function (x) { return x < p || x >= oldEnd; }).map(function (x) { return x < p ? x : x + d; });
      last = v;
    });

    function edit(from, to, text, caret) {
      busy = true;
      inp.setSelectionRange(from, to);
      replaceSel(inp, text);
      inp.setSelectionRange(caret, caret);
      busy = false;
    }
    function insertPair(open, close) {
      const a = inp.selectionStart, z = inp.selectionEnd, sel = inp.value.slice(a, z);
      edit(a, z, open + sel + close, a + 1);
      if (sel) inp.setSelectionRange(a + 1, a + 1 + sel.length);
      auto.push(a + 1 + sel.length);
    }

    // 1 文字の入力。自分で処理したら true
    function typed(ch) {
      const v = inp.value, a = inp.selectionStart, z = inp.selectionEnd, next = v[z] || "";
      const line = v.slice(v.lastIndexOf("\n", a - 1) + 1, a), quote = code ? openQuote(line) : "";
      const escaped = !!quote && /(^|[^\\])(\\\\)*\\$/.test(line);

      if (a === z && next && auto.indexOf(z) >= 0 && !escaped) {
        if (ch === next) { // 通り過ぎる
          auto = auto.filter(function (x) { return x !== z; });
          inp.setSelectionRange(z + 1, z + 1);
          return true;
        }
        // 数式の半開区間 [0, 1) など: 自動で入った ] を ) に置き換える
        if (!code && (ch === ")" && next === "]" || ch === "]" && next === ")")) { edit(z, z + 1, ch, z + 1); return true; }
      }
      // 空の行で } を入力: 下の行に自動で入っている } まで進む（二重にしない）
      if (code && ch === "}" && a === z && !line.trim()) {
        const gap = /^\s*/.exec(v.slice(a))[0], end = a + gap.length, start = a - line.length;
        if (gap.indexOf("\n") >= 0 && v[end] === "}" && auto.indexOf(end) >= 0) {
          const ind = gap.slice(gap.lastIndexOf("\n") + 1);
          edit(start, end, ind, start + ind.length + 1);
          auto = auto.filter(function (x) { return x !== start + ind.length; });
          return true;
        }
      }
      if (code && a === z && inp.tagName === "TEXTAREA") {
        // 行の最初の { } と case の : は、対応する行の深さに合わせる
        const above = v.slice(0, a - line.length), lines = above.split("\n").slice(0, -1);
        let ind = null;
        if (ch === "}" && !line.trim()) ind = openerIndent(above);
        else if (ch === "{" && !line.trim()) {
          const prev = lines[lines.length - 1];
          if (prev != null && isHeader(prev) && indentOf(prev).length < line.length) ind = indentOf(prev);
        } else if (ch === ":" && !quote && /^\s*(case\b.*|default)\s*$/.test(line)) {
          const o = openerIndent(above);
          for (let k = lines.length - 1; o != null && k >= 0 && !(/\{$/.test(bare(lines[k])) && indentOf(lines[k]) === o); k--) {
            if (/^\s*(case\b|default\b)/.test(lines[k]) && indentOf(lines[k]).length < indentOf(line).length) { ind = indentOf(lines[k]); break; }
          }
        }
        const old = indentOf(line);
        if (ind != null && ind !== old) {
          const s0 = a - line.length;
          edit(s0, s0 + old.length, ind, a - old.length + ind.length);
          if (ch !== "{") { const c = inp.selectionStart; edit(c, c, ch, c + 1); return true; }
          insertPair("{", "}");
          return true;
        }
      }
      const isQuote = code && (ch === '"' || ch === "'");
      const include = code && ch === "<" && /^\s*#\s*include\s*$/.test(line);
      const close = PAIR[ch] || (isQuote ? ch : include ? ">" : "");
      if (!close) return false;
      if (a === z) {
        if (quote === "'" || quote === "//") return false;        // '(' やコメントの中
        if (isQuote && (quote || /\w$/.test(line))) return false; // 閉じる側の引用符
        if (/[^\s)\]}>,;:"'+\-*\/=）］｝」』】]/.test(next)) return false; // すぐ後ろに文字がある
      }
      insertPair(ch, close);
      return true;
    }

    function backspace() {
      const a = inp.selectionStart;
      if (a !== inp.selectionEnd || !a) return false;
      if (code && inp.tagName === "TEXTAREA") { // 行の始めの空白は 1 段ずつ消す
        const line = inp.value.slice(inp.value.lastIndexOf("\n", a - 1) + 1, a);
        if (/^ {2,}$/.test(line)) { const n = line.length % 4 || 4; edit(a - n, a, "", a - n); return true; }
      }
      if (auto.indexOf(a) < 0) return false;
      const o = inp.value[a - 1], c = inp.value[a];
      if ((PAIR[o] || WIDE[o] || (o === "<" ? ">" : o)) !== c) return false;
      edit(a - 1, a + 1, "", a - 1);
      return true;
    }

    function newline() {
      if (!code || inp.tagName !== "TEXTAREA") return false;
      const v = inp.value, a = inp.selectionStart, z = inp.selectionEnd;
      const lines = v.slice(0, a).split("\n"), line = lines[lines.length - 1], indent = indentOf(line);
      const rest = /^[^\n]*/.exec(v.slice(z))[0], gap = indentOf(rest).length; // カーソルの後ろの空白は消す
      const m = openQuote(line) === '"' ? null : /[{(\[]$/.exec(bare(line));
      let head = indent, foot = "";
      if (m) { // 括弧を開いた直後: 1 段深くし、閉じ括弧は元の深さで次の行へ
        head += TAB;
        if (rest[gap] === PAIR[m[0]]) foot = "\n" + indent;
      } else if (!rest.trim() && (isHeader(line) || /^\s*(case\b.*|default\s*):$/.test(bare(line)))) head += TAB;
      else if (!rest.trim()) head = afterStatement(lines);
      if (!head && !foot && !gap) return false;
      edit(a, z + gap, "\n" + head + foot, a + 1 + head.length);
      return true;
    }

    inp.addEventListener("beforeinput", function (ev) {
      if (busy || ev.isComposing) return;
      let done = false;
      if (ev.inputType === "insertText" && ev.data && ev.data.length === 1) done = typed(ev.data);
      else if (ev.inputType === "deleteContentBackward") done = backspace();
      else if (ev.inputType === "insertLineBreak") done = newline();
      if (done) ev.preventDefault();
    });

    // 日本語入力で確定した括弧（全角も）
    inp.addEventListener("compositionend", function (ev) {
      const ch = (ev.data || "").slice(-1);
      setTimeout(function () {
        const a = inp.selectionStart, v = inp.value;
        if (!ch || a !== inp.selectionEnd || v[a - 1] !== ch) return;
        if (v[a] === ch && auto.indexOf(a) >= 0) { edit(a, a + 1, "", a); return; }
        const close = WIDE[ch] || PAIR[ch];
        if (!close || v[a] && !/[\s)\]}）］｝」』】]/.test(v[a])) return;
        edit(a, a, close, a);
        auto.push(a);
      }, 0);
    });
  }

  window.AutoPair = { attach: attach, replaceSel: replaceSel };
})();

/* コードエディタ（外部ライブラリなし）
 *
 *   CodeEditor.create(container, { value, readOnly, onChange }) → { getValue, setValue, focus, setReadOnly }
 *   CodeEditor.highlight(code) → 色付けした HTML（C 言語）
 *
 * 行番号・色分け（シンタックスハイライト）・自動字下げ・( [ " ' の自動補完・
 * Tab / Shift+Tab で字下げ・Ctrl+/ でコメント切り替え・記号キーの列（スマホ向け）。
 * 文字の入力は execCommand("insertText") で行うので、Ctrl+Z（元に戻す）も使えます。
 */
(function () {
  "use strict";

  const INDENT = "    ";
  const KW = new Set(("auto break case const continue default do else enum extern for goto if inline register restrict return " +
    "sizeof static struct switch typedef union volatile while").split(" "));
  const TYPES = new Set("void char short int long float double signed unsigned bool _Bool size_t FILE".split(" "));
  const CONSTS = new Set("NULL EOF true false RAND_MAX INT_MAX INT_MIN".split(" "));

  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function span(cls, s) { return '<span class="hl-' + cls + '">' + esc(s) + "</span>"; }

  // 文字列の中の %d や \n も色を変える
  function strHtml(s) {
    return s.replace(/(%[-+ #0]*(?:\d+|\*)?(?:\.(?:\d+|\*))?(?:hh|h|ll|l|L|z)?[diouxXfFeEgGcsp%]|\\(?:x[0-9a-fA-F]+|[0-7]{1,3}|.))|([^%\\]+|[%\\])/g, function (m, sp, plain) {
      return sp ? span("fmt", sp) : esc(plain);
    });
  }

  function highlight(code) {
    let out = "", i = 0;
    const n = code.length;
    let lineStart = true;
    while (i < n) {
      const c = code[i];
      // プリプロセッサ指令（行頭の #）
      if (c === "#" && lineStart) {
        let j = i; while (j < n && code[j] !== "\n" && !(code[j] === "/" && (code[j + 1] === "/" || code[j + 1] === "*"))) j++;
        const text = code.slice(i, j);
        const m = text.match(/^(#\s*\w+)(\s*)(<[^>]*>|"[^"]*")?(.*)$/);
        out += m ? span("pre", m[1]) + esc(m[2]) + (m[3] ? span("str", m[3]) : "") + esc(m[4]) : span("pre", text);
        i = j; lineStart = false; continue;
      }
      if (c === "/" && code[i + 1] === "/") { let j = i; while (j < n && code[j] !== "\n") j++; out += span("com", code.slice(i, j)); i = j; continue; }
      if (c === "/" && code[i + 1] === "*") { let j = code.indexOf("*/", i + 2); j = j < 0 ? n : j + 2; out += span("com", code.slice(i, j)); i = j; continue; }
      if (c === "\"" || c === "'") {
        let j = i + 1;
        while (j < n && code[j] !== c && code[j] !== "\n") { if (code[j] === "\\") j++; j++; }
        if (j < n && code[j] === c) j++;
        out += '<span class="hl-str">' + strHtml(code.slice(i, j)) + "</span>";
        i = j; lineStart = false; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i + 1; while (j < n && /\w/.test(code[j])) j++;
        const w = code.slice(i, j);
        let k = j; while (k < n && (code[k] === " " || code[k] === "\t")) k++;
        out += KW.has(w) ? span("kw", w) : TYPES.has(w) ? span("type", w) : CONSTS.has(w) || /^[A-Z][A-Z0-9_]+$/.test(w) ? span("const", w) : code[k] === "(" ? span("fn", w) : esc(w);
        i = j; lineStart = false; continue;
      }
      if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(code[i + 1] || ""))) {
        const m = code.slice(i).match(/^(0[xX][0-9a-fA-F]+|[0-9]*\.?[0-9]+(?:[eE][+-]?[0-9]+)?)[uUlLfF]*/);
        out += span("num", m[0]); i += m[0].length; lineStart = false; continue;
      }
      if (c === "\n") { out += "\n"; lineStart = true; i++; continue; }
      if (c !== " " && c !== "\t") lineStart = false;
      // 全角の記号・空白は間違いやすいので目立たせる
      if (/[；（）｛｝＝＋－＊／＜＞，＆％［］＃！｜”“’　]/.test(c)) { out += '<span class="hl-bad" title="全角文字">' + esc(c) + "</span>"; i++; continue; }
      out += esc(c); i++;
    }
    return out;
  }

  // { は自動で閉じない（後で自分で } を打つと二重になり、初心者には分かりにくいため）。Enter で字下げ、} で字下げを戻す
  const PAIRS = { "(": ")", "[": "]", "\"": "\"", "'": "'" };
  const CLOSERS = { ")": 1, "]": 1, "\"": 1, "'": 1 };
  const KEYS = ["Tab", "{", "}", "(", ")", ";", "\"", "'", "%", "&", "=", "<", ">", "+", "-", "*", "/", "\\", "[", "]", "#", ",", "!", "|", "_"];

  function create(container, opts) {
    opts = opts || {};
    container.innerHTML =
      '<div class="ce">' +
      '<div class="ce-bar"><span class="ce-lang">C</span><span class="ce-pos"></span></div>' +
      '<div class="ce-body"><pre class="ce-gutter" aria-hidden="true"></pre>' +
      '<div class="ce-main"><pre class="ce-hl" aria-hidden="true"></pre>' +
      '<textarea class="ce-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="プログラム"></textarea></div></div>' +
      '<div class="ce-keys">' + KEYS.map(function (k) { return '<button type="button" class="ce-key" data-k="' + esc(k) + '">' + esc(k === "Tab" ? "Tab ⇥" : k) + "</button>"; }).join("") + "</div></div>";
    const root = container.firstChild;
    const ta = root.querySelector(".ce-ta"), hl = root.querySelector(".ce-hl"), gutter = root.querySelector(".ce-gutter"), pos = root.querySelector(".ce-pos");
    let readOnly = !!opts.readOnly;
    ta.value = opts.value || "";

    function render() {
      const v = ta.value;
      hl.innerHTML = highlight(v) + "\n";
      const lines = v.split("\n").length;
      let g = ""; for (let k = 1; k <= lines; k++) g += k + "\n";
      gutter.textContent = g;
      // 高さを中身に合わせる（縦のスクロールバーを出さない）
      ta.style.height = "0px";
      ta.style.height = Math.max(ta.scrollHeight, 22 * 12) + "px";
      sync();
    }
    function sync() { hl.style.transform = "translate(" + (-ta.scrollLeft) + "px, 0)"; }
    function caretInfo() {
      const v = ta.value, a = ta.selectionStart;
      const before = v.slice(0, a);
      const ln = before.split("\n").length, col = a - before.lastIndexOf("\n");
      pos.textContent = ln + " 行 " + col + " 列";
    }
    function changed() { render(); caretInfo(); if (opts.onChange) opts.onChange(ta.value); }

    // 選択範囲を text に置きかえる（元に戻せるように execCommand を使う）
    function insert(text, a, z, caretFromEnd) {
      if (a != null) ta.setSelectionRange(a, z);
      let ok = false;
      try { ok = document.execCommand("insertText", false, text); } catch (e) { ok = false; }
      if (!ok) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
      if (caretFromEnd) { const p = ta.selectionStart - caretFromEnd; ta.setSelectionRange(p, p); }
      changed();
    }
    function lineStartOf(p) { return ta.value.lastIndexOf("\n", p - 1) + 1; }

    function indentLines(dedent) {
      const v = ta.value;
      let a = ta.selectionStart, z = ta.selectionEnd;
      if (!dedent && a === z) { insert(INDENT); return; }
      const s = lineStartOf(a);
      if (z > a && v[z - 1] === "\n") z--;
      let e = v.indexOf("\n", z); if (e < 0) e = v.length;
      const lines = v.slice(s, e).split("\n");
      const res = lines.map(function (l) { return dedent ? l.replace(/^( {1,4}|\t)/, "") : INDENT + l; }).join("\n");
      insert(res, s, e);
      ta.setSelectionRange(s, s + res.length);
    }
    function toggleComment() {
      const v = ta.value, a = ta.selectionStart, z = ta.selectionEnd;
      const s = lineStartOf(a);
      let e = v.indexOf("\n", z > a && v[z - 1] === "\n" ? z - 1 : z); if (e < 0) e = v.length;
      const lines = v.slice(s, e).split("\n");
      const all = lines.every(function (l) { return !l.trim() || /^\s*\/\//.test(l); });
      const res = lines.map(function (l) { return !l.trim() ? l : all ? l.replace(/^(\s*)\/\/ ?/, "$1") : l.replace(/^(\s*)/, "$1// "); }).join("\n");
      insert(res, s, e);
      ta.setSelectionRange(s, s + res.length);
    }

    ta.addEventListener("keydown", function (ev) {
      if (readOnly || ev.isComposing || ev.keyCode === 229) return;
      const v = ta.value, a = ta.selectionStart, z = ta.selectionEnd;
      if (ev.key === "Tab") { ev.preventDefault(); indentLines(ev.shiftKey); return; }
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "/") { ev.preventDefault(); toggleComment(); return; }
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === "Enter") {
        ev.preventDefault();
        const s = lineStartOf(a);
        const ind = v.slice(s, a).match(/^[ \t]*/)[0];
        const prev = v.slice(s, a).replace(/\s+$/, "");
        const open = /[{(\[]$/.test(prev);
        const next = v[z];
        if (open && (next === "}" || next === ")" || next === "]")) {
          insert("\n" + ind + INDENT + "\n" + ind, a, z, ind.length + 1);
        } else {
          insert("\n" + ind + (open ? INDENT : ""), a, z);
        }
        return;
      }
      if (ev.key === "}" && a === z) {
        const s = lineStartOf(a);
        if (/^[ \t]+$/.test(v.slice(s, a))) { ev.preventDefault(); insert(v.slice(s, a).replace(/( {1,4}|\t)$/, "") + "}", s, a); return; }
      }
      if (CLOSERS[ev.key] && a === z && v[a] === ev.key) {
        // 自動で入れた閉じ括弧・クォートの上は、そのまま通り過ぎる
        ev.preventDefault(); ta.setSelectionRange(a + 1, a + 1); caretInfo(); return;
      }
      if (PAIRS[ev.key]) {
        const after = v[z] || "";
        if ((ev.key === "\"" || ev.key === "'") && /\w/.test(v[a - 1] || "")) return;
        if (a === z && after && !/[\s)\]};,]/.test(after)) return;
        ev.preventDefault();
        const sel = v.slice(a, z);
        insert(ev.key + sel + PAIRS[ev.key], a, z, 1);
        if (sel) ta.setSelectionRange(a + 1, a + 1 + sel.length);
        return;
      }
      if (ev.key === "Backspace" && a === z && a > 0) {
        const o = v[a - 1], c = v[a];
        if (PAIRS[o] && PAIRS[o] === c) { ev.preventDefault(); insert("", a - 1, a + 1); return; }
        const s = lineStartOf(a), before = v.slice(s, a);
        if (/^ +$/.test(before) && before.length % 4 === 0) { ev.preventDefault(); insert("", a - 4, a); return; }
      }
    });
    ta.addEventListener("input", changed);
    ta.addEventListener("scroll", sync);
    ta.addEventListener("keyup", caretInfo);
    ta.addEventListener("click", caretInfo);
    ta.addEventListener("focus", function () { root.classList.add("focus"); caretInfo(); });
    ta.addEventListener("blur", function () { root.classList.remove("focus"); });

    // 記号キー（スマホのキーボードで打ちにくい記号）
    const keys = root.querySelector(".ce-keys");
    keys.addEventListener("mousedown", function (ev) { if (ev.target.closest("button")) ev.preventDefault(); });
    keys.querySelectorAll("[data-k]").forEach(function (b) {
      b.onclick = function () {
        if (readOnly) return;
        ta.focus();
        const k = b.dataset.k;
        if (k === "Tab") { indentLines(false); return; }
        insert(k);
      };
    });

    function setReadOnly(on) {
      readOnly = !!on;
      ta.readOnly = readOnly;
      root.classList.toggle("ro", readOnly);
    }
    setReadOnly(readOnly);
    render();
    // 中身が見えるようになってから高さを合わせ直す（非表示の間は scrollHeight が 0 のため）
    requestAnimationFrame(render);

    return {
      getValue: function () { return ta.value; },
      setValue: function (v) { ta.value = v; render(); },
      focus: function () { ta.focus(); },
      setReadOnly: setReadOnly,
      textarea: ta
    };
  }

  window.CodeEditor = { create: create, highlight: highlight };
})();

/* 試験 - 苦手分析（ShikenStats）と Gemini による自動採点（ShikenGemini）
 *
 * ShikenStats
 *   解いた問題の正誤を分野ごとにブラウザ（localStorage）へ記録し、分野別の正答率・直近の正答率から
 *   苦手分野を判定する。AI は使わない（無料・オフライン）。
 *   記録: { "ジャンル/試験": [{ s: 受験ID, t: 日時(ms), m: 形式, c: 分野, v: 0〜1 }, ...] }
 *     m … "c" 選択式（午前など） / "a" 答えを書く問題（数学・プログラムなど） / "e" 記述式（午後）
 *     v … 正解 1、不正解 0。記述式は得点率（部分点あり）
 *   同じ受験 ID で記録し直すと置き換える（採点し直したとき用）。
 *
 * ShikenGemini
 *   Google の Gemini API（無料枠）で採点する。API キーは利用者が自分で取得して入力し、このブラウザにだけ保存する。
 */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function lsGet(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function lsSet(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* 無視 */ } }

  // ======================= 苦手分析 =======================
  const STATS_KEY = "shiken-stats-v1";
  const MAX_PER_EXAM = 3000;  // 1 つの試験で残す記録の数（古いものから消す）
  const RECENT = 10;          // 「直近」とみなす回答数
  const MIN_N = 3;            // これ未満は「データ不足」
  const MODE_NAMES = { c: "選択式", a: "答えを書く問題", e: "記述式" };

  function loadAll() { try { return JSON.parse(localStorage.getItem(STATS_KEY)) || {}; } catch (e) { return {}; } }
  function saveAll(all) { try { localStorage.setItem(STATS_KEY, JSON.stringify(all)); } catch (e) { /* 保存できない環境では無視 */ } }

  function newSid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // items: [{ c: 分野, v: 0〜1 }]
  function record(ekey, sid, mode, items) {
    const all = loadAll();
    const now = Date.now();
    let log = (all[ekey] || []).filter(function (x) { return x.s !== sid; });
    items.forEach(function (it) {
      if (it.v == null || isNaN(it.v)) return;
      log.push({ s: sid, t: now, m: mode, c: it.c || "その他", v: Math.round(Math.max(0, Math.min(1, it.v)) * 100) / 100 });
    });
    if (log.length > MAX_PER_EXAM) log = log.slice(log.length - MAX_PER_EXAM);
    if (log.length) all[ekey] = log; else delete all[ekey];
    saveAll(all);
  }

  function clear(ekey, mode) {
    const all = loadAll();
    const log = (all[ekey] || []).filter(function (x) { return mode && x.m !== mode; });
    if (log.length) all[ekey] = log; else delete all[ekey];
    saveAll(all);
  }

  // 分野ごとの集計。苦手な順（直近の正答率をならした値が低い順）に並べる
  function analyze(ekey, mode) {
    const log = (loadAll()[ekey] || []).filter(function (x) { return x.m === mode; });
    const by = {};
    log.forEach(function (x) { (by[x.c] = by[x.c] || []).push(x); });
    return Object.keys(by).map(function (c) {
      const xs = by[c];
      const sum = xs.reduce(function (a, x) { return a + x.v; }, 0);
      const rec = xs.slice(-RECENT);
      const rsum = rec.reduce(function (a, x) { return a + x.v; }, 0);
      const older = xs.slice(0, -RECENT);
      // 回答が少ない分野で極端な値にならないよう、60% を 2 問分だけ混ぜてならす
      const score = (rsum + 1.2) / (rec.length + 2);
      let level = "good";
      if (xs.length < MIN_N) level = "few";
      else if (score < 0.6) level = "weak";
      else if (score < 0.8) level = "mid";
      let trend = "";
      if (older.length >= 3) {
        const d = rsum / rec.length - older.reduce(function (a, x) { return a + x.v; }, 0) / older.length;
        trend = d >= 0.1 ? "up" : d <= -0.1 ? "down" : "flat";
      }
      return { name: c, n: xs.length, rate: sum / xs.length, recent: rsum / rec.length, recentN: rec.length, score: score, level: level, trend: trend, last: xs[xs.length - 1].t };
    }).sort(function (a, b) {
      const fa = a.level === "few" ? 1 : 0, fb = b.level === "few" ? 1 : 0;
      return fa - fb || a.score - b.score || b.n - a.n;
    });
  }
  function weakNames(ekey, mode) {
    return analyze(ekey, mode).filter(function (r) { return r.level === "weak"; }).map(function (r) { return r.name; });
  }

  const LEVEL_LABEL = { weak: "苦手", mid: "もう少し", good: "得意", few: "データ不足" };
  const TREND_LABEL = { up: "↗ 上昇", down: "↘ 低下", flat: "→ 横ばい", "": "" };
  function pct(x) { return Math.round(x * 100); }
  function ago(t) {
    const d = Math.floor((Date.now() - t) / 86400000);
    return d <= 0 ? "今日" : d === 1 ? "昨日" : d + " 日前";
  }

  // sections: [{ mode, title, practice: true/false }]
  function panelHtml(ekey, sections, opts) {
    opts = opts || {};
    const data = sections.map(function (sec) { return { sec: sec, rows: analyze(ekey, sec.mode) }; }).filter(function (d) { return d.rows.length; });
    const total = data.reduce(function (a, d) { return a + d.rows.reduce(function (b, r) { return b + r.n; }, 0); }, 0);
    if (!total) {
      return '<details class="stats-box"><summary><span class="stats-ico">📊</span> 苦手分析 <small>（まだ記録がありません）</small></summary>' +
        '<p class="note">問題を解くと、分野ごとの正答率をこのブラウザに記録し、苦手な分野を自動で見つけます。</p></details>';
    }
    const weakAll = [];
    data.forEach(function (d) { d.rows.forEach(function (r) { if (r.level === "weak") weakAll.push(r.name); }); });
    return '<details class="stats-box"' + (opts.open ? " open" : "") + '><summary><span class="stats-ico">📊</span> 苦手分析 ' +
      (weakAll.length ? '<b class="weak-sum">苦手: ' + esc(weakAll.slice(0, 3).join("、")) + (weakAll.length > 3 ? " ほか" : "") + "</b>" : "<b>苦手な分野はありません</b>") +
      "<small>（" + total + " 問の記録）</small></summary>" +
      '<p class="note">直近 ' + RECENT + " 問の正答率を中心に判定します（" + MIN_N + " 問未満の分野は「データ不足」）。記録はこのブラウザにだけ保存されます。</p>" +
      data.map(function (d) {
        const weak = d.rows.filter(function (r) { return r.level === "weak"; });
        const mid = d.rows.filter(function (r) { return r.level === "mid"; });
        return (sections.length > 1 ? "<h3>" + esc(d.sec.title || MODE_NAMES[d.sec.mode]) + "</h3>" : "") +
          (d.sec.practice && (weak.length || mid.length) ? '<div class="actions"><button class="btn primary" type="button" data-weak-practice="' + d.sec.mode + '">' +
            (weak.length ? "苦手分野をまとめて練習（" + weak.length + " 分野）" : "「もう少し」の分野をまとめて練習（" + mid.length + " 分野）") + "</button></div>" : "") +
          '<div class="stats-wrap"><table class="cats stats"><thead><tr><th>分野</th><th>判定</th><th>直近の正答率</th><th></th><th>全体</th><th>回答数</th><th>傾向</th><th>最終</th>' +
          (d.sec.practice ? "<th></th>" : "") + "</tr></thead><tbody>" +
          d.rows.map(function (r) {
            return '<tr class="lv-' + r.level + '"><th>' + esc(r.name) + '</th><td><span class="lv">' + LEVEL_LABEL[r.level] + "</span></td>" +
              '<td class="bar"><span style="width:' + pct(r.recent) + '%"></span></td><td>' + pct(r.recent) + "%<small>（" + r.recentN + " 問）</small></td>" +
              "<td>" + pct(r.rate) + "%</td><td>" + r.n + "</td><td>" + TREND_LABEL[r.trend] + "</td><td>" + ago(r.last) + "</td>" +
              (d.sec.practice ? '<td><button class="btn small" type="button" data-cat-practice="' + d.sec.mode + '" data-cat="' + esc(r.name) + '">練習</button></td>' : "") + "</tr>";
          }).join("") + "</tbody></table></div>";
      }).join("") +
      '<div class="actions"><button class="linkbtn" type="button" data-stats-clear>この試験の記録を消す</button></div></details>';
  }

  // handlers.onPractice(mode, [分野, ...])
  function bindPanel(root, ekey, handlers) {
    root.querySelectorAll("[data-weak-practice]").forEach(function (b) {
      b.onclick = function () {
        const mode = b.dataset.weakPractice;
        const rows = analyze(ekey, mode);
        let cats = rows.filter(function (r) { return r.level === "weak"; });
        if (!cats.length) cats = rows.filter(function (r) { return r.level === "mid"; });
        handlers.onPractice(mode, cats.map(function (r) { return r.name; }));
      };
    });
    root.querySelectorAll("[data-cat-practice]").forEach(function (b) {
      b.onclick = function () { handlers.onPractice(b.dataset.catPractice, [b.dataset.cat]); };
    });
    const cl = root.querySelector("[data-stats-clear]");
    if (cl) cl.onclick = function () {
      if (!confirm("この試験の苦手分析の記録を消しますか？（元に戻せません）")) return;
      clear(ekey);
      if (handlers.onClear) handlers.onClear();
    };
  }

  window.ShikenStats = { record: record, analyze: analyze, weakNames: weakNames, clear: clear, newSid: newSid, panelHtml: panelHtml, bindPanel: bindPanel };

  // ======================= Gemini（無料枠）で採点 =======================
  const KEY_STORE = "shiken-gemini-key";
  const MODEL_STORE = "shiken-gemini-model";
  const DEFAULT_MODEL = "gemini-flash-latest";
  const API = "https://generativelanguage.googleapis.com/v1beta/";

  let memKey = ""; // ブラウザに保存できない設定のとき、ページを開いている間だけ使うキー
  function getKey() { return lsGet(KEY_STORE) || memKey; }
  function setKey(v) { lsSet(KEY_STORE, v); memKey = v && lsGet(KEY_STORE) !== v ? v : ""; }
  // 貼り付けたキーから、空白・改行・見えない文字・引用符を取り除く（全角は半角に）
  function cleanKey(s) { return String(s || "").normalize("NFKC").replace(/[\s\u200B-\u200F\u2060\uFEFF"'`]/g, ""); }
  function getModel() { return lsGet(MODEL_STORE) || DEFAULT_MODEL; }

  function apiError(status, body) {
    const msg = (body && body.error && body.error.message) || "";
    if (status === 429) return new Error("無料枠の利用上限に達しました。しばらく待ってから（1 日の上限なら翌日に）もう一度試すか、コピペ方式で採点してください。");
    if (status === 400 && /API key/i.test(msg)) return new Error("API キーが正しくありません。キーを設定し直してください。");
    if (status === 401) return new Error("Google がこの API キーを受け付けませんでした（401" + (msg ? "：" + msg : "") + "）。キー全体をコピーできているか確かめ、それでもだめなら Google AI Studio の「API キーを作成」で、新しいプロジェクトを選んでキーを作り直してください。");
    if (status === 403) return new Error("この API キーでは使えません（" + msg + "）。Google AI Studio でキーを確認してください。");
    if (status === 404) return new Error("モデル「" + getModel() + "」が見つかりません。モデルを選び直してください。");
    if (status === 503) return new Error("Gemini が混み合っています。少し待ってからもう一度試してください。");
    return new Error("Gemini でエラーが起きました（" + status + "）" + (msg ? "：" + msg : ""));
  }

  async function ask(prompt, cfg) {
    const key = getKey();
    if (!key) throw new Error("API キーが設定されていません。");
    let res;
    try {
      res = await fetch(API + "models/" + encodeURIComponent(getModel()) + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: cfg && cfg.temperature != null ? cfg.temperature : 0, responseMimeType: "application/json" }
        })
      });
    } catch (e) {
      throw new Error("Gemini に接続できませんでした。インターネット接続を確認してください。");
    }
    let body = null;
    try { body = await res.json(); } catch (e) { body = null; }
    if (!res.ok) throw apiError(res.status, body);
    const cand = body && body.candidates && body.candidates[0];
    const text = cand && cand.content && (cand.content.parts || []).map(function (p) { return p.thought ? "" : p.text || ""; }).join("");
    if (!text) {
      const why = (body && body.promptFeedback && body.promptFeedback.blockReason) || (cand && cand.finishReason) || "不明";
      throw new Error("Gemini から結果が返ってきませんでした（理由: " + why + "）。もう一度試してください。");
    }
    return text;
  }

  // 使えるモデルの一覧（generateContent に対応し、名前に gemini を含むもの）
  let modelCache = null; // { key, list }（問題を移動するたびに取り直さない）
  async function listModels(tryKey) {
    const key = tryKey || getKey();
    if (modelCache && modelCache.key === key) return modelCache.list.slice();
    const res = await fetch(API + "models?pageSize=200", { headers: { "x-goog-api-key": key } });
    if (!res.ok) {
      const err = apiError(res.status, await res.json().catch(function () { return null; }));
      err.badKey = [400, 401, 403].indexOf(res.status) >= 0;
      throw err;
    }
    const body = await res.json();
    const list = (body.models || []).filter(function (m) {
      return (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0 && /gemini/.test(m.name) && !/(image|tts|audio|live|embedding)/.test(m.name);
    }).map(function (m) { return { id: m.name.replace(/^models\//, ""), label: m.displayName || m.name }; });
    modelCache = { key: key, list: list };
    return list.slice();
  }

  // 採点画面に置くカード。opts.title, opts.desc, opts.onKey（キーを保存・削除したとき）
  const cardOpts = {};
  function cardHtml(id, opts) {
    cardOpts[id] = opts = opts || cardOpts[id] || {};
    const key = getKey();
    const head = '<div class="grade-card gemini-card" id="' + id + '"><h2>' + esc(opts.title || "Gemini で自動採点") + ' <small class="tag">無料枠・自動</small></h2>';
    const privacy = '<p class="note">※ 無料枠では、送った内容（問題文と解答）が Google のサービス改善に使われることがあります。個人情報は書かないでください。API キーはこのブラウザにだけ保存され、Google 以外には送られません。</p>';
    if (!key) {
      return head + "<p>" + esc(opts.desc || "ボタン 1 つで AI が採点します。") + "使うには、Google の無料の API キーが必要です（最初の 1 回だけ）。</p>" +
        '<ol class="grade-steps"><li><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio の API キーのページ</a>を開き、Google アカウントでログインする</li>' +
        "<li>「API キーを作成」を押し、表示されたキー（AQ. または AIza で始まる長い文字列）をコピーボタンでコピーする</li>" +
        "<li>下の欄に貼り付けて「保存」を押す</li></ol>" +
        '<div class="actions"><input type="password" class="key-input" data-gm="key" placeholder="API キーを貼り付け（AQ.… または AIza…）" autocomplete="off" spellcheck="false">' +
        '<button class="btn primary" type="button" data-gm="save">保存</button></div><p class="error" data-gm="err"></p>' + privacy + "</div>";
    }
    const model = getModel();
    return head + "<p>" + esc(opts.desc || "ボタン 1 つで AI が採点します。") + "</p>" +
      '<label class="keylabel">モデル<select data-gm="model"><option value="' + esc(model) + '" selected>' + esc(model) + "</option></select></label>" +
      '<div class="actions"><button class="btn primary" type="button" data-gm="run">' + esc(opts.runLabel || "Gemini で採点する") + "</button>" +
      '<button class="linkbtn" type="button" data-gm="forget">API キーを削除</button></div>' +
      '<p class="ai-status" data-gm="msg" hidden></p>' + privacy + "</div>";
  }

  // run: async () => 結果の説明文（例外を投げると失敗として表示）
  function bindCard(id, run) {
    const card = document.getElementById(id);
    if (!card) return;
    function q(n) { return card.querySelector('[data-gm="' + n + '"]'); }
    function redraw() {
      if (cardOpts[id].onKey) { cardOpts[id].onKey(); return; }
      card.outerHTML = cardHtml(id); bindCard(id, run);
    }
    const save = q("save");
    if (save) {
      save.onclick = async function () {
        const v = cleanKey(q("key").value), err = q("err");
        // キーの形は変わることがあるので（AIza… → AQ.…）、明らかな間違いだけを断り、使えるかは Google に問い合わせて確かめる
        if (!v) { err.textContent = "API キーを貼り付けてください。"; return; }
        if (!/^[\x21-\x7E]{20,}$/.test(v)) { err.textContent = "API キーではない文字が入っているか、短すぎます。コピーし直して貼り付けてください。"; return; }
        save.disabled = true; err.textContent = "";
        save.textContent = "確認中…";
        let note = "API キーを保存しました。";
        try { await listModels(v); } catch (e) {
          if (e && e.badKey) {
            err.textContent = "保存していません。" + e.message;
            save.disabled = false; save.textContent = "保存";
            return;
          }
          note = "API キーを保存しました（今は Google に接続できず、使えるかは確かめていません）。";
        }
        setKey(v);
        if (memKey) note = "ブラウザの設定で保存できないため、このページを開いている間だけ使えます。";
        if (!card.isConnected) return; // 確認中に別の画面へ移った
        redraw();
        const box = document.getElementById(id), msg = box && box.querySelector('[data-gm="msg"]');
        if (msg) { msg.hidden = false; msg.className = "ai-status ok"; msg.textContent = note; }
      };
      q("key").onkeydown = function (ev) { if (ev.key === "Enter") save.click(); };
      return;
    }
    const sel = q("model");
    sel.onchange = function () { lsSet(MODEL_STORE, sel.value); };
    listModels().then(function (ms) {
      if (!ms.length || !sel.isConnected) return;
      const cur = getModel();
      if (!ms.some(function (m) { return m.id === cur; })) ms.unshift({ id: cur, label: cur });
      sel.innerHTML = ms.map(function (m) { return '<option value="' + esc(m.id) + '"' + (m.id === cur ? " selected" : "") + ">" + esc(m.label + (m.label !== m.id ? "（" + m.id + "）" : "")) + "</option>"; }).join("");
    }).catch(function () { /* 一覧が取れなくても既定のモデルで動く */ });
    q("forget").onclick = function () {
      if (!confirm("このブラウザに保存した Gemini の API キーを削除しますか？")) return;
      setKey("");
      redraw();
    };
    q("run").onclick = async function () {
      const btn = this, msg = q("msg");
      btn.disabled = true; msg.hidden = false; msg.className = "ai-status";
      msg.textContent = (cardOpts[id].busy || "Gemini が採点しています…") + "（数十秒かかることがあります）";
      try {
        const done = await run();
        if (msg.isConnected) { msg.className = "ai-status ok"; msg.textContent = done || cardOpts[id].doneMsg || "採点しました。"; btn.disabled = false; }
      } catch (e) {
        if (!msg.isConnected) return;
        msg.className = "ai-status ng";
        msg.textContent = (e && e.message) || String(e);
        btn.disabled = false;
      }
    };
  }

  window.ShikenGemini = { ask: ask, hasKey: function () { return !!getKey(); }, model: getModel, cardHtml: cardHtml, bindCard: bindCard };
})();

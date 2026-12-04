/* 試験 - メモ（全ての試験の受験中に使えるメモ帳）
 *
 * 受験画面（上部にタイマーが出ている画面）になると、上部に「メモ」ボタンを出す。
 * メモは試験ごと（URL の #/ジャンル/試験/年度 ごと）にこのブラウザに保存され、
 * 同じ試験をもう一度開くと続きから書ける。「消去」で消せる。
 */
(function () {
  "use strict";

  const KEY = "shiken-memo-v1";
  const bar = document.getElementById("topbarRight");
  let panel = null, area = null, memoKey = "";

  function loadAll() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function saveOne(k, text) {
    try {
      const all = loadAll();
      if (text) all[k] = text; else delete all[k];
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch (e) { /* 保存できない環境では、開いている間だけ使える */ }
  }
  function currentKey() { return (location.hash || "#/").split("?")[0]; }

  function build() {
    panel = document.createElement("aside");
    panel.className = "memo-panel";
    panel.hidden = true;
    panel.innerHTML =
      '<div class="memo-head"><b>メモ</b><span class="memo-note">この試験のメモ（自動保存）</span>' +
      '<button class="btn" type="button" data-memo="clear">消去</button>' +
      '<button class="btn" type="button" data-memo="close" aria-label="閉じる">×</button></div>' +
      '<textarea class="memo-area" spellcheck="false" placeholder="計算や考えたことを自由に書けます"></textarea>';
    document.body.appendChild(panel);
    area = panel.querySelector("textarea");
    area.addEventListener("input", function () { saveOne(memoKey, area.value); });
    panel.querySelector('[data-memo="close"]').onclick = function () { show(false); };
    panel.querySelector('[data-memo="clear"]').onclick = function () {
      if (!area.value || confirm("メモを消去しますか？")) { area.value = ""; saveOne(memoKey, ""); area.focus(); }
    };
  }

  function show(on) {
    if (!panel) build();
    if (on) {
      memoKey = currentKey();
      area.value = loadAll()[memoKey] || "";
    }
    panel.hidden = !on;
    document.body.classList.toggle("memo-open", on);
    const b = document.getElementById("memoBtn");
    if (b) b.classList.toggle("primary", on);
    if (on) area.focus();
  }

  // 受験画面かどうか（タイマーの有無）を見て、ボタンを出し入れする
  function sync() {
    const inExam = !!bar.querySelector("#timer");
    // 受験中は <html> に印を付ける（PC で画面を大きく表示するため。css の .in-exam）
    document.documentElement.classList.toggle("in-exam", inExam);
    let b = document.getElementById("memoBtn");
    if (inExam && !b) {
      b = document.createElement("button");
      b.id = "memoBtn"; b.type = "button"; b.className = "btn"; b.textContent = "メモ";
      b.onclick = function () { show(!panel || panel.hidden); };
      bar.insertBefore(b, bar.querySelector("#timer").nextSibling);
      if (panel && !panel.hidden) {
        if (currentKey() !== memoKey) show(true); // 別の試験に移った
        b.classList.add("primary");
      }
    }
    if (!inExam && panel && !panel.hidden) show(false);
  }
  new MutationObserver(sync).observe(bar, { childList: true });
  sync();
})();

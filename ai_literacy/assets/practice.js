/* ===== 실습 기능 (deck.js 다음에 불러온다) =====
 * - .copy 버튼: 같은 상자 안 .txt의 글자를 복사
 * - ol.do > li: 누르면 체크. 이 브라우저(localStorage)에 저장
 * - section.slide[data-min="5"]: 그 장에 오면 5분 타이머가 나타남. 도는 동안은 다른 장에서도 보임
 */
(function () {
  "use strict";
  const stage = document.querySelector(".stage");
  const slides = Array.from(stage.querySelectorAll(":scope > .slide"));
  const KEY = "deck-done:" + (document.body.dataset.deck || location.pathname);
  // 편집하거나 그리는 중에는 실습 기능을 멈춘다
  const busy = () => ["editing", "tool-laser", "tool-pen"].some((c) => document.body.classList.contains(c));

  /* ---------- 체크 ---------- */
  let done = {};
  try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* 저장소를 못 쓰면 이번 화면에서만 기억 */ }
  const idOf = (li) => {
    const slide = li.closest(".slide");
    return slides.indexOf(slide) + 1 + "-" + Array.from(slide.querySelectorAll(".do li")).indexOf(li);
  };
  function mark(li, on) {
    li.classList.toggle("done", on);
    li.setAttribute("aria-checked", on);
  }
  function toggle(li) {
    const id = idOf(li), on = !li.classList.contains("done");
    mark(li, on);
    if (on) done[id] = 1; else delete done[id];
    try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { /* 무시 */ }
  }
  stage.querySelectorAll(".do li").forEach((li) => {
    li.setAttribute("role", "checkbox");
    li.tabIndex = 0;
    mark(li, !!done[idOf(li)]);
  });

  /* ---------- 복사 ---------- */
  async function copy(btn) {
    const text = btn.parentElement.querySelector(".txt").textContent.trim();
    let ok = true;
    try { await navigator.clipboard.writeText(text); }
    catch (e) { // 파일로 열었거나 권한이 없을 때
      const t = document.createElement("textarea");
      t.value = text; t.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(t); t.select();
      ok = document.execCommand("copy");
      t.remove();
    }
    btn.textContent = ok ? "복사됨!" : "실패";
    setTimeout(() => { btn.textContent = "복사"; }, 1500);
  }

  // deck.js의 "클릭하면 다음 장"보다 먼저 받는다
  stage.addEventListener("click", (e) => {
    if (busy()) return;
    const btn = e.target.closest(".copy"), li = e.target.closest(".do li");
    if (btn) { e.stopImmediatePropagation(); copy(btn); btn.blur(); }
    else if (li && !e.target.closest("a")) { e.stopImmediatePropagation(); toggle(li); li.blur(); }
  }, true);
  window.addEventListener("keydown", (e) => {
    if (busy() || (e.key !== "Enter" && e.key !== " ") || !e.target.closest) return;
    const li = e.target.closest(".do li"), btn = e.target.closest(".copy, .ptimer button");
    if (li) { e.preventDefault(); e.stopImmediatePropagation(); toggle(li); }
    else if (btn) { e.preventDefault(); e.stopImmediatePropagation(); btn.click(); }
  }, true);

  /* ---------- 타이머 ---------- */
  const box = document.createElement("div");
  box.className = "ptimer";
  box.innerHTML = '<span class="t"></span><button data-a="run">시작</button><button data-a="more">+1분</button><button data-a="reset">처음</button>';
  (document.getElementById("deck-ui") || document.body).appendChild(box); // HTML 저장 때 함께 빠지도록 deck-ui 안에 둔다
  const label = box.querySelector(".t"), runBtn = box.querySelector('[data-a="run"]');
  let total = 0, left = 0, endAt = 0, tick = null, owner = null;
  const active = () => stage.querySelector(".slide.active");

  function draw() {
    const s = Math.max(0, Math.ceil(left / 1000));
    label.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    runBtn.textContent = tick ? "멈춤" : "시작";
    box.classList.toggle("over", !!total && left <= 0);
  }
  function stop() { clearInterval(tick); tick = null; }
  function start() {
    if (left <= 0) left = total;
    endAt = Date.now() + left;
    stop();
    tick = setInterval(() => {
      left = endAt - Date.now();
      if (left <= 0) { left = 0; stop(); }
      draw();
    }, 200);
  }
  function load(slide) { stop(); owner = slide; total = left = +slide.dataset.min * 60000; }
  function sync() {
    const s = active();
    if (s && s.dataset.min && !tick && s !== owner) load(s);
    box.classList.toggle("show", !!tick || !!(s && s.dataset.min));
    draw();
  }
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.a === "run") { if (tick) stop(); else start(); }
    if (b.dataset.a === "more") { left = Math.max(0, left) + 60000; if (tick) endAt += 60000; }
    if (b.dataset.a === "reset") { const s = active(); load(s && s.dataset.min ? s : owner); sync(); }
    sync();
    b.blur();
  });
  new MutationObserver(sync).observe(stage, { subtree: true, attributes: true, attributeFilter: ["class"] });
  sync();
})();

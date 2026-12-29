/* Phones: keeps the open page visible in the menu, and prepares wide tables to show as cards (styling is in the CSS) */
(function () {
  var shown = new WeakMap(), queued = false;

  /* scroll menus and tab rows sideways so the active one can be seen */
  function menus() {
    document.querySelectorAll(".nav button.active, .side-nav button.active, .bottom-nav a.active, .tabs button.active").forEach(function (a) {
      var box = a.parentElement;
      if (shown.get(box) === a || box.scrollWidth <= box.clientWidth) return;
      shown.set(box, a);
      box.scrollLeft += a.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - a.offsetWidth) / 2;
    });
  }

  /* lists become cards; accounting books and very long lists stay as tables that scroll sideways */
  function tables() {
    document.querySelectorAll("table").forEach(function (t) {
      if (t.closest(".tl")) return;
      var head = t.rows[0];
      if (!head || head.cells.length < 4 || !Array.prototype.every.call(head.cells, function (c) { return c.tagName === "TH"; })) return;
      var n = head.cells.length, rows = Array.prototype.slice.call(t.rows, 1), full = 0, empty = 0, mixed = false;
      rows.forEach(function (r) {
        if (r.cells.length === 1 || r.parentElement.tagName === "TFOOT") return;
        if (r.cells.length !== n) { mixed = true; return; }
        full++;
        for (var i = 0; i < n; i++) {
          var c = r.cells[i], label = head.cells[i].textContent.trim();
          if (c.dataset.label !== label) c.dataset.label = label;
          if (label && !c.textContent.trim() && !c.firstElementChild) empty++;
        }
      });
      var cards = !mixed && full <= 60 && empty <= full * n * 0.2;
      t.classList.toggle("as-cards", cards);
      t.classList.toggle("as-wide", !cards);
      t.style.setProperty("--cols", n);
      head.classList.add("head-row");
    });
  }

  function run() { queued = false; tables(); menus(); }
  function queue() { if (!queued) { queued = true; setTimeout(run, 0); } }
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("click", queue);
  addEventListener("hashchange", queue);
  addEventListener("resize", function () { shown = new WeakMap(); queue(); });
  queue();
})();

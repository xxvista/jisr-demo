// Trip builder: send each tap in the background and swap the page content,
// so the phone keeps its scroll position. Plain forms still work without JS.
(function () {
  var busy = false;

  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form.closest("main")) return;  // e.g. the Log out form: normal submit
    if ((form.getAttribute("method") || "get").toLowerCase() !== "post") return;  // the search box
    var button = e.submitter;  // questions (data-ask) are asked by app.js before the form is sent
    if (!window.fetch) return;
    e.preventDefault();
    if (busy) return;  // ignore double taps while the last one is saving
    busy = true;
    document.body.classList.add("is-busy");
    // getAttribute, not form.action: a field named "action" hides the property.
    fetch(form.getAttribute("action") || window.location.href, {
      method: "POST", body: new FormData(form, button), credentials: "same-origin",
    }).then(function (r) {
      var stay = new URL(r.url).pathname === window.location.pathname;
      return r.text().then(function (html) {
        // Show the page we already received (it carries the one-time messages).
        var doc = new DOMParser().parseFromString(html, "text/html");
        var y = stay ? window.scrollY : 0;
        document.title = doc.title;
        document.body.innerHTML = doc.body.innerHTML;
        window.history[stay ? "replaceState" : "pushState"](null, "", r.url);
        if (window.jisrSyncCust) window.jisrSyncCust();
        if (window.jisrBack) window.jisrBack();
        if (window.jisrBars) window.jisrBars();  // the new bar may be taller (warnings)
        applyFolds();  // parcels opened before stay open
        if (window.jisrGoto) window.jisrGoto();
        filterProducts(query);  // keep the search while packing
        window.scrollTo(0, y);
      });
    }).catch(function () {
      form.submit();  // network hiccup: fall back to a normal submit
    }).finally(function () {
      busy = false;
      document.body.classList.remove("is-busy");
    });
  });

  // Long list of parcels: each is folded to one line; the ones opened stay open while packing (page swaps).
  var openKey = "jisr-open-" + window.location.pathname, opened = {};
  try { opened = JSON.parse(sessionStorage.getItem(openKey)) || {}; } catch (e) { opened = {}; }
  function applyFolds() {
    Array.prototype.forEach.call(document.querySelectorAll(".parcel-card.folded[data-pid]"), function (card) {
      if (opened[card.dataset.pid]) setOpen(card, true);
    });
  }
  function setOpen(card, open) {
    card.classList.toggle("open", open);
    var b = card.querySelector("[data-fold]");
    if (b) b.setAttribute("aria-expanded", open ? "true" : "false");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-fold]");
    if (!b) return;
    var card = b.closest(".parcel-card");
    if (!card.classList.contains("folded")) return;
    var open = !card.classList.contains("open");
    setOpen(card, open);
    if (open) opened[card.dataset.pid] = 1; else delete opened[card.dataset.pid];
    try { sessionStorage.setItem(openKey, JSON.stringify(opened)); } catch (err) { /* private mode */ }
    if (window.jisrBars) window.jisrBars();
  });
  applyFolds();

  // Back button after a swapped page: load the real page for that address.
  window.addEventListener("popstate", function () { window.location.reload(); });

  // Search the products waiting in China (product, tracking, customer): filters as you type.
  var query = "";
  function filterProducts(q) {
    var box = document.querySelector("[data-pack-filter]");
    if (!box) return;
    if (box.value !== q && document.activeElement !== box) box.value = q;
    var words = q.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
    Array.prototype.forEach.call(document.querySelectorAll(".parcel-card[data-search]"), function (card) {
      var head = card.dataset.search, any = false;
      Array.prototype.forEach.call(card.querySelectorAll(".avail[data-search]"), function (row) {
        // a row shows if every word is in its product name, or in the parcel's tracking / customer
        var text = row.dataset.search + " " + head;
        var ok = words.every(function (w) { return text.indexOf(w) !== -1; });
        row.hidden = !ok;
        any = any || ok;
      });
      card.hidden = !any;
      if (any) shown++;
    });
    document.body.classList.toggle("pack-searching", words.length > 0);  // a search shows the products found
    var none = document.querySelector("[data-no-match]");
    if (none) none.hidden = shown > 0 || !words.length;
  }
  document.addEventListener("input", function (e) {
    if (!e.target.matches("[data-pack-filter]")) return;
    query = e.target.value;
    filterProducts(query);
  });
  document.addEventListener("keydown", function (e) {  // Enter in the search box: stay on the page
    if (e.key === "Enter" && e.target.matches("[data-pack-filter]")) e.preventDefault();
  });

  // Typing a quantity and leaving the box saves it.
  document.addEventListener("change", function (e) {
    if (e.target.matches("[data-autosubmit]")) e.target.form.requestSubmit();
  });
})();

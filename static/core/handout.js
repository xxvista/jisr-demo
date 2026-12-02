// Hand-out page: as pieces / kg change, recompute each product, the total and the amount to receive.
(function () {
  "use strict";
  var form = document.querySelector("[data-handout]");
  if (!form) return;
  var paid = form.querySelector("[data-paid]");
  var paidTouched = false;
  paid.addEventListener("input", function () { paidTouched = true; });
  function num(v) { var n = parseFloat(String(v || "").replace(",", ".")); return isNaN(n) ? null : n; }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }

  function update() {
    // due: the parcels ticked (taken today); all: every parcel here (what the balance counts)
    var due = 0, all = 0, count = 0, quotes = {};
    Array.prototype.forEach.call(form.querySelectorAll(".handout-card"), function (card) {
      var take = card.querySelector("[data-take]").checked, id = card.querySelector("[data-take]").value;
      card.classList.toggle("off", !take);
      Array.prototype.forEach.call(card.querySelectorAll("[data-line]"), function (line) {
        var q = num(line.querySelector("[data-q]").value), k = num(line.querySelector("[data-k]").value);
        var expected = parseInt(line.dataset.expected, 10), miss = line.querySelector("[data-miss]");
        var missing = q === null ? 0 : expected - q;
        miss.hidden = missing <= 0;
        var value = num(line.dataset.value), credit = missing > 0 && value !== null ? Math.round(missing * value) : 0;
        miss.textContent = missing <= 0 ? "" : (value === null ? miss.dataset.noprice : miss.dataset.missing)
          .replace("{n}", missing).replace("{a}", fmt(credit));  // texts come translated from the page
        var out = line.querySelector("[data-amount]"), price = num(line.dataset.price), amount = null;
        if (price !== null) amount = Math.round(price * (line.dataset.unit === "piece" ? (q || 0) : (k || 0)));
        if (out) out.textContent = amount === null ? "–" : fmt(amount);
        var worth = -credit - (num(line.dataset.tripCredit) || 0) + (line.dataset.fixed ? 0 : (amount || 0));
        if (line.dataset.fixed) quotes[id] = {value: num(line.dataset.fixed), take: take};
        all += worth;
        if (!take) return;
        count += 1;
        due += worth;
      });
    });
    Object.keys(quotes).forEach(function (k) {
      all += quotes[k].value || 0;
      if (quotes[k].take) due += quotes[k].value || 0;
    });
    Array.prototype.forEach.call(form.querySelectorAll("[data-due]"), function (el) { el.textContent = fmt(due); });
    form.querySelector("[data-count]").textContent = count;
    // what to collect now: the parcels taken, minus what the customer paid in advance. Their balance already
    // counts every parcel here at the first figures, so it follows the checks (not the ticks).
    var balance = num(form.dataset.balance) + all - num(form.dataset.due0);
    var exact = Math.round(Math.max(0, Math.min(due, balance)));
    var collect = exact - exact % 10;  // cash in tens: the office gives the rest (owner)
    form.querySelector("[data-collect]").textContent = fmt(collect);
    var note = form.querySelector("[data-rounding]");
    if (note) { note.hidden = exact === collect; note.querySelector("[data-rounding-da]").textContent = exact - collect; }
    if (!paidTouched) paid.value = collect;
    var owesAll = Math.max(0, Math.round(balance)), allBtn = form.querySelector("[data-fill=all]");
    owesAll -= owesAll % 10;
    form.querySelector("[data-fill-collect]").textContent = fmt(collect);
    form.querySelector("[data-fill-all]").textContent = fmt(owesAll);
    allBtn.hidden = owesAll <= collect;  // only when they also owe for parcels handed out before
    fills = {collect: collect, all: owesAll, zero: 0};
  }
  var fills = {};
  form.addEventListener("click", function (e) {  // one tap fills "Received now" (it can still be changed)
    var b = e.target.closest("[data-fill]");
    if (!b) return;
    paid.value = fills[b.dataset.fill];
    paidTouched = b.dataset.fill !== "collect";
    paid.focus();
  });
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
})();

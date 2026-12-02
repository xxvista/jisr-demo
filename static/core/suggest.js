// Product rows: "+ Add product" adds an empty line; picking a known product fills its last real price.
(function () {
  "use strict";
  var list = document.getElementById("products");
  var prices = {};
  if (list) {
    Array.prototype.forEach.call(list.options, function (o) {
      if (o.dataset.price) prices[o.value.toLowerCase()] = o.dataset.price;
    });
  }

  // Fill the price input next to a product name when it is empty.
  document.addEventListener("change", function (e) {
    var input = e.target;
    if (!input.matches || !input.matches("[list=products], [data-list=products]")) return;
    var row = input.closest(".order-row, form");
    var price = row && row.querySelector("[name=p_price], [name='item-unit_price_cny']");
    var known = prices[input.value.trim().toLowerCase()];
    if (price && known && !price.value) price.value = known;
  });

  // The customer is picked: their own past products go to the top of the suggestions (newest first)
  var mine = document.getElementById("cust-products"), cust = document.querySelector("[name=customer_q]");
  if (mine && cust && list) {
    var byCustomer = JSON.parse(mine.textContent), first = Array.prototype.slice.call(list.options);
    var sortFor = function () {
      var theirs = byCustomer[cust.value.trim()] || [], top = {};
      theirs.forEach(function (n, i) { top[n.toLowerCase()] = i + 1; });
      first.slice().sort(function (a, b) {
        var x = top[a.value.toLowerCase()] || 9999, y = top[b.value.toLowerCase()] || 9999;
        return x - y || first.indexOf(a) - first.indexOf(b);
      }).forEach(function (o) { list.appendChild(o); });
    };
    cust.addEventListener("change", sortFor);
    cust.addEventListener("input", sortFor);
    sortFor();
  }

  // "More details" ticks: each checkbox writes 1/0 in the hidden box next to it (rows line up when sent)
  function setFlag(box) {
    var row = box.closest(".order-row"), hidden = row && row.querySelector("[name=" + box.dataset.flag + "]");
    if (hidden) hidden.value = box.checked ? "1" : "0";
    var bat = row && row.querySelector("[data-flag=p_battery]"), sum = row && row.querySelector("[data-more-sum]");
    if (sum && bat) sum.textContent = bat.checked ? sum.dataset.icon : "";
  }
  document.addEventListener("change", function (e) {
    if (e.target.matches && e.target.matches("[data-flag]")) setFlag(e.target);
  });
  // A product that had a battery last time: "Contains battery" is ticked by itself (it can be unticked)
  var batteryEl = document.getElementById("battery-products");
  var withBattery = batteryEl ? JSON.parse(batteryEl.textContent) : [];
  document.addEventListener("change", function (e) {
    var input = e.target;
    if (!input.matches || !input.matches("[name=p_desc]")) return;
    var row = input.closest(".order-row"), box = row && row.querySelector("[data-flag=p_battery]");
    if (box && !box.checked && withBattery.indexOf(input.value.trim().toLowerCase()) !== -1) {
      box.checked = true;
      setFlag(box);
    }
  });

  // The last "Delivery DA" for this product (this customer's own first) fills an empty price box
  var cpEl = document.getElementById("last-cprices"), lastCp = cpEl ? JSON.parse(cpEl.textContent) : null;
  document.addEventListener("change", function (e) {
    var input = e.target;
    if (!lastCp || !input.matches || !input.matches("[name=p_desc]")) return;
    var row = input.closest(".order-row"), price = row && row.querySelector("[name=p_cprice]");
    if (!price || price.value.trim()) return;
    var name = input.value.trim().toLowerCase(), who = cust ? cust.value.trim() : "";
    var hit = (lastCp.c[who] || {})[name] || lastCp.p[name] || (lastCp.s[who] ? [lastCp.s[who], "kg"] : null);
    if (!hit) return;
    price.value = hit[0];
    var unit = row.querySelector("[name=p_cunit]");
    if (unit) unit.value = hit[1];
  });

  // A product already in a row when the page opens ("Usually orders" chip): its battery and price, as if picked
  Array.prototype.forEach.call(document.querySelectorAll("[name=p_desc]"), function (input) {
    if (input.value.trim()) input.dispatchEvent(new Event("change", {bubbles: true}));
  });

  var add = document.getElementById("add-row");
  var rows = document.getElementById("order-rows");
  if (add && rows) {
    add.addEventListener("click", function () {
      var last = rows.lastElementChild;
      var row = last.cloneNode(true);
      Array.prototype.forEach.call(row.querySelectorAll("input"), function (i) {
        if (i.type === "checkbox") i.checked = false;
        else i.value = i.type === "hidden" ? "0" : "";
      });
      Array.prototype.forEach.call(row.querySelectorAll("select"), function (s) { s.selectedIndex = 0; });
      Array.prototype.forEach.call(row.querySelectorAll("details"), function (d) { d.open = false; });
      Array.prototype.forEach.call(row.querySelectorAll("[data-more-sum]"), function (m) { m.textContent = ""; });
      rows.appendChild(row);
      row.querySelector("input").focus();
    });
  }
})();

// Small helpers for every page.
(function () {
  "use strict";
  // Texts in the person's language (templates/core/_js_i18n.html); English when not translated.
  function t(k) { return (window.JISR_T && window.JISR_T[k]) || k; }

  // ---- A real dialog instead of the browser's confirm() box ----
  // <button data-ask="Text" data-ask-title="Title" data-ask-ok="Yes, do it" data-ask-danger>: asks before sending.
  var dlg;
  function dialog() {
    if (dlg && dlg.isConnected) return dlg;  // the trip builder replaces the page body: make a new one then
    dlg = document.createElement("dialog");
    dlg.className = "ask";
    dlg.innerHTML = '<form method="dialog"><h2></h2><div class="ask-text"></div>' +
      '<div class="ask-actions"><button class="btn ghost" value="no" type="submit">' + t("Cancel") + '</button>' +
      '<button class="btn" value="yes" type="submit"></button></div></form>';
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close("no"); });  // tap outside = cancel
    return dlg;
  }
  window.jisrAsk = function (o) {
    var d = dialog();
    d.querySelector("h2").textContent = o.title || t("Are you sure?");
    var text = d.querySelector(".ask-text");
    text.innerHTML = "";
    (o.text || "").split("\n").forEach(function (line) {
      if (!line) return;
      var p = document.createElement("p");
      p.textContent = line;
      text.appendChild(p);
    });
    var ok = d.querySelector("[value=yes]");
    ok.textContent = o.ok || t("OK");
    ok.classList.toggle("danger", !!o.danger);
    d.returnValue = "";
    return new Promise(function (resolve) {
      d.addEventListener("close", function done() {
        d.removeEventListener("close", done);
        resolve(d.returnValue === "yes");
      });
      if (d.showModal) d.showModal(); else resolve(window.confirm(o.text || o.title));
      ok.focus();
    });
  };

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ask]");
    if (!b) return;
    e.preventDefault();
    window.jisrAsk({title: b.dataset.askTitle, text: b.dataset.ask, ok: b.dataset.askOk || b.textContent.trim(),
                    danger: b.hasAttribute("data-ask-danger")}).then(function (yes) {
      if (!yes) return;
      if (b.form) b.form.requestSubmit ? b.form.requestSubmit(b) : b.form.submit();
      else if (b.href) window.location.href = b.href;
    });
  });

  // ---- WeChat: no "open chat with this text" link exists, so copy the message and open WeChat ----
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var t = document.createElement("textarea");  // plain http on the office network: old way
    t.value = text;
    t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    try { document.execCommand("copy"); } finally { document.body.removeChild(t); }
    return Promise.resolve();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-wechat]");
    if (!b) return;
    var id = b.dataset.wechat, text = b.dataset.text || id;
    copy(text).then(function () {
      return window.jisrAsk({title: b.dataset.text ? t("Message copied") : t("WeChat ID copied"),
        text: (b.dataset.text ? t("Open WeChat, find {id} and paste the message.") : t("Open WeChat and search {id}.")).replace("{id}", id)
              + "\n" + (b.dataset.text || ""), ok: t("Open WeChat")});
    }).then(function (yes) { if (yes) window.location.href = "weixin://"; });
  });

  // ---- <button data-copy="#input">: copy that box's text (the tracking link) ----
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-copy]");
    if (!b) return;
    var box = document.querySelector(b.dataset.copy);
    copy(box.value).then(function () { window.jisrToast(b.dataset.copied || t("Link copied."), "success"); });
  });

  // ---- A link to a folded section (#add-entry) opens it (empty pages point at the form to fill) ----
  function openTarget(hash) {
    var el = hash && hash.length > 1 && document.getElementById(hash.slice(1));
    if (el && el.tagName === "DETAILS") el.open = true;
    var first = el && el.querySelector("input:not([type=hidden]), select, textarea");
    if (first && window.matchMedia && matchMedia("(pointer: fine)").matches) first.focus();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) openTarget(a.getAttribute("href"));
  });
  openTarget(location.hash);

  // ---- <button data-set="#box" data-value="..">: one tap writes that value in the box (recent customers) ----
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-set]");
    if (!b) return;
    var box = document.querySelector(b.dataset.set);
    if (!box) return;
    box.value = b.dataset.value;
    box.dispatchEvent(new Event("input", { bubbles: true }));
    box.dispatchEvent(new Event("change", { bubbles: true }));
  });

  // ---- Filter a list as you type: <input data-row-filter> filters <li data-search> in [data-rows] ----
  document.addEventListener("input", function (e) {
    if (!e.target.matches || !e.target.matches("[data-row-filter]")) return;
    var words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean);
    Array.prototype.forEach.call(document.querySelectorAll("[data-rows] > li[data-search]"), function (li) {
      li.hidden = !words.every(function (w) { return li.dataset.search.indexOf(w) !== -1; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-row-filter]"), function (box) {  // came with a search
    if (box.value) box.dispatchEvent(new Event("input", { bubbles: true }));
  });
  // A counter PC (mouse, not touch): the counter search is ready to type in at once
  var counter = document.querySelector("[data-counter-q]");
  if (counter && window.matchMedia && matchMedia("(pointer: fine)").matches) counter.focus();
    });
  });

  // ---- Existing or new (customer, traveler): only the chosen side shows and is sent ----
  function syncPick(box) {
    var chosen = box.querySelector("[data-pick-choice]:checked");
    var pick = chosen ? chosen.value : "old";
    Array.prototype.forEach.call(box.querySelectorAll("[data-pick-pane]"), function (pane) {
      var on = pane.dataset.pickPane === pick;
      pane.hidden = !on;
      Array.prototype.forEach.call(pane.querySelectorAll("input, select, textarea"), function (el) { el.disabled = !on; });
    });
  }
  document.addEventListener("change", function (e) {
    if (!e.target.matches || !e.target.matches("[data-pick-choice]")) return;
    var box = e.target.closest("[data-pick]");
    syncPick(box);
    var first = box.querySelector("[data-pick-pane]:not([hidden]) input:not([type=hidden]), [data-pick-pane]:not([hidden]) select");
    if (first) first.focus();
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-pick]"), syncPick);

  // ---- Row photos: a long press shows the photo big (a short tap still opens the parcel) ----
  var pressTimer = null, pressed = false;
  function bigPhoto(src) {
    var box = document.createElement("div");
    box.className = "photo-big";
    box.setAttribute("role", "dialog");
    box.innerHTML = '<img alt="">';
    box.firstChild.src = src;
    var armed = false;  // the finger that opened it lifts here: close only on a new tap
    box.addEventListener("pointerdown", function () { armed = true; });
    box.addEventListener("click", function () { if (armed) box.remove(); });
    document.addEventListener("keydown", function esc(e) {
      if (e.key === "Escape") { box.remove(); document.removeEventListener("keydown", esc); }
    });
    document.body.appendChild(box);
  }
  document.addEventListener("pointerdown", function (e) {
    var img = e.target.closest && e.target.closest(".row-photo");
    if (!img) return;
    pressed = false;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(function () { pressed = true; bigPhoto(img.src); }, 450);
  });
  ["pointerup", "pointercancel", "pointerleave", "scroll"].forEach(function (ev) {
    document.addEventListener(ev, function () { clearTimeout(pressTimer); }, true);
  });
  document.addEventListener("click", function (e) {  // the press that opened the photo does not open the parcel
    if (pressed && e.target.closest && (e.target.closest(".row-photo") || e.target.closest(".photo-big"))) {
      e.preventDefault();
      pressed = false;
    }
  }, true);
  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest && e.target.closest(".row-photo")) e.preventDefault();
  });
  document.addEventListener("click", function (e) {  // photo grids: open big here, not in a new tab
    var a = e.target.closest && e.target.closest("a[data-photo-big]");
    if (!a || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    bigPhoto(a.href);
  });

  // ---- long lists: the next rows load by themselves near the bottom ([data-more] link; tapping it works too) ----
  function loadMore(link) {
    if (link.dataset.loading) return;
    link.dataset.loading = "1";
    link.setAttribute("aria-busy", "true");
    fetch(link.href, {credentials: "same-origin"}).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var list = document.querySelector("[data-more-list]"), rows = doc.querySelector("[data-more-list]");
      if (list && rows) while (rows.firstElementChild) list.appendChild(rows.firstElementChild);
      var next = doc.querySelector("[data-more]");
      if (next) { link.href = next.getAttribute("href"); delete link.dataset.loading; link.removeAttribute("aria-busy"); watchMore(link); }
      else link.remove();
    }).catch(function () { delete link.dataset.loading; link.removeAttribute("aria-busy"); });  // offline: tap to retry
  }
  var moreSeen = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { moreSeen.unobserve(en.target); loadMore(en.target); } });
  }, {rootMargin: "400px"}) : null;
  function watchMore(link) { if (moreSeen) moreSeen.observe(link); }
  Array.prototype.forEach.call(document.querySelectorAll("[data-more]"), watchMore);
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest("[data-more]");
    if (link) { e.preventDefault(); loadMore(link); }
  });

  // ---- [data-told-url]: tapping a message button there also records "told today" (no page reload) ----
  document.addEventListener("click", function (e) {
    var box = e.target.closest && e.target.closest("[data-told-url]");
    if (!box || !e.target.closest("a, button")) return;
    var token = document.querySelector("[name=csrfmiddlewaretoken]");
    var data = new FormData();
    if (token) data.append("csrfmiddlewaretoken", token.value);
    fetch(box.dataset.toldUrl, {method: "POST", body: data, credentials: "same-origin", keepalive: true});
    var badge = box.parentNode.querySelector("[data-told-badge]");
    if (badge) { badge.hidden = false; badge.textContent = badge.dataset.toldText || t("told today"); }
  });

  // ---- data-show-when="kind=micro": a field shows only while another field has that value (card fields) ----
  function syncShowWhen() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-show-when]"), function (el) {
      var rule = el.dataset.showWhen.split("="), form = el.form || document;
      var other = form.querySelector("[name='" + rule[0] + "']:checked, select[name='" + rule[0] + "']");
      var field = el.closest(".field") || el;
      field.hidden = !!other && other.value !== rule[1];
    });
  }
  document.addEventListener("change", function (e) {
    if (e.target.name && document.querySelector("[data-show-when^='" + e.target.name + "=']")) syncShowWhen();
  });
  syncShowWhen();

  // ---- "Back" goes to the page you came from (a parcel opened from a customer goes back to that customer) ----
  // The trail of pages lives in the tab (sessionStorage). Form pages (data-no-trail) are not kept, so after
  // saving a form "Back" skips it. The link's own href is used when there is no trail (opened from a message).
  var KEY = "jisr-trail";
  function trail() { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(t) { try { sessionStorage.setItem(KEY, JSON.stringify(t.slice(-30))); } catch (e) { /* private mode */ } }
  function previous() {
    var t = trail(), last = t[t.length - 1];
    if (last && last.path === location.pathname) return t[t.length - 2];
    return last;
  }
  window.jisrBack = function () {
    var prev = previous();
    Array.prototype.forEach.call(document.querySelectorAll("a.back"), function (a) {
      if (!prev) return;
      a.href = prev.url;
      var icon = a.querySelector("svg");
      a.textContent = prev.title.length > 30 ? prev.title.slice(0, 29) + "…" : prev.title;
      if (icon) a.insertBefore(icon, a.firstChild);
    });
  };
  function record() {
    var t = trail(), path = location.pathname;
    for (var i = 0; i < t.length; i++) if (t[i].path === path) { t = t.slice(0, i); break; }  // came back here
    if (!document.body.hasAttribute("data-no-trail")) {
      t.push({path: path, url: path + location.search, title: document.title.replace(/\s*\u00b7\s*(Wassli|\u0648\u0635\u0644\u064a)$/, "")});
    }
    save(t);
    window.jisrBack();
  }
  record();
  window.addEventListener("pageshow", function (e) { if (e.persisted) record(); });  // phone back gesture
  document.addEventListener("click", function (e) {  // main sections start a new trail
    if (e.target.closest && e.target.closest(".tabbar a, .topnav a, .brand")) save([]);
  });

  // ---- Theme (menu): Automatic follows the phone, Light / Dark stay on this device (core/_theme_head.html) ----
  function themeNow() { try { return localStorage.getItem("jisr-theme") || "auto"; } catch (e) { return "auto"; } }
  function themeApply() {
    var t = themeNow(), dark = t === "dark" || (t !== "light" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    Array.prototype.forEach.call(document.querySelectorAll("[data-theme-set]"), function (b) {
      var on = b.dataset.themeSet === t;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-theme-set]");
    if (!b) return;
    try { localStorage.setItem("jisr-theme", b.dataset.themeSet); } catch (err) {}
    themeApply();
  });
  if (window.matchMedia) { var mq = matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", themeApply); }
  themeApply();

  // ---- [data-reveal]: the eye beside a password shows what was typed (typed once, no "Password again") ----
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-reveal]");
    if (!b) return;
    var box = b.parentNode.querySelector("input");
    var show = box.type === "password";
    box.type = show ? "text" : "password";
    b.setAttribute("aria-pressed", show ? "true" : "false");
  });

  // ---- One tap = one save: once a form is sent its buttons wait (a slow network can't record a payment twice) ----
  document.addEventListener("submit", function (e) {
    var form = e.target, btn = e.submitter;
    if ((form.getAttribute("method") || "get").toLowerCase() !== "post") return;
    if (!navigator.onLine) {  // keep what was typed instead of the browser's "no connection" page
      e.preventDefault();
      e.stopImmediatePropagation();
      window.jisrToast(t("No internet: nothing was sent. Try again when you are connected."), "error");
      return;
    }
    setTimeout(function () {  // after the browser has read the form (a disabled button would not be sent)
      if (e.defaultPrevented) return;  // the trip builder saves in the background on its own
      Array.prototype.forEach.call(form.querySelectorAll("button:not([type=button])"), function (b) {
        if (!b.disabled) { b.disabled = true; b.setAttribute("data-busy-off", ""); }
      });
      if (btn) { btn.classList.add("is-busy"); btn.setAttribute("aria-busy", "true"); }
    }, 0);
  });
  window.addEventListener("pageshow", function (e) {  // back on a page kept by the browser: buttons work again
    if (!e.persisted) return;
    Array.prototype.forEach.call(document.querySelectorAll("[data-busy-off]"), function (b) {
      b.disabled = false;
      b.removeAttribute("data-busy-off");
      b.classList.remove("is-busy");
      b.removeAttribute("aria-busy");
    });
  });

  // ---- Messages: tap to close; errors stay until tapped ----
  window.jisrToast = function (text, kind) {
    var list = document.querySelector(".toasts");
    if (!list) {
      list = document.createElement("ul");
      list.className = "toasts";
      list.setAttribute("role", "status");
      document.body.appendChild(list);
    }
    var li = document.createElement("li");
    li.className = "toast " + (kind || "info");
    li.textContent = text;
    list.appendChild(li);
  };
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".toast");
    if (t) t.remove();
  });

  // ---- No internet: say so, the pages still open from what is loaded ----
  function netBanner() {
    var bar = document.getElementById("offline");
    if (navigator.onLine) { if (bar) bar.remove(); return; }
    if (bar) return;
    bar = document.createElement("div");
    bar.id = "offline";
    bar.className = "offline";
    bar.setAttribute("role", "alert");
    bar.textContent = t("No internet. Saving waits until you are back online.");
    document.body.appendChild(bar);
  }
  window.addEventListener("online", netBanner);
  window.addEventListener("offline", netBanner);
  netBanner();

  // ---- A bar fixed at the bottom must never hide the end of the page: reserve its real height ----
  // (it grows when a hint or a warning appears, and differs per page and phone)
  var barWatch = window.ResizeObserver ? new ResizeObserver(function () { window.jisrBars(); }) : null;
  window.jisrBars = function () {
    var tallest = 0;
    Array.prototype.forEach.call(document.querySelectorAll(".bottom-bar"), function (bar) {
      if (getComputedStyle(bar).position !== "fixed") return;
      tallest = Math.max(tallest, bar.getBoundingClientRect().height);
      if (barWatch && !bar.dataset.watched) { bar.dataset.watched = "1"; barWatch.observe(bar); }
    });
    if (tallest) document.body.style.setProperty("--bar-h", Math.ceil(tallest) + "px");
  };
  window.jisrBars();
  window.addEventListener("resize", window.jisrBars);

  // ---- Long forms (box check, arrival check, hand-out, new parcel): the keyboard's Enter/Go goes to the next box ----
  // instead of sending the form with its first button (which can be "All received" / "All as ordered").
  function fields(form) {
    return Array.prototype.filter.call(form.querySelectorAll("input, select, textarea"), function (el) {
      return !el.disabled && !el.readOnly && el.type !== "hidden" && el.type !== "checkbox" && el.type !== "radio"
        && el.tabIndex !== -1 && el.offsetParent !== null;
    });
  }
  document.addEventListener("focusin", function (e) {
    var form = e.target.form;
    if (!form || !form.hasAttribute("data-enter-next") || e.target.tagName !== "INPUT") return;
    var list = fields(form);
    e.target.setAttribute("enterkeyhint", list.indexOf(e.target) === list.length - 1 ? "done" : "next");
  });
  document.addEventListener("keydown", function (e) {
    var el = e.target, form = el.form;
    if (e.key !== "Enter" || !form || !form.hasAttribute("data-enter-next") || el.tagName !== "INPUT") return;
    if (el.type === "submit" || el.type === "button") return;
    e.preventDefault();
    var list = fields(form), next = list[list.indexOf(el) + 1];
    if (next) { next.focus(); if (next.select) next.select(); } else el.blur();  // last box: close the keyboard
  });

  // ---- After a save with a mistake: go to the first wrong field (it can be far below) ----
  // Each wrong box is told to screen readers (aria-invalid + its message), and a form with 2 or more mistakes gets a
  // short list on top: "2 boxes to fix", each a link to its box (UI/UX round 2).
  Array.prototype.forEach.call(document.querySelectorAll("main form"), function (form, f) {
    var wrongs = form.querySelectorAll(".has-error");
    if (!wrongs.length) return;
    var links = [];
    Array.prototype.forEach.call(wrongs, function (field, i) {
      var box = field.querySelector("input:not([type=hidden]), select, textarea"), msg = field.querySelector("em");
      var name = field.querySelector("span");
      if (box) {
        box.setAttribute("aria-invalid", "true");
        if (msg) { msg.id = msg.id || "err-" + f + "-" + i; box.setAttribute("aria-describedby", msg.id); }
        if (!box.id) box.id = "box-" + f + "-" + i;
        links.push('<li><a href="#' + box.id + '">' + (name ? name.firstChild.textContent.trim() : "") + "</a></li>");
      }
    });
    if (wrongs.length < 2) return;
    var sum = document.createElement("div");
    sum.className = "alert bad err-sum";
    sum.setAttribute("role", "alert");
    sum.innerHTML = "<strong>" + t("{n} boxes to fix").replace("{n}", wrongs.length) +
      "</strong><ul>" + links.join("") + "</ul>";
    form.insertBefore(sum, form.querySelector(".field, fieldset, .pick") || form.firstChild);
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".err-sum a");
    if (!a) return;
    var box = document.getElementById(a.getAttribute("href").slice(1));
    if (!box) return;
    e.preventDefault();
    box.scrollIntoView({block: "center"});
    box.focus({preventScroll: true});
  });
  var wrong = document.querySelector("main .has-error");
  if (wrong) {
    var box = wrong.querySelector("input:not([type=hidden]), select, textarea");
    wrong.scrollIntoView({block: "center"});
    if (box) box.focus({preventScroll: true});
  }

  // ---- Number boxes open the number keypad (decimal point when the box takes decimals) ----
  Array.prototype.forEach.call(document.querySelectorAll("input[type=number]:not([inputmode])"), function (box) {
    var step = box.getAttribute("step") || "";
    box.setAttribute("inputmode", step === "any" || step.indexOf(".") >= 0 ? "decimal" : "numeric");
  });

  // ---- [data-goto="selector"]: jump to the first matching box and put the cursor in it (shown only if one exists) ----
  window.jisrGoto = function () {
    Array.prototype.forEach.call(document.querySelectorAll("[data-goto]"), function (b) {
      b.hidden = !document.querySelector(b.dataset.goto);
    });
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-goto]");
    if (!b) return;
    var target = document.querySelector(b.dataset.goto);
    if (!target) return;
    target.scrollIntoView({block: "center"});
    target.focus({preventScroll: true});
  });
  window.jisrGoto();

  // ---- Customer money hidden until "Show" (people around can see the phone) ----
  // The choice lives on <body> (kept while the trip builder swaps the page) and is forgotten on reload.
  window.jisrSyncCust = function () {
    var on = document.body.classList.contains("show-cust");
    Array.prototype.forEach.call(document.querySelectorAll("[data-cust-toggle]"), function (b) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      var label = b.querySelector("[data-cust-label]");
      if (label) label.textContent = on ? (b.dataset.hide || "Hide customer prices") : (b.dataset.show || "Show customer prices");
    });
  };
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("[data-cust-toggle]")) return;
    document.body.classList.toggle("show-cust");
    window.jisrSyncCust();
  });

  // ---- Suggestions under a box (customers, suppliers, products, airlines…) ----
  // Phone browsers show <datalist> badly or not at all, so the list is drawn here, the same on PC and phone.
  // <input list="x"> becomes <input data-list="x">; the <datalist id="x"> stays as the source of the names.
  var pop, popFor, popItems = [], popOn = -1;
  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function optionsOf(input) {
    var dl = document.getElementById(input.dataset.list);
    return dl ? Array.prototype.map.call(dl.options, function (o) { return o.value; }) : [];
  }
  function closePop() { if (pop) pop.hidden = true; popFor = null; popOn = -1; }
  function placePop() {
    if (!pop || !popFor) return;
    var r = popFor.getBoundingClientRect();
    pop.style.top = (r.bottom + window.scrollY + 4) + "px";
    pop.style.left = (r.left + window.scrollX) + "px";
    pop.style.width = r.width + "px";
  }
  function showPop(input) {
    var all = optionsOf(input), q = norm(input.value).trim(), words = q.split(/\s+/).filter(Boolean);
    var hits = all.filter(function (v) {
      var n = norm(v);
      return n !== q && words.every(function (w) { return n.indexOf(w) !== -1; });
    });
    if (q) hits.sort(function (a, b) { return (norm(a).indexOf(q) === 0 ? 0 : 1) - (norm(b).indexOf(q) === 0 ? 0 : 1); });
    // empty box: the list as the page gives it (customers: the most recent first); it scrolls
    popItems = hits.slice(0, 30);
    if (!popItems.length) { closePop(); return; }
    if (!pop) {
      pop = document.createElement("ul");
      pop.className = "suggest-pop";
      pop.setAttribute("role", "listbox");
      document.body.appendChild(pop);
      // pointerdown keeps the focus in the box (the phone keyboard stays); the name is taken on a real tap
      // (click), so a finger moving the list scrolls it instead of picking the first name it touched
      pop.addEventListener("pointerdown", function (e) { e.preventDefault(); });
      pop.addEventListener("mousedown", function (e) { e.preventDefault(); });
      pop.addEventListener("click", function (e) {
        var li = e.target.closest("li");
        if (li) pickPop(+li.dataset.i);
      });
    }
    pop.innerHTML = "";
    popItems.forEach(function (v, i) {
      var li = document.createElement("li");
      li.textContent = v;
      li.dataset.i = i;
      li.setAttribute("role", "option");
      pop.appendChild(li);
    });
    popFor = input;
    popOn = -1;
    pop.hidden = false;
    pop.scrollTop = 0;
    placePop();
    // phone: room for the list under the box (the keyboard takes the bottom half)
    var r = input.getBoundingClientRect();
    if (window.innerWidth < 760 && r.top > window.innerHeight * 0.3) {
      window.scrollBy({top: r.top - 80, behavior: "smooth"});
      setTimeout(placePop, 350);
    }
  }
  function pickPop(i) {
    var input = popFor;
    if (!input || popItems[i] == null) return;
    input.value = popItems[i];
    closePop();
    input.dispatchEvent(new Event("input", {bubbles: true}));
    input.dispatchEvent(new Event("change", {bubbles: true}));  // e.g. fills the product's last price
  }
  function suggestBox(el) {
    if (!el || el.tagName !== "INPUT") return null;
    if (el.hasAttribute("list")) {
      el.dataset.list = el.getAttribute("list");
      el.removeAttribute("list");  // no second (browser) list on the PC
      el.setAttribute("autocomplete", "off");
    }
    return el.dataset.list ? el : null;
  }
  // convert at once, so the PC browser does not open its own list on the first tap
  Array.prototype.forEach.call(document.querySelectorAll("input[list]"), suggestBox);
  document.addEventListener("focusin", function (e) { var el = suggestBox(e.target); if (el) showPop(el); });
  document.addEventListener("input", function (e) { var el = suggestBox(e.target); if (el && e.isTrusted) showPop(el); });
  document.addEventListener("focusout", function (e) { if (e.target === popFor) closePop(); });
  window.addEventListener("resize", placePop);  // the phone keyboard opening
  document.addEventListener("keydown", function (e) {
    if (!pop || pop.hidden || e.target !== popFor) return;
    var lis = pop.children;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      popOn = (popOn + (e.key === "ArrowDown" ? 1 : lis.length - 1)) % lis.length;
      Array.prototype.forEach.call(lis, function (li, i) { li.classList.toggle("on", i === popOn); });
    } else if (e.key === "Enter" && popOn >= 0) {
      e.preventDefault();
      e.stopImmediatePropagation();  // not also "go to the next box" / send the form
      pickPop(popOn);
    } else if (e.key === "Escape") {
      closePop();
    }
  }, true);
})();

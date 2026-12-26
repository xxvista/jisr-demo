// Wassli static demo (tools/static-demo): the screens work, nothing is saved. Forms and links that need the server
// show a short message instead; the language menu opens the same page in the other language.
(function () {
  var lang = (document.currentScript && document.currentScript.dataset.lang) || "fr";
  var T = {
    fr: "Démo : rien n'est enregistré. Pour votre propre bureau, contactez-nous.",
    ar: "عرض تجريبي: لا يُحفظ شيء. لمكتبك الخاص، تواصل معنا.",
    en: "Demo: nothing is saved. For your own office, contact us."
  };
  function say() {
    if (window.jisrToast) { window.jisrToast(T[lang]); return; }
    var d = document.getElementById("demo-say");
    if (!d) {
      d = document.createElement("div");
      d.id = "demo-say";
      d.setAttribute("role", "status");
      d.style.cssText = "position:fixed;z-index:99;left:12px;right:12px;bottom:90px;max-width:520px;margin:0 auto;" +
        "padding:12px 16px;border-radius:12px;background:#0f1c19;color:#fff;font:600 15px system-ui,sans-serif;text-align:center";
      document.body.appendChild(d);
    }
    d.textContent = T[lang];
    d.hidden = false;
    clearTimeout(d.t);
    d.t = setTimeout(function () { d.hidden = true; }, 3500);
  }
  // runs before app.js (capture): no "Saving…" spinner, no request
  document.addEventListener("submit", function (e) {
    var b = e.submitter, form = e.target;
    if (form.classList.contains("lang-pick") && b && b.value) {  // the menu's language buttons
      e.preventDefault(); e.stopImmediatePropagation();
      location.href = "../" + b.value + "/" + location.pathname.split("/").pop();
      return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    say();
  }, true);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-off]");
    if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    say();
  }, true);
})();

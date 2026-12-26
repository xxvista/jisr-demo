/* Price list picture (core/templates/core/price_list.html): drawn on a canvas in the chosen language
   (Arabic right to left), saved as a PNG the staff send in WhatsApp like a photo. Nothing is uploaded. */
(function () {
  var all = JSON.parse(document.getElementById("pl-data").textContent);
  var canvas = document.getElementById("pl-canvas");
  var ctx = canvas.getContext("2d");
  var lang = "fr";
  var W = 1080, PAD = 72, ROW = 92;

  function own(text, rtl) {  // what the boss typed keeps its own direction (French in an Arabic picture)
    ctx.direction = /[\u0600-\u06ff]/.test(text) ? "rtl" : (/[A-Za-z0-9]/.test(text) ? "ltr" : (rtl ? "rtl" : "ltr"));
  }
  function fit(text, max, size, weight) {
    var s = size;
    do { ctx.font = weight + " " + s + "px 'Wassli Arabic', 'Segoe UI', Arial, sans-serif"; s -= 2; }
    while (ctx.measureText(text).width > max && s > 18);
  }
  function draw() {
    var d = all[lang], rtl = d.rtl;
    var H = 330 + d.rows.length * ROW + (d.note ? 110 : 0) + (d.phone ? 90 : 0) + 40;
    canvas.height = H;
    ctx.direction = rtl ? "rtl" : "ltr";
    var start = rtl ? W - PAD : PAD, end = rtl ? PAD : W - PAD;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = d.color; ctx.fillRect(0, 0, W, 250);
    ctx.fillStyle = "#ffffff"; ctx.textAlign = rtl ? "right" : "left"; ctx.textBaseline = "alphabetic";
    fit(d.office, W - 2 * PAD, 64, "700"); own(d.office, rtl); ctx.fillText(d.office, start, 120); ctx.direction = rtl ? "rtl" : "ltr";
    fit(d.title, W - 2 * PAD, 40, "400"); ctx.fillText(d.title, start, 190);
    var y = 330;
    d.rows.forEach(function (r, i) {
      if (i % 2 === 0) { ctx.fillStyle = "#f3f5f7"; ctx.fillRect(PAD - 24, y - 60, W - 2 * PAD + 48, ROW); }
      var price = r.price + " " + r.unit;
      ctx.fillStyle = d.color; ctx.textAlign = rtl ? "left" : "right";
      fit(price, 420, 44, "700"); var pw = ctx.measureText(price).width; ctx.fillText(price, end, y);
      ctx.fillStyle = "#101418"; ctx.textAlign = rtl ? "right" : "left";
      fit(r.label, W - 2 * PAD - pw - 40, 40, "400"); own(r.label, rtl); ctx.fillText(r.label, start, y);
      ctx.direction = rtl ? "rtl" : "ltr";
      y += ROW;
    });
    ctx.textAlign = rtl ? "right" : "left";
    if (d.note) {
      ctx.fillStyle = "#3a4048"; fit(d.note, W - 2 * PAD, 32, "400"); own(d.note, rtl);
      ctx.fillText(d.note, start, y + 40); ctx.direction = rtl ? "rtl" : "ltr"; y += 110;
    }
    if (d.phone) {
      ctx.fillStyle = "#101418"; var line = d.contact + " : " + d.phone;
      fit(line, W - 2 * PAD, 40, "700"); ctx.fillText(line, start, y + 40);
    }
  }
  function pick(code) {
    lang = code;
    document.querySelectorAll("[data-pl-lang]").forEach(function (b) {
      var on = b.getAttribute("data-pl-lang") === code;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-pl-wa]").forEach(function (a) { a.hidden = a.getAttribute("data-pl-wa") !== code; });
    draw();
  }
  document.querySelectorAll("[data-pl-lang]").forEach(function (b) {
    b.addEventListener("click", function () { pick(b.getAttribute("data-pl-lang")); });
  });
  document.getElementById("pl-save").addEventListener("click", function () {
    canvas.toBlob(function (blob) {
      var file = new File([blob], "prices-" + lang + ".png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {  // phone on https / the PC: share sheet
        navigator.share({ files: [file] }).catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }, "image/png");
  });
  (document.fonts ? document.fonts.load("400 40px 'Wassli Arabic'") : Promise.resolve()).then(function () { pick("fr"); }, function () { pick("fr"); });
})();

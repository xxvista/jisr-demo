// Parcel photos: shrink on the phone (max 1600 px, about 200 KB JPEG) before sending, so uploads are fast
// on mobile data and the office PC does not fill up. Without JS (or if shrinking fails) the form sends the originals.
(function () {
  "use strict";
  var MAX_SIDE = 1600, TARGET = 220 * 1024;

  function load(file) {
    return new Promise(function (ok, fail) {
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = fail;
      img.src = URL.createObjectURL(file);
    });
  }

  function toBlob(canvas, q) {
    return new Promise(function (ok) { canvas.toBlob(ok, "image/jpeg", q); });
  }

  function shrink(file) {
    return load(file).then(function (img) {
      var scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      var c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      var q = 0.8;
      function step(blob) {
        if (blob && blob.size > TARGET && q > 0.4) { q -= 0.1; return toBlob(c, q).then(step); }
        return blob;
      }
      return toBlob(c, q).then(step);
    });
  }

  document.addEventListener("change", function (e) {
    var input = e.target;
    if (!input.matches || !input.matches("input[data-photos]")) return;
    var form = input.form, files = Array.prototype.slice.call(input.files || []);
    if (!files.length || !window.fetch || !window.Promise) { form.submit(); return; }
    var label = form.querySelector("[data-photo-label]");
    if (label) label.textContent = (label.dataset.saving || "Saving photos…") + " (" + files.length + ")";
    form.classList.add("is-busy");
    Promise.all(files.map(function (f) {
      return shrink(f).catch(function () { return f; });
    })).then(function (blobs) {
      var data = new FormData();
      Array.prototype.forEach.call(form.querySelectorAll("input[type=hidden]"), function (h) { data.append(h.name, h.value); });
      blobs.forEach(function (b, i) { data.append("photos", b, "photo" + i + ".jpg"); });
      return fetch(form.getAttribute("action"), { method: "POST", body: data, credentials: "same-origin" });
    }).then(function (r) {
      window.location.href = r.url;
    }).catch(function () { form.submit(); });
  });
})();

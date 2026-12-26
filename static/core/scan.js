// Camera barcode scan for tracking numbers.
// <button data-scan="#input-id" data-scan-submit> opens the camera; the code found fills the input.
// Uses the phone's built-in BarcodeDetector when it exists, otherwise loads the bundled ZXing reader.
(function () {
  function t(k) { return (window.JISR_T && window.JISR_T[k]) || k; }  // texts in the person's language
  var FORMATS = ["code_128", "code_39", "code_93", "ean_13", "ean_8", "upc_a", "itf", "qr_code", "codabar", "data_matrix"];
  var ZXING = document.currentScript.dataset.zxing;

  function loadZxing() {
    return new Promise(function (ok, fail) {
      if (window.ZXing) return ok(window.ZXing);
      var s = document.createElement("script");
      s.src = ZXING; s.onload = function () { ok(window.ZXing); }; s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  function overlay(hint) {
    var el = document.createElement("div");
    el.className = "scanner";
    el.innerHTML = '<video playsinline muted></video><div class="scan-frame"></div>' +
      '<p class="scan-hint"></p><button type="button" class="scan-close"></button>';
    el.querySelector(".scan-hint").textContent = hint;
    el.querySelector(".scan-close").textContent = t("Close");
    document.body.appendChild(el);
    return el;
  }

  function open(btn) {
    var input = document.querySelector(btn.dataset.scan);
    if (!input) return;
    var opens = btn.hasAttribute("data-scan-open");
    if (!window.isSecureContext || !navigator.mediaDevices) {
      // phones open Wassli on the office Wi-Fi (http): the browser does not give the camera to such pages
      alert(opens ? t("On a phone, open the phone's camera app and point it at the QR code on the bag: it opens the customer's hand-out.")
                  : t("The camera works on this computer (localhost) only, not on the office Wi-Fi address. Type the number."));
      return;
    }
    var ui = overlay(opens ? t("Point at the QR code on the bag") : t("Point at the barcode on the courier label")), video = ui.querySelector("video"), stream = null, timer = null, reader = null, done = false;
    function stop() {
      done = true;
      if (timer) clearInterval(timer);
      if (reader) reader.reset();
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      ui.remove();
    }
    function found(text) {
      if (done || !text) return;
      if (navigator.vibrate) navigator.vibrate(60);
      var link = opens && text.match(/\/algeria\/\d+\/?$/);  // a bag label: open that customer's hand-out
      if (link) { stop(); window.location.href = link[0]; return; }
      input.value = opens ? text.trim() : text.trim().toUpperCase();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      stop();
      if (btn.hasAttribute("data-scan-submit") && input.form) input.form.requestSubmit();
      else input.focus();
    }
    ui.querySelector(".scan-close").onclick = stop;
    var constraints = { video: { facingMode: { ideal: "environment" } }, audio: false };

    if ("BarcodeDetector" in window) {
      navigator.mediaDevices.getUserMedia(constraints).then(function (s) {
        stream = s; video.srcObject = s; return video.play();
      }).then(function () {
        var detector = new window.BarcodeDetector({ formats: FORMATS });
        timer = setInterval(function () {
          detector.detect(video).then(function (codes) { if (codes.length) found(codes[0].rawValue); }).catch(function () {});
        }, 250);
      }).catch(function () { stop(); alert(t("Camera not available. Check the camera permission, or type the number.")); });
    } else {
      loadZxing().then(function (ZX) {
        reader = new ZX.BrowserMultiFormatReader();
        return reader.decodeFromConstraints(constraints, video, function (result) { if (result) found(result.getText()); });
      }).catch(function () { stop(); alert(t("Camera not available. Check the camera permission, or type the number.")); });
    }
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-scan]");
    if (btn) { e.preventDefault(); open(btn); }
  });
  // "Receive parcel" (Home): the camera opens at once, where it can (https); otherwise the box is ready to type in
  var auto = document.querySelector("[data-autoscan]");
  if (auto) {
    if (window.isSecureContext && navigator.mediaDevices) open(auto);
    else { var box = document.querySelector(auto.dataset.scan); if (box && matchMedia("(pointer: fine)").matches) box.focus(); }
  }
})();

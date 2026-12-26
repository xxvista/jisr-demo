/* Welcome tour (core/templates/core/_tour.html): one slide at a time; Skip or the last button closes it
   and tells Wassli it was seen, so it never shows again for this person. */
(function () {
  var box = document.getElementById("tour");
  if (!box || !box.showModal) return;
  var slides = box.querySelectorAll("[data-slide]");
  var dots = box.querySelectorAll(".tour-dots i");
  var next = box.querySelector("[data-tour-next]");
  var back = box.querySelector("[data-tour-back]");
  var label = next.textContent;
  var at = 0;
  function show(n) {
    at = n;
    slides.forEach(function (s, i) { s.hidden = i !== n; });
    dots.forEach(function (d, i) { d.className = i === n ? "on" : ""; });
    back.hidden = n === 0;
    next.textContent = n === slides.length - 1 ? next.getAttribute("data-last") : label;
  }
  function done() {
    var data = new FormData();
    var token = box.querySelector("[name=csrfmiddlewaretoken]");
    if (token) data.append("csrfmiddlewaretoken", token.value);
    fetch(box.getAttribute("data-done-url"), { method: "POST", body: data, credentials: "same-origin" });
    box.close();
  }
  next.addEventListener("click", function () { if (at < slides.length - 1) show(at + 1); else done(); });
  back.addEventListener("click", function () { if (at > 0) show(at - 1); });
  box.querySelector("[data-tour-skip]").addEventListener("click", done);
  box.addEventListener("cancel", function () { done(); });
  show(0);
  box.showModal();
})();

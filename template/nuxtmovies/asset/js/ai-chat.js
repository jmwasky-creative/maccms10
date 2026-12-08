(function () {
  var root = document.querySelector(".nm-ai");
  if (!root) return;
  var form = root.querySelector("form");
  var log = root.querySelector(".nm-ai__log");
  var url = root.getAttribute("data-ai-url") || (form && form.action);
  if (!form || !log || !url) return;

  function add(cls, text) {
    var p = document.createElement("p");
    p.className = cls;
    p.textContent = text;
    log.appendChild(p);
    return p;
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var data = new FormData(form);
    var question = (data.get("question") || "").toString().trim();
    if (!question) return;
    add("nm-ai__q", question);
    form.reset();
    var body = new URLSearchParams();
    data.forEach(function (v, k) { body.append(k, v); });
    body.set("question", question);
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
      body: body.toString(),
      credentials: "same-origin"
    }).then(function (r) { return r.json(); }).then(function (res) {
      var payload = res && res.data ? res.data : {};
      var text = payload.content || payload.enriched_answer || (res && res.msg) || "";
      if (text) add("nm-ai__a", text);
      var cards = payload.cards || [];
      cards.forEach(function (card) {
        if (!card || !card.url) return;
        var a = document.createElement("a");
        a.href = card.url;
        a.textContent = card.name || card.url;
        a.className = "nm-ai__card";
        log.appendChild(a);
      });
      if (!text && !cards.length) add("nm-ai__a", "没有找到结果。");
    }).catch(function () {
      add("nm-ai__a", "请求失败，请稍后再试。");
    });
  });
})();

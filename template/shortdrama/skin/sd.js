(function () {
  "use strict";

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function apiBase() {
    var path = (window.maccms && maccms.path) ? String(maccms.path) : "";
    path = path.replace(/\/+$/, "");
    return (path ? path : "") + "/index.php";
  }
  function post(url, body) {
    var headers = { "X-Requested-With": "XMLHttpRequest", "Content-Type": "application/x-www-form-urlencoded" };
    if (window.maccms && maccms.csrfToken) {
      headers["X-CSRF-Token"] = maccms.csrfToken;
    }
    return fetch(url, { method: "POST", credentials: "same-origin", headers: headers, body: body }).then(function (r) {
      return r.json();
    });
  }
  function loggedIn() {
    var m = document.cookie.match(/(?:^|; )user_id=([^;]*)/);
    if (!m) return false;
    var id = decodeURIComponent(m[1] || "");
    return id !== "" && id !== "0";
  }
  function bindFav(fav, vodId) {
    if (!fav || fav.getAttribute("data-sd-fav")) return;
    fav.setAttribute("data-sd-fav", "1");
    var id = vodId || fav.getAttribute("data-vod") || "";
    fav.addEventListener("click", function () {
      if (!loggedIn()) {
        window.location.href = fav.getAttribute("data-login") || "user/login";
        return;
      }
      var uid = fav.getAttribute("data-uid") || "";
      var label = fav.querySelector("span");
      if (fav.classList.contains("is-on") && uid) {
        post(apiBase() + "/user/ulog_del", enc({ ids: uid, type: 2, all: 0 })).then(function (r) {
          if (r && (r.code == 1 || r.code === "1")) {
            fav.classList.remove("is-on");
            fav.removeAttribute("data-uid");
            if (label) label.textContent = fav.getAttribute("data-off") || label.textContent;
          }
        }).catch(function () {});
        return;
      }
      post(apiBase() + "/user/ajax_ulog?ac=set", enc({ mid: 1, id: id, type: 2 })).then(function (r) {
        if (r && (r.code == 1 || r.code === "1")) {
          fav.classList.add("is-on");
          var got = r.ulog_id || (r.info && r.info.ulog_id) || "";
          if (got) fav.setAttribute("data-uid", got);
          if (label) label.textContent = fav.getAttribute("data-on") || label.textContent;
        }
      }).catch(function () {});
    });
  }

  function enc(obj) {
    var parts = [];
    Object.keys(obj).forEach(function (k) {
      if (obj[k] === undefined || obj[k] === null) return;
      parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(obj[k]));
    });
    if (window.maccms && maccms.csrfToken) {
      parts.push("__token__=" + encodeURIComponent(maccms.csrfToken));
    }
    return parts.join("&");
  }

  function setLang(code) {
    document.cookie = "mac_content_lang=" + encodeURIComponent(code) + ";path=/;max-age=" + (86400 * 30);
    var url = new URL(window.location.href);
    url.searchParams.delete("lang");
    window.location.href = url.toString();
  }
  $all("[data-sd-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setLang(btn.getAttribute("data-sd-lang"));
    });
  });

  var HIST = "sd_watch_v1";
  function readHist() {
    try {
      var raw = localStorage.getItem(HIST);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }
  function writeHist(list) {
    try { localStorage.setItem(HIST, JSON.stringify(list.slice(0, 20))); } catch (e) {}
  }
  function upsertHist(item) {
    var list = readHist().filter(function (row) { return String(row.id) !== String(item.id); });
    list.unshift(item);
    writeHist(list);
  }

  var cont = $("#sd-continue");
  if (cont) {
    var rows = readHist();
    var track = $(".sd-row", cont);
    if (rows.length && track) {
      cont.hidden = false;
      track.innerHTML = rows.slice(0, 12).map(function (row) {
        var pic = row.pic ? '<img src="' + escapeAttr(row.pic) + '" alt="">' : "";
        return '<a class="sd-card" href="' + escapeAttr(row.url || "#") + '"><span class="sd-poster">' + pic +
          (row.ep ? '<em class="sd-badge">' + escapeHtml(row.ep) + "</em>" : "") +
          "</span><h3>" + escapeHtml(row.name || "") + "</h3></a>";
      }).join("");
    }
  }

  var play = $("#sd-play");
  if (play) {
    initPlay(play);
  } else {
    bindFav($("#sd-fav"), "");
  }
  initComments(document);

  function initPlay(root) {
    var vod = root.getAttribute("data-vod") || "";
    var sid = root.getAttribute("data-sid") || "1";
    var nid = root.getAttribute("data-nid") || "1";
    var next = root.getAttribute("data-next") || "";
    var name = root.getAttribute("data-name") || "";
    var ep = root.getAttribute("data-ep") || "";
    var pic = root.getAttribute("data-pic") || "";
    var url = root.getAttribute("data-url") || window.location.href;
    var key = vod + ":" + sid + ":" + nid;

    upsertHist({ id: vod, sid: sid, nid: nid, name: name, ep: ep, pic: pic, url: url, t: 0, at: Date.now() });
    recordHit(root.getAttribute("data-mid") || (window.maccms && maccms.mid) || "1", vod);
    if (loggedIn()) {
      post(apiBase() + "/user/ajax_ulog?ac=set", enc({
        mid: 1, id: vod, sid: sid, nid: nid, type: 4
      })).catch(function () {});
    }

    var sheet = $("#sd-sheet");
    var mask = $("#sd-mask");
    function openSheet() { if (sheet) sheet.hidden = false; if (mask) mask.hidden = false; }
    function closeSheet() { if (sheet) sheet.hidden = true; if (mask) mask.hidden = true; }
    var openBtn = $("#sd-open-eps");
    if (openBtn) openBtn.addEventListener("click", openSheet);
    if (mask) mask.addEventListener("click", closeSheet);
    var closeBtn = $("#sd-close-eps");
    if (closeBtn) closeBtn.addEventListener("click", closeSheet);
    var active = $(".sd-eps a.is-on");
    if (active && active.scrollIntoView) {
      setTimeout(function () { active.scrollIntoView({ block: "center", inline: "center" }); }, 50);
    }

    bindFav($("#sd-fav"), vod);

    var unlock = $("#sd-unlock");
    if (unlock) {
      unlock.addEventListener("click", function () {
        if (!loggedIn()) {
          window.location.href = unlock.getAttribute("data-login") || "user/login";
          return;
        }
        unlock.disabled = true;
        post(apiBase() + "/user/ajax_buy_popedom", enc({
          mid: 1,
          id: vod,
          sid: sid,
          nid: nid,
          type: unlock.getAttribute("data-buy-type") || "4"
        })).then(function (r) {
          if (r && (r.code == 1 || r.code === "1")) {
            window.location.reload();
            return;
          }
          unlock.disabled = false;
          var msg = $("#sd-gate-msg");
          if (msg && r && r.msg) msg.textContent = r.msg;
        }).catch(function () { unlock.disabled = false; });
      });
    }

    var storeKey = "sd_prog_" + vod;
    function savedTime() {
      try {
        var map = JSON.parse(localStorage.getItem(storeKey) || "{}");
        return Number(map[key] || 0);
      } catch (e) { return 0; }
    }
    function saveTime(t) {
      try {
        var map = JSON.parse(localStorage.getItem(storeKey) || "{}");
        map[key] = Math.floor(t);
        localStorage.setItem(storeKey, JSON.stringify(map));
      } catch (e) {}
      var list = readHist();
      if (list[0] && String(list[0].id) === String(vod)) {
        list[0].t = Math.floor(t);
        list[0].at = Date.now();
        writeHist(list);
      }
    }

    var jumped = false;
    function goNext() {
      if (jumped || !next) return;
      jumped = true;
      window.location.href = next;
    }
    function hookVideo(video) {
      if (!video || video.getAttribute("data-sd-hook")) return;
      video.setAttribute("data-sd-hook", "1");
      var t = savedTime();
      if (t > 3) {
        var apply = function () {
          try {
            if (!video.duration || t < video.duration - 5) video.currentTime = t;
          } catch (e) {}
        };
        if (video.readyState >= 1) apply();
        else video.addEventListener("loadedmetadata", apply, { once: true });
      }
      video.addEventListener("ended", goNext);
      video.addEventListener("timeupdate", function () {
        if (video.currentTime > 1) saveTime(video.currentTime);
      });
    }
    function scan() {
      var frame = root.querySelector("iframe");
      if (!frame) {
        $all("video", root).forEach(hookVideo);
        return;
      }
      try {
        var doc = frame.contentDocument;
        if (!doc) return;
        var videos = doc.querySelectorAll("video");
        if (!videos.length) return;
        Array.prototype.forEach.call(videos, hookVideo);
      } catch (e) {}
    }
    var tries = 0;
    var timer = setInterval(function () {
      scan();
      if (++tries > 40) clearInterval(timer);
    }, 500);
  }

  function recordHit(mid, id) {
    if (!id) return;
    var path = (window.maccms && maccms.path) ? String(maccms.path).replace(/\/+$/, "") : "";
    var url = (path ? path : "") + "/index.php/ajax/hits?mid=" + encodeURIComponent(mid || "1")
      + "&id=" + encodeURIComponent(id) + "&type=update";
    fetch(url, { credentials: "same-origin" }).catch(function () {});
  }

  function initComments(root) {
    var box = $(".sd-comments", root);
    if (!box) return;
    var url = box.getAttribute("data-url");
    if (!url) return;
    function load(page) {
      var join = url.indexOf("?") >= 0 ? "&" : "?";
      fetch(url + join + "page=" + encodeURIComponent(page || 1), { credentials: "same-origin" })
        .then(function (r) { return r.text(); })
        .then(function (html) {
          if (!html || html.indexOf("comment is close") === 0) {
            box.innerHTML = "";
            return;
          }
          box.innerHTML = html;
        })
        .catch(function () {});
    }
    window.MAC = window.MAC || {};
    window.MAC.Comment = window.MAC.Comment || {};
    window.MAC.Comment.Show = function (page) {
      load(parseInt(page, 10) || 1);
    };
    load(1);
    box.addEventListener("click", function (ev) {
      var btn = ev.target.closest(".comment_submit, .cmt_post");
      if (!btn) return;
      ev.preventDefault();
      var form = btn.closest("form");
      if (!form) return;
      var text = form.querySelector(".comment_content, textarea");
      if (text && !String(text.value || "").trim()) return;
      var save = box.getAttribute("data-save");
      var body = new URLSearchParams(new FormData(form));
      body.set("comment_mid", box.getAttribute("data-mid") || "1");
      body.set("comment_rid", box.getAttribute("data-rid") || "");
      if (window.maccms && maccms.csrfToken) body.set("__token__", maccms.csrfToken);
      post(save, body.toString()).then(function (r) {
        var msg = $("#sd-cmt-msg");
        if (msg && r && r.msg) msg.textContent = r.msg;
        if (r && (r.code == 1 || r.code === "1")) load(1);
      }).catch(function () {});
    });
  }

  var loginForm = $("#sd-login");
  if (loginForm) {
    loginForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var err = $("#sd-login-err");
      var btn = loginForm.querySelector("button[type=submit]");
      if (btn) btn.disabled = true;
      var data = new URLSearchParams(new FormData(loginForm));
      post(loginForm.getAttribute("action"), data.toString()).then(function (r) {
        if (r && (r.code == 1 || r.code === "1")) {
          window.location.href = loginForm.getAttribute("data-next") || "index.php/user/index.html";
          return;
        }
        if (btn) btn.disabled = false;
        if (err) err.textContent = (r && r.msg) ? r.msg : "";
      }).catch(function () { if (btn) btn.disabled = false; });
    });
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function escapeAttr(s) { return escapeHtml(s); }
})();

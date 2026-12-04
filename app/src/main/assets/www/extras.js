(function () {
  "use strict";
  var KEY = "aw_car_style_v1";
  var DEF = { rim: "#b9c0c8", rimStyle: 0, finish: 0, tire: "#141416", tireW: 1, text: "", textColor: "#ffffff" };
  var style = load();
  function load() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || "{}"); return Object.assign({}, DEF, o); }
    catch (e) { return Object.assign({}, DEF); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(style)); } catch (e) {} }

  /* ---------- تطبيق الستايل على السيارة داخل اللعبة (تستدعيه اللعبة عند بناء السيارة) ---------- */
  var last = null;
  window.__applyCarStyle = function (ctx) { if (ctx) last = ctx; apply(last); };
  var DECAL_Y = { sport: 0.74, sedan: 0.84, pickup: 1.02, bus: 1.35, truck: 1.0 };

  function apply(c) {
    if (!c) return;
    var K = c.K;
    c.rim.color.set(style.rim);
    c.rim.metalness = style.finish === 0 ? 0.95 : 0.35;
    c.rim.roughness = style.finish === 0 ? 0.25 : 0.6;
    c.tire.color.set(style.tire);
    c.rim.needsUpdate = c.tire.needsUpdate = true;
    c.spin.forEach(function (w) {
      var extras = w.children.filter(function (x) { return x.userData && x.userData.awExtra; });
      extras.forEach(function (x) { w.remove(x); });
      var base = w.children.slice(2, 7); // 5 spokes
      var hub = w.children[1];
      w.scale.x = style.tireW;
      hub.scale.set(1, 1, 1);
      base.forEach(function (sp) { sp.visible = true; });
      if (style.rimStyle === 1) {
        base.forEach(function (sp) {
          var cl = sp.clone(); cl.userData.awExtra = true;
          cl.rotation.x = sp.rotation.x + Math.PI / 5; w.add(cl);
        });
      } else if (style.rimStyle === 2) {
        base.forEach(function (sp) { sp.visible = false; });
        hub.scale.set(1, 1.3, 1.3);
      }
    });
    // الكتابة على السيارة
    var old = c.l.children.filter(function (x) { return x.userData && x.userData.awDecal; });
    old.forEach(function (x) { c.l.remove(x); if (x.material.map) x.material.map.dispose(); x.material.dispose(); });
    var txt = (style.text || "").trim();
    if (!txt) return;
    var cv = document.createElement("canvas"); cv.width = 1024; cv.height = 256;
    var g = cv.getContext("2d");
    g.clearRect(0, 0, 1024, 256);
    var size = 170;
    g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "800 " + size + "px Tahoma, 'Noto Sans Arabic', Arial, sans-serif";
    while (g.measureText(txt).width > 960 && size > 40) { size -= 6; g.font = "800 " + size + "px Tahoma, 'Noto Sans Arabic', Arial, sans-serif"; }
    g.lineWidth = Math.max(6, size / 14); g.strokeStyle = "rgba(0,0,0,.65)"; g.lineJoin = "round";
    g.strokeText(txt, 512, 128); g.fillStyle = style.textColor; g.fillText(txt, 512, 128);
    var w = Math.min(c.i.length * 0.62, 3.0), h = w / 4, y = DECAL_Y[c.o] || 0.85;
    [1, -1].forEach(function (side) {
      var m = new K.Basic({ map: (function () { var t = new K.Tex(cv); t.colorSpace = K.srgb; return t; })(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      var p = new K.Mesh(new K.Plane(w, h), m);
      p.position.set(side * (c.i.width / 2 + 0.02), y, 0);
      p.rotation.y = side * Math.PI / 2;
      p.userData.awDecal = true;
      c.l.add(p);
    });
  }

  /* ---------- شاشة الدخول ---------- */
  function splash() {
    var d = document.createElement("div");
    d.id = "aw-splash";
    d.innerHTML =
      '<div class="glow"></div><div class="title">أسفلت العالم</div>' +
      '<div class="orn">✦ ❖ ✦</div><div class="by">تطوير</div>' +
      '<div class="dev">ـ✦ مـحـمّـد الـحـطـامـي ✦ـ</div>' +
      '<div class="orn">۞ ❖ ۞</div><div class="road"></div><div class="car">🏎️</div><div class="skip">المس الشاشة للتخطي</div>';
    document.body.appendChild(d);
    var closed = false;
    function close() { if (closed) return; closed = true; d.classList.add("hide"); setTimeout(function () { d.remove(); }, 800); }
    d.addEventListener("click", close); d.addEventListener("touchstart", close, { passive: true });
    setTimeout(close, 4200);
  }

  /* ---------- شاشة الإعدادات ---------- */
  var RIMS = ["#b9c0c8", "#1a1a1d", "#e0b04a", "#d9262c", "#2a7de1", "#2ecc71", "#ff7a1a", "#f2f2f2"];
  var TIRES = ["#141416", "#2a2a2e", "#3a3f4a", "#0b0b0c"];
  var TXTC = ["#ffffff", "#ffd21f", "#ff3b3b", "#34c8ff", "#3dff7a", "#111111"];
  var panel, gear;
  function el(h) { var t = document.createElement("div"); t.innerHTML = h.trim(); return t.firstChild; }
  function build() {
    gear = el('<button id="aw-gear" aria-label="الإعدادات">⚙️</button>');
    document.body.appendChild(gear);
    gear.addEventListener("click", open);
    panel = el('<div id="aw-set"><div class="box"><h2><span>⚙️ إعدادات السيارة</span><button class="x">✕</button></h2>' +
      '<div class="grid"><div><div class="sec"><canvas id="aw-prev" width="520" height="340"></canvas></div></div><div>' +
      '<div class="sec"><h3>لون الجنوط</h3><div class="row" id="aw-rim"></div>' +
      '<h3>شكل الجنط</h3><div class="row" id="aw-rs"></div><div class="row" id="aw-fin"></div></div>' +
      '<div class="sec" style="margin-top:10px"><h3>الكفرات</h3><div class="row" id="aw-tire"></div>' +
      '<h3>عرض الكفر</h3><input type="range" id="aw-tw" min="0.85" max="1.5" step="0.05"></div></div></div>' +
      '<div class="sec" style="margin-top:10px"><h3>الكتابة على السيارة (على الجانبين)</h3>' +
      '<input type="text" id="aw-txt" maxlength="24" placeholder="اكتب اسمك أو أي عبارة…"><div class="row" id="aw-tc" style="margin-top:8px"></div></div>' +
      '<button class="done">تم ✔</button></div></div>');
    document.body.appendChild(panel);
    panel.querySelector(".x").onclick = close; panel.querySelector(".done").onclick = close;
    panel.addEventListener("click", function (e) { if (e.target === panel) close(); });
    swatches("aw-rim", RIMS, "rim"); swatches("aw-tire", TIRES, "tire"); swatches("aw-tc", TXTC, "textColor");
    chips("aw-rs", ["٥ أذرع", "١٠ أذرع", "قرص مصمت"], "rimStyle");
    chips("aw-fin", ["لامع", "مطفي"], "finish");
    var tw = panel.querySelector("#aw-tw"); tw.oninput = function () { style.tireW = parseFloat(tw.value); changed(); };
    var tx = panel.querySelector("#aw-txt"); tx.oninput = function () { style.text = tx.value; changed(); };
  }
  function swatches(id, list, k) {
    var r = panel.querySelector("#" + id);
    list.forEach(function (c) {
      var s = el('<div class="sw" style="background:' + c + '"></div>');
      s.onclick = function () { style[k] = c; changed(); }; s.dataset.v = c; r.appendChild(s);
    });
  }
  function chips(id, list, k) {
    var r = panel.querySelector("#" + id);
    list.forEach(function (t, i) {
      var s = el('<div class="chip">' + t + "</div>"); s.dataset.v = i;
      s.onclick = function () { style[k] = i; changed(); }; r.appendChild(s);
    });
  }
  function sync() {
    function mark(id, k) { panel.querySelectorAll("#" + id + " > *").forEach(function (n) { n.classList.toggle("on", String(n.dataset.v) === String(style[k])); }); }
    mark("aw-rim", "rim"); mark("aw-tire", "tire"); mark("aw-tc", "textColor"); mark("aw-rs", "rimStyle"); mark("aw-fin", "finish");
    panel.querySelector("#aw-tw").value = style.tireW; panel.querySelector("#aw-txt").value = style.text;
    preview();
  }
  function changed() { save(); sync(); apply(last); }
  function preview() {
    var cv = panel.querySelector("#aw-prev"), g = cv.getContext("2d"), W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    var cx = W / 2, cy = 150, R = 105;
    var tw = style.tireW; // عرض الكفر (تلميح بسيط بالظل)
    g.fillStyle = style.tire; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 6 * tw; g.beginPath(); g.arc(cx, cy, R - 8, 0, 7); g.stroke();
    var rr = R * 0.66;
    g.fillStyle = style.finish === 0 ? style.rim : style.rim; g.globalAlpha = style.finish === 0 ? 1 : 0.8;
    g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); g.globalAlpha = 1;
    if (style.rimStyle !== 2) {
      var n = style.rimStyle === 1 ? 10 : 5;
      g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = n === 5 ? 18 : 9;
      for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22); g.lineTo(cx + Math.cos(a) * (rr - 6), cy + Math.sin(a) * (rr - 6)); g.stroke(); }
      g.fillStyle = "rgba(0,0,0,.35)";
      for (var j = 0; j < n; j++) { var b = (j + 0.5) / n * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(b) * rr * .62, cy + Math.sin(b) * rr * .62, 11, 0, 7); g.fill(); }
    }
    g.fillStyle = "#222"; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
    g.fillStyle = style.rim; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fill();
    var t = (style.text || "").trim();
    if (t) {
      g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle";
      var sz = 56; g.font = "800 " + sz + "px Tahoma,sans-serif";
      while (g.measureText(t).width > 480 && sz > 20) { sz -= 4; g.font = "800 " + sz + "px Tahoma,sans-serif"; }
      g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.7)"; g.strokeText(t, cx, 295); g.fillStyle = style.textColor; g.fillText(t, cx, 295);
    } else { g.fillStyle = "#5c6a86"; g.font = "15px Tahoma"; g.textAlign = "center"; g.fillText("معاينة الجنط والكتابة", cx, 295); }
  }
  function open() { sync(); panel.classList.add("open"); }
  function close() { panel.classList.remove("open"); }

  // زر الإعدادات يظهر فقط في القائمة (لا يوجد كانفس اللعبة)
  setInterval(function () {
    if (!gear) return;
    var playing = !!document.querySelector("canvas:not(#aw-prev)");
    var splashOn = !!document.getElementById("aw-splash");
    gear.style.display = (!playing && !splashOn && !panel.classList.contains("open")) ? "flex" : "none";
  }, 400);

  /* زر بدء ثابت يظهر دائماً في القائمة (يضغط زر "ابدأ من ..." الأصلي) */
  var startBtn;
  function buildStart() {
    startBtn = el('<button id="aw-start">🏁 ابدأ القيادة</button>');
    document.body.appendChild(startBtn);
    startBtn.addEventListener("click", function () {
      var all = document.querySelectorAll("button");
      for (var i = 0; i < all.length; i++) { if (/^\s*ابدأ من/.test(all[i].innerText || "")) { all[i].click(); return; } }
    });
  }
  setInterval(function () {
    if (!startBtn) return;
    var playing = !!document.querySelector("canvas:not(#aw-prev)");
    var on = !playing && !document.getElementById("aw-splash") && !panel.classList.contains("open");
    var orig = null, all = document.querySelectorAll("button");
    for (var i = 0; i < all.length; i++) { if (/^\s*ابدأ من/.test(all[i].innerText || "")) { orig = all[i]; break; } }
    startBtn.style.display = (on && orig) ? "flex" : "none";
    if (orig) startBtn.textContent = "🏁 " + orig.innerText.trim();
  }, 400);

  function init() { splash(); build(); buildStart(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

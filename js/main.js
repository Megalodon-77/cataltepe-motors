(function () {
  "use strict";
  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var nav = document.querySelector(".nav");
  var burger = document.querySelector(".burger");
  var sheet = document.getElementById("sheet");
  var scrim = document.querySelector(".scrim");
  var bar = document.querySelector(".progress");
  var here = location.pathname.split("/").pop() || "index.html";
  if (!/\.html$/.test(here)) here = here ? here + ".html" : "index.html";

  /* ---------- 1-2. Açılış ve sayfa geçişi: logodaki araba ----------
     Açılış: araba soldan sağa sürerek koyu perdeyi önünde götürür.
     Sayfa değişirken: araba soldan girer, perdeyi arkasından çeker. */
  var panel = document.querySelector(".c-p");
  var canAnim = !!(panel && !reduce), raf = null, DUR = 780, navT = null;
  function draw(x) { panel.style.transform = "translate3d(" + x.toFixed(2) + "%,0,0)"; }
  function run(from, to, dur, delay, ease, done) {
    cancelAnimationFrame(raf);
    var t0 = null;
    function f(ts) {
      if (t0 === null) t0 = ts + delay;
      var k = Math.max(0, Math.min(1, (ts - t0) / dur));
      draw(from + (to - from) * ease(k));
      if (k < 1) raf = requestAnimationFrame(f); else if (done) done();
    }
    raf = requestAnimationFrame(f);
  }
  function easeIn(t) { return t * t * (1.6 - 0.6 * t); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 2.4); }
  function enter() {
    clearTimeout(navT);
    root.classList.remove("leaving");
    if (!canAnim) { root.classList.add("done", "hero-in"); return; }
    var first = !root.classList.contains("seen");
    root.classList.remove("done", "brand-off");
    draw(0);
    try { sessionStorage.setItem("ct-seen", "1"); } catch (e) {}
    var delay = first ? 780 : 60;
    setTimeout(function () { root.classList.add("brand-off"); }, delay);
    setTimeout(function () { root.classList.add("hero-in"); }, delay + DUR * 0.35);
    run(0, 104, DUR, delay, easeIn, function () { if (!root.classList.contains("leaving")) root.classList.add("done"); });
  }
  if (document.readyState !== "loading") enter(); else document.addEventListener("DOMContentLoaded", enter);
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) { root.classList.add("seen"); root.classList.remove("hero-in"); closeMenu(true); enter(); }
  });
  function go(href) {
    if (!canAnim) { location.href = href; return; }
    root.classList.remove("done", "brand-off");
    root.classList.add("leaving", "seen");
    var went = false, leave = function () { if (!went) { went = true; location.href = href; } };
    draw(-104);
    run(-104, 0, 520, 0, easeOut, leave);
    navT = setTimeout(leave, 900); // sekme arka plandaysa bile geçiş takılmaz
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
    var href = a.getAttribute("href");
    if (href.charAt(0) === "#") {               // aynı sayfada bölüm
      var tt = href.length > 1 ? document.getElementById(href.slice(1)) : null;
      if (href === "#top" || tt) {
        e.preventDefault(); closeMenu(true);
        if (tt) tt.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }
      return;
    }
    if (!/^[\w-]+\.html(\?[^#]*)?(#.*)?$/.test(href)) return; // tel:, mailto:, http hariç
    var page = href.split(/[?#]/)[0];
    if (page === here && href.indexOf("?") < 0) {
      e.preventDefault();
      closeMenu(true);
      var hash = href.split("#")[1];
      var t = hash ? document.getElementById(hash) : null;
      if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      return;
    }
    e.preventDefault();
    closeMenu(true);
    go(href);
  });

  /* ---------- 3. Mobil menü (alttan panel) + arka sayfa kilidi ---------- */
  var lockY = 0, isOpen = false, hideTimer = null;
  function lockScroll() {
    lockY = window.scrollY || window.pageYOffset;
    body.style.position = "fixed"; body.style.top = -lockY + "px";
    body.style.left = "0"; body.style.right = "0"; body.style.width = "100%";
  }
  function unlockScroll() {
    body.style.position = ""; body.style.top = ""; body.style.left = ""; body.style.right = ""; body.style.width = "";
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, lockY);
    root.style.scrollBehavior = prev;
  }
  function openMenu() {
    if (isOpen || !sheet) return;
    isOpen = true;
    clearTimeout(hideTimer);
    sheet.hidden = false;
    lockScroll();
    void sheet.offsetHeight;
    root.classList.add("menu-open");
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Menüyü kapat");
    var firstLink = sheet.querySelector("a");
    if (firstLink) setTimeout(function () { firstLink.focus({ preventScroll: true }); }, 60);
  }
  function closeMenu(instant) {
    if (!isOpen || !sheet) return;
    isOpen = false;
    root.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Menüyü aç");
    unlockScroll();
    hideTimer = setTimeout(function () { if (!isOpen) sheet.hidden = true; }, instant ? 0 : 500);
    if (!instant) burger.focus({ preventScroll: true });
    onScroll();
  }
  if (burger && sheet) {
    burger.addEventListener("click", function () { isOpen ? closeMenu() : openMenu(); });
    if (scrim) scrim.addEventListener("click", function () { closeMenu(); });
    sheet.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (a && !/^[\w-]+\.html/.test(a.getAttribute("href")) && a.getAttribute("href").charAt(0) !== "#") closeMenu(true);
    });
    document.addEventListener("click", function (e) {
      if (isOpen && !sheet.contains(e.target) && !burger.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (!isOpen) return;
      if (e.key === "Escape") { e.preventDefault(); closeMenu(); }
      if (e.key === "Tab") {
        var f = [burger].concat([].slice.call(sheet.querySelectorAll("a,button")));
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    window.addEventListener("resize", function () { if (window.innerWidth >= 960 && isOpen) closeMenu(true); });
    document.addEventListener("touchmove", function (e) {
      if (isOpen && !sheet.contains(e.target)) e.preventDefault();
    }, { passive: false });
  }

  /* ---------- 4. Kaydırma: menü zemini, ilerleme, süreç çizgisi ---------- */
  var stepsWrap = document.querySelector(".steps-wrap");
  var stepsLine = document.querySelector(".steps-line i");
  var stepEls = [].slice.call(document.querySelectorAll(".step"));
  var solidAlways = !document.querySelector(".hero, .ph");
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    if (nav && !isOpen) nav.classList.toggle("solid", solidAlways || y > 30);
    if (bar) { var h = root.scrollHeight - vh; bar.style.transform = "scaleX(" + (h > 0 ? Math.min(y / h, 1) : 0) + ")"; }
    if (stepsWrap && stepsLine) {
      var r = stepsWrap.getBoundingClientRect();
      var wide = window.innerWidth >= 960;
      var p = Math.max(0, Math.min(1, (vh * (wide ? 0.85 : 0.6) - r.top) / (wide ? vh * 0.45 : r.height)));
      stepsLine.parentNode.style.setProperty("--p", reduce ? 1 : p.toFixed(3));
      stepEls.forEach(function (s, i) { s.classList.toggle("on", wide ? p >= i / 4 && p > 0 : s.getBoundingClientRect().top < vh * 0.6); });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  frame();

  /* ---------- 5. Mobil alt çubuk: açılış düğmesi görünmezken ve iletişim kartları ekranda değilken ---------- */
  var mbar = document.querySelector(".mbar");
  var mainCta = document.querySelector(".hero-cta, .ph .btn");
  var formEl = document.getElementById("randevu");
  if (mbar) {
    var setMbar = function (on) {
      root.classList.toggle("show-mbar", on);
      mbar.setAttribute("aria-hidden", on ? "false" : "true");
      [].forEach.call(mbar.querySelectorAll("a"), function (a) { a.tabIndex = on ? 0 : -1; });
    };
    if ("IntersectionObserver" in window && mainCta) {
      var ctaSeen = true, formSeen = false;
      var upd = function () { setMbar(!ctaSeen && !formSeen); };
      new IntersectionObserver(function (es) { ctaSeen = es[0].isIntersecting; upd(); }).observe(mainCta);
      if (formEl) new IntersectionObserver(function (es) { formSeen = es[0].isIntersecting; upd(); }, { threshold: 0.05 }).observe(formEl);
    } else setMbar(true);
  }

  /* ---------- 6. Çalışma saatleri (İstanbul saati): her gün 09:00-21:00 ---------- */
  try {
    var o = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
    var hr = Number(o.hour) % 24, open = hr >= 9 && hr < 21;
    document.querySelectorAll("[data-live]").forEach(function (el) {
      el.classList.toggle("closed", !open);
      el.querySelector("span").textContent = open ? "Şu an açığız, 21:00'e kadar" : hr < 9 ? "Bugün 09:00'da açılıyoruz" : "Yarın 09:00'da açılıyoruz";
    });
    document.querySelectorAll("[data-day]").forEach(function (li) { if (li.dataset.day === o.weekday) li.classList.add("today"); });
  } catch (e) {}
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- 7. Kaydırınca belirme (sıralı) ---------- */
  document.querySelectorAll(".rv").forEach(function (el) {
    var sibs = [].filter.call(el.parentElement.children, function (c) { return c.classList.contains("rv"); });
    var i = sibs.indexOf(el);
    if (i > 0 && !el.style.getPropertyValue("--d")) el.style.setProperty("--d", (Math.min(i, 6) * 0.08) + "s");
  });
  var targets = [].slice.call(document.querySelectorAll(".rv, .sec .split"));
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        (e.target._rv || []).forEach(function (t) { t.classList.add("in"); });
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    targets.forEach(function (el) {
      if (el.classList.contains("reveal-img")) {
        var box = el.parentElement;
        (box._rv = box._rv || []).push(el);
        io.observe(box);
      } else io.observe(el);
    });
  } else targets.forEach(function (el) { el.classList.add("in"); });

  /* ---------- 10. Harita: tıklayınca yüklenir ---------- */
  document.querySelectorAll(".map-load").forEach(function (b) {
    b.addEventListener("click", function () {
      var m = b.closest(".map");
      var f = document.createElement("iframe");
      f.src = m.dataset.map; f.title = "Çataltepe Motors konumu, Google Haritalar"; f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade"; f.allowFullscreen = true;
      m.appendChild(f); m.classList.add("loaded");
    });
  });

  /* ---------- 11. Galeri: süzgeç ve büyütme ---------- */
  var flts = [].slice.call(document.querySelectorAll(".flt"));
  var tiles = [].slice.call(document.querySelectorAll(".gi"));
  flts.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.dataset.f;
      flts.forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      tiles.forEach(function (t) { t.classList.toggle("hide", f !== "tumu" && t.dataset.cat !== f); t.classList.add("in"); });
    });
  });
  var lb = document.querySelector(".lb");
  if (lb && tiles.length) {
    var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("figcaption"), cur = 0, lastFocus = null, lbY = 0;
    var vis = function () { return tiles.filter(function (t) { return !t.classList.contains("hide"); }); };
    var show = function (i) {
      var v = vis(); cur = (i + v.length) % v.length;
      var t = v[cur];
      lbImg.src = t.getAttribute("href"); lbImg.alt = t.dataset.cap; lbCap.textContent = t.dataset.cap;
    };
    var openLb = function (t) {
      lastFocus = t; lb.hidden = false; show(vis().indexOf(t));
      lbY = window.scrollY; body.style.position = "fixed"; body.style.top = -lbY + "px"; body.style.left = "0"; body.style.right = "0"; body.style.width = "100%";
      lb.querySelector(".lb-x").focus();
    };
    var closeLb = function () {
      lb.hidden = true; lbImg.removeAttribute("src");
      body.style.position = ""; body.style.top = ""; body.style.left = ""; body.style.right = ""; body.style.width = "";
      root.style.scrollBehavior = "auto"; window.scrollTo(0, lbY); root.style.scrollBehavior = "";
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };
    tiles.forEach(function (t) { t.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); openLb(t); }); });
    lb.querySelector(".lb-x").addEventListener("click", closeLb);
    lb.querySelector(".lb-p").addEventListener("click", function () { show(cur - 1); });
    lb.querySelector(".lb-n").addEventListener("click", function () { show(cur + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowLeft") show(cur - 1);
      else if (e.key === "ArrowRight") show(cur + 1);
      else if (e.key === "Tab") {
        var f = [].slice.call(lb.querySelectorAll("button")), i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    var sx = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    });
  }


})();

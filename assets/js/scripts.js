/* ==========================================================================
   CONCEPT CONTACTS — Interactive Scripts
   Vanilla JS only. Sections: nav, network canvas, reveal-on-scroll,
   count-up numbers, ring/bar animation, scroll-linked timeline, accordion,
   pricing toggle.
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header scroll state + mobile nav ---------- */
  var header = document.getElementById("site-header");
  var navToggle = document.getElementById("nav-toggle");

  function onScrollHeader() {
    if (window.scrollY > 12) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();

  if (navToggle) {
    navToggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".main-nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        document.body.classList.remove("nav-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in-view"); });
  }

  /* ---------- Count-up numbers ---------- */
  var counters = document.querySelectorAll("[data-target]");
  function animateCounter(el) {
    var target = parseFloat(el.getAttribute("data-target")) || 0;
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduceMotion) {
      el.textContent = target.toLocaleString() + suffix;
      return;
    }
    var duration = 1400;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = Math.round(target * eased);
      el.textContent = value.toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window && counters.length) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  } else {
    counters.forEach(animateCounter);
  }

  /* ---------- Rings + bars in dashboard panel ---------- */
  var rings = document.querySelectorAll(".ring-value");
  var bars = document.querySelectorAll(".bar-fill");
  var dashboardPanel = document.querySelector(".dashboard-panel");

  function activateDashboard() {
    rings.forEach(function (ring) {
      var pct = parseFloat(ring.getAttribute("data-percent")) || 0;
      var circumference = 314; // 2 * PI * r(50), matches CSS dasharray
      var offset = circumference - (circumference * pct) / 100;
      ring.style.strokeDashoffset = reduceMotion ? offset : circumference;
      if (!reduceMotion) {
        requestAnimationFrame(function () {
          ring.style.strokeDashoffset = offset;
        });
      }
    });
    bars.forEach(function (bar) {
      var pct = bar.getAttribute("data-percent") || "0";
      requestAnimationFrame(function () {
        bar.style.width = pct + "%";
      });
    });
  }

  if (dashboardPanel && "IntersectionObserver" in window) {
    var dashObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          activateDashboard();
          dashObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    dashObserver.observe(dashboardPanel);
  } else if (dashboardPanel) {
    activateDashboard();
  }

  /* ---------- Scroll-linked timeline progress ---------- */
  var timeline = document.getElementById("timeline");
  var timelineFill = document.getElementById("timeline-fill");
  var timelineSteps = document.querySelectorAll(".timeline-step");
  var ticking = false;

  function updateTimeline() {
    if (!timeline) return;
    var rect = timeline.getBoundingClientRect();
    var vh = window.innerHeight;
    var startPoint = vh * 0.85;
    var endPoint = vh * 0.25;
    var total = rect.height + (startPoint - endPoint);
    var traveled = startPoint - rect.top;
    var progress = Math.min(Math.max(traveled / total, 0), 1);

    var isDesktop = window.innerWidth >= 1024;
    if (timelineFill) {
      if (isDesktop) timelineFill.style.width = (progress * 100) + "%";
      else timelineFill.style.height = (progress * 100) + "%";
    }
    var stepCount = timelineSteps.length || 1;
    timelineSteps.forEach(function (step, i) {
      var threshold = i / (stepCount - 1 || 1);
      if (progress >= threshold - 0.05) step.classList.add("active");
      else step.classList.remove("active");
    });
    ticking = false;
  }

  function requestTimelineUpdate() {
    if (!ticking) {
      requestAnimationFrame(updateTimeline);
      ticking = true;
    }
  }
  window.addEventListener("scroll", requestTimelineUpdate, { passive: true });
  window.addEventListener("resize", requestTimelineUpdate);
  updateTimeline();

  /* ---------- FAQ accordion ---------- */
  var triggers = document.querySelectorAll(".accordion-trigger");
  triggers.forEach(function (trigger) {
    var panel = trigger.nextElementSibling;
    trigger.addEventListener("click", function () {
      var expanded = trigger.getAttribute("aria-expanded") === "true";
      triggers.forEach(function (t) {
        t.setAttribute("aria-expanded", "false");
        t.nextElementSibling.style.maxHeight = null;
      });
      if (!expanded) {
        trigger.setAttribute("aria-expanded", "true");
        panel.style.maxHeight = panel.scrollHeight + "px";
      }
    });
  });

  /* ---------- Pricing monthly/annual toggle ---------- */
  var billingToggle = document.getElementById("billing-toggle");
  var priceEls = document.querySelectorAll(".price");
  if (billingToggle) {
    billingToggle.addEventListener("change", function () {
      var annual = billingToggle.checked;
      priceEls.forEach(function (el) {
        el.textContent = annual ? el.getAttribute("data-annual") : el.getAttribute("data-monthly");
      });
    });
  }

  /* ---------- Hero network canvas ---------- */
  var canvas = document.getElementById("network-canvas");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var nodes = [];
    var mouse = { x: null, y: null };
    var w, h, dpr;

    function resize() {
      var hero = document.getElementById("hero");
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.offsetWidth;
      h = hero.offsetHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildNodes();
    }

    function buildNodes() {
      var count = Math.max(24, Math.min(60, Math.floor((w * h) / 26000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.6 + 1
        });
      }
    }

    function step() {
      ctx.clearRect(0, 0, w, h);
      var linkDist = 130;

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;

        if (mouse.x !== null) {
          var mdx = n.x - mouse.x;
          var mdy = n.y - mouse.y;
          var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
          if (mdist < 150) {
            n.x += mdx / mdist * 0.6;
            n.y += mdy / mdist * 0.6;
          }
        }
      }

      for (var a = 0; a < nodes.length; a++) {
        for (var b = a + 1; b < nodes.length; b++) {
          var dx = nodes[a].x - nodes[b].x;
          var dy = nodes[a].y - nodes[b].y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < linkDist) {
            var alpha = 1 - dist / linkDist;
            ctx.strokeStyle = "rgba(31,94,26," + (alpha * 0.35) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(nodes[a].x, nodes[a].y);
            ctx.lineTo(nodes[b].x, nodes[b].y);
            ctx.stroke();
          }
        }
      }

      for (var j = 0; j < nodes.length; j++) {
        var node = nodes[j];
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(69,201,40,0.55)";
        ctx.fill();
      }

      if (!reduceMotion) requestAnimationFrame(step);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", function (e) {
      var rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    });
    window.addEventListener("mouseleave", function () {
      mouse.x = null; mouse.y = null;
    });

    resize();
    if (reduceMotion) {
      step(); // draw one static frame
    } else {
      step();
    }
  }
})();
/* MirenSwan — interactions (vanilla, no dependencies) */
(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const hasIO = "IntersectionObserver" in window;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const motionOn = () => root.classList.contains("motion-on");

  function syncMotionClass() {
    root.classList.toggle("motion-on", !reduceMotion.matches && hasIO);
  }

  function restartClass(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* ---------- Header state + mobile menu ---------- */

  const header = $(".site-header");
  const navToggle = $(".nav-toggle");
  const navMenu = $("#nav-menu");
  const navClose = navMenu ? $(".nav-close", navMenu) : null;
  const navProgress = $("[data-nav-progress]");
  let menuOpen = false;

  function syncHeader() {
    if (!header) return;
    header.classList.toggle("is-stuck", window.scrollY > 24 || menuOpen);
  }

  function updateNavProgress() {
    if (!navProgress) return;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const p = docH > 0 ? clamp(window.scrollY / docH, 0, 1) : 0;
    navProgress.style.transform = `scaleX(${p.toFixed(4)})`;
  }

  function setMenu(open) {
    menuOpen = open;
    header.classList.toggle("menu-open", open);
    navMenu.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    syncHeader();
    if (open && navClose) window.setTimeout(() => navClose.focus(), 60);
  }

  if (header && navToggle && navMenu) {
    navToggle.addEventListener("click", () => setMenu(!menuOpen));
    if (navClose) navClose.addEventListener("click", () => { setMenu(false); navToggle.focus(); });
    $$("a", navMenu).forEach((link) => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuOpen) {
        setMenu(false);
        navToggle.focus();
        return;
      }
      if (event.key !== "Tab" || !menuOpen) return;
      const focusable = $$("a[href], button:not([disabled])", navMenu).filter((el) => el.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    document.addEventListener("pointerdown", (event) => {
      if (menuOpen && !header.contains(event.target) && !navMenu.contains(event.target)) setMenu(false);
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth >= 1024 && menuOpen) setMenu(false);
    });
  }

  /* ---------- Word splitting for masked entrances ---------- */

  function splitMask(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let index = 0;
    nodes.forEach((node) => {
      if (!node.nodeValue.trim()) return;
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (!part.trim()) {
          frag.append(document.createTextNode(" "));
          return;
        }
        const w = document.createElement("span");
        w.className = "w";
        const inner = document.createElement("span");
        inner.className = "w__i";
        inner.style.setProperty("--w", String(index++));
        inner.textContent = part;
        w.append(inner);
        frag.append(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  const splitEls = $$("[data-split]");
  splitEls.forEach((el) => splitMask(el));
  const heroTitle = $(".hero-title");
  if (heroTitle) {
    if (!motionOn()) heroTitle.classList.add("is-in");
    else requestAnimationFrame(() => requestAnimationFrame(() => heroTitle.classList.add("is-in")));
  }

  const statement = $("[data-statement]");
  let statementWords = [];

  function splitStatement() {
    if (!statement) return;
    const walker = document.createTreeWalker(statement, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!node.nodeValue.trim()) return;
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (!part.trim()) {
          frag.append(document.createTextNode(" "));
          return;
        }
        const w = document.createElement("span");
        w.className = "word";
        w.textContent = part;
        frag.append(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    statementWords = $$(".word", statement);
  }
  splitStatement();

  /* ---------- Scroll reveals ---------- */

  const revealEls = $$("[data-reveal], [data-card]");

  function showAllReveals() {
    revealEls.forEach((el) => el.classList.add("is-in"));
    splitEls.forEach((el) => el.classList.add("is-in"));
    statementWords.forEach((w) => w.classList.add("is-lit"));
  }

  if (!hasIO || !motionOn()) {
    showAllReveals();
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Count-up facts ---------- */

  const counters = $$("[data-count]");

  function counterFinal(el) {
    const pad = Number(el.dataset.pad) || 0;
    el.textContent = String(Number(el.dataset.count) || 0).padStart(pad, "0");
  }

  function animateCounter(el) {
    const target = Number(el.dataset.count) || 0;
    const pad = Number(el.dataset.pad) || 0;
    const duration = 1400;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      el.textContent = String(Math.round(target * easeOutCubic(p))).padStart(pad, "0");
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (counters.length) {
    if (!hasIO || !motionOn()) counters.forEach(counterFinal);
    else {
      const counterObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              counterObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.6 }
      );
      counters.forEach((el) => counterObserver.observe(el));
    }
  }

  /* ---------- Scroll spy for nav ---------- */

  const navLinks = $$(".nav-link, .nav-menu-link");
  const spySections = navLinks
    .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
    .filter(Boolean);

  function updateScrollSpy() {
    if (!spySections.length) return;
    const line = window.innerHeight * 0.45;
    let activeId = null;

    spySections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= line && rect.bottom > line) activeId = section.id;
    });

    navLinks.forEach((link) => {
      if (activeId && link.getAttribute("href") === `#${activeId}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  /* ---------- Hero: pointer parallax + scroll fade ---------- */

  const hero = $(".hero");

  if (hero && finePointer.matches) {
    let raf = null;
    let tx = 0;
    let ty = 0;

    const apply = () => {
      raf = null;
      hero.style.setProperty("--px", tx.toFixed(3));
      hero.style.setProperty("--py", ty.toFixed(3));
    };

    hero.addEventListener("pointermove", (event) => {
      if (!motionOn()) return;
      const rect = hero.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
      if (!raf) raf = requestAnimationFrame(apply);
    });

    hero.addEventListener("pointerleave", () => {
      tx = 0;
      ty = 0;
      if (!raf) raf = requestAnimationFrame(apply);
    });
  }

  function syncHero() {
    if (!hero) return;
    if (!motionOn()) {
      hero.style.removeProperty("--hero-p");
      return;
    }
    const h = hero.offsetHeight || window.innerHeight;
    const p = clamp(window.scrollY / Math.max(h * 0.82, 1), 0, 1);
    hero.style.setProperty("--hero-p", p.toFixed(4));
  }

  /* ---------- Hero: swan expressions + synced thought bubbles ---------- */

  const swanBubble = $("[data-swan-bubble]");
  const swanBubbleText = swanBubble ? $(".bubble-text", swanBubble) : null;
  const heroSwanBtn = $("[data-hero-swan-btn]");
  const heroSwanImg = $("[data-hero-swan-img]");
  const heroMoods = [
    { src: "assets/swan.png", blink: "assets/swan-blink.png", text: "A beautiful idea deserves a little magic." },
    { src: "assets/swan-curious.png", blink: null, text: "Hello, I’m Mira. I’ll guide you from here." },
    { src: "assets/swan-happy.png", blink: null, text: "Follow the current. It knows the way." },
    { src: "assets/swan-wink.png", blink: null, text: "Ready to build something calm and lasting?" },
  ];

  // Preload expression images so clicks switch instantaneously
  heroMoods.forEach((m) => {
    const img = new Image();
    img.src = m.src;
    if (m.blink) {
      const b = new Image();
      b.src = m.blink;
    }
  });

  let heroMoodIdx = 0;
  let heroVisible = true;
  let typer = null;
  let heroBlinkTimer = null;

  function applyHeroMood(idx, { animate = false } = {}) {
    heroMoodIdx = ((idx % heroMoods.length) + heroMoods.length) % heroMoods.length;
    const mood = heroMoods[heroMoodIdx];
    if (heroSwanImg) heroSwanImg.setAttribute("src", mood.src);
    if (swanBubble && swanBubbleText) {
      swanBubble.classList.remove("is-typing");
      swanBubbleText.textContent = mood.text;
      if (animate && motionOn()) restartClass(swanBubble, "is-pop");
    }
    if (heroSwanBtn && animate && motionOn()) {
      restartClass(heroSwanBtn, "is-hopping");
    }
  }

  // Gentle natural blink only while Mira is in her default calm expression
  function scheduleHeroBlink() {
    clearTimeout(heroBlinkTimer);
    heroBlinkTimer = window.setTimeout(() => {
      const mood = heroMoods[heroMoodIdx];
      if (motionOn() && heroVisible && heroSwanImg && mood.blink && heroSwanImg.getAttribute("src") === mood.src) {
        heroSwanImg.setAttribute("src", mood.blink);
        window.setTimeout(() => {
          if (heroMoods[heroMoodIdx] === mood && heroSwanImg) {
            heroSwanImg.setAttribute("src", mood.src);
          }
        }, 145);
      }
      scheduleHeroBlink();
    }, 3000 + Math.random() * 3200);
  }
  scheduleHeroBlink();

  function runTyping(startDelay = 700) {
    clearTimeout(typer);
    if (!swanBubble || !swanBubbleText) return;
    if (!motionOn()) {
      applyHeroMood(heroMoodIdx, { animate: false });
      return;
    }
    let ch = 0;
    let phase = "wait";
    const step = () => {
      if (!motionOn()) return;
      if (!heroVisible) {
        typer = setTimeout(step, 320);
        return;
      }
      const mood = heroMoods[heroMoodIdx];
      const full = mood.text;
      if (phase === "wait") {
        swanBubble.classList.add("is-typing");
        phase = "type";
        typer = setTimeout(step, 650);
        return;
      }
      swanBubble.classList.remove("is-typing");
      if (phase === "type") {
        ch += 1;
        swanBubbleText.textContent = full.slice(0, ch);
        if (ch >= full.length) {
          phase = "hold";
          typer = setTimeout(step, 3200);
        } else {
          typer = setTimeout(step, 40);
        }
      } else if (phase === "hold") {
        phase = "delete";
        typer = setTimeout(step, 0);
      } else {
        ch -= 1;
        swanBubbleText.textContent = full.slice(0, ch);
        if (ch <= 0) {
          heroMoodIdx = (heroMoodIdx + 1) % heroMoods.length;
          if (heroSwanImg) heroSwanImg.setAttribute("src", heroMoods[heroMoodIdx].src);
          if (heroSwanBtn && motionOn()) restartClass(heroSwanBtn, "is-hopping");
          phase = "wait";
          typer = setTimeout(step, 260);
        } else {
          typer = setTimeout(step, 20);
        }
      }
    };
    typer = setTimeout(step, startDelay);
  }

  function nextHeroExpression() {
    clearTimeout(typer);
    applyHeroMood(heroMoodIdx + 1, { animate: true });
    // Resume gentle auto-cycle after giving the user time to enjoy the clicked expression
    if (motionOn()) {
      typer = setTimeout(() => {
        heroMoodIdx = (heroMoodIdx + 1) % heroMoods.length;
        if (heroSwanImg) heroSwanImg.setAttribute("src", heroMoods[heroMoodIdx].src);
        runTyping(0);
      }, 9000);
    }
  }

  if (heroSwanBtn) heroSwanBtn.addEventListener("click", nextHeroExpression);
  if (swanBubble) swanBubble.addEventListener("click", nextHeroExpression);

  if (hero && heroVisible && hasIO) {
    const heroObserver = new IntersectionObserver(
      (entries) => {
        heroVisible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.12 }
    );
    heroObserver.observe(hero);
  }
  runTyping();

  /* ---------- Work: sticky stack pointer tilt ---------- */

  const tiltHosts = $$("[data-tilt]");

  function resetTilt() {
    tiltHosts.forEach((host) => {
      host.style.removeProperty("--rx");
      host.style.removeProperty("--ry");
    });
  }

  tiltHosts.forEach((host) => {
    const hostEl = host;
    const btn = hostEl.closest(".work-btn");
    if (!btn) return;
    btn.addEventListener("pointermove", (event) => {
      if (!motionOn() || !finePointer.matches) return;
      const rect = hostEl.getBoundingClientRect();
      const dx = clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
      const dy = clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
      hostEl.style.setProperty("--ry", (dx * 10).toFixed(2) + "deg");
      hostEl.style.setProperty("--rx", (-dy * 7).toFixed(2) + "deg");
    });
    btn.addEventListener("pointerleave", () => {
      hostEl.style.removeProperty("--rx");
      hostEl.style.removeProperty("--ry");
    });
  });

  /* ---------- Approach: pinned horizontal process + swan lane ---------- */

  const approach = $(".approach");
  const processPin = $(".process-pin");
  const processSticky = $(".process-sticky");
  const processViewport = $("[data-process-viewport]");
  const processTrack = $("[data-process-track]");
  const processHead = $(".process-head");
  const processCards = $$(".process-card", processTrack || document);
  const processLabels = processCards.map((card) => card.dataset.label || "");
  const laneBuoys = $$(".lane-buoy", processTrack ? processTrack.closest(".process-sticky") : document);
  const swimmer = $("[data-swimmer]");
  const laneBubble = $(".lane-bubble");
  const laneNum = $("[data-lane-num]");
  const laneText = $("[data-lane-text]");
  const progressBar = $("[data-process-progress]");

  let procPinned = false;
  let procMaxX = 0;
  let procActive = -1;

  function setProcActive(active) {
    if (active < 0 || active >= processCards.length) return;
    processCards.forEach((card, i) => {
      card.classList.toggle("is-current", i === active);
      card.classList.toggle("is-reached", i <= active);
    });
    laneBuoys.forEach((buoy, i) => {
      buoy.classList.toggle("is-reached", i <= active);
      buoy.classList.toggle("is-current", i === active);
    });
    if (laneNum) laneNum.textContent = String(active + 1).padStart(2, "0");
    if (laneText) laneText.textContent = processLabels[active] || "";
    if (active !== procActive) {
      procActive = active;
      if (procPinned) restartClass(laneBubble, "is-pop");
    }
  }

  function resetProcess() {
    procPinned = false;
    procActive = -1;
    if (approach) approach.classList.remove("is-pinned");
    if (processPin) processPin.style.height = "";
    if (processTrack) processTrack.style.transform = "";
    processCards.forEach((card) => card.classList.remove("is-current", "is-reached"));
    laneBuoys.forEach((buoy) => buoy.classList.remove("is-current", "is-reached"));
    if (swimmer) {
      swimmer.style.setProperty("--progress", "0");
      swimmer.style.setProperty("--wave-y", "0px");
      swimmer.style.setProperty("--wave-tilt", "0deg");
    }
    if (progressBar) progressBar.style.transform = "scaleX(0)";
  }

  function updateProcessLoose() {
    if (!processCards.length) return;
    const line = window.innerHeight * 0.58;
    let current = 0;
    let best = Infinity;
    processCards.forEach((card, i) => {
      const rect = card.getBoundingClientRect();
      const d = Math.abs((rect.top + rect.bottom) / 2 - line);
      if (d < best) {
        best = d;
        current = i;
      }
    });
    setProcActive(current);
    if (window.matchMedia("(max-width: 767px)").matches && approach) {
      const rect = approach.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight * 0.45);
      const travel = clamp((window.innerHeight * 0.55 - rect.top) / span, 0, 1);
      if (swimmer) {
        const phase = travel * Math.PI * 2 * 3;
        const waveY = -Math.sin(phase) * 5;
        const waveTilt = -Math.cos(phase) * 6;
        swimmer.style.setProperty("--progress", travel.toFixed(4));
        swimmer.style.setProperty("--wave-y", waveY.toFixed(2) + "px");
        swimmer.style.setProperty("--wave-tilt", waveTilt.toFixed(2) + "deg");
      }
      if (progressBar) progressBar.style.transform = `scaleX(${travel.toFixed(4)})`;
    }
  }

  function updateProcess() {
    if (!processPin || !processTrack || !processViewport) return;
    if (!procPinned) {
      updateProcessLoose();
      return;
    }
    const pinTop = processPin.getBoundingClientRect().top + window.scrollY;
    const travel = clamp((window.scrollY - pinTop) / Math.max(procMaxX, 1), 0, 1);
    processTrack.style.transform = `translate3d(${(-travel * procMaxX).toFixed(2)}px, 0, 0)`;
    setProcActive(Math.round(travel * (processCards.length - 1)));
    if (swimmer) {
      const phase = travel * Math.PI * 2 * 4;
      const waveY = -Math.sin(phase) * 8;
      const waveTilt = -Math.cos(phase) * 8;
      swimmer.style.setProperty("--progress", travel.toFixed(4));
      swimmer.style.setProperty("--wave-y", waveY.toFixed(2) + "px");
      swimmer.style.setProperty("--wave-tilt", waveTilt.toFixed(2) + "deg");
    }
    if (progressBar) progressBar.style.transform = `scaleX(${travel.toFixed(4)})`;
  }

  function layoutProcess() {
    if (!approach || !processPin || !processSticky || !processTrack || !processViewport) return;
    const shouldPin = motionOn() && window.innerWidth >= 960;
    if (!shouldPin) {
      if (procPinned || processPin.style.height) resetProcess();
      updateProcessLoose();
      return;
    }
    if (!procPinned) resetProcess();
    approach.classList.add("is-pinned");
    procPinned = true;
    const gutterPx = processHead ? parseFloat(getComputedStyle(processHead).paddingLeft) || 20 : 20;
    const maxX = Math.max(0, processTrack.scrollWidth - processViewport.clientWidth + gutterPx);
    procMaxX = maxX;
    processPin.style.height = `${Math.round(processSticky.offsetHeight + maxX + 160)}px`;
    updateProcess();
  }

  /* ---------- Footer: giant wordmark, swan + bubble, wave ---------- */

  const giant = $("[data-footer-giant]");
  const letters = giant ? $$(".gl", giant) : [];
  const footerSwan = $("[data-footer-swan]");
  const footerBody = footerSwan ? $("[data-footer-body]", footerSwan) : null;
  const footerBubble = $("[data-footer-bubble]");
  const footerBodyOpenSrc = "assets/swan-excited-body.png";
  const footerBodyWinkSrc = "assets/swan-excited-body-wink.png";
  const footerWingSrc = "assets/swan-excited-wing.png";
  const footerLines = ["Glide back soon!", "Oh! You found me.", "Round the lake again?", "You are good at this.", "Race you to the top?"];
  const footerSpots = [0.38, 0.46, 0.54, 0.62, 0.7];
  let footerSpot = 3;
  let footerLine = 0;
  let swanBusy = false;
  let footerGreetDelayTimer = null;
  let footerWinkStartTimer = null;
  let footerWinkEndTimer = null;
  let footerWaveEndTimer = null;

  if (footerSwan) {
    [footerBodyOpenSrc, footerBodyWinkSrc, footerWingSrc].forEach((src) => {
      const preload = new Image();
      preload.src = src;
    });
  }

  function resetFooterGreet() {
    window.clearTimeout(footerGreetDelayTimer);
    window.clearTimeout(footerWinkStartTimer);
    window.clearTimeout(footerWinkEndTimer);
    window.clearTimeout(footerWaveEndTimer);
    if (footerSwan) footerSwan.classList.remove("is-waving");
    if (footerBody) footerBody.src = footerBodyOpenSrc;
  }

  function playFooterGreet(delay = 360) {
    if (!footerSwan) return;
    resetFooterGreet();
    if (!motionOn()) return;
    footerGreetDelayTimer = window.setTimeout(() => {
      restartClass(footerSwan, "is-waving");
      footerWaveEndTimer = window.setTimeout(() => {
        footerSwan.classList.remove("is-waving");
      }, 1180);
      if (footerBody) {
        footerWinkStartTimer = window.setTimeout(() => {
          footerBody.src = footerBodyWinkSrc;
          footerWinkEndTimer = window.setTimeout(() => {
            footerBody.src = footerBodyOpenSrc;
          }, 520);
        }, 180);
      }
    }, delay);
  }

  if (giant) {
    if (!hasIO || !motionOn()) giant.classList.add("is-in");
    else {
      const giantObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              giant.classList.add("is-in");
              playFooterGreet(420);
              giantObserver.disconnect();
            }
          });
        },
        { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
      );
      giantObserver.observe(giant);
    }
  }

  function placeFooterSwan() {
    if (!giant || !footerSwan) return;
    const gw = giant.clientWidth || 1;
    const sw = footerSwan.offsetWidth || 120;
    const margin = Math.min(110, gw / 2);
    const center = clamp(gw * footerSpots[footerSpot], margin, gw - margin);
    footerSwan.style.left = `${Math.round(clamp(center - sw / 2, 8, Math.max(8, gw - sw - 8)))}px`;
  }

  function syncFooter() {
    if (!giant) return;
    if (!motionOn()) {
      letters.forEach((letter) => letter.style.removeProperty("transform"));
      return;
    }
    const rect = giant.getBoundingClientRect();
    const raw = clamp((window.innerHeight - rect.top) / Math.max(1, rect.height), 0, 1);
    const spread = 0.055;
    const total = spread * (letters.length - 1);
    letters.forEach((letter, i) => {
      const p = clamp((raw - i * spread) / Math.max(1 - total, 0.01), 0, 1);
      const y = (1 - easeOutCubic(p)) * 118;
      letter.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0)`;
    });
  }

  if (footerSwan) {
    footerSwan.addEventListener("click", () => {
      if (swanBusy) return;
      swanBusy = true;
      const animated = motionOn();
      resetFooterGreet();
      if (animated) footerSwan.classList.add("is-ducking");
      window.setTimeout(
        () => {
          footerLine = (footerLine + 1) % footerLines.length;
          if (footerBubble) footerBubble.textContent = footerLines[footerLine];
          const step = 1 + Math.floor(Math.random() * (footerSpots.length - 1));
          footerSpot = (footerSpot + step) % footerSpots.length;
          placeFooterSwan();
          footerSwan.classList.remove("is-ducking");
          restartClass(footerBubble, "is-pop");
          playFooterGreet(360);
          window.setTimeout(() => {
            swanBusy = false;
          }, 480);
        },
        animated ? 330 : 0
      );
    });
  }

  /* ---------- Swan guide: always-on 3D companion ---------- */

  const pal = $("[data-swan-pal]");
  const palBtn = $("[data-swan-pal-btn]");
  const palBubble = $("[data-pal-bubble]");
  const palProgress = $("[data-pal-progress]");
  const palTop = $("[data-pal-top]");
  const heroStage = $(".hero-stage");
  const palR = palProgress ? palProgress.r.baseVal.value : 46;
  const palC = 2 * Math.PI * palR;

  if (palProgress) {
    palProgress.style.strokeDasharray = palC.toFixed(2);
    palProgress.style.strokeDashoffset = palC.toFixed(2);
  }

  const palLines = {
    hero: "Hello! I am Mira, your swan guide. Click me!",
    approach: "Grace in form. Rigour in function.",
    services: "Six connected disciplines, one accountable team.",
    work: "Five demonstration concepts. Open any card to look inside.",
    why: "Four principles guide everything we build.",
    technology: "Modern tools chosen to fit the problem.",
    process: "Follow me along the water. Four calm stages.",
    audience: "From early MVPs to established platforms.",
    testimonials: "Real client stories only — honest, always.",
    insights: "Perspectives on design, software and AI.",
    faq: "Clear answers before we begin.",
    contact: "Tell us about your project below.",
    footer: "You found my lake! Click me again.",
  };
  const palFun = [
    "Honk! That tickles.",
    "I am made of clay and good lighting.",
    "Now, where shall we glide next?",
    "Calm on the surface. Busy underneath.",
    "I will keep an eye on the scroll for you.",
  ];
  let palFunIdx = 0;
  let palTimer = null;
  let palPinned = false;

  function palSay(text, opts = {}) {
    if (!palBubble || !text) return;
    palBubble.textContent = text;
    palBubble.classList.add("is-show");
    if (opts.pop && motionOn()) restartClass(palBubble, "is-pop");
    clearTimeout(palTimer);
    if (!palPinned) {
      palTimer = setTimeout(() => palBubble.classList.remove("is-show"), opts.stay || 6200);
    }
  }

  if (pal && hasIO) {
    const palObserver = new IntersectionObserver(
      (entries) => {
        if (window.matchMedia("(max-width: 767px)").matches) return;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const key = el.id || (el.classList.contains("site-footer") ? "footer" : "");
          const line = palLines[key];
          if (line && palBubble && palBubble.textContent !== line) palSay(line, { pop: true });
        });
      },
      { rootMargin: "-42% 0px -50% 0px", threshold: 0 }
    );
    ["hero", "approach", "services", "work", "why", "technology", "process", "audience", "testimonials", "insights", "faq", "contact"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) palObserver.observe(el);
    });
    const footerEl = $(".site-footer");
    if (footerEl) palObserver.observe(footerEl);
  }

  if (palBtn) {
    palBtn.addEventListener("click", () => {
      palSay(palFun[palFunIdx % palFun.length], { pop: true });
      palFunIdx = (palFunIdx + 1) % palFun.length;
      if (pal && motionOn()) restartClass(pal, "is-hopping");
    });
    const pinBubble = () => {
      palPinned = true;
      clearTimeout(palTimer);
      if (palBubble) palBubble.classList.add("is-show");
    };
    const unpinBubble = () => {
      palPinned = false;
      clearTimeout(palTimer);
      palTimer = setTimeout(() => {
        if (palBubble) palBubble.classList.remove("is-show");
      }, 1500);
    };
    palBtn.addEventListener("pointerenter", pinBubble);
    palBtn.addEventListener("pointerleave", unpinBubble);
    palBtn.addEventListener("focus", pinBubble);
    palBtn.addEventListener("blur", unpinBubble);
  }

  if (palTop) {
    palTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: motionOn() ? "smooth" : "auto" });
      const brand = $(".site-header .brand");
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  function syncPal() {
    if (!pal) return;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docH > 0 ? clamp(window.scrollY / docH, 0, 1) : 0;
    if (palProgress) palProgress.style.strokeDashoffset = (palC * (1 - progress)).toFixed(2);
    const showTop = window.scrollY > window.innerHeight * 0.6;
    if (palTop) {
      palTop.classList.toggle("is-show", showTop);
      palTop.tabIndex = showTop ? 0 : -1;
    }
    if (giant && window.matchMedia("(max-width: 767px)").matches) {
      const hideInFooter = giant.getBoundingClientRect().top < window.innerHeight - 24;
      pal.classList.toggle("is-hidden-mobile", hideInFooter);
      if (hideInFooter && palBubble) palBubble.classList.remove("is-show");
    } else {
      pal.classList.remove("is-hidden-mobile");
    }
  }

  /* Blinking eyes */
  $$("img[data-blink]").forEach((img) => {
    const normal = img.getAttribute("src");
    const closed = img.dataset.blink;
    const go = () => {
      if (motionOn() && img.getAttribute("src") !== closed) {
        img.setAttribute("src", closed);
        window.setTimeout(() => img.setAttribute("src", normal), 140);
      }
      window.setTimeout(go, 2800 + Math.random() * 3400);
    };
    window.setTimeout(go, 1600 + Math.random() * 2600);
  });


  /* ---------- Magnetic buttons ---------- */

  $$("[data-magnetic]").forEach((btn) => {
    btn.addEventListener("pointermove", (event) => {
      if (!motionOn() || !finePointer.matches) return;
      const rect = btn.getBoundingClientRect();
      const dx = clamp((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2), -1, 1);
      const dy = clamp((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2), -1, 1);
      btn.style.setProperty("--mag-x", (dx * 6).toFixed(1) + "px");
      btn.style.setProperty("--mag-y", (dy * 4).toFixed(1) + "px");
    });
    btn.addEventListener("pointerleave", () => {
      btn.style.removeProperty("--mag-x");
      btn.style.removeProperty("--mag-y");
    });
  });

  /* ---------- Service Flow: accordion + peeking-swan whiteboard ---------- */

  const serviceFlow = $("[data-service-flow]");
  const sflowItems = serviceFlow ? $$("[data-sflow-item]", serviceFlow) : [];
  const sflowVisuals = serviceFlow ? $$("[data-sflow-visual]", serviceFlow) : [];
  const sflowChipsWrap = serviceFlow ? $("[data-sflow-chips]", serviceFlow) : null;
  const sboardMascot = serviceFlow ? $("[data-sboard-mascot]", serviceFlow) : null;
  const sboardSwanImg = serviceFlow ? $("[data-sboard-swan]", serviceFlow) : null;
  const sboardBubble = serviceFlow ? $("[data-sboard-bubble]", serviceFlow) : null;
  const sflowActiveName = serviceFlow ? $("[data-sflow-active-name]", serviceFlow) : null;
  const peekSwanExprs = [
    "assets/swan-peek.png",
    "assets/swan-peek-wink.png",
    "assets/swan-peek-happy.png",
    "assets/swan-peek-curious.png",
  ];
  peekSwanExprs.forEach((src) => { const i = new Image(); i.src = src; });
  let activeServiceIndex = 0;
  let serviceManualScrollY = null;

  function openService(index, opts = {}) {
    if (!sflowItems.length) return;
    const clamped = clamp(index, 0, sflowItems.length - 1);
    const changed = clamped !== activeServiceIndex;
    if (!changed && (opts.fromHover || opts.fromScroll)) return;
    activeServiceIndex = clamped;

    const activeItem = sflowItems[clamped];
    const key = activeItem.dataset.serviceKey || "";
    const title = activeItem.dataset.serviceTitle || "";
    const quip = activeItem.dataset.quip || "";
    const swanSrc = activeItem.dataset.swan || "assets/swan-peek.png";
    const chips = (activeItem.dataset.chips || "").split("|").filter(Boolean);

    sflowItems.forEach((item, i) => {
      const open = i === clamped;
      item.classList.toggle("is-open", open);
      const btn = $(".sflow-trigger", item);
      if (btn) btn.setAttribute("aria-expanded", String(open));
    });

    sflowVisuals.forEach((vis) => {
      const match = vis.dataset.sflowVisual === key;
      if (match) {
        vis.classList.remove("is-active");
        void vis.offsetWidth;
        vis.classList.add("is-active");
      } else {
        vis.classList.remove("is-active");
      }
    });

    if (sflowChipsWrap && chips.length) {
      const tags = $$(".sboard-tag", sflowChipsWrap);
      tags.forEach((tag, i) => {
        if (chips[i]) tag.textContent = chips[i];
      });
      if (changed && motionOn()) restartClass(sflowChipsWrap, "is-swapping");
    }

    if (sboardSwanImg) sboardSwanImg.setAttribute("src", swanSrc);
    if (sboardBubble && quip) {
      sboardBubble.textContent = quip;
      if (changed && motionOn()) restartClass(sboardBubble, "is-pop");
    }
    if (sboardMascot && changed && motionOn()) {
      restartClass(sboardMascot, "is-nodding");
    }
    if (sflowActiveName) sflowActiveName.textContent = title;
  }

  if (sboardSwanImg) {
    sboardSwanImg.style.pointerEvents = "auto";
    sboardSwanImg.style.cursor = "pointer";
    sboardSwanImg.addEventListener("click", () => {
      const cur = peekSwanExprs.indexOf(sboardSwanImg.getAttribute("src"));
      const next = peekSwanExprs[(cur + 1) % peekSwanExprs.length];
      sboardSwanImg.setAttribute("src", next);
      if (sboardMascot && motionOn()) restartClass(sboardMascot, "is-nodding");
    });
  }

  sflowItems.forEach((item, index) => {
    const trigger = $(".sflow-trigger", item);
    if (trigger) {
      trigger.addEventListener("click", () => {
        serviceManualScrollY = window.scrollY;
        openService(index);
      });
    }
    item.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      serviceManualScrollY = window.scrollY;
      openService(index, { fromHover: true });
    });
  });

  function syncServicesOnScroll() {
    if (!serviceFlow || !sflowItems.length || window.innerWidth < 960) return;
    if (serviceManualScrollY !== null) {
      if (Math.abs(window.scrollY - serviceManualScrollY) < 28) return;
      serviceManualScrollY = null;
    }
    const rect = serviceFlow.getBoundingClientRect();
    if (rect.top > window.innerHeight * 0.65 || rect.bottom < window.innerHeight * 0.2) return;
    const startY = window.innerHeight * 0.45;
    const endY = window.innerHeight * 0.72;
    const span = Math.max(1, rect.height - (endY - startY));
    const progress = clamp((startY - rect.top) / span, 0, 0.9999);
    const idx = Math.floor(progress * sflowItems.length);
    if (idx !== activeServiceIndex) {
      openService(idx, { fromScroll: true });
    }
  }

  $$("[data-open-service]").forEach((link) => {
    link.addEventListener("click", () => {
      const idx = Number(link.dataset.openService);
      if (!Number.isNaN(idx)) openService(idx);
    });
  });

  $$("[data-prefill-service]").forEach((link) => {
    link.addEventListener("click", () => {
      const select = $("#f-need");
      const val = link.dataset.prefillService;
      if (select && val) {
        select.value = val;
        select.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  });

  /* ---------- FAQ Accordion ---------- */

  const faqAccordion = $("[data-faq-accordion]");
  if (faqAccordion) {
    const faqItems = $$(".faq-item", faqAccordion);
    faqItems.forEach((item) => {
      const btn = $(".faq-trigger", item);
      if (!btn) return;
      btn.addEventListener("click", () => {
        const willOpen = !item.classList.contains("is-open");
        faqItems.forEach((other) => {
          const open = other === item && willOpen;
          other.classList.toggle("is-open", open);
          const otherBtn = $(".faq-trigger", other);
          if (otherBtn) otherBtn.setAttribute("aria-expanded", String(open));
        });
      });
    });
  }

  /* ---------- Insights toggle + Article Reader Dialog ---------- */

  const toggleInsightsBtn = $("[data-toggle-insights]");
  const insightsMore = $("#insights-more");
  if (toggleInsightsBtn && insightsMore) {
    toggleInsightsBtn.addEventListener("click", () => {
      const expanded = insightsMore.hidden;
      insightsMore.hidden = !expanded;
      toggleInsightsBtn.setAttribute("aria-expanded", String(expanded));
      toggleInsightsBtn.textContent = expanded ? "Show fewer insights" : "View all 7 insights";
    });
  }

  const articlesData = {
    "what-makes-a-business-website-effective": {
      meta: "Web Strategy · 5 min read",
      title: "What makes a business website effective?",
      intro: "A business website has one job: help the right person understand what you do and decide what to do next. Beauty helps. Clarity decides.",
      blocks: [
        { type: "h4", text: "Start with the decision, not the design" },
        { type: "p", text: "Before choosing a layout, name the action you want a visitor to take. It might be booking a call, requesting a quote, buying a product or downloading a guide. When that decision is clear, every section has a test: does it help the visitor move closer, or does it get in the way?" },
        { type: "h4", text: "Make the first screen earn the second" },
        { type: "p", text: "Most visitors arrive with an unfinished question. Your opening screen should answer four things quickly and without guesswork:" },
        { type: "ul", items: ["Who is this for?", "What problem do you solve?", "Why should I believe you?", "What can I do next?"] },
        { type: "h4", text: "Reduce effort & treat performance as part of the experience" },
        { type: "p", text: "Effectiveness is often a process of removal. Simplify navigation, load fonts and images efficiently, and keep interactive code focused so the site feels quick and stable on an ordinary phone." },
        { type: "quote", text: "An effective website is not the one with the most sections. It is the one where the right visitor never has to guess." },
      ],
      takeaway: "Before your next redesign, write one sentence that describes who the site is for and what they should do. If a page does not serve that sentence, cut it or rewrite it.",
    },
    "when-to-invest-in-custom-software": {
      meta: "Software Strategy · 6 min read",
      title: "When should a business invest in custom software?",
      intro: "Spreadsheets are remarkable. They are flexible, familiar and cheap to start. The question is not whether they work today, but whether they still serve you when volume, handovers and reporting grow.",
      blocks: [
        { type: "h4", text: "Look for the workaround" },
        { type: "p", text: "The strongest signal is not a software problem — it is a people problem. Teams build quiet workarounds to keep the business moving:" },
        { type: "ul", items: ["The same information is entered into more than one place.", "Approvals depend on someone remembering to chase an email.", "A spreadsheet has become the only reliable map of a core process.", "Reports are rebuilt by hand every week or month.", "Only one or two people understand how the important file is structured."] },
        { type: "h4", text: "Start with a process, not a platform" },
        { type: "p", text: "Begin with one process that matters: a request moving from intake to completion, customer onboarding, a quotation workflow or a recurring report. Build the smallest useful system that solves that workflow end to end." },
        { type: "quote", text: "Build software where your way of working is the advantage. Buy it where best practice is already good enough." },
      ],
      takeaway: "Pick one recurring process that causes chasing, duplicate entry or manual reporting. Track its real cost for a month before deciding whether to automate or rebuild it.",
    },
    "website-vs-web-application": {
      meta: "Product Thinking · 5 min read",
      title: "Website vs web application: what do you actually need?",
      intro: "The line between a website and a web application is not about how it looks. It is about what the visitor does when they arrive — and what the system must remember afterward.",
      blocks: [
        { type: "h4", text: "A website presents. An application does." },
        { type: "p", text: "A website introduces a business, explains an offer and guides someone toward contact or purchase. A web application gives each user a working environment: people sign in, create records, make decisions and return later to find their data." },
        { type: "h4", text: "Questions to ask before you build" },
        { type: "ul", items: ["Will visitors create accounts or return to saved information?", "Does the system need to store private or sensitive data?", "Do different people need different permissions?", "Is money, a booking or an approval completed inside the product?", "Which existing tools must the new product talk to?"] },
        { type: "quote", text: "Do not ask whether you need a website or an app. Ask what your visitor needs to do, and what the system must remember afterward." },
      ],
      takeaway: "Write the core user journey in five steps. If it ends with “get in touch”, you are probably designing a website. If it ends with “come back and continue”, you are designing an application.",
    },
    "how-automation-improves-business-operations": {
      meta: "Automation · 5 min read",
      title: "How automation improves business operations",
      intro: "Automation is not about removing people from a process. It is about removing the repetitive steps that stop people from doing valuable work.",
      blocks: [
        { type: "h4", text: "Start with the process, not the tool" },
        { type: "p", text: "Automating a confused workflow simply produces mistakes faster. Map each step, owner, trigger and exception first — you will usually remove two or three unnecessary steps before automating anything." },
        { type: "h4", text: "Target the handoffs" },
        { type: "ul", items: ["A structured form replaces a vague email request.", "The next owner is assigned automatically, with context attached.", "Reminders appear before a deadline, not after it.", "Status changes are visible to everyone who needs them."] },
        { type: "h4", text: "Keep a human in the loop where it matters" },
        { type: "p", text: "High-impact actions such as payments, legal commitments or sensitive replies should always have a named reviewer and a clear fallback path." },
        { type: "quote", text: "Automate the repetition, not the judgment. The first gives people time back. The second takes accountability away." },
      ],
      takeaway: "Choose one process with frequent handoffs and a clear trigger. Map it honestly, remove unnecessary steps, then automate the remaining path step by step.",
    },
    "why-user-experience-matters": {
      meta: "Design · 5 min read",
      title: "Why user experience matters more than feature count",
      intro: "Every feature has a cost. Someone has to build it, test it, explain it and maintain it. More importantly, someone has to understand when to use it.",
      blocks: [
        { type: "h4", text: "Features are promises. Experience is delivery." },
        { type: "p", text: "Products with fewer features often win because they make the common path obvious. Good UX reduces effort through plain language, sensible defaults, consistent patterns and thoughtful handling of empty, loading and error states." },
        { type: "h4", text: "How to judge UX without vanity metrics" },
        { type: "ul", items: ["Can a new user finish the main task without help?", "Do returning users find what they saved?", "Do error messages explain how to recover?", "Can the journey be completed comfortably on a phone?"] },
        { type: "quote", text: "The best interface is not the one with the most features. It is the one that makes the important things feel inevitable." },
      ],
      takeaway: "Pick the task users perform most often. Count the decisions it asks of them. Then remove one unnecessary choice, field or explanation this month.",
    },
    "building-an-mvp": {
      meta: "Product Development · 6 min read",
      title: "Building an MVP: focus on the riskiest question",
      intro: "The word “minimum” gets most of the attention. The more useful word is “viable”. An MVP must still deliver real value to a real user while answering a specific question for the business.",
      blocks: [
        { type: "h4", text: "Name the riskiest assumption" },
        { type: "ul", items: ["Desirability: do people actually want this outcome?", "Usability: can they complete the core task without help?", "Feasibility: can we deliver the value reliably with the resources we have?", "Viability: is there a sensible path to revenue or sustainability?"] },
        { type: "h4", text: "Cut scope, not foundations" },
        { type: "p", text: "Launch with one user type and one core workflow — but keep a clear data model, secure authentication, validation, backups and accessibility intact from day one." },
        { type: "quote", text: "An MVP is not a smaller version of your product. It is a larger version of your learning." },
      ],
      takeaway: "Write your riskiest assumption at the top of the brief. Every feature in the first release must either test it, support the core task or keep the product trustworthy.",
    },
    "practical-applications-of-ai-in-business": {
      meta: "AI & Automation · 6 min read",
      title: "Practical applications of AI in business",
      intro: "AI becomes useful when it stops being a demonstration and starts carrying one clearly defined part of a workflow.",
      blocks: [
        { type: "h4", text: "Five practical starting points" },
        { type: "ul", items: ["Enquiry triage: classify incoming messages by topic and urgency.", "Document summaries: turn lengthy reports or notes into clear key points.", "Internal knowledge search: answer natural questions with links to the source.", "Content support: prepare outlines and first drafts from approved brand guidance.", "Reporting assistance: explain changes in structured data in plain language."] },
        { type: "h4", text: "Design guardrails before launch" },
        { type: "p", text: "Start narrow, give the system trusted context, validate structured outputs, and keep a person accountable for approvals, outbound messages and customer-impacting actions." },
        { type: "quote", text: "AI does not need to be autonomous to be valuable. It needs to be useful, visible and safe to correct." },
      ],
      takeaway: "List three repeated tasks that involve reading, sorting or drafting. Choose the one with the lowest cost of a mistake, add a human review step and measure the time saved before expanding.",
    },
  };

  const articleDialog = $("#article-dialog");
  if (articleDialog && typeof articleDialog.showModal === "function") {
    const aMeta = $("#article-dialog-meta");
    const aTitle = $("#article-dialog-title");
    const aIntro = $("#article-dialog-intro");
    const aBody = $("#article-dialog-body");
    const aTakeaway = $("#article-dialog-takeaway");
    const aClose = $("[data-article-close]", articleDialog);

    const closeArticle = () => articleDialog.close();

    $$("[data-article]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const art = articlesData[btn.dataset.article];
        if (!art) return;
        aMeta.textContent = art.meta;
        aTitle.textContent = art.title;
        aIntro.textContent = art.intro;

        const nodes = art.blocks.map((block) => {
          if (block.type === "h4") {
            const el = document.createElement("h4");
            el.textContent = block.text;
            return el;
          }
          if (block.type === "quote") {
            const el = document.createElement("blockquote");
            el.textContent = `“${block.text}”`;
            return el;
          }
          if (block.type === "ul") {
            const ul = document.createElement("ul");
            block.items.forEach((item) => {
              const li = document.createElement("li");
              li.textContent = item;
              ul.append(li);
            });
            return ul;
          }
          const p = document.createElement("p");
          p.textContent = block.text;
          return p;
        });
        aBody.replaceChildren(...nodes);

        const label = document.createElement("strong");
        label.textContent = "Practical takeaway";
        const text = document.createElement("p");
        text.textContent = art.takeaway;
        aTakeaway.replaceChildren(label, text);

        articleDialog.showModal();
        document.body.classList.add("modal-open");
      });
    });

    if (aClose) aClose.addEventListener("click", closeArticle);
    articleDialog.addEventListener("click", (event) => {
      if (event.target === articleDialog) closeArticle();
      if (event.target.closest("[data-article-cta]")) closeArticle();
    });
    articleDialog.addEventListener("close", () => {
      document.body.classList.remove("modal-open");
    });
  }

  /* ---------- Project concept dialog (5 Reference Concepts) ---------- */

  const projects = {
    "e-commerce-experience": {
      name: "E-commerce Experience",
      kind: "Concept 01 · E-commerce Website · Retail & Lifestyle",
      subtitle: "An editorial storefront for considered purchases.",
      summary: "A premium product deserves more than a standard grid. This concept explores how a focused storefront can make a product feel tangible before a visitor reads a single specification.",
      challenge: "Premium online stores often look interchangeable. Product photography, navigation and checkout are squeezed into the same template as every other shop, so the brand fades and decisions take longer.",
      approach: "The concept leads with one hero product, generous imagery and short, confident copy. Collections are organized around how people shop rather than how a catalog is structured.",
      highlights: [
        { title: "Editorial product stage", description: "Large imagery, a restrained interface and clear product detail create a calm, premium first impression." },
        { title: "Guided collection browsing", description: "Simple ways to narrow the range help visitors move from interest to a shortlist without losing the story." },
        { title: "Focused purchase path", description: "Product options, delivery information and payment sit in a clear, low-distraction flow." },
        { title: "Responsive image system", description: "Considered crops keep product detail strong from wide desktop screens to small phones." },
      ],
      tech: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Payment API integration"],
      demonstration: "This concept shows how we approach visual direction, storefront structure, responsive behavior and conversion-focused UX for retail brands. It is not a live store.",
    },
    "saas-analytics-dashboard": {
      name: "SaaS Analytics Dashboard",
      kind: "Concept 02 · Web Application / SaaS · Software & Data",
      subtitle: "A decision workspace that makes complex data feel simple.",
      summary: "Analytics tools are good at collecting data and often poor at creating understanding. This concept starts from the decisions a team makes each week and works backward to the interface.",
      challenge: "Dashboards tend to show everything at once. Too many charts, unexplained metrics and inconsistent filters make users hunt for meaning instead of acting on it.",
      approach: "The workspace opens with a small set of headline signals and clear context. Detail sits one level deeper, available when needed with calm hierarchy and plain-language labels.",
      highlights: [
        { title: "Role-based overview", description: "The first screen answers the most common questions for a specific role instead of showing every metric to everyone." },
        { title: "Signal over noise", description: "A compact set of indicators, trends and short explanations keeps attention on what changed and why it matters." },
        { title: "Drill-down without friction", description: "Charts and summary cards open into the underlying detail while keeping filters and context intact." },
        { title: "A scalable interface system", description: "Reusable cards, tables and chart patterns keep new views consistent as the product grows." },
      ],
      tech: ["React", "TypeScript", "Node.js", "PostgreSQL", "API integration"],
      demonstration: "The figures shown in the concept interface are illustrative samples demonstrating our approach to SaaS product structure and front-end engineering.",
    },
    "corporate-website": {
      name: "Corporate Website",
      kind: "Concept 03 · Corporate Website · Professional Services",
      subtitle: "A composed digital presence for a complex organization.",
      summary: "Established organizations often carry years of services, audiences and history. This concept shows how a corporate website can bring that depth into one clear, confident narrative.",
      challenge: "When every department has its own message, visitors get a tour of the internal structure instead of an answer to their problem, and the brand feels less assured than it is.",
      approach: "The concept leads with a point of view, then organizes services around the challenges clients bring, supported by reusable editorial blocks.",
      highlights: [
        { title: "One clear narrative", description: "A concise story connects what the organization believes, what it does and why it is different." },
        { title: "Audience-led journeys", description: "Content is organized around visitor needs, with a clear route from overview to relevant detail and contact." },
        { title: "Flexible content blocks", description: "Reusable editorial sections let teams compose service, insight and leadership pages consistently." },
        { title: "Accessible, fast foundation", description: "Semantic structure, responsive typography and optimized images are treated as part of the design." },
      ],
      tech: ["Next.js", "TypeScript", "Tailwind CSS", "CMS integration"],
      demonstration: "This is a fictional corporate identity used for demonstration only, showing brand storytelling, editorial web design and accessible front-end development.",
    },
    "business-automation-platform": {
      name: "Business Automation Platform",
      kind: "Concept 04 · Custom Software / Automation · Operations & Services",
      subtitle: "A connected workflow for requests, approvals and reporting.",
      summary: "Most operational friction sits between teams, not inside them. This concept imagines a single place where a request enters, moves through clear stages and leaves a reliable record.",
      challenge: "Requests arrive by email and chat, approvals live in inboxes and status updates require chasing. As volume grows, the process becomes harder to see and improve.",
      approach: "One structured intake form feeds a shared pipeline with named owners, due dates, automated routine steps, human routing for exceptions and live reporting.",
      highlights: [
        { title: "A single intake point", description: "One well-designed form captures the information downstream teams actually need, reducing back-and-forth." },
        { title: "Visible ownership and status", description: "Every request has a clear next step, a named owner and a history that anyone can review." },
        { title: "Rules for routine work", description: "Simple decisions such as routing, reminders and status changes can be handled automatically." },
        { title: "Reporting that updates itself", description: "Operational views are generated from live workflow data rather than reconstructed in spreadsheets." },
      ],
      tech: ["Python", "Node.js", "PostgreSQL", "API integration", "AI API integration"],
      demonstration: "This workflow interface is an illustrative concept with sample records demonstrating how we design internal tools and connect automation with human oversight.",
    },
    "digital-product-experience": {
      name: "Digital Product Experience",
      kind: "Concept 05 · Mobile App / Product Design · Health & Wellbeing",
      subtitle: "A calm mobile product for everyday routines.",
      summary: "Wellbeing products often ask for more attention than they return. This concept explores a mobile experience that feels quiet, focused and easy to return to.",
      challenge: "Habit and wellness apps are crowded with streaks, scores and dashboards. People arrive seeking calm and find another source of pressure.",
      approach: "The product centers on one guided daily moment with gentle progress, readable typography, one-thumb actions and a restrained design system.",
      highlights: [
        { title: "A focused daily screen", description: "One clear action and a small, meaningful reflection replace the noise of scores and streaks." },
        { title: "Guided onboarding", description: "A short sequence learns preferences and sets expectations without asking for unnecessary information." },
        { title: "Thoughtful motion and feedback", description: "Transitions and micro-interactions provide orientation and a sense of progress without distraction." },
        { title: "A reusable design system", description: "Tokens, components and states are documented so new screens can be designed and built consistently." },
      ],
      tech: ["TypeScript", "Cross-platform development", "API integration", "Figma", "Design system"],
      demonstration: "The app interface is illustrative and contains sample content demonstrating mobile UX, visual design, prototyping and cross-platform product development.",
    },
  };

  const dialog = $("#project-dialog");

  if (dialog && typeof dialog.showModal === "function") {
    const titleEl = $("#dialog-title");
    const kindEl = $("#dialog-kind");
    const subtitleEl = $("#dialog-subtitle");
    const summaryEl = $("#dialog-summary");
    const challengeEl = $("#dialog-challenge");
    const approachEl = $("#dialog-approach");
    const highlightsEl = $("#dialog-highlights");
    const techEl = $("#dialog-tech");
    const demoNoteEl = $("#dialog-demo-note");
    const closeBtn = $("[data-dialog-close]", dialog);

    const closeDialog = () => dialog.close();

    $$("[data-project]").forEach((button) => {
      button.addEventListener("click", () => {
        const project = projects[button.dataset.project];
        if (!project) return;

        titleEl.textContent = project.name;
        kindEl.textContent = project.kind;
        if (subtitleEl) subtitleEl.textContent = project.subtitle;
        summaryEl.textContent = project.summary;
        if (challengeEl) challengeEl.textContent = project.challenge;
        if (approachEl) approachEl.textContent = project.approach;
        if (demoNoteEl) demoNoteEl.textContent = project.demonstration;

        if (highlightsEl) {
          highlightsEl.replaceChildren(
            ...project.highlights.map((h) => {
              const li = document.createElement("li");
              const strong = document.createElement("strong");
              strong.textContent = h.title;
              const span = document.createElement("span");
              span.textContent = h.description;
              li.append(strong, span);
              return li;
            })
          );
        }

        if (techEl) {
          techEl.replaceChildren(
            ...project.tech.map((t) => {
              const li = document.createElement("li");
              li.textContent = t;
              return li;
            })
          );
        }

        dialog.showModal();
        document.body.classList.add("modal-open");
      });
    });

    closeBtn.addEventListener("click", closeDialog);

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog();
      if (event.target.closest("[data-dialog-cta]")) closeDialog();
    });

    dialog.addEventListener("close", () => {
      document.body.classList.remove("modal-open");
    });
  } else {
    $$("[data-project]").forEach((button) => {
      button.addEventListener("click", () => {
        document.getElementById("contact")?.scrollIntoView();
      });
    });
  }

  /* ---------- Contact form: validation + API submission ---------- */

  const form = $("#inquiry-form");
  const formCard = $(".form-card");
  const successPanel = $("#form-success");
  const swanLook = $("#lagoon-swan-look");

  function updateSwanLook(targetEl) {
    if (!swanLook || !motionOn()) return;
    if (!targetEl) {
      swanLook.style.setProperty("--swan-neck-y", "0px");
      swanLook.style.setProperty("--swan-neck-stretch", "1");
      swanLook.style.setProperty("--swan-head-tilt", "0deg");
      return;
    }
    const swanRect = swanLook.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const swanHeadY = swanRect.top + swanRect.height * 0.26;
    const targetCy = targetRect.top + targetRect.height * 0.5;
    const dy = targetCy - swanHeadY;

    // Negative dy => target is higher than the swan's head (lift head & stretch neck)
    // Positive dy => target is lower than the swan's head (dip head & compress/lean neck down)
    const neckY = clamp(dy / 44, -6, 6);
    const stretch = clamp(1 - dy / 2600, 0.96, 1.07);
    const headTilt = clamp(dy / 45, -6, 6);

    swanLook.style.setProperty("--swan-neck-y", `${neckY.toFixed(1)}px`);
    swanLook.style.setProperty("--swan-neck-stretch", stretch.toFixed(3));
    swanLook.style.setProperty("--swan-head-tilt", `${headTilt.toFixed(1)}deg`);
  }

  const peekBubble = $("[data-peek-bubble]");
  const editBtn = $("#edit-inquiry");
  const copyBtn = $("#copy-inquiry");
  const copyStatus = $("#copy-status");

  function celebrateForm() {
    if (!formCard) return;
    formCard.classList.add("is-celebrating");
    if (peekBubble) peekBubble.textContent = "Received! Thank you.";
  }

  function calmForm() {
    if (!formCard) return;
    formCard.classList.remove("is-celebrating");
    if (peekBubble) peekBubble.textContent = "Shall we begin?";
  }

  if (form && successPanel) {
    const fields = {
      name: { input: $("#f-name"), error: $("#err-name") },
      email: { input: $("#f-email"), error: $("#err-email") },
      company: { input: $("#f-company"), error: $("#err-company") },
      website: { input: $("#f-website"), error: $("#err-website") },
      need: { input: $("#f-need"), error: $("#err-need") },
      budget: { input: $("#f-budget"), error: $("#err-budget") },
      timeline: { input: $("#f-timeline"), error: $("#err-timeline") },
      about: { input: $("#f-about"), error: $("#err-about") },
    };
    const charCount = $("#char-count");
    const successTitle = $("#success-title");
    const successSummary = $("#success-summary");
    const newInquiryBtn = $("#new-inquiry");

    const errEls = {
      name: $("#err-name"),
      email: $("#err-email"),
      service: $("#err-service"),
      idea: $("#err-idea"),
      timeline: $("#err-timeline"),
    };

    if (charCount && fields.about.input) {
      const updateCount = () => {
        charCount.textContent = `${fields.about.input.value.length} / 4000`;
      };
      fields.about.input.addEventListener("input", updateCount);
      updateCount();
    }

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    let isSubmitting = false;

    function getCheckedValue(groupName) {
      const checked = form.querySelector(`input[name="${groupName}"]:checked`);
      return checked ? checked.value : "";
    }

    function updateIdeaMeter() {
      if (!ideaMeter) return;
      const len = ideaInput.value.trim().length;
      ideaMeter.textContent = len === 1 ? "1 character" : `${len} characters`;
      ideaMeter.classList.toggle("is-ready", len > 0);
    }

    const validators = {
      name: (value) => (value.trim().length < 2 ? "Please enter your full name." : ""),
      email: (value) => {
        const v = value.trim();
        if (!v) return "Please enter your work email.";
        return EMAIL_RE.test(v) ? "" : "Please enter a valid email address, such as name@company.com.";
      },
      company: (value) => (value.trim().length < 2 ? "Please enter your company name." : ""),
      website: (value) => {
        const v = value.trim();
        if (!v) return "";
        try {
          const url = new URL(v);
          return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".")
            ? ""
            : "Please enter a full URL starting with https://, or leave this empty.";
        } catch {
          return "Please enter a valid URL, or leave this empty.";
        }
      },
      need: (value) => (value ? "" : "Please choose the service you need."),
      budget: (value) => (value ? "" : "Please choose an approximate budget."),
      timeline: (value) => (value ? "" : "Please choose an expected timeline."),
      about: (value) => {
        const v = value.trim();
        if (!v) return "Please share a little about your project.";
        return v.length < 20 ? "Please share at least 20 characters so we have enough context." : "";
      },
    };

    function setFieldError(key, message) {
      const entry = fields[key];
      if (!entry || !entry.input || !entry.error) return;
      const { input, error } = entry;
      const wrap = input.closest(".field");
      error.textContent = message;
      wrap.classList.toggle("has-error", Boolean(message));
      if (message) {
        input.setAttribute("aria-invalid", "true");
      } else {
        input.removeAttribute("aria-invalid");
      }
    }

    function validateField(key) {
      const entry = fields[key];
      if (!entry || !entry.input) return true;
      const message = validators[key](entry.input.value);
      setFieldError(key, message);
      return !message;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const submitBtnDefaultHtml = submitBtn ? submitBtn.innerHTML : "";
    const successText = $("#success-text");

    let formAlert = $("#form-error");
    if (!formAlert) {
      formAlert = document.createElement("div");
      formAlert.id = "form-error";
      formAlert.className = "form-alert";
      formAlert.setAttribute("role", "alert");
      formAlert.hidden = true;
      const foot = form.querySelector(".form-foot");
      if (foot) form.insertBefore(formAlert, foot);
      else form.appendChild(formAlert);
    }

    function showFormError(message) {
      if (!formAlert) return;
      formAlert.textContent = message || "";
      formAlert.hidden = !message;
    }

    function setSubmitting(loading) {
      isSubmitting = loading;
      if (!submitBtn) return;
      submitBtn.disabled = loading;
      submitBtn.setAttribute("aria-busy", loading ? "true" : "false");
      if (loading) {
        submitBtn.textContent = "Sending inquiry...";
      } else {
        submitBtn.innerHTML = submitBtnDefaultHtml;
      }
    }

    function getInquiryEndpoint() {
      const explicitOverride =
        (typeof window.MIRENSWAN_API_URL === "string" && window.MIRENSWAN_API_URL.trim()) ||
        (typeof window.API_BASE === "string" && window.API_BASE.trim());
      if (explicitOverride) {
        const base = explicitOverride.replace(/\/+$/, "");
        return base.endsWith("/api/inquiries") ? base : `${base}/api/inquiries`;
      }
      if (window.location.protocol === "file:") {
        return "http://localhost:5001/api/inquiries";
      }
      if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
        if (window.location.port !== "5001") {
          return `${window.location.protocol}//${window.location.hostname}:5001/api/inquiries`;
        }
        return "/api/inquiries";
      }
      if (window.location.hostname.endsWith(".vercel.app")) {
        return "/api/inquiries";
      }
      const metaBase = document.querySelector('meta[name="mirenswan-api-base"]')?.getAttribute("content");
      if (typeof metaBase === "string" && metaBase.trim()) {
        const base = metaBase.trim().replace(/\/+$/, "");
        return base.endsWith("/api/inquiries") ? base : `${base}/api/inquiries`;
      }
      return "/api/inquiries";
    }

    Object.entries(fields).forEach(([key, entry]) => {
      if (!entry.input) return;
      const { input } = entry;
      input.addEventListener("input", () => {
        showFormError("");
        if (input.closest(".field").classList.contains("has-error")) validateField(key);
      });
      input.addEventListener("blur", () => {
        if (input.value.trim()) validateField(key);
      });
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (isSubmitting) return;

      showFormError("");

      let firstInvalidInput = null;
      Object.entries(fields).forEach(([key, entry]) => {
        if (!entry.input) return;
        const ok = validateField(key);
        if (!ok && !firstInvalidInput) firstInvalidInput = entry.input;
      });

      if (firstInvalidInput) {
        firstInvalidInput.focus();
        return;
      }

      const name = fields.name.input.value.trim();
      const email = fields.email.input.value.trim();
      const company = fields.company.input ? fields.company.input.value.trim() : "";
      const website = fields.website.input ? fields.website.input.value.trim() : "";
      const need = fields.need.input.value;
      const budget = fields.budget.input ? fields.budget.input.value : "";
      const timeline = fields.timeline.input ? fields.timeline.input.value : "";
      const about = fields.about.input.value.trim();

      setSubmitting(true);

      try {
        const response = await fetch(getInquiryEndpoint(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            email,
            service: need,
            description: about,
          }),
        });

        let result = null;
        try {
          result = await response.json();
        } catch {
          result = null;
        }

        if (!response.ok || !result?.ok) {
          if (result?.errors && typeof result.errors === "object") {
            const fieldMap = {
              name: "name",
              email: "email",
              service: "need",
              description: "about",
              need: "need",
              about: "about",
            };
            let firstServerInput = null;
            Object.entries(result.errors).forEach(([key, msg]) => {
              const mappedKey = fieldMap[key] || key;
              if (fields[mappedKey]?.input) {
                setFieldError(mappedKey, String(msg));
                if (!firstServerInput) firstServerInput = fields[mappedKey].input;
              }
            });
            if (firstServerInput) firstServerInput.focus();
          }
          showFormError(
            result?.error || "We couldn't send your inquiry right now. Please try again in a moment."
          );
          return;
        }

        const lines = [
          `Reference ID: ${result.id}`,
          `Full name: ${name}`,
          `Work email: ${email}`,
          company ? `Company: ${company}` : "",
          website ? `Website: ${website}` : "",
          `Service: ${need}`,
          budget ? `Approximate budget: ${budget}` : "",
          timeline ? `Expected timeline: ${timeline}` : "",
          `\nProject description:\n${about}`,
        ].filter(Boolean);

        successTitle.textContent = `Thank you, ${name.split(/\s+/)[0]}.`;
        if (successText) {
          successText.textContent =
            "Your inquiry has been received and saved. We will review your note and reply with a clear next step.";
        }
        if (successSummary) successSummary.textContent = lines.join("\n");
        if (copyStatus) copyStatus.textContent = "";
        if (copyBtn) copyBtn.textContent = "Copy inquiry";

        form.hidden = true;
        successPanel.hidden = false;
        celebrateForm();
        successPanel.scrollIntoView({ block: "nearest", behavior: reduceMotion.matches ? "auto" : "smooth" });
        successTitle.focus({ preventScroll: true });
      } catch (err) {
        console.error("Inquiry submission failed:", err);
        showFormError(
          "Unable to reach the inquiry server right now. Please check your connection and try again."
        );
      } finally {
        setSubmitting(false);
      }
    });

    editBtn?.addEventListener("click", () => {
      form.reset();
      Object.keys(fields).forEach((key) => setFieldError(key, ""));
      showFormError("");
      successPanel.hidden = true;
      form.hidden = false;
      calmForm();
      fields.name.input.focus();
    });

    copyBtn?.addEventListener("click", async () => {
      const text = successSummary.textContent;
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (!copied) {
        const range = document.createRange();
        range.selectNodeContents(successSummary);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }

      if (copyStatus) {
        copyStatus.textContent = copied
          ? "Copied to your clipboard."
          : "The summary is selected. Press Ctrl or Cmd + C to copy it.";
      }
      copyBtn.textContent = copied ? "Copied" : "Select again";
      window.setTimeout(() => {
        copyBtn.textContent = "Copy enquiry";
      }, 2200);
    });
  }

  /* ---------- About: statement highlight ---------- */

  function updateStatement() {
    if (!statementWords.length) return;
    if (!motionOn()) {
      statementWords.forEach((w) => w.classList.add("is-lit"));
      return;
    }
    const rect = statement.getBoundingClientRect();
    const start = window.innerHeight * 0.8;
    const end = window.innerHeight * 0.38;
    const p = clamp((start - rect.top) / Math.max(rect.height + start - end, 1), 0, 1);
    const lit = Math.floor(p * statementWords.length + 0.0001);
    statementWords.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
  }

  /* ---------- Scroll orchestration (single rAF loop) ---------- */

  let scrollTicking = false;

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      syncHeader();
      updateNavProgress();
      syncHero();
      syncServicesOnScroll();
      updateProcess();
      updateStatement();
      syncFooter();
      syncPal();
      updateScrollSpy();
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    layoutProcess();
    placeFooterSwan();
    onScroll();
  });
  window.addEventListener("load", () => {
    layoutProcess();
    placeFooterSwan();
    onScroll();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      layoutProcess();
      placeFooterSwan();
      onScroll();
    });
  }

  reduceMotion.addEventListener("change", () => {
    syncMotionClass();
    if (!motionOn()) {
      if (heroTitle) heroTitle.classList.add("is-in");
      if (giant) giant.classList.add("is-in");
      if (form && !form.hidden) calmForm();
      counters.forEach(counterFinal);
    }
    showAllReveals();
    resetTilt();
    runTyping();
    layoutProcess();
    updateStatement();
    syncFooter();
    syncHero();
    onScroll();
  });

  /* ---------- Flowing water backgrounds ---------- */
  $$(".hero, .section, .approach, .site-footer").forEach((section) => {
    if (section.querySelector(":scope > .water-bg")) return;
    section.classList.add("has-water");
    const bg = document.createElement("div");
    bg.className = "water-bg";
    bg.setAttribute("aria-hidden", "true");
    const layers = section.classList.contains("hero") ? ["lines-2"] : ["lines", "lines-2"];
    layers.forEach((kind) => {
      const layer = document.createElement("span");
      layer.className = "water-layer water-layer--" + kind;
      bg.appendChild(layer);
    });
    section.insertBefore(bg, section.firstChild);
  });

  /* ---------- Cursor glitter trail ---------- */
  let glitterCount = 0;
  let lastGlitterTime = 0;
  let lastGlitterX = 0;
  let lastGlitterY = 0;
  const GLITTER_MAX = 60;
  const glitterColors = ["#789ac3", "#a9c0da", "#cddced", "#ffffff", "#4e78a6"];

  function spawnGlitter(x, y) {
    if (glitterCount >= GLITTER_MAX) return;
    const g = document.createElement("span");
    g.className = "cursor-glitter";
    g.setAttribute("aria-hidden", "true");
    const size = 4 + Math.random() * 8;
    const dur = 650 + Math.random() * 500;
    g.style.left = x + "px";
    g.style.top = y + "px";
    g.style.width = size.toFixed(1) + "px";
    g.style.height = size.toFixed(1) + "px";
    g.style.setProperty("--c", glitterColors[(Math.random() * glitterColors.length) | 0]);
    g.style.setProperty("--gx", ((Math.random() * 2 - 1) * 26).toFixed(1) + "px");
    g.style.setProperty("--gy", (Math.random() * 30 - 12).toFixed(1) + "px");
    g.style.animationDuration = dur.toFixed(0) + "ms";
    g.style.animationDelay = (Math.random() * 60).toFixed(0) + "ms";
    document.body.appendChild(g);
    glitterCount++;
    let removed = false;
    const done = () => {
      if (removed) return;
      removed = true;
      glitterCount--;
      g.remove();
    };
    g.addEventListener("animationend", done, { once: true });
    window.setTimeout(done, dur + 500);
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      if (!motionOn() || !finePointer.matches) return;
      const now = performance.now();
      const moved = Math.hypot(event.clientX - lastGlitterX, event.clientY - lastGlitterY);
      if (now - lastGlitterTime < 26 && moved < 8) return;
      lastGlitterTime = now;
      lastGlitterX = event.clientX;
      lastGlitterY = event.clientY;
      spawnGlitter(event.clientX, event.clientY);
    },
    { passive: true }
  );

  function clearSparkles() {
    $$(".cursor-glitter, .focus-sparkle").forEach((el) => el.remove());
    glitterCount = 0;
  }

  reduceMotion.addEventListener("change", () => {
    if (!motionOn() || reduceMotion.matches) clearSparkles();
  });

  let keyboardMode = false;
  let pointerMode = false;
  document.addEventListener("keydown", () => { keyboardMode = true; pointerMode = false; }, true);
  window.addEventListener("pointerdown", () => { keyboardMode = false; pointerMode = true; }, true);

  /* Sparkle on keyboard focus for links and buttons */
  function spawnFocusSparkle(el) {
    const rect = el.getBoundingClientRect();
    const x = clamp(rect.right - 2, 8, window.innerWidth - 8);
    const y = clamp(rect.top + 2, 8, window.innerHeight - 8);
    const s = document.createElement("span");
    s.className = "focus-sparkle";
    s.setAttribute("aria-hidden", "true");
    const size = 11 + Math.random() * 4;
    s.style.left = x + "px";
    s.style.top = y + "px";
    s.style.width = size.toFixed(1) + "px";
    s.style.height = size.toFixed(1) + "px";
    s.style.setProperty("--c", glitterColors[(Math.random() * glitterColors.length) | 0]);
    document.body.appendChild(s);
    let removed = false;
    const done = () => {
      if (removed) return;
      removed = true;
      s.remove();
    };
    s.addEventListener("animationend", done, { once: true });
    window.setTimeout(done, 900);
  }

  document.addEventListener("focusin", (event) => {
    const el = event.target;
    if (!el || !el.matches) return;
    if (!el.matches("a[href], button")) return;
    if (!motionOn()) return;
    let keyboard = keyboardMode;
    if (!keyboard && !pointerMode) {
      try {
        keyboard = el.matches(":focus-visible");
      } catch (err) {
        keyboard = false;
      }
    }
    if (!keyboard) return;
    spawnFocusSparkle(el);
  });

  /* ---------- Service pages: scroll-linked blue gradient ---------- */

  const svcPage = document.querySelector("body.svc-page");
  if (svcPage) {
    let svcTicking = false;
    const updateSvcShade = () => {
      svcTicking = false;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const p = docH > 0 ? clamp(window.scrollY / docH, 0, 1) : 0;
      svcPage.style.setProperty("--scroll-p", p.toFixed(4));
    };
    const requestSvcShade = () => {
      if (svcTicking) return;
      svcTicking = true;
      requestAnimationFrame(updateSvcShade);
    };
    window.addEventListener("scroll", requestSvcShade, { passive: true });
    window.addEventListener("resize", requestSvcShade);
    window.addEventListener("load", requestSvcShade);
    updateSvcShade();
  }

  /* ---------- Init ---------- */

  syncMotionClass();
  if (!motionOn()) {
    showAllReveals();
    counters.forEach(counterFinal);
  }
  layoutProcess();
  placeFooterSwan();
  updateStatement();
  syncFooter();
  syncHero();
  syncPal();
  updateNavProgress();
  onScroll();
})();

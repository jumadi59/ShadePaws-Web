(function () {
  "use strict";

  const CFG = window.SHADEPAWS_CONFIG || {
    releaseStage: "coming-soon",
    trailerYoutubeId: "5l8VpNNWCjc",
    trailerYoutubeUrl: "https://youtu.be/5l8VpNNWCjc",
    stores: {},
  };

  const LANG = (document.documentElement.lang || "id").toLowerCase().startsWith("en") ? "en" : "id";
  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const DIAL_META = [
    { i: 0, az: 35, el: 56, safe: false },
    { i: 1, az: 34, el: 56, safe: false },
    { i: 2, az: 33, el: 56, safe: false },
    { i: 3, az: 30, el: 55, safe: false },
    { i: 4, az: 26, el: 54, safe: false },
    { i: 5, az: 22, el: 53, safe: false },
    { i: 6, az: 17, el: 52, safe: false },
    { i: 7, az: 11, el: 50, safe: false },
    { i: 8, az: 5, el: 49, safe: false },
    { i: 9, az: 358, el: 47, safe: false },
    { i: 10, az: 351, el: 45, safe: false },
    { i: 11, az: 344, el: 44, safe: false },
    { i: 12, az: 336, el: 42, safe: false },
    { i: 13, az: 329, el: 40, safe: false },
    { i: 14, az: 321, el: 38, safe: false },
    { i: 15, az: 314, el: 36, safe: false },
    { i: 16, az: 307, el: 34, safe: false },
    { i: 17, az: 300, el: 33, safe: false },
    { i: 18, az: 294, el: 31, safe: false },
    { i: 19, az: 288, el: 30, safe: false },
    { i: 20, az: 283, el: 28, safe: false },
    { i: 21, az: 279, el: 27, safe: false },
    { i: 22, az: 275, el: 26, safe: true },
    { i: 23, az: 272, el: 26, safe: true },
    { i: 24, az: 271, el: 25, safe: true },
    { i: 25, az: 270, el: 25, safe: true },
  ];

  const ICON = {
    moon: "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z\"/></svg>",
    sun: "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/></svg>",
    play: "<svg class=\"ico ico-fill\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M8 5.5v13l11-6.5z\"/></svg>",
    pause: "<svg class=\"ico ico-fill\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"6\" y=\"5\" width=\"4\" height=\"14\" rx=\"1\"/><rect x=\"14\" y=\"5\" width=\"4\" height=\"14\" rx=\"1\"/></svg>",
  };

  const TEXT = {
    id: {
      angle: (az, el) => `Arah ${az}° · Tinggi ${el}°`,
      safe: "Jalur teduh terbuka!",
      bright: "Terlalu terang · Putar matahari",
      play: "Putar",
      pause: "Jeda",
      visitStore: "Buka Toko",
      wishlist: "Tambah Wishlist",
      prereg: "Pra-registrasi",
      getGooglePlay: "Unduh di Google Play",
      getMicrosoft: "Dapatkan di Microsoft Store",
      trailerTitle: "Trailer Teaser Shade Paws",
    },
    en: {
      angle: (az, el) => `Azimuth ${az}° · Elev ${el}°`,
      safe: "Shady path unlocked!",
      bright: "Too bright · Turn the sun",
      play: "Play",
      pause: "Pause",
      visitStore: "Open Store",
      wishlist: "Add to Wishlist",
      prereg: "Pre-register",
      getGooglePlay: "Get it on Google Play",
      getMicrosoft: "Get it from Microsoft Store",
      trailerTitle: "Shade Paws Teaser Trailer",
    },
  }[LANG];

  /* ========================================================================
     1. Mobile Navigation Drawer
     ======================================================================== */
  function initMobileNav() {
    const toggle = document.querySelector("[data-menu-toggle]");
    const drawer = document.querySelector("[data-mobile-nav]");
    if (!toggle || !drawer) return;

    const close = () => {
      drawer.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };

    toggle.addEventListener("click", () => {
      const open = drawer.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", close);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }

  /* ========================================================================
     2. Interactive Hero Sun-Dial Diorama Scrubber (26 Real Unity Frames)
     ======================================================================== */
  function initSunStage() {
    const stage = document.querySelector("[data-sun-stage]");
    if (!stage) return;

    const img = stage.querySelector("[data-sun-img]");
    const slider = stage.querySelector("[data-sun-slider]");
    const readout = stage.querySelector("[data-sun-readout]");
    const statusPill = stage.querySelector("[data-sun-status]");
    const dialWidget = stage.querySelector("[data-sun-dial]");
    const dialHandle = stage.querySelector("[data-dial-handle]");
    const dialRay = stage.querySelector("[data-dial-ray]");
    const basePath = stage.getAttribute("data-dial-base") || "../assets/img/dial/";

    const frameUrl = (idx) => `${basePath}${String(idx).padStart(2, "0")}.webp`;

    // The 26 frames are fetched only once the stage is on screen or touched.
    let frames = null;
    const loadFrames = () => {
      if (!frames) {
        frames = Promise.all(
          DIAL_META.map(
            (m) =>
              new Promise((resolve) => {
                const pre = new Image();
                pre.onload = pre.onerror = () => resolve(pre);
                pre.src = frameUrl(m.i);
              })
          )
        );
      }
      return frames;
    };

    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    const autoDemo = !REDUCED_MOTION && !saveData && "IntersectionObserver" in window;
    ["pointerenter", "pointerdown", "focusin"].forEach((type) => {
      stage.addEventListener(type, loadFrames, { once: true });
    });

    let currentIdx = autoDemo ? 6 : 25;
    let demoTimer = null;
    let userInteracted = false;

    function updateDialVisual(meta) {
      // Polar mapping matching the in-game compass: 0 deg = North (top), 90 = East (right), 270 = West (left)
      const rad = ((meta.az - 90) * Math.PI) / 180;
      // Higher elevation = closer to center; lower elevation = closer to rim
      const rNorm = 1 - (meta.el - 20) / 48;
      const radius = 18 + Math.max(0, Math.min(1, rNorm)) * 22;
      const cx = 50 + Math.cos(rad) * radius;
      const cy = 50 + Math.sin(rad) * radius;

      if (dialHandle) {
        dialHandle.setAttribute("cx", cx.toFixed(1));
        dialHandle.setAttribute("cy", cy.toFixed(1));
      }
      if (dialRay) {
        dialRay.setAttribute("x2", cx.toFixed(1));
        dialRay.setAttribute("y2", cy.toFixed(1));
      }
    }

    function setFrame(idx) {
      const clamped = Math.max(0, Math.min(DIAL_META.length - 1, Math.round(idx)));
      currentIdx = clamped;
      const meta = DIAL_META[clamped];

      if (img) img.src = frameUrl(clamped);
      if (slider && Number(slider.value) !== clamped) slider.value = String(clamped);
      if (readout) readout.textContent = TEXT.angle(meta.az, meta.el);
      if (statusPill) {
        statusPill.innerHTML = (meta.safe ? ICON.moon : ICON.sun) + " " + (meta.safe ? TEXT.safe : TEXT.bright);
        statusPill.classList.toggle("hud-pill--safe", meta.safe);
        statusPill.classList.toggle("hud-pill--bright", !meta.safe);
      }
      updateDialVisual(meta);
    }

    function stopDemo() {
      userInteracted = true;
      if (demoTimer) {
        window.clearInterval(demoTimer);
        demoTimer = null;
      }
    }

    if (slider) {
      slider.addEventListener("input", () => {
        stopDemo();
        setFrame(Number(slider.value));
      });
    }

    // Direct pointer drag on the Rotary Sun Knob
    if (dialWidget) {
      let dragging = false;

      const handlePointer = (clientX, clientY) => {
        const rect = dialWidget.getBoundingClientRect();
        const dx = clientX - (rect.left + rect.width / 2);
        const dy = clientY - (rect.top + rect.height / 2);
        // Compass angle: 0 at top, clockwise 0..360
        let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        if (deg < 0) deg += 360;

        // Sweep runs counterclockwise from 35 deg -> 0 deg -> 270 deg (125 deg arc)
        let deltaFromStart = 35 - deg;
        if (deltaFromStart < -110) deltaFromStart += 360;
        if (deltaFromStart > 250) deltaFromStart -= 360;
        const t = Math.max(0, Math.min(1, deltaFromStart / 125));
        setFrame(Math.round(t * (DIAL_META.length - 1)));
      };

      dialWidget.addEventListener("pointerdown", (e) => {
        stopDemo();
        dragging = true;
        dialWidget.setPointerCapture(e.pointerId);
        handlePointer(e.clientX, e.clientY);
      });

      dialWidget.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        handlePointer(e.clientX, e.clientY);
      });

      const endDrag = () => {
        dragging = false;
      };
      dialWidget.addEventListener("pointerup", endDrag);
      dialWidget.addEventListener("pointercancel", endDrag);
    }

    setFrame(currentIdx);

    // Gentle one-time intro sweep toward the solved shadow angle, once the stage is visible
    const startDemo = () => {
      if (userInteracted) return;
      demoTimer = window.setInterval(() => {
        if (userInteracted || currentIdx >= 25) {
          if (demoTimer) window.clearInterval(demoTimer);
          demoTimer = null;
          return;
        }
        setFrame(currentIdx + 1);
      }, 120);
    };

    if (autoDemo) {
      const io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          io.disconnect();
          loadFrames().then(() => window.setTimeout(startDemo, 400));
        },
        { threshold: 0.35 }
      );
      io.observe(stage);
    }
  }

  /* ========================================================================
     3. Lite Click-to-Load YouTube Trailer (Inline + Hero Modal)
     ======================================================================== */
  function buildYoutubeIframe(youtubeId) {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0&modestbranding=1`;
    iframe.title = TEXT.trailerTitle;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    return iframe;
  }

  function initTrailer() {
    const ytId = CFG.trailerYoutubeId || "5l8VpNNWCjc";

    // Inline click-to-play containers
    document.querySelectorAll("[data-youtube-lite]").forEach((box) => {
      const btn = box.querySelector("[data-youtube-play]");
      if (!btn) return;
      btn.addEventListener("click", () => {
        box.innerHTML = "";
        box.appendChild(buildYoutubeIframe(box.dataset.youtubeId || ytId));
      });
    });

    // Modal player triggered from Hero CTA
    const modal = document.querySelector("[data-trailer-modal]");
    const modalFrame = modal && modal.querySelector("[data-trailer-modal-frame]");
    const closeBtn = modal && modal.querySelector("[data-modal-close]");
    let lastFocus = null;

    if (!modal || !modalFrame) return;

    const closeModal = () => {
      modal.hidden = true;
      modalFrame.innerHTML = "";
      document.body.style.overflow = "";
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    };

    document.querySelectorAll("[data-open-trailer]").forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        lastFocus = trigger;
        modalFrame.innerHTML = "";
        modalFrame.appendChild(buildYoutubeIframe(trigger.dataset.youtubeId || ytId));
        modal.hidden = false;
        document.body.style.overflow = "hidden";
        if (closeBtn) closeBtn.focus();
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  /* ========================================================================
     4. 3-Step Looping Videos (Battery-Friendly + Reduced Motion Respect)
     ======================================================================== */
  function initStepVideos() {
    const cards = document.querySelectorAll("[data-step-video-card]");
    if (!cards.length) return;

    const io =
      !REDUCED_MOTION && "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                const video = entry.target.querySelector("video");
                if (!video || video.dataset.userPaused === "true") return;
                if (entry.isIntersecting) {
                  video.play().catch(() => {});
                } else {
                  video.pause();
                }
              });
            },
            { threshold: 0.25 }
          )
        : null;

    cards.forEach((card) => {
      const video = card.querySelector("video");
      const btn = card.querySelector("[data-video-toggle]");
      if (!video) return;

      if (REDUCED_MOTION) {
        video.removeAttribute("autoplay");
        video.pause();
        video.dataset.userPaused = "true";
      }

      const syncLabel = () => {
        if (!btn) return;
        const paused = video.paused;
        btn.innerHTML = `${paused ? ICON.play : ICON.pause} ${paused ? TEXT.play : TEXT.pause}`;
        btn.setAttribute("aria-pressed", String(!paused));
      };

      video.addEventListener("play", syncLabel);
      video.addEventListener("pause", syncLabel);
      syncLabel();

      if (btn) {
        btn.addEventListener("click", () => {
          if (video.paused) {
            video.dataset.userPaused = "false";
            video.play().catch(() => {});
          } else {
            video.dataset.userPaused = "true";
            video.pause();
          }
          syncLabel();
        });
      }

      if (io) io.observe(card);
    });
  }

  /* ========================================================================
     5. Tab Groups (Cosmetics & Gallery)
     ======================================================================== */
  function initTabs() {
    document.querySelectorAll("[data-tab-group]").forEach((group) => {
      const tabs = Array.from(group.querySelectorAll('[role="tab"]'));
      const panels = Array.from(group.querySelectorAll('[role="tabpanel"]'));

      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          const targetId = tab.getAttribute("aria-controls");
          tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
          panels.forEach((p) => {
            p.hidden = p.id !== targetId;
          });
        });
      });
    });
  }

  /* ========================================================================
     6. Accessible Gallery Lightbox
     ======================================================================== */
  function initLightbox() {
    const modal = document.querySelector("[data-lightbox]");
    if (!modal) return;

    const imgEl = modal.querySelector("[data-lightbox-img]");
    const capEl = modal.querySelector("[data-lightbox-caption]");
    const countEl = modal.querySelector("[data-lightbox-count]");
    const closeBtn = modal.querySelector("[data-modal-close]");
    const prevBtn = modal.querySelector("[data-lightbox-prev]");
    const nextBtn = modal.querySelector("[data-lightbox-next]");

    let activeTiles = [];
    let index = 0;
    let lastFocus = null;

    const render = () => {
      const tile = activeTiles[index];
      if (!tile) return;
      const fullSrc = tile.getAttribute("data-full") || tile.querySelector("img")?.src || "";
      const caption = tile.getAttribute("data-caption") || tile.querySelector("img")?.alt || "";
      imgEl.src = fullSrc;
      imgEl.alt = caption;
      if (capEl) capEl.textContent = caption;
      if (countEl) countEl.textContent = `${index + 1} / ${activeTiles.length}`;
    };

    const close = () => {
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    };

    document.querySelectorAll("[data-gallery-tile]").forEach((tile) => {
      tile.addEventListener("click", () => {
        const container = tile.closest('[role="tabpanel"]') || document;
        activeTiles = Array.from(container.querySelectorAll("[data-gallery-tile]"));
        index = Math.max(0, activeTiles.indexOf(tile));
        lastFocus = tile;
        render();
        modal.hidden = false;
        document.body.style.overflow = "hidden";
        if (closeBtn) closeBtn.focus();
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        index = (index - 1 + activeTiles.length) % activeTiles.length;
        render();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        index = (index + 1) % activeTiles.length;
        render();
      });
    }

    if (closeBtn) closeBtn.addEventListener("click", close);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });

    document.addEventListener("keydown", (e) => {
      if (modal.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") {
        index = (index - 1 + activeTiles.length) % activeTiles.length;
        render();
      }
      if (e.key === "ArrowRight") {
        index = (index + 1) % activeTiles.length;
        render();
      }
    });
  }

  /* ========================================================================
     7. Dynamic Store Links from SHADEPAWS_CONFIG
     ======================================================================== */
  function initStoreButtons() {
    const stores = CFG.stores || {};
    document.querySelectorAll("[data-store-key]").forEach((el) => {
      const key = el.getAttribute("data-store-key");
      const url = stores[key];
      if (url && typeof url === "string" && url.trim().startsWith("http")) {
        el.href = url.trim();
        el.target = "_blank";
        el.rel = "noopener noreferrer";
        el.removeAttribute("aria-disabled");
        el.classList.remove("btn--disabled");
        el.classList.add(key === "googlePlay" || key === "steam" ? "btn--amber" : "btn--blue");
        const isLive = CFG.releaseStage === "released" || (CFG.releasedStores || []).includes(key);
        const liveLabel = isLive
          ? key === "googlePlay"
            ? TEXT.getGooglePlay
            : key === "microsoftStore"
              ? TEXT.getMicrosoft
              : TEXT.visitStore
          : key === "steam"
              ? TEXT.wishlist
              : key === "googlePlay"
                ? TEXT.prereg
                : TEXT.visitStore;
        el.textContent = liveLabel;
      } else {
        el.addEventListener("click", (e) => {
          if (el.getAttribute("aria-disabled") === "true") e.preventDefault();
        });
      }
    });
  }

  /* ========================================================================
     8. Scroll Reveal
     ======================================================================== */
  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (REDUCED_MOTION || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
    );

    // Content is hidden only when this script is running and can reveal it again.
    document.documentElement.classList.add("js-reveal");
    items.forEach((el) => io.observe(el));
  }

  /* ========================================================================
     Boot
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    initMobileNav();
    initSunStage();
    initTrailer();
    initStepVideos();
    initTabs();
    initLightbox();
    initStoreButtons();
    initReveal();
  });
})();

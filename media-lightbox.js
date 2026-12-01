(() => {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;

  const stage = lightbox.querySelector(".lightbox__stage");
  const closeBtns = lightbox.querySelectorAll(".lightbox__backdrop, .lightbox__close");
  let activeVideo = null;
  let activeFrame = null;
  let lastFocus = null;
  let scrollY = 0;
  let originRect = null;
  let flyer = null;
  let closing = false;

  const DURATION = 550;
  const PAD_X = 0.92;
  const PAD_Y = 0.88;
  const TRIGGER_SEL = ".news-card__media, .work-card__media, .selected-work__media";

  function lockScroll() {
    scrollY = window.scrollY;
    document.body.classList.add("lightbox-open");
    document.body.style.top = `-${scrollY}px`;
    document.body.style.position = "fixed";
    document.body.style.width = "100%";
  }

  function unlockScroll() {
    document.body.classList.remove("lightbox-open");
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.width = "";
    window.scrollTo(0, scrollY);
  }

  function fitRect(mediaW, mediaH) {
    const maxW = window.innerWidth * PAD_X;
    const maxH = window.innerHeight * PAD_Y;
    const aspect = mediaW / mediaH || 16 / 9;
    let width = maxW;
    let height = width / aspect;
    if (height > maxH) {
      height = maxH;
      width = height * aspect;
    }
    return {
      left: (window.innerWidth - width) / 2,
      top: (window.innerHeight - height) / 2,
      width,
      height,
    };
  }

  function placeFlyer(rect) {
    flyer.style.left = `${rect.left}px`;
    flyer.style.top = `${rect.top}px`;
    flyer.style.width = `${rect.width}px`;
    flyer.style.height = `${rect.height}px`;
  }

  function mediaSize(el, type) {
    if (type === "youtube") {
      return { w: 1280, h: 720 };
    }
    if (type === "video") {
      const w = el.videoWidth || 1280;
      const h = el.videoHeight || 720;
      return { w, h };
    }
    const w = el.naturalWidth || el.width || 1280;
    const h = el.naturalHeight || el.height || 800;
    return { w, h };
  }

  function whenReady(el, type) {
    return new Promise((resolve) => {
      if (type === "youtube") {
        resolve();
        return;
      }
      if (type === "video") {
        if (el.readyState >= 1 && el.videoWidth) {
          resolve();
          return;
        }
        el.addEventListener("loadedmetadata", () => resolve(), { once: true });
        el.addEventListener("error", () => resolve(), { once: true });
        return;
      }
      if (el.complete && el.naturalWidth) {
        resolve();
        return;
      }
      el.addEventListener("load", () => resolve(), { once: true });
      el.addEventListener("error", () => resolve(), { once: true });
    });
  }

  function clearFlyer() {
    if (activeVideo) {
      activeVideo.pause();
      activeVideo = null;
    }
    if (activeFrame) {
      activeFrame.src = "about:blank";
      activeFrame = null;
    }
    if (flyer) {
      flyer.remove();
      flyer = null;
    }
    stage.innerHTML = "";
  }

  function closeLightbox() {
    if (lightbox.hidden || closing || !flyer || !originRect) return;
    closing = true;

    if (activeVideo) activeVideo.pause();
    if (activeFrame) activeFrame.src = "about:blank";

    flyer.classList.remove("is-expanded");
    lightbox.classList.remove("is-open");
    placeFlyer(originRect);

    window.setTimeout(() => {
      if (lastFocus) lastFocus.classList.remove("is-expanding");
      lightbox.hidden = true;
      clearFlyer();
      unlockScroll();
      closing = false;
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }, DURATION);
  }

  async function openLightbox(trigger) {
    const type = trigger.getAttribute("data-lightbox");
    const src = trigger.getAttribute("data-src");
    if (!type || !src || closing) return;

    lastFocus = trigger;
    originRect = trigger.getBoundingClientRect();
    clearFlyer();

    flyer = document.createElement("div");
    flyer.className = "lightbox__flyer";

    let mediaEl;
    if (type === "youtube") {
      const cover = document.createElement("img");
      cover.src = trigger.querySelector("img")?.src || "";
      cover.alt = trigger.querySelector("img")?.alt || "Video";
      flyer.appendChild(cover);

      mediaEl = document.createElement("iframe");
      mediaEl.className = "lightbox__youtube";
      mediaEl.title = trigger.getAttribute("aria-label") || "YouTube video";
      mediaEl.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      mediaEl.setAttribute("allowfullscreen", "");
      mediaEl.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      mediaEl.src = `https://www.youtube.com/embed/${encodeURIComponent(src)}?autoplay=1&rel=0&modestbranding=1`;
      flyer.appendChild(mediaEl);
      activeFrame = mediaEl;
    } else if (type === "video") {
      mediaEl = document.createElement("video");
      mediaEl.src = src;
      mediaEl.controls = true;
      mediaEl.playsInline = true;
      mediaEl.setAttribute("playsinline", "");
      flyer.appendChild(mediaEl);
      activeVideo = mediaEl;
    } else {
      mediaEl = document.createElement("img");
      mediaEl.src = src;
      mediaEl.alt = trigger.querySelector("img")?.alt || "Expanded media";
      flyer.appendChild(mediaEl);
    }

    stage.appendChild(flyer);
    placeFlyer(originRect);
    trigger.classList.add("is-expanding");

    lightbox.hidden = false;
    lockScroll();
    void flyer.offsetWidth;

    lightbox.classList.add("is-open");

    await whenReady(type === "youtube" ? flyer.querySelector("img") || mediaEl : mediaEl, type === "youtube" ? "image" : type);
    if (!flyer) return;

    const { w, h } = mediaSize(mediaEl, type);
    placeFlyer(fitRect(w, h));
    flyer.classList.add("is-expanded");

    if (activeVideo) {
      window.setTimeout(() => {
        activeVideo?.play().catch(() => {});
      }, DURATION * 0.55);
    }

    lightbox.querySelector(".lightbox__close")?.focus({ preventScroll: true });
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest(TRIGGER_SEL);
    if (!trigger) return;
    event.preventDefault();
    openLightbox(trigger);
  });

  closeBtns.forEach((btn) => btn.addEventListener("click", closeLightbox));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeLightbox();
  });
})();

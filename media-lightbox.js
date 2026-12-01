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
  let youtubeWatchTimer = null;
  let youtubeMessageHandler = null;
  let youtubeResolved = false;

  const DURATION = 550;
  const PAD_X = 0.92;
  const PAD_Y = 0.88;
  const YOUTUBE_READY_MS = 6000;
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

  function watchUrlFor(videoId, trigger) {
    return (
      trigger.getAttribute("data-watch-url") ||
      `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`
    );
  }

  function clearYoutubeWatchers() {
    if (youtubeWatchTimer) {
      window.clearTimeout(youtubeWatchTimer);
      youtubeWatchTimer = null;
    }
    if (youtubeMessageHandler) {
      window.removeEventListener("message", youtubeMessageHandler);
      youtubeMessageHandler = null;
    }
    youtubeResolved = false;
  }

  function addYoutubeWatchLink(watchUrl) {
    if (!flyer || flyer.querySelector(".lightbox__yt-link")) return;
    const link = document.createElement("a");
    link.className = "lightbox__yt-link";
    link.href = watchUrl;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Watch on YouTube";
    flyer.appendChild(link);
  }

  function showYoutubeFallback(watchUrl) {
    if (!flyer || youtubeResolved) return;
    youtubeResolved = true;
    clearYoutubeWatchers();

    if (activeFrame) {
      activeFrame.remove();
      activeFrame = null;
    }

    const cover = flyer.querySelector("img");
    if (cover) {
      cover.style.opacity = "1";
      cover.style.pointerEvents = "none";
    }

    flyer.classList.add("is-fallback");
    flyer.querySelector(".lightbox__yt-link")?.remove();

    let fallback = flyer.querySelector(".lightbox__fallback");
    if (!fallback) {
      fallback = document.createElement("div");
      fallback.className = "lightbox__fallback";
      fallback.innerHTML = `
        <p>This video couldn’t be played here.</p>
        <a class="lightbox__fallback-link" href="${watchUrl}" target="_blank" rel="noopener">Watch on YouTube</a>
      `;
      flyer.appendChild(fallback);
    }
  }

  function markYoutubeReady() {
    if (youtubeResolved) return;
    youtubeResolved = true;
    if (youtubeWatchTimer) {
      window.clearTimeout(youtubeWatchTimer);
      youtubeWatchTimer = null;
    }
  }

  function attachYoutubeWatchers(frame, watchUrl) {
    clearYoutubeWatchers();
    youtubeResolved = false;
    addYoutubeWatchLink(watchUrl);

    youtubeMessageHandler = (event) => {
      if (!frame || event.source !== frame.contentWindow) return;
      let data = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;

      const eventName = data.event || data.info;
      if (eventName === "onError") {
        showYoutubeFallback(watchUrl);
        return;
      }
      if (
        eventName === "onReady" ||
        eventName === "infoDelivery" ||
        eventName === "initialDelivery" ||
        eventName === "onStateChange"
      ) {
        markYoutubeReady();
      }
    };
    window.addEventListener("message", youtubeMessageHandler);

    const ping = () => {
      if (!frame?.contentWindow || youtubeResolved) return;
      try {
        frame.contentWindow.postMessage(
          JSON.stringify({ event: "listening", id: frame.id || "lightbox-yt" }),
          "*"
        );
        frame.contentWindow.postMessage(
          JSON.stringify({
            event: "command",
            func: "addEventListener",
            args: ["onError"],
          }),
          "*"
        );
      } catch {
        // Cross-origin/postMessage failures fall through to the timeout.
      }
    };

    frame.addEventListener("load", () => {
      ping();
      window.setTimeout(ping, 400);
      window.setTimeout(ping, 1200);
    });

    frame.addEventListener("error", () => showYoutubeFallback(watchUrl));

    youtubeWatchTimer = window.setTimeout(() => {
      if (!youtubeResolved) showYoutubeFallback(watchUrl);
    }, YOUTUBE_READY_MS);
  }

  function clearFlyer() {
    clearYoutubeWatchers();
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
    clearYoutubeWatchers();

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
      const watchUrl = watchUrlFor(src, trigger);
      const cover = document.createElement("img");
      cover.src = trigger.querySelector("img")?.src || "";
      cover.alt = trigger.querySelector("img")?.alt || "Video";
      flyer.appendChild(cover);

      mediaEl = document.createElement("iframe");
      mediaEl.className = "lightbox__youtube";
      mediaEl.id = `lightbox-yt-${src}`;
      mediaEl.title = trigger.getAttribute("aria-label") || "YouTube video";
      mediaEl.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      mediaEl.setAttribute("allowfullscreen", "");
      mediaEl.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      const origin = encodeURIComponent(window.location.origin);
      mediaEl.src = `https://www.youtube.com/embed/${encodeURIComponent(
        src
      )}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&origin=${origin}`;
      flyer.appendChild(mediaEl);
      activeFrame = mediaEl;
      attachYoutubeWatchers(mediaEl, watchUrl);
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

    await whenReady(
      type === "youtube" ? flyer.querySelector("img") || mediaEl : mediaEl,
      type === "youtube" ? "image" : type
    );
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
    if (!trigger.getAttribute("data-lightbox")) return;
    event.preventDefault();
    openLightbox(trigger);
  });

  closeBtns.forEach((btn) => btn.addEventListener("click", closeLightbox));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeLightbox();
  });
})();

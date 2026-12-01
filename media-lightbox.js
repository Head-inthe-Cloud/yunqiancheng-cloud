(() => {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;

  const stage = lightbox.querySelector(".lightbox__stage");
  const closeBtns = lightbox.querySelectorAll(".lightbox__backdrop, .lightbox__close");
  let activeVideo = null;
  let lastFocus = null;
  let scrollY = 0;
  let originRect = null;
  let flyer = null;
  let closing = false;

  const DURATION = 550;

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

  function targetRect() {
    const maxW = Math.min(window.innerWidth * 0.9, 960);
    const maxH = Math.min(window.innerHeight * 0.86, 720);
    const aspect = 16 / 10;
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

  function clearFlyer() {
    if (activeVideo) {
      activeVideo.pause();
      activeVideo = null;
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

  function openLightbox(trigger) {
    const type = trigger.getAttribute("data-lightbox");
    const src = trigger.getAttribute("data-src");
    if (!type || !src || closing) return;

    lastFocus = trigger;
    originRect = trigger.getBoundingClientRect();
    clearFlyer();

    flyer = document.createElement("div");
    flyer.className = "lightbox__flyer";

    if (type === "video") {
      const video = document.createElement("video");
      video.src = src;
      video.controls = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      flyer.appendChild(video);
      activeVideo = video;
    } else {
      const img = document.createElement("img");
      img.src = src;
      img.alt = trigger.querySelector("img")?.alt || "Expanded media";
      flyer.appendChild(img);
    }

    stage.appendChild(flyer);
    placeFlyer(originRect);
    trigger.classList.add("is-expanding");

    lightbox.hidden = false;
    lockScroll();
    void flyer.offsetWidth;

    lightbox.classList.add("is-open");
    placeFlyer(targetRect());
    flyer.classList.add("is-expanded");

    if (activeVideo) {
      window.setTimeout(() => {
        activeVideo?.play().catch(() => {});
      }, DURATION * 0.55);
    }

    lightbox.querySelector(".lightbox__close")?.focus({ preventScroll: true });
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest(".news-card__media");
    if (!trigger) return;
    event.preventDefault();
    openLightbox(trigger);
  });

  closeBtns.forEach((btn) => btn.addEventListener("click", closeLightbox));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeLightbox();
  });
})();

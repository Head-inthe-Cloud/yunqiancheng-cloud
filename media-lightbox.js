(() => {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;

  const stage = lightbox.querySelector(".lightbox__stage");
  const dialog = lightbox.querySelector(".lightbox__dialog");
  const closeBtns = lightbox.querySelectorAll(".lightbox__backdrop, .lightbox__close");
  let activeVideo = null;
  let lastFocus = null;

  function clearStage() {
    if (activeVideo) {
      activeVideo.pause();
      activeVideo = null;
    }
    stage.innerHTML = "";
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.classList.remove("is-open");
    window.setTimeout(() => {
      lightbox.hidden = true;
      clearStage();
      document.body.classList.remove("lightbox-open");
      if (lastFocus) lastFocus.focus();
    }, 420);
  }

  function openLightbox(trigger) {
    const type = trigger.getAttribute("data-lightbox");
    const src = trigger.getAttribute("data-src");
    if (!type || !src) return;

    lastFocus = trigger;
    clearStage();

    if (type === "video") {
      const video = document.createElement("video");
      video.src = src;
      video.controls = true;
      video.playsInline = true;
      video.autoplay = true;
      video.setAttribute("playsinline", "");
      stage.appendChild(video);
      activeVideo = video;
      video.play().catch(() => {});
    } else {
      const img = document.createElement("img");
      img.src = src;
      img.alt = trigger.querySelector("img")?.alt || "Expanded media";
      stage.appendChild(img);
    }

    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    // Force reflow so the open transition runs.
    void lightbox.offsetWidth;
    lightbox.classList.add("is-open");
    dialog.querySelector(".lightbox__close")?.focus();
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

# yunqiancheng.cloud (preview)

Static rebuild of [yunqiancheng.cloud](https://yunqiancheng.cloud) for GitHub Pages review.

## Local preview

```bash
python3 -m http.server 8765
```

Open http://127.0.0.1:8765

## GitHub Pages

Repo is **private**. GitHub Free cannot publish Pages from private repos (needs Pro, or make the repo public).

When you want a `github.io` preview URL:

```bash
gh repo edit Head-inthe-Cloud/yunqiancheng-cloud --visibility public
gh api -X POST repos/Head-inthe-Cloud/yunqiancheng-cloud/pages \
  -f build_type=legacy -f 'source[branch]=main' -f 'source[path]=/'
```

Then open: https://head-inthe-cloud.github.io/yunqiancheng-cloud/

## News media (optional)

Each news card can include a clickable thumbnail. Clicking opens a slow centered lightbox; videos autoplay.

**Image**
```html
<button type="button" class="news-card__media" data-lightbox="image" data-src="assets/news/foo.jpg" aria-label="Expand media">
  <img src="assets/news/foo.jpg" alt="..." loading="lazy" />
</button>
```

**Video**
```html
<button type="button" class="news-card__media" data-lightbox="video" data-src="assets/news/foo.mp4" aria-label="Expand media">
  <video src="assets/news/foo.mp4" muted preload="metadata" playsinline></video>
</button>
```

Omit the button entirely if a news item has no media.

## Notes

- Source content copied from the live Wix homepage.
- Custom domain: `yunqiancheng.cloud` via GitHub Pages `CNAME`.

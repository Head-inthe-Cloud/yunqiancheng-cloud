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

## Notes

- Source content copied from the live Wix homepage.
- Project “Learn More Details” still points at the Wix collection page until that page is migrated.
- Do not add a `CNAME` for `yunqiancheng.cloud` until you are ready to cut DNS from Wix.

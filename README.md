# Rededicate 250 Directory

An interactive map of the speakers, performers and groups at the May 17, 2026
"Rededicate 250" event on the National Mall. Each marker opens the entry's
details with links to its sources, its row in the companion sheet, and the
moment in the livestream.

Plain HTML, CSS and JavaScript. No build step for the site; it works offline
once visited and can be installed as an app.

## Run locally

```bash
npm run dev
```

Then open http://localhost:8080.

## Deploy to GitHub Pages

The site is served straight from the `main` branch, so every push deploys.

One-time setup, from this folder:

```bash
gh repo create rededicate-250-directory --public --source=. --remote=origin --push
```

```bash
gh api -X POST "repos/{owner}/{repo}/pages" -f "source[branch]=main" -f "source[path]=/"
```

(Or in the browser: Settings → Pages → Deploy from a branch → `main`, `/ (root)`.)

The site appears at `https://<your-username>.github.io/rededicate-250-directory/`
a minute or two later. After that, deploying is `git push`.

All paths in the site are relative, so it also works under a custom domain.

## Update the data

The map data is built from the files in `source/`:

- `directory.kml`: the Google My Maps export
- `companion-sheet.html`: `Sheet1.html` from the companion sheet's
  File → Download → Web page (.zip). The .xlsx export keeps only one link
  per cell, so the HTML export is the one that carries every source link.
- `companion-sheet.xlsx`: used to cross-check the HTML export

Replace those files, then:

```bash
python3 scripts/geocode.py
```

```bash
python3 scripts/build_data.py
```

`geocode.py` looks up any new addresses (results are cached in
`data/geocode.json`). `build_data.py` writes `data/directory.json` and stops
with an error if an entry cannot be matched or a timestamp disagrees with its
link.

## Credits

See [credits.html](credits.html): Phosphor Icons, Leaflet, OpenStreetMap, and
the source map, sheet and livestream.

# Deividas Malaska · Portfolio
https://malaskadeividas.github.io/portfolio/
A static portfolio site with two views:

- **Formal**: a compact page with a short intro and links (GitHub, CV, LinkedIn, email), a grid with a picture for every project, experience, education, skills and contact.
- **Fun**: every project is a purple bubble that floats, bounces off the walls and other bubbles, and can be dragged and thrown. Clicking a bubble opens the same project page as the formal view.

It's plain HTML, CSS and JavaScript. There's no build step and nothing to install.

## Run locally

```bash
python -m http.server 8000
# open http://localhost:8000
```

You can also open `index.html` directly in a browser.

## Routes

| URL             | Page                                   |
| --------------- | -------------------------------------- |
| `#/`            | Formal view                            |
| `#/fun`         | Bubble view                            |
| `#/work/<slug>` | Project page (opened from either view) |

The site remembers the last view you used.

## Editing content

All content is in **`js/data.js`**:

- `PROFILE`: profile text, experience, education, skills, languages and contact links (taken from the CV).
- `PROJECTS`: one entry per project. `weight` sets the bubble size, and `cover` is an image in `assets/projects/`. A project with no `cover` gets a generated purple illustration chosen by `motif` (see `js/covers.js`).
- `TILE_ORDER`: the order of the project pictures on the formal view. Set `tile: "big"` or `tile: "wide"` on a project for a larger picture.
- `FOLDERS`: the groups used by the project filter.

## Files

```
index.html          markup for both views and the project page
css/style.css       all styles (colour tokens are at the top)
js/data.js          content
js/app.js           rendering, routing, view switching
js/bubbles.js       bubble physics (collisions, drag & throw)
js/covers.js        generated covers for projects without screenshots
assets/             photo and project images
```

## Deploy

Upload the folder to any static host. For example, on GitHub Pages: push this folder to a repository and enable Pages from the default branch.

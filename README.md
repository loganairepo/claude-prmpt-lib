# Prompt Library

Save, tag, search and copy your Claude prompts. A small static web app built to practise the full software life cycle: spec, build, test, CI, pull request, review, deploy.

See [SPEC.md](SPEC.md) for requirements.

## Stack
- Vanilla JavaScript (ES modules), HTML, CSS. No framework.
- [Vite](https://vite.dev) for the dev server and production build.
- [Vitest](https://vitest.dev) + jsdom for unit and UI tests.
- ESLint for linting.
- GitHub Actions for CI, GitHub Pages for hosting.
- Data stored in the browser's `localStorage`.

## Run locally
Requires Node.js 22.12+ (CI uses the version in `.nvmrc`).

```bash
npm ci            # install exact dependency versions from package-lock.json
npm run dev       # start dev server at http://localhost:5173
npm test          # run all tests once
npm run lint      # check code style and common bugs
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

## Project layout
```
index.html               page markup
src/prompts.js           core logic (pure functions, fully unit tested)
src/main.js              DOM wiring: rendering and event handlers
src/style.css            styles (light + dark)
tests/prompts.test.js    unit tests for the logic
tests/ui.test.js         UI tests in a simulated browser (jsdom)
.github/workflows/ci.yml CI on every PR, deploy to Pages on merge to main
```

## Deploy
Every merge to `main` runs lint, tests and build, then publishes `dist/` to GitHub Pages.
One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.

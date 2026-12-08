# Deploy to Railway

Nexo is a static Vite + React app. Railway builds it with `npm run build` and serves
the `dist/` folder with `npm start` (`vite preview`), listening on the `PORT` Railway provides.

## One-time setup

1. Push this repository to GitHub (`.gitignore` already excludes `node_modules/`, `dist/` and `.env`).
2. In Railway: **New Project → Deploy from GitHub repo** and pick the repository.
3. Railway detects Node from `package.json` (`engines.node >= 20`) and runs:
   - Build: `npm ci && npm run build`
   - Start: `npm start`
4. **Service → Settings → Networking → Generate Domain** to get a public URL.

## Local check of the production build

```bash
npm ci
npm run build
PORT=4173 npm start     # then open http://localhost:4173
```

## Notes

- The app is hash-routed (`#today`, `#vocab`, ...), so no server-side rewrites are needed.
- AI features need an API key entered inside the app (Settings); it is stored only in the browser.
- There is no backend and no login: all data lives in each browser (IndexedDB). Use Tools → Export to back up.
- The `canvas` package is a dev dependency used only by `scripts/generate-icons.cjs`. If the Railway
  build fails while installing it, remove it with `npm uninstall canvas` (the app does not need it).

# Deployment — EventFlow

## Production

- **Live URL:** https://eventmanager-blond.vercel.app
- **Platform:** Vercel (static SPA hosting)
- **GitHub:** https://github.com/Sreevalli20/eventmanager (`main` branch)
- **Deploy method:** Vercel CLI only (`vercel --prod`). GitHub Actions deployment is intentionally not used.

## Configuration

`vercel.json` at the repository root provides the SPA fallback rewrite so deep links (`/app/events`, `/app/settings`, …) resolve to `index.html`:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

No environment variables, secrets or build-time configuration are required — the app is fully client-side.

## Deploy steps (verified)

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run build
vercel login        # once, if not already authenticated
vercel --prod       # production deployment
```

After deploying, verify:

1. `https://eventmanager-blond.vercel.app` loads the landing page.
2. Deep links work: `/app`, `/app/events`, `/app/calendar`, etc.
3. Create an event, reload — data persists (IndexedDB).
4. Check browser console for errors.

## Stale-chunk recovery

Because Vite hashes assets per build, an open tab from before a redeploy can fail to fetch lazy page chunks. The app listens for `vite:preloadError` and performs a one-time auto-reload (guarded by a sessionStorage flag to prevent loops); if reload cannot help, `ErrorBoundary` shows chunk-specific recovery copy. See `src/App.tsx`.

## SEO files

`public/robots.txt` and `public/sitemap.xml` reference the production URL. **If the domain changes, update both files before redeploying.**

## Rollback

Redeploy a previous commit: `git checkout <commit> && vercel --prod`, or use the Vercel dashboard to promote an earlier production deployment.

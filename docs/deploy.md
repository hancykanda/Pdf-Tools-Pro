# Zero-downtime deploy (blue-green on one server)

Live runs on port **3001** or **3005**; nginx points at whichever is active via the
`upstream zevpdf_app` block in `/www/server/panel/vhost/nginx/zevpdf.com.conf`.

## Deploy
```bash
cd /www/wwwroot/zevpdf.com
bash scripts/deploy.sh
```
What it does:
1. Copies the current working tree (the source of truth) into
   `/www/wwwroot/zevpdf-releases/<UTC timestamp>` — excludes `.next`, `.git`,
   `public/uploads`, `.env`.
2. Hardlinks `node_modules` (no extra disk; Turbopack needs a real directory, not
   a symlink) and symlinks `.env`.
3. Runs `npm run build` **in the release dir** — the live process is untouched.
4. Links `public/uploads` from the live dir (after build, because Turbopack
   rejects symlinked dirs during build).
5. Starts the new build with pm2 on the idle port (`zevpdf` = 3001, `zevpdf-b` = 3005).
6. Smoke-tests `/`, `/schools`, `/past-papers`, `/notes`, `/learn`, `/sw/schools`,
   a school profile and `/sitemap.xml` on the new port (all must be 200).
7. Switches nginx upstream + `nginx -s reload` (graceful, ~0s downtime).
8. Stops the old app (kept for rollback), saves state in
   `/www/wwwroot/zevpdf-releases/.state`, prunes older release dirs.

If the build or any smoke test fails, the live site is never touched and the
failed release dir is removed.

## Rollback
```bash
bash scripts/deploy.sh rollback
```
Starts the previous release's pm2 app if needed, flips nginx back, swaps the
state, stops the now-inactive app. Run it again to roll forward.

## Notes
- Do **not** build in `/www/wwwroot/zevpdf.com` while it is serving; always use
  `scripts/deploy.sh` (or build in a release dir).
- pm2 apps: `zevpdf` (3001) and `zevpdf-b` (3005). Only one is online normally.
- Disk: each release `.next` ≈ 1.1 GB; only the active + previous release are kept.
